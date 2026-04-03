import { NextRequest, NextResponse } from "next/server";
import { generateScript } from "@/lib/llm";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { topic, vibe, audience, duration, additionalInstructions } = body;

    if (!topic) {
      return NextResponse.json(
        { error: "Topic is required" },
        { status: 400 }
      );
    }

    const result = await generateScript({
      topic,
      vibe: vibe || "motivational",
      audience: audience || "general",
      duration: duration || "60s",
      additionalInstructions,
    });

    const script = await prisma.script.create({
      data: {
        title: result.title,
        content: result.script,
        topic,
        vibe: vibe || "motivational",
        targetAudience: audience || "general",
        duration: duration || "60s",
        generatedByAI: true,
      },
    });

    return NextResponse.json(script);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Script generation failed" },
      { status: 500 }
    );
  }
}
