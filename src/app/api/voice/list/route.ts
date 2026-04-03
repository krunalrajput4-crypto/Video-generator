import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const voices = await prisma.voice.findMany({
      where: { status: "active" },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(voices);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list voices" },
      { status: 500 }
    );
  }
}
