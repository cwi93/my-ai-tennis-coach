import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Session } from "next-auth"
import fs from "fs"
import path from "path"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await params
    
    // Find the video and check permissions
    const video = await prisma.video.findUnique({
      where: { id: id },
      include: {
        user: {
          select: {
            id: true,
            email: true
          }
        }
      }
    })

    if (!video) {
      return new NextResponse("Video not found", { status: 404 })
    }

    // Check if user can access this video
    const isOwner = video.user.id === session.user.id
    const isPublicVideo = !video.isPrivate

    if (isOwner) {
      // Owner can always view their videos
    } else if (isPublicVideo) {
      // Check if user is friends with video owner for public videos
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            {
              senderId: session.user.id,
              receiverId: video.user.id,
              status: "ACCEPTED"
            },
            {
              senderId: video.user.id,
              receiverId: session.user.id,
              status: "ACCEPTED"
            }
          ]
        }
      })

      if (!friendship) {
        return new NextResponse("Unauthorized - Not friends with video owner", { status: 403 })
      }
    } else {
      // Private video and not owner
      return new NextResponse("Unauthorized - Private video", { status: 403 })
    }

    const videoPath = path.join(process.cwd(), "uploads", video.filepath)

    // Check if file exists
    if (!fs.existsSync(videoPath)) {
      return new NextResponse("Video file not found", { status: 404 })
    }

    // Get file stats
    const stat = fs.statSync(videoPath)
    const fileSize = stat.size
    const range = request.headers.get('range')

    // Handle range requests for video streaming
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-")
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunksize = (end - start) + 1
      const stream = fs.createReadStream(videoPath, { start, end })

      // Convert Node.js ReadStream to Web ReadableStream for Next.js compatibility
      const webStream = new ReadableStream({
        start(controller) {
          stream.on('data', (chunk: string | Buffer) => {
            const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
            controller.enqueue(new Uint8Array(buffer))
          })
          stream.on('end', () => {
            controller.close()
          })
          stream.on('error', (error) => {
            controller.error(error)
          })
        },
        cancel() {
          stream.destroy()
        }
      })

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize.toString(),
          'Content-Type': video.mimetype,
        },
      })
    } else {
      // Return full file
      const fileBuffer = fs.readFileSync(videoPath)
      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': video.mimetype,
          'Content-Length': fileSize.toString(),
        },
      })
    }
  } catch (error) {
    console.error("Error serving video:", error)
    return new NextResponse("Internal server error", { status: 500 })
  }
}
