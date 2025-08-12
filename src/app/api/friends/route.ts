import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createNotification } from "@/lib/notifications"
import type { Session } from "next-auth"

interface FriendshipData {
  id: string
  user: {
    id: string
    name: string | null
    email: string | null
    image: string | null
    location?: string | null
  }
  status: string
  createdAt: Date
  isCurrentUserSender?: boolean
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Get all friendships for the current user
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        }
      }
    })

    // Categorize friendships
    const friends: FriendshipData[] = []
    const sentRequests: FriendshipData[] = []
    const receivedRequests: FriendshipData[] = []

    friendships.forEach((friendship) => {
      const isCurrentUserSender = friendship.senderId === session.user.id
      const otherUser = isCurrentUserSender ? friendship.receiver : friendship.sender

      const friendshipData = {
        id: friendship.id,
        user: otherUser,
        status: friendship.status,
        createdAt: friendship.createdAt,
        isCurrentUserSender
      }

      if (friendship.status === "ACCEPTED") {
        friends.push(friendshipData)
      } else if (friendship.status === "PENDING") {
        if (isCurrentUserSender) {
          sentRequests.push(friendshipData)
        } else {
          receivedRequests.push(friendshipData)
        }
      }
    })

    return NextResponse.json({
      friends,
      sentRequests,
      receivedRequests
    })
  } catch (error) {
    console.error("Error fetching friends:", error)
    return NextResponse.json(
      { error: "Failed to fetch friends" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { action, userId } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      )
    }

    if (userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot send friend request to yourself" },
        { status: 400 }
      )
    }

    switch (action) {
      case "send_request":
        // Check if friendship already exists
        const existingFriendship = await prisma.friendship.findFirst({
          where: {
            OR: [
              {
                senderId: session.user.id,
                receiverId: userId
              },
              {
                senderId: userId,
                receiverId: session.user.id
              }
            ]
          }
        })

        if (existingFriendship) {
          return NextResponse.json(
            { error: "Friendship request already exists" },
            { status: 400 }
          )
        }

        // Create friend request
        const friendship = await prisma.friendship.create({
          data: {
            senderId: session.user.id,
            receiverId: userId,
            status: "PENDING"
          },
          include: {
            receiver: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        })

        // Create notification for friend request
        await createNotification({
          type: "FRIEND_REQUEST",
          userId: userId,
          actorId: session.user.id,
          friendshipId: friendship.id
        })

        return NextResponse.json({
          message: "Friend request sent successfully",
          friendship
        })

      case "accept_request":
        const pendingRequest = await prisma.friendship.findFirst({
          where: {
            senderId: userId,
            receiverId: session.user.id,
            status: "PENDING"
          }
        })

        if (!pendingRequest) {
          return NextResponse.json(
            { error: "No pending friend request found" },
            { status: 404 }
          )
        }

        const acceptedFriendship = await prisma.friendship.update({
          where: { id: pendingRequest.id },
          data: { status: "ACCEPTED" },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        })

        // Create notification for friend acceptance
        await createNotification({
          type: "FRIEND_ACCEPTED",
          userId: userId, // The original sender gets notified
          actorId: session.user.id, // The accepter
          friendshipId: acceptedFriendship.id
        })

        return NextResponse.json({
          message: "Friend request accepted",
          friendship: acceptedFriendship
        })

      case "reject_request":
        const requestToReject = await prisma.friendship.findFirst({
          where: {
            senderId: userId,
            receiverId: session.user.id,
            status: "PENDING"
          }
        })

        if (!requestToReject) {
          return NextResponse.json(
            { error: "No pending friend request found" },
            { status: 404 }
          )
        }

        await prisma.friendship.update({
          where: { id: requestToReject.id },
          data: { status: "REJECTED" }
        })

        return NextResponse.json({
          message: "Friend request rejected"
        })

      case "remove_friend":
        const friendshipToRemove = await prisma.friendship.findFirst({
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

        if (!friendshipToRemove) {
          return NextResponse.json(
            { error: "Friendship not found" },
            { status: 404 }
          )
        }

        await prisma.friendship.delete({
          where: { id: friendshipToRemove.id }
        })

        return NextResponse.json({
          message: "Friend removed successfully"
        })

      default:
        return NextResponse.json(
          { error: "Invalid action" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("Error managing friendship:", error)
    return NextResponse.json(
      { error: "Failed to manage friendship" },
      { status: 500 }
    )
  }
}
