import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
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

    const { videoId, thumbnailData } = await request.json()

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID is required" },
        { status: 400 }
      )
    }

    if (!thumbnailData) {
      return NextResponse.json(
        { error: "Thumbnail data is required" },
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

    // Convert base64 to buffer
    const base64Data = thumbnailData.replace(/^data:image\/\w+;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')

    // Save thumbnail to file system
    const { writeFile, mkdir } = await import('fs/promises')
    const { join } = await import('path')
    const { v4: uuidv4 } = await import('uuid')

    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    const thumbnailDir = join(uploadDir, "thumbnails")
    await mkdir(thumbnailDir, { recursive: true })

    const thumbnailFilename = `${uuidv4()}-thumbnail.jpg`
    const thumbnailPath = join(thumbnailDir, thumbnailFilename)
    const thumbnailRelativePath = `thumbnails/${thumbnailFilename}`

    await writeFile(thumbnailPath, buffer)

    // Update video record with thumbnail path
    await prisma.video.update({
      where: { id: videoId },
      data: { thumbnail: thumbnailRelativePath }
    })

    console.log(`Client-generated thumbnail saved for video ${videoId}: ${thumbnailRelativePath}`)

    return NextResponse.json({
      message: "Thumbnail generated and saved successfully",
      thumbnailPath: thumbnailRelativePath
    })

  } catch (error) {
    console.error("Error saving client-generated thumbnail:", error)
    return NextResponse.json(
      { error: "Failed to save thumbnail" },
      { status: 500 }
    )
  }
}
