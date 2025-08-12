import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        createdAt: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found", found: false },
        { status: 404 }
      )
    }

    // Check password
    const isValidPassword = user.password ? await bcrypt.compare(password, user.password) : false

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt
      },
      passwordValid: isValidPassword,
      hasPassword: !!user.password
    })

  } catch (error) {
    console.error("User verification error:", error)
    return NextResponse.json(
      { error: "Failed to verify user" },
      { status: 500 }
    )
  }
}
