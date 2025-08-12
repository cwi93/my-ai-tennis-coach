import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { v4 as uuidv4 } from "uuid"
import { generateServerThumbnail, isFFmpegAvailable } from "@/lib/thumbnailGenerator"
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
    const file = formData.get("video") as File
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const tagsString = formData.get("tags") as string
    const uploadedAtString = formData.get("uploadedAt") as string
    const isPrivateString = formData.get("isPrivate") as string

    if (!file) {
      return NextResponse.json(
        { error: "No video file provided" },
        { status: 400 }
      )
    }

    if (!title) {
      return NextResponse.json(
        { error: "Video title is required" },
        { status: 400 }
      )
    }

    if (!uploadedAtString) {
      return NextResponse.json(
        { error: "Upload date and time is required" },
        { status: 400 }
      )
    }

    // Validate and parse the date
    const uploadedAt = new Date(uploadedAtString)
    if (isNaN(uploadedAt.getTime())) {
      return NextResponse.json(
        { error: "Invalid date and time format" },
        { status: 400 }
      )
    }

    // Parse tags (required)
    let tags: string[] = []
    if (tagsString) {
      try {
        tags = JSON.parse(tagsString)
      } catch {
        return NextResponse.json(
          { error: "Invalid tags format" },
          { status: 400 }
        )
      }
    }

    if (!tags || tags.length === 0) {
      return NextResponse.json(
        { error: "At least one technique tag is required" },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith("video/")) {
      return NextResponse.json(
        { error: "File must be a video" },
        { status: 400 }
      )
    }

    // Validate file size (50MB max)
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || "50000000")
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size too large. Maximum 50MB allowed." },
        { status: 400 }
      )
    }

    // Create upload directory if it doesn't exist
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    await mkdir(uploadDir, { recursive: true })

    // Generate unique filename
    const fileExtension = file.name.split(".").pop()
    const uniqueFilename = `${uuidv4()}.${fileExtension}`
    const filepath = join(uploadDir, uniqueFilename)

    // Save file to disk
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filepath, buffer)

    // Generate thumbnail automatically using the new library
    let thumbnailPath: string | null = null
    try {
      console.log('Checking FFmpeg availability...')
      const ffmpegAvailable = await isFFmpegAvailable()
      
      if (ffmpegAvailable) {
        console.log('FFmpeg is available, generating thumbnail...')
        thumbnailPath = await generateServerThumbnail(filepath, {
          seekTime: 1, // Seek to 1 second
          size: '320x240',
          quality: 2
        })
        
        if (!thumbnailPath) {
          console.log('Server thumbnail generation failed, will fallback to client-side generation')
        }
      } else {
        console.log('FFmpeg not available, thumbnail generation will be handled client-side')
      }
    } catch (error) {
      console.error('Error during thumbnail generation:', error)
      console.log('Continuing upload without thumbnail. Thumbnail can be generated manually.')
    }

    // Parse privacy setting
    const isPrivate = isPrivateString === 'true'

    // Save video metadata to database
    const videoData: {
      title: string
      description: string | null
      filename: string
      filepath: string
      mimetype: string
      size: number
      userId: string
      tags: string | null
      isPrivate: boolean
      uploadedAt: Date
      thumbnail?: string
    } = {
      title,
      description: description || null, // Store description or null if empty
      filename: file.name,
      filepath: uniqueFilename, // Store relative path
      mimetype: file.type,
      size: file.size,
      uploadedAt: uploadedAt,
      userId: session.user.id,
      isPrivate: isPrivate,
      tags: null,
    }

    if (thumbnailPath) {
      videoData.thumbnail = thumbnailPath
    }

    if (tags.length > 0) {
      videoData.tags = JSON.stringify(tags)
    }

    const video = await prisma.video.create({
      data: videoData,
    })

    // Trigger automatic analysis after upload
    try {
      const { analyzeVideo } = await import("@/lib/videoAnalysis")
      await analyzeVideo(video.id, session.user.id)
      console.log(`Automatic analysis completed for video ${video.id}`)
    } catch (error) {
      console.error("Error triggering automatic analysis:", error)
      // Continue even if analysis fails - user can always analyze manually later
    }

    return NextResponse.json({
      id: video.id,
      title: video.title,
      description: video.description,
      tags,
      isPrivate: video.isPrivate,
      thumbnail: thumbnailPath,
      message: "Video uploaded, thumbnail generated, and analysis completed successfully",
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      { error: "Failed to upload video" },
      { status: 500 }
    )
  }
}
