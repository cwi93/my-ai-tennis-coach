import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const sortBy = searchParams.get('sortBy') || 'newest'

    // Define sort options
    let orderBy: { video: { uploadedAt: 'asc' | 'desc' } } | { video: { analysis: { overallScore: 'asc' | 'desc' } } } = { video: { uploadedAt: 'desc' } } // Default: newest videos first

    switch (sortBy) {
      case 'oldest':
        orderBy = { video: { uploadedAt: 'asc' } } // Oldest videos first
        break
      case 'highestScore':
        orderBy = { video: { analysis: { overallScore: 'desc' } } }
        break
      case 'lowestScore':
        orderBy = { video: { analysis: { overallScore: 'asc' } } }
        break
      default:
        orderBy = { video: { uploadedAt: 'desc' } } // Newest videos first
    }

    const favorites = await prisma.favorite.findMany({
      where: {
        userId: user.id
      },
      include: {
        video: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            },
            analysis: true,
            _count: {
              select: {
                likes: true,
                comments: true
              }
            },
            likes: {
              where: {
                userId: user.id
              },
              select: {
                id: true
              }
            }
          }
        }
      },
      orderBy
    })

    // Transform the data to match FeedVideo interface
    const transformedFavorites = favorites.map(favorite => ({
      id: favorite.video.id,
      title: favorite.video.title,
      description: favorite.video.description,
      tags: favorite.video.tags ? JSON.parse(favorite.video.tags) : [],
      thumbnail: favorite.video.thumbnail,
      uploadedAt: favorite.video.uploadedAt.toISOString(),
      analyzedAt: favorite.video.analyzedAt?.toISOString(),
      analysis: favorite.video.analysis ? {
        id: favorite.video.analysis.id,
        overallScore: favorite.video.analysis.overallScore,
        stanceScore: favorite.video.analysis.stanceScore,
        techniqueScore: favorite.video.analysis.techniqueScore,
        confidence: favorite.video.analysis.confidence,
        createdAt: favorite.video.analysis.createdAt.toISOString()
      } : null,
      likeCount: favorite.video._count.likes,
      commentCount: favorite.video._count.comments,
      userHasLiked: favorite.video.likes.length > 0,
      isOwnVideo: favorite.video.userId === user.id,
      user: favorite.video.user,
      favoritedAt: favorite.createdAt.toISOString()
    }))

    return NextResponse.json(transformedFavorites)
  } catch (error) {
    console.error("Error fetching favorites:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
