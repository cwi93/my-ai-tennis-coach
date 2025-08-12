import type { Session } from "next-auth"
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createNotification } from "@/lib/notifications"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  const session = await getServerSession(authOptions) as Session | null
    
  if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { id: videoId } = await params

    // Check if video exists and is accessible (public or user's own video)
    const video = await prisma.video.findFirst({
      where: {
        id: videoId,
        OR: [
          { isPrivate: false },
          { userId: session.user.id }
        ]
      },
      include: {
        user: true
      }
    })

    if (!video) {
      return NextResponse.json(
        { error: "Video not found or not accessible" },
        { status: 404 }
      )
    }

    // If it's not the user's own video, check if they are friends
  if (video.userId !== session.user.id) {
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            {
              senderId: session.user.id,
              receiverId: video.userId,
              status: "ACCEPTED"
            },
            {
              senderId: video.userId,
              receiverId: session.user.id,
              status: "ACCEPTED"
            }
          ]
        }
      })

      if (!friendship) {
        return NextResponse.json(
          { error: "Access denied. You must be friends to like this video." },
          { status: 403 }
        )
      }
    }

    // Check if user already liked this video
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_videoId: {
          userId: session.user.id,
          videoId: videoId
        }
      }
    })

    if (existingLike) {
      return NextResponse.json(
        { error: "You have already liked this video" },
        { status: 400 }
      )
    }

    // Create the like
    const like = await prisma.like.create({
      data: {
  userId: session.user.id,
        videoId: videoId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })

    // Get updated like count
    const likeCount = await prisma.like.count({
      where: { videoId: videoId }
    })

    // Create notification for video owner (if not liking own video)
  if (video.userId !== session.user.id) {
      await createNotification({
        type: "LIKE",
        userId: video.userId,
  actorId: session.user.id,
        videoId: videoId
      })
    }

    return NextResponse.json({
      message: "Video liked successfully",
      like,
      likeCount
    })

  } catch (error) {
    console.error("Error liking video:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  const session = await getServerSession(authOptions) as Session | null
    
  if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { id: videoId } = await params

    // Find and delete the like
    const like = await prisma.like.findUnique({
      where: {
        userId_videoId: {
          userId: session.user.id,
          videoId: videoId
        }
      }
    })

    if (!like) {
      return NextResponse.json(
        { error: "Like not found" },
        { status: 404 }
      )
    }

    await prisma.like.delete({
      where: {
        userId_videoId: {
          userId: session.user.id,
          videoId: videoId
        }
      }
    })

    // Get updated like count
    const likeCount = await prisma.like.count({
      where: { videoId: videoId }
    })

    return NextResponse.json({
      message: "Like removed successfully",
      likeCount
    })

  } catch (error) {
    console.error("Error removing like:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
