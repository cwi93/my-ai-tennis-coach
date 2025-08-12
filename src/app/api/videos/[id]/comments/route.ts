import type { Session } from "next-auth"
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createNotification } from "@/lib/notifications"

export async function GET(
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

    // Check if video exists and is accessible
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
          { error: "Access denied. You must be friends to view comments." },
          { status: 403 }
        )
      }
    }

    // Get comments for this video
    const comments = await prisma.comment.findMany({
      where: { videoId: videoId },
      include: {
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
    })

    return NextResponse.json({ comments })

  } catch (error) {
    console.error("Error fetching comments:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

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
    const { content } = await request.json()

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Comment content is required" },
        { status: 400 }
      )
    }

    if (content.trim().length > 500) {
      return NextResponse.json(
        { error: "Comment must be 500 characters or less" },
        { status: 400 }
      )
    }

    // Check if video exists and is accessible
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
          { error: "Access denied. You must be friends to comment on this video." },
          { status: 403 }
        )
      }
    }

    // Create the comment
    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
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

    // Create notification for video owner (if not commenting on own video)
  if (video.userId !== session.user.id) {
      await createNotification({
        type: "COMMENT",
        userId: video.userId,
  actorId: session.user.id,
        videoId: videoId
      })
    }

    return NextResponse.json({
      message: "Comment added successfully",
      comment
    })

  } catch (error) {
    console.error("Error creating comment:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
