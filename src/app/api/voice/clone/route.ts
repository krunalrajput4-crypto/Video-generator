import { NextRequest, NextResponse } from "next/server";
import { cloneVoice } from "@/lib/elevenlabs";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get("name") as string;
    const description = formData.get("description") as string | null;
    const files = formData.getAll("files") as File[];

    if (!name || files.length === 0) {
      return NextResponse.json(
        { error: "Name and at least one audio file are required" },
        { status: 400 }
      );
    }

    const audioFiles = await Promise.all(
      files.map(async (file) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        filename: file.name,
      }))
    );

    const { voiceId } = await cloneVoice({
      name,
      description: description || undefined,
      audioFiles,
    });

    const voice = await prisma.voice.create({
      data: {
        name,
        elevenLabsVoiceId: voiceId,
        sampleCount: files.length,
        status: "active",
      },
    });

    return NextResponse.json(voice);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Clone failed" },
      { status: 500 }
    );
  }
}
