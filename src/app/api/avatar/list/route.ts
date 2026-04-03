import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const avatars = await prisma.avatar.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(avatars);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list avatars" },
      { status: 500 }
    );
  }
}
