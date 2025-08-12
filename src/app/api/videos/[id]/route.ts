import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"
import { unlink } from "fs/promises"
import { join } from "path"

export async function PUT(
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
    const { title, description, tags, uploadedAt, isPrivate } = await request.json()

    if (!title || !uploadedAt) {
      return NextResponse.json(
        { error: "Title and date are required" },
        { status: 400 }
      )
    }

    if (!tags || tags.length === 0) {
      return NextResponse.json(
        { error: "At least one technique tag is required" },
        { status: 400 }
      )
    }

    // Verify the video belongs to the user
    const existingVideo = await prisma.video.findFirst({
      where: {
        id: videoId,
        userId: session.user.id,
      },
    })

    if (!existingVideo) {
      return NextResponse.json(
        { error: "Video not found or unauthorized" },
        { status: 404 }
      )
    }

    // Update the video
    const updateData: {
      title: string
      description?: string | null
      tags?: string
      uploadedAt: Date
      isPrivate?: boolean
    } = {
      title: title.trim(),
      uploadedAt: new Date(uploadedAt),
    }

    if (description !== undefined) {
      updateData.description = description?.trim() || null
    }
    
    if (tags) {
      updateData.tags = JSON.stringify(tags)
    }
    
    if (typeof isPrivate === 'boolean') {
      updateData.isPrivate = isPrivate
    }

    const updatedVideo = await prisma.video.update({
      where: { id: videoId },
      data: updateData,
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
      }
    })

    // Parse JSON strings in analysis and tags if they exist
    const videoWithParsedAnalysis = {
      ...updatedVideo,
      tags: updatedVideo.tags ? JSON.parse(updatedVideo.tags) : [],
      analysis: updatedVideo.analysis ? {
        ...updatedVideo.analysis,
        strengths: JSON.parse(updatedVideo.analysis.strengths),
        weaknesses: JSON.parse(updatedVideo.analysis.weaknesses),
        improvements: JSON.parse(updatedVideo.analysis.improvements),
      } : null
    }

    return NextResponse.json({
      message: "Video updated successfully",
      video: videoWithParsedAnalysis
    })
  } catch (error) {
    console.error("Error updating video:", error)
    return NextResponse.json(
      { error: "Failed to update video" },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    // Verify the video belongs to the user
    const existingVideo = await prisma.video.findFirst({
      where: {
        id: videoId,
        userId: session.user.id,
      },
    })

    if (!existingVideo) {
      return NextResponse.json(
        { error: "Video not found or unauthorized" },
        { status: 404 }
      )
    }

    // Delete physical files from filesystem
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    const deletedFiles = []
    
    try {
      // Delete video file
      if (existingVideo.filepath) {
        // Security check: ensure the file path doesn't contain directory traversal
        if (existingVideo.filepath.includes('..') || existingVideo.filepath.includes('/')) {
          console.error('Invalid file path detected:', existingVideo.filepath)
        } else {
          const videoPath = join(uploadDir, existingVideo.filepath)
          await unlink(videoPath)
          deletedFiles.push(`video: ${existingVideo.filepath}`)
          console.log('Video file deleted:', videoPath)
        }
      }
      
      // Delete thumbnail file if it exists
      if (existingVideo.thumbnail) {
        // Security check: ensure the thumbnail path doesn't contain directory traversal
        if (existingVideo.thumbnail.includes('..') || existingVideo.thumbnail.includes('/')) {
          console.error('Invalid thumbnail path detected:', existingVideo.thumbnail)
        } else {
          const thumbnailPath = join(uploadDir, existingVideo.thumbnail)
          await unlink(thumbnailPath)
          deletedFiles.push(`thumbnail: ${existingVideo.thumbnail}`)
          console.log('Thumbnail file deleted:', thumbnailPath)
        }
      }
    } catch (fileError) {
      console.error('Error deleting files:', fileError)
      // Continue with database deletion even if file deletion fails
      // This ensures orphaned database records don't accumulate
    }

    // Delete the video from database (analysis will be deleted due to cascade)
    await prisma.video.delete({
      where: { id: videoId },
    })

    console.log(`Video ${videoId} deleted successfully. Files removed: ${deletedFiles.length > 0 ? deletedFiles.join(', ') : 'none'}`)

    return NextResponse.json({
      message: "Video and associated files deleted successfully",
      deletedFiles: deletedFiles.length
    })
  } catch (error) {
    console.error("Error deleting video:", error)
    return NextResponse.json(
      { error: "Failed to delete video" },
      { status: 500 }
    )
  }
}
