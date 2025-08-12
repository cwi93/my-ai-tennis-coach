import type { Session } from "next-auth"
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { writeFile, mkdir, unlink } from "fs/promises"
import { join } from "path"
import { v4 as uuidv4 } from "uuid"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
  const session = await getServerSession(authOptions) as Session | null

  if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    // Get current user to check for existing profile image
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, image: true },
    })

    if (!currentUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    const formData = await request.formData()
    const file = formData.get("image") as File

    if (!file) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "File must be an image" },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be less than 5MB" },
        { status: 400 }
      )
    }

    // Generate unique filename
    const fileExtension = file.name.split(".").pop() || "jpg"
    const fileName = `${uuidv4()}.${fileExtension}`
    
    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), "public", "uploads", "profiles")
    try {
      await mkdir(uploadsDir, { recursive: true })
    } catch {
      // Directory already exists, ignore error
    }

    // Delete old profile image if it exists
    if (currentUser.image) {
      try {
        // Extract filename from the URL (e.g., "/uploads/profiles/filename.jpg" -> "filename.jpg")
        const oldImagePath = currentUser.image
        console.log('Current user image path:', oldImagePath)
        if (oldImagePath.startsWith('/uploads/profiles/')) {
          const oldFileName = oldImagePath.replace('/uploads/profiles/', '')
          console.log('Extracted old filename:', oldFileName)
          // Security check: ensure the filename doesn't contain directory traversal
          if (!oldFileName.includes('..') && !oldFileName.includes('/')) {
            const oldFilePath = join(uploadsDir, oldFileName)
            console.log('Attempting to delete old profile image:', oldFilePath)
            await unlink(oldFilePath)
            console.log('Old profile image deleted successfully:', oldFilePath)
          } else {
            console.log('Skipped deletion due to invalid filename:', oldFileName)
          }
        } else {
          console.log('Old image path does not start with /uploads/profiles/, skipping deletion')
        }
      } catch (deleteError) {
        console.error('Error deleting old profile image:', deleteError)
        // Continue with upload even if old image deletion fails
      }
    } else {
      console.log('No existing profile image to delete')
    }

    // Save file
    const filePath = join(uploadsDir, fileName)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    
    await writeFile(filePath, buffer)

    // Return the public URL
    const imageUrl = `/uploads/profiles/${fileName}`

    // Update user's profile with new image URL
    await prisma.user.update({
      where: { email: session.user.email },
      data: { image: imageUrl },
    })

    console.log('New profile image uploaded:', fileName)
    
    return NextResponse.json({ imageUrl })
  } catch (error) {
    console.error("Error uploading image:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
