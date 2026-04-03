import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { convertAspectRatio } from "@/lib/ffmpeg";
import { getPublicUrl, fileExists } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { videoId, platforms } = body;

    const video = await prisma.video.findUnique({ where: { id: videoId } });
    if (!video || !video.videoPath) {
      return NextResponse.json(
        { error: "Video not found or not ready" },
        { status: 404 }
      );
    }

    if (!fileExists(video.videoPath)) {
      return NextResponse.json(
        { error: "Video file not found on disk" },
        { status: 404 }
      );
    }

    const platformFormats: Record<string, "9:16" | "16:9" | "1:1"> = {
      instagram: "9:16",
      youtube: "16:9",
      facebook: "1:1",
    };

    const exports: Record<string, string> = {};

    for (const platform of platforms || ["youtube"]) {
      const ratio = platformFormats[platform] || "16:9";
      const exportedPath = await convertAspectRatio(video.videoPath, ratio);
      exports[platform] = getPublicUrl(exportedPath);
    }

    return NextResponse.json({ exports });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Export failed" },
      { status: 500 }
    );
  }
}
