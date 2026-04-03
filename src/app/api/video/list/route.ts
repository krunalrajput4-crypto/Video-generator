import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const videos = await prisma.video.findMany({
      include: { script: true, voice: true, avatar: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(videos);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list videos" },
      { status: 500 }
    );
  }
}
