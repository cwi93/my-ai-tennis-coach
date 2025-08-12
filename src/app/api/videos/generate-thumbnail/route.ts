import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PrismaClient } from "@prisma/client"
import type { Session } from "next-auth"
import fs from "fs"
import path from "path"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    console.log('Thumbnail generation request received')
    const session = await getServerSession(authOptions) as Session | null
    if (!session?.user?.email) {
      console.log('Unauthorized: No session found')
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log('User authenticated:', session.user.email)
    const { videoId, thumbnailData } = await request.json()
    console.log('Video ID:', videoId, 'Thumbnail data length:', thumbnailData ? thumbnailData.length : 'none')

    if (!videoId) {
      console.log('No video ID provided')
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 })
    }

    // Find the video
    const video = await prisma.video.findFirst({
      where: {
        id: videoId,
        user: {
          email: session.user.email
        }
      }
    }) // Type assertion removed, proper typing now used

    if (!video) {
      console.log('Video not found for ID:', videoId)
      return NextResponse.json({ error: "Video not found" }, { status: 404 })
    }

    console.log('Video found, current thumbnail:', video.thumbnail)

    // Check if thumbnail already exists
    if (video.thumbnail) {
      console.log('Thumbnail already exists')
      return NextResponse.json({ 
        success: true, 
        thumbnail: video.thumbnail,
        message: "Thumbnail already exists"
      })
    }

        // If thumbnailData is provided (base64 image), save it
    if (thumbnailData) {
      const uploadsDir = process.env.UPLOAD_DIR || "./uploads"

      const thumbnailFilename = `${video.id}-thumbnail.jpg`
      const thumbnailPath = path.join(uploadsDir, thumbnailFilename)

      // Remove data:image/jpeg;base64, prefix
      const base64Data = thumbnailData.replace(/^data:image\/[a-z]+;base64,/, "")
      const imageBuffer = Buffer.from(base64Data, 'base64')

      // Save the thumbnail
      fs.writeFileSync(thumbnailPath, imageBuffer)

      // Update video record with thumbnail path (just filename, consistent with upload)
      const updatedVideo = await prisma.video.update({
        where: { id: videoId },
        data: { thumbnail: thumbnailFilename }
      })

      console.log('Thumbnail saved successfully:', thumbnailFilename)

      return NextResponse.json({ 
        success: true, 
        thumbnail: updatedVideo.thumbnail,
        message: "Thumbnail generated successfully"
      })
    }

    // If no thumbnail data provided, return error
    return NextResponse.json({ 
      error: "No thumbnail data provided. Please generate thumbnail on client side." 
    }, { status: 400 })

  } catch (error) {
    console.error("Error generating thumbnail:", error)
    return NextResponse.json(
      { error: "Failed to generate thumbnail" },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
