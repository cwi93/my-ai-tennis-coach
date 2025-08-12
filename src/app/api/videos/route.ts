import type { Session } from "next-auth"
import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
  const session = await getServerSession(authOptions) as Session | null
    
  if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const videos = await prisma.video.findMany({
      where: {
  userId: session.user.id,
      },
      include: {
        analysis: {
          select: {
            id: true,
            overallScore: true,
            stanceScore: true,
            techniqueScore: true,
            strengths: true,
            weaknesses: true,
            improvements: true,
            confidence: true,
            createdAt: true,
          }
        }
      },
      orderBy: {
        uploadedAt: 'desc'
      }
    })

    // Parse JSON strings in analysis and tags
    const videosWithParsedAnalysis = videos.map(video => ({
      ...video,
      tags: video.tags ? JSON.parse(video.tags) : [],
      analysis: video.analysis ? {
        ...video.analysis,
        strengths: JSON.parse(video.analysis.strengths),
        weaknesses: JSON.parse(video.analysis.weaknesses),
        improvements: JSON.parse(video.analysis.improvements),
      } : null
    }))

    return NextResponse.json({
      videos: videosWithParsedAnalysis
    })
  } catch (error) {
    console.error("Error fetching videos:", error)
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    )
  }
}
