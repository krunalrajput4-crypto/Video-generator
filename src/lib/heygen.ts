import { env } from "./env";

const BASE_URL = "https://api.heygen.com";

function headers() {
  return {
    "X-Api-Key": env.HEYGEN_API_KEY,
    "Content-Type": "application/json",
  };
}

/**
 * Upload asset to HeyGen — uses upload.heygen.com with raw binary body
 */
export async function uploadAsset(
  buffer: Buffer,
  filename: string,
  contentType: string
): Promise<string> {
  const response = await fetch("https://upload.heygen.com/v1/asset", {
    method: "POST",
    headers: {
      "X-Api-Key": env.HEYGEN_API_KEY,
      "Content-Type": contentType,
    },
    body: buffer,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HeyGen asset upload failed: ${error}`);
  }

  const data = await response.json();
  return data.data?.url || data.url || data.data?.id;
}

/**
 * Create a photo avatar from an uploaded image
 * Step 1: Upload image -> get image_key
 * Step 2: Create photo avatar group
 */
export async function createPhotoAvatar(params: {
  imageBuffer: Buffer;
  avatarName: string;
}): Promise<{ avatarId: string; status: string }> {
  // Upload image first
  const uploadRes = await fetch(`${BASE_URL}/v1/asset`, {
    method: "POST",
    headers: { "X-Api-Key": env.HEYGEN_API_KEY },
    body: (() => {
      const fd = new FormData();
      fd.append(
        "file",
        new Blob([new Uint8Array(params.imageBuffer)], { type: "image/jpeg" }),
        "avatar.jpg"
      );
      return fd;
    })(),
  });

  if (!uploadRes.ok) {
    const error = await uploadRes.text();
    throw new Error(`Image upload failed: ${error}`);
  }

  const uploadData = await uploadRes.json();
  const imageKey = uploadData.data?.image_key || uploadData.data?.asset_id;

  if (!imageKey) {
    throw new Error("Failed to get image key from upload");
  }

  // Create photo avatar group
  const response = await fetch(
    `${BASE_URL}/v2/photo_avatar/avatar_group/create`,
    {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        name: params.avatarName,
        image_key: imageKey,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Photo avatar creation failed: ${error}`);
  }

  const data = await response.json();
  return {
    avatarId: data.data?.id || data.data?.avatar_id || "",
    status: data.data?.status || "processing",
  };
}

export async function generateVideo(params: {
  avatarId: string;
  audioUrl: string;
  title?: string;
  background?: string;
  aspectRatio?: string;
}): Promise<{ videoId: string }> {
  const dimension = getDimension(params.aspectRatio || "16:9");

  const response = await fetch(`${BASE_URL}/v2/video/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      video_inputs: [
        {
          character: {
            type: "avatar",
            avatar_id: params.avatarId,
            avatar_style: "normal",
          },
          voice: {
            type: "audio",
            audio_url: params.audioUrl,
          },
          background: params.background
            ? { type: "color", value: params.background }
            : { type: "color", value: "#f0f0f0" },
        },
      ],
      dimension,
      title: params.title || "AI Video",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HeyGen video generation failed: ${error}`);
  }

  const data = await response.json();
  return { videoId: data.data?.video_id || data.video_id };
}

export async function getVideoStatus(
  videoId: string
): Promise<{ status: string; videoUrl?: string; error?: string }> {
  const response = await fetch(
    `${BASE_URL}/v1/video_status.get?video_id=${videoId}`,
    { headers: headers() }
  );

  if (!response.ok) {
    throw new Error("Failed to get video status");
  }

  const data = await response.json();
  const info = data.data || data;
  return {
    status: info.status,
    videoUrl: info.video_url,
    error: info.error,
  };
}

export async function listAvatars(): Promise<
  { avatar_id: string; avatar_name: string; preview_image_url?: string }[]
> {
  const response = await fetch(`${BASE_URL}/v2/avatars`, {
    headers: headers(),
  });

  if (!response.ok) {
    throw new Error("Failed to list avatars");
  }

  const data = await response.json();
  return data.data?.avatars || [];
}

export async function downloadVideo(videoUrl: string): Promise<Buffer> {
  const response = await fetch(videoUrl);
  if (!response.ok) throw new Error("Failed to download video");
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function getDimension(aspectRatio: string) {
  switch (aspectRatio) {
    case "9:16":
      return { width: 1080, height: 1920 };
    case "1:1":
      return { width: 1080, height: 1080 };
    default:
      return { width: 1920, height: 1080 };
  }
}
