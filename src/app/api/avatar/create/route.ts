import { NextRequest, NextResponse } from "next/server";
import { uploadAsset } from "@/lib/heygen";
import { saveFile } from "@/lib/storage";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get("name") as string;
    const image = formData.get("image") as File | null;

    if (!name || !image) {
      return NextResponse.json(
        { error: "Name and photo are required" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await image.arrayBuffer());
    const contentType = image.type || "image/jpeg";

    // Only accept JPEG/PNG (browser file input enforces this)
    if (!contentType.includes("jpeg") && !contentType.includes("jpg") && !contentType.includes("png")) {
      return NextResponse.json(
        { error: "Please upload a JPG or PNG image (not HEIC). On iPhone, go to Settings > Camera > Formats > Most Compatible." },
        { status: 400 }
      );
    }

    const ext = contentType.includes("png") ? "png" : "jpg";
    const localPath = saveFile("uploads", ext, buffer);

    // Upload to HeyGen CDN for a public URL
    const publicUrl = await uploadAsset(buffer, `avatar.${ext}`, contentType);

    const avatar = await prisma.avatar.create({
      data: {
        name,
        heygenAvatarId: publicUrl,
        sourceVideoPath: localPath,
        status: "ready",
      },
    });

    return NextResponse.json(avatar);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Avatar creation failed" },
      { status: 500 }
    );
  }
}
