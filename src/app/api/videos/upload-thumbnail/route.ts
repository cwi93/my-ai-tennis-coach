import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { v4 as uuidv4 } from "uuid"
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

    const formData = await request.formData()
    const thumbnailFile = formData.get("thumbnail") as File
    const videoId = formData.get("videoId") as string

    if (!thumbnailFile) {
      return NextResponse.json(
        { error: "No thumbnail file provided" },
        { status: 400 }
      )
    }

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

    // Validate file type
    if (!thumbnailFile.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File must be an image" },
        { status: 400 }
      )
    }

    // Create upload directory and thumbnails subdirectory if they don't exist
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    const thumbnailDir = join(uploadDir, "thumbnails")
    await mkdir(thumbnailDir, { recursive: true })

    // Generate unique filename for thumbnail
    const thumbnailFilename = `${uuidv4()}-thumbnail.jpg`
    const thumbnailPath = join(thumbnailDir, thumbnailFilename)
    const thumbnailRelativePath = `thumbnails/${thumbnailFilename}`

    // Save thumbnail to disk
    const bytes = await thumbnailFile.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(thumbnailPath, buffer)

    // Update video record with thumbnail path
    await prisma.video.update({
      where: { id: videoId },
      data: { thumbnail: thumbnailRelativePath }
    })

    return NextResponse.json({
      message: "Thumbnail uploaded successfully",
      thumbnailPath: thumbnailRelativePath
    })

  } catch (error) {
    console.error("Thumbnail upload error:", error)
    return NextResponse.json(
      { error: "Failed to upload thumbnail" },
      { status: 500 }
    )
  }
}
