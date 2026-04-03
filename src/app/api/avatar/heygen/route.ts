import { NextResponse } from "next/server";
import { listAvatars } from "@/lib/heygen";

export async function GET() {
  try {
    const avatars = await listAvatars();
    return NextResponse.json(avatars);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed" },
      { status: 500 }
    );
  }
}
