"use client";

import { useState, useRef } from "react";
import { User, Loader2, CheckCircle2, AlertCircle, Image, Camera } from "lucide-react";
import { useAvatars } from "@/hooks/useApi";

export default function AvatarPage() {
  const { data: avatars, mutate } = useAvatars();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  }

  async function handleCreate() {
    if (!name || !file) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("image", file);

      const res = await fetch("/api/avatar/create", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setFile(null);
      setName("");
      setPreview(null);
      mutate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Avatar creation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-2">Avatar Setup</h1>
      <p className="text-foreground/60 mb-8">
        Upload a clear photo of yourself. This will be used to create your
        talking avatar in videos.
      </p>

      {/* Tips */}
      <div className="bg-accent/5 border border-accent/20 rounded-xl p-4 mb-8">
        <h3 className="font-medium text-accent mb-2 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          Tips for best results
        </h3>
        <ul className="text-sm text-foreground/60 space-y-1 ml-6 list-disc">
          <li>Use a clear, well-lit photo of your face</li>
          <li>Look directly at the camera</li>
          <li>Keep a neutral or slight smile expression</li>
          <li>Use a plain background</li>
          <li>Photo should be at least 512x512 pixels</li>
        </ul>
      </div>

      {/* Upload Section */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Upload Your Photo</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-foreground/70">
            Avatar Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Krunal - Professional"
            className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 text-foreground/70">
            Your Photo
          </label>
          {preview ? (
            <div className="relative rounded-xl overflow-hidden bg-black max-w-sm">
              <img
                src={preview}
                alt="Preview"
                className="w-full max-h-72 object-contain"
              />
              <button
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                }}
                className="absolute top-2 right-2 px-3 py-1 bg-black/60 text-white text-sm rounded-lg hover:bg-black/80"
              >
                Change
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-border rounded-xl p-10 text-center cursor-pointer hover:border-primary/50 transition-colors"
            >
              <Camera className="w-10 h-10 mx-auto mb-3 text-foreground/30" />
              <p className="text-sm text-foreground/50">
                Click to upload a photo (JPG, PNG)
              </p>
              <p className="text-xs text-foreground/30 mt-1">
                Clear face photo, good lighting
              </p>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            className="hidden"
            onChange={handleFileSelect}
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={loading || !name || !file}
          className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Uploading Avatar...
            </>
          ) : (
            <>
              <User className="w-5 h-5" />
              Create Avatar
            </>
          )}
        </button>
      </div>

      {/* Saved Avatars */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          Your Avatars ({avatars?.length || 0})
        </h2>

        {!avatars || avatars.length === 0 ? (
          <div className="bg-surface border border-border rounded-xl p-8 text-center">
            <User className="w-10 h-10 mx-auto mb-3 text-foreground/20" />
            <p className="text-foreground/40">
              No avatars created yet. Upload a photo above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {avatars.map(
              (avatar: {
                id: string;
                name: string;
                heygenAvatarId: string;
                status: string;
              }) => (
                <div
                  key={avatar.id}
                  className="flex items-center gap-4 bg-surface border border-border rounded-xl p-4"
                >
                  {avatar.heygenAvatarId?.startsWith("http") ? (
                    <img
                      src={avatar.heygenAvatarId}
                      alt={avatar.name}
                      className="w-14 h-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-accent/20 flex items-center justify-center">
                      <User className="w-7 h-7 text-accent" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-medium">{avatar.name}</h3>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        avatar.status === "ready"
                          ? "bg-success/20 text-success"
                          : "bg-warning/20 text-warning"
                      }`}
                    >
                      {avatar.status}
                    </span>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-success" />
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
