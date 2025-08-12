import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params
    
    // Validate filename to prevent directory traversal
    if (!filename || filename.includes("..") || filename.includes("/")) {
      return new NextResponse("Invalid filename", { status: 400 })
    }
    
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    
    // Try both locations for backward compatibility
    let thumbnailPath = path.join(uploadDir, "thumbnails", filename)
    
    // If not found in thumbnails subfolder, try root upload directory
    if (!fs.existsSync(thumbnailPath)) {
      thumbnailPath = path.join(uploadDir, filename)
    }

    // Check if file exists
    if (!fs.existsSync(thumbnailPath)) {
      return new NextResponse("Thumbnail not found", { status: 404 })
    }

    // Read file
    const fileBuffer = fs.readFileSync(thumbnailPath)

    // Determine content type based on file extension
    const ext = path.extname(filename).toLowerCase()
    let contentType = "image/jpeg"
    if (ext === ".png") contentType = "image/png"
    else if (ext === ".webp") contentType = "image/webp"

    // Return image with proper headers
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Error serving thumbnail:", error)
    return new NextResponse("Internal server error", { status: 500 })
  }
}
