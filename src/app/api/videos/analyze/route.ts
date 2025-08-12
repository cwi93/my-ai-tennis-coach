import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { analyzeVideo } from "@/lib/videoAnalysis"
import type { Session } from "next-auth"

export async function POST(request: NextRequest) {
  try {
  const session = await getServerSession(authOptions) as Session | null

  if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { videoId } = await request.json()

    if (!videoId) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 })
    }

    const analysis = await analyzeVideo(videoId, session.user.id as string)

    return NextResponse.json(analysis)
  } catch (error: unknown) {
    if (typeof error === "object" && error && "message" in error) {
      const message = (error as { message: string }).message;
      console.error("Analysis error:", message);

      if (message === "Video not found") {
        return NextResponse.json({ error: "Video not found" }, { status: 404 });
      }
      if (message === "Video has already been analyzed") {
        return NextResponse.json({ error: "Video has already been analyzed" }, { status: 400 });
      }
    } else {
      console.error("Analysis error:", error);
    }

    return NextResponse.json(
      { error: "Failed to analyze video" },
      { status: 500 }
    );
  }
}
