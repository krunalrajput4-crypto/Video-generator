import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { startVideoGeneration } from "@/lib/video-pipeline";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      scriptId,
      scriptContent,
      avatarId,
      voiceId,
      platform,
      aspectRatio,
      background,
      timeOfDay,
      vibe,
    } = body;

    if (!avatarId) {
      return NextResponse.json(
        { error: "avatarId is required" },
        { status: 400 }
      );
    }

    // Get or create script
    let finalScriptId = scriptId;
    let finalScriptContent = scriptContent;

    if (scriptId) {
      const script = await prisma.script.findUnique({ where: { id: scriptId } });
      if (script) finalScriptContent = script.content;
    } else if (scriptContent) {
      const script = await prisma.script.create({
        data: {
          title: title || "Custom Script",
          content: scriptContent,
          vibe,
          generatedByAI: false,
        },
      });
      finalScriptId = script.id;
    } else {
      return NextResponse.json(
        { error: "Either scriptId or scriptContent is required" },
        { status: 400 }
      );
    }

    // Get the cloned voice
    let voice;
    if (voiceId) {
      voice = await prisma.voice.findUnique({ where: { id: voiceId } });
    }
    if (!voice) {
      voice = await prisma.voice.findFirst({
        where: { status: "active" },
        orderBy: { createdAt: "desc" },
      });
    }
    if (!voice) {
      return NextResponse.json(
        { error: "No cloned voice found. Clone your voice first at /voice." },
        { status: 400 }
      );
    }

    // Get avatar — now stores a public image URL
    const avatar = await prisma.avatar.findUnique({ where: { id: avatarId } });
    if (!avatar) {
      return NextResponse.json(
        { error: "Avatar not found" },
        { status: 404 }
      );
    }

    const video = await prisma.video.create({
      data: {
        title: title || "AI Video",
        scriptId: finalScriptId,
        voiceId: voice.id,
        avatarId,
        platform: platform || "all",
        aspectRatio: aspectRatio || "16:9",
        background,
        timeOfDay,
        vibe,
        status: "pending",
      },
    });

    // Start generation — SadTalker needs the avatar's image URL
    // heygenAvatarId now stores either a HeyGen avatar ID or a public image URL
    startVideoGeneration({
      videoId: video.id,
      scriptContent: finalScriptContent,
      voiceElevenLabsId: voice.elevenLabsVoiceId,
      avatarImageUrl: avatar.heygenAvatarId, // This stores the image URL for SadTalker
      vibe: vibe || "motivational",
      background,
      aspectRatio,
    }).catch(console.error);

    return NextResponse.json(video);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Video generation failed" },
      { status: 500 }
    );
  }
}
