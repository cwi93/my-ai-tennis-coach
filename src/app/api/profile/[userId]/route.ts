import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { userId } = await params

    // Check if the current user is friends with the profile user
    const friendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          {
            senderId: session.user.id,
            receiverId: userId,
            status: "ACCEPTED"
          },
          {
            senderId: userId,
            receiverId: session.user.id,
            status: "ACCEPTED"
          }
        ]
      }
    })

    // Allow viewing own profile or friends' profiles
    const canViewProfile = userId === session.user.id || friendship

    if (!canViewProfile) {
      return NextResponse.json(
        { error: "You can only view profiles of your friends" },
        { status: 403 }
      )
    }

    // Determine if this is the user's own profile
    const isOwnProfile = userId === session.user.id

    // Get user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: isOwnProfile, // Only include email for own profile
        image: true,
        createdAt: true,
        country: true,
        city: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // Get friend count
    const friendCount = await prisma.friendship.count({
      where: {
        OR: [
          { senderId: userId, status: "ACCEPTED" },
          { receiverId: userId, status: "ACCEPTED" }
        ]
      }
    })

    // Get videos based on privacy settings
    // If viewing own profile: show all videos (public and private)
    // If viewing others' profile: show only public videos
    const videoWhereClause = isOwnProfile 
      ? { userId: userId } // Show all videos for own profile
      : { userId: userId, isPrivate: false } // Show only public videos for others

    const videos = await prisma.video.findMany({
      where: videoWhereClause,
      select: {
        id: true,
        title: true,
        tags: true,
        thumbnail: true,
        uploadedAt: true,
        analyzedAt: true,
        isPrivate: true,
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
          }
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
      }
    })

    // Parse tags for each video and add interaction data
    const videosWithParsedTags = videos.map((video) => ({
      ...video,
      tags: video.tags ? JSON.parse(video.tags) : [],
      likeCount: video._count.likes,
      commentCount: video._count.comments,
      userHasLiked: video.likes.some((like) => like.userId === session.user.id),
      userHasFavorited: video.favorites.length > 0
    }))

    return NextResponse.json({
      user,
      friendCount,
      videos: videosWithParsedTags,
      isOwnProfile: userId === session.user.id,
      isFriend: !!friendship
    })
  } catch (error) {
    console.error("Error fetching profile:", error)
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    )
  }
}
