import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { generateServerThumbnail, isFFmpegAvailable } from "@/lib/thumbnailGenerator"
import { join } from "path"
import type { Session } from "next-auth"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { videoId } = await request.json()

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID is required" },
        { status: 400 }
      )
    }

    // Verify the video belongs to the user
    const video = await prisma.video.findFirst({
      where: {
        id: videoId,
        userId: session.user.id as string
      }
    })

    if (!video) {
      return NextResponse.json(
        { error: "Video not found or unauthorized" },
        { status: 404 }
      )
    }

    // Check if FFmpeg is available
    const ffmpegAvailable = await isFFmpegAvailable()
    if (!ffmpegAvailable) {
      return NextResponse.json(
        { 
          error: "FFmpeg is not available. Please install FFmpeg for server-side thumbnail generation.", 
          suggestion: "You can install FFmpeg using: brew install ffmpeg (on macOS)" 
        },
        { status: 503 }
      )
    }

    // Get the full path to the video file
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    const videoPath = join(uploadDir, video.filepath)

    console.log(`Generating thumbnail for video ${videoId} at path: ${videoPath}`)

    // Generate thumbnail using the server-side library
    const thumbnailPath = await generateServerThumbnail(videoPath, {
      seekTime: 1,
      size: '320x240',
      quality: 2
    })

    if (!thumbnailPath) {
      return NextResponse.json(
        { error: "Failed to generate thumbnail. The video file might be corrupted or in an unsupported format." },
        { status: 500 }
      )
    }

    // Update the video record with the new thumbnail path
    await prisma.video.update({
      where: { id: videoId },
      data: { thumbnail: thumbnailPath }
    })

    console.log(`Thumbnail generated successfully for video ${videoId}: ${thumbnailPath}`)

    return NextResponse.json({
      message: "Thumbnail generated successfully",
      thumbnailPath: thumbnailPath
    })

  } catch (error) {
    console.error("Error generating thumbnail:", error)
    return NextResponse.json(
      { error: "Failed to generate thumbnail" },
      { status: 500 }
    )
  }
}
