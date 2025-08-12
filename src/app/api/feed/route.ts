import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"

export async function GET() {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Get user's friends
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: session.user.id, status: "ACCEPTED" },
          { receiverId: session.user.id, status: "ACCEPTED" }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })

    // Extract friend user IDs
    const friendIds = friendships.map(friendship => 
      friendship.senderId === session.user.id 
        ? friendship.receiverId 
        : friendship.senderId
    )

    // Include the user's own ID in the feed
    const userIdsToInclude = [session.user.id, ...friendIds]

    // Get public videos from user and friends
    const feedVideos = await prisma.video.findMany({
      where: {
        userId: { in: userIdsToInclude },
        isPrivate: false // Only public videos
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        analysis: {
          select: {
            id: true,
            overallScore: true,
            stanceScore: true,
            techniqueScore: true,
            confidence: true,
            createdAt: true
          }
        },
        likes: {
          select: {
            id: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        comments: {
          select: {
            id: true,
            content: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          },
          take: 3 // Only get the latest 3 comments for feed display
        },
        favorites: {
          where: {
            userId: session.user.id
          },
          select: {
            id: true
          }
        },
        _count: {
          select: {
            likes: true,
            comments: true
          }
        }
      },
      orderBy: {
        uploadedAt: "desc"
      },
      take: 20 // Limit to 20 most recent videos
    })

    // Get user's profile summary
    const userProfile = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        image: true,
        createdAt: true,
        _count: {
          select: {
            videos: {
              where: { isPrivate: false }
            }
          }
        }
      }
    })

    // Get friend count
    const friendCount = await prisma.friendship.count({
      where: {
        OR: [
          { senderId: session.user.id, status: "ACCEPTED" },
          { receiverId: session.user.id, status: "ACCEPTED" }
        ]
      }
    })

    // Process videos with interaction data
    const processedVideos = feedVideos.map(video => ({
      ...video,
      tags: video.tags ? JSON.parse(video.tags) : [],
      likeCount: video._count.likes,
      commentCount: video._count.comments,
      userHasLiked: video.likes.some(like => like.userId === session.user.id),
      userHasFavorited: video.favorites.length > 0,
      isOwnVideo: video.userId === session.user.id
    }))

    return NextResponse.json({
      user: userProfile,
      friendCount,
      publicVideoCount: userProfile?._count.videos || 0,
      feedVideos: processedVideos
    })

  } catch (error) {
    console.error("Error fetching feed:", error)
    return NextResponse.json(
      { error: "Failed to fetch feed" },
      { status: 500 }
    )
  }
}
