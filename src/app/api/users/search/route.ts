import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q")
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json(
        { error: "Search query must be at least 2 characters long" },
        { status: 400 }
      )
    }

    // Search for users by name or email (excluding current user)
    const users = await prisma.user.findMany({
      where: {
        AND: [
          {
            id: {
              not: session.user.id
            }
          },
          {
            OR: [
              {
                name: {
                  contains: query
                }
              },
              {
                email: {
                  contains: query
                }
              }
            ]
          }
        ]
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true
      },
      take: 10 // Limit results to 10 users
    })

    // Get friendship status for each user
    const usersWithFriendshipStatus = await Promise.all(
      users.map(async (user) => {
        const friendship = await prisma.friendship.findFirst({
          where: {
            OR: [
              {
                senderId: session.user.id,
                receiverId: user.id
              },
              {
                senderId: user.id,
                receiverId: session.user.id
              }
            ]
          }
        })

        return {
          ...user,
          friendshipStatus: friendship?.status || null,
          friendshipId: friendship?.id || null,
          isRequestSender: friendship?.senderId === session.user.id
        }
      })
    )

    return NextResponse.json({
      users: usersWithFriendshipStatus
    })
  } catch (error) {
    console.error("Error searching users:", error)
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 }
    )
  }
}
