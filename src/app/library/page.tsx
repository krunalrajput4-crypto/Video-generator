"use client";

import { Video, Download, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { useVideos } from "@/hooks/useApi";
import Link from "next/link";

export default function LibraryPage() {
  const { data: videos, isLoading } = useVideos();

  function getStatusBadge(status: string) {
    switch (status) {
      case "ready":
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-success/20 text-success">
            <CheckCircle2 className="w-3 h-3" /> Ready
          </span>
        );
      case "failed":
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-error/20 text-error">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-warning/20 text-warning">
            <Loader2 className="w-3 h-3 animate-spin" /> {status}
          </span>
        );
    }
  }

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Video Library</h1>
          <p className="text-foreground/60">
            All your generated videos in one place
          </p>
        </div>
        <Link
          href="/create"
          className="px-5 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors"
        >
          + Create New
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-foreground/20" />
        </div>
      ) : !videos || videos.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-12 text-center">
          <Video className="w-14 h-14 mx-auto mb-4 text-foreground/15" />
          <h3 className="text-lg font-medium mb-2 text-foreground/50">
            No videos yet
          </h3>
          <p className="text-foreground/30 mb-6">
            Create your first AI video to get started
          </p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors"
          >
            Create Video
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map(
            (video: {
              id: string;
              title: string;
              status: string;
              platform: string;
              aspectRatio: string;
              vibe: string;
              videoPath: string | null;
              createdAt: string;
              script?: { content: string };
              voice?: { name: string };
              avatar?: { name: string };
            }) => (
              <div
                key={video.id}
                className="bg-surface border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors"
              >
                {/* Thumbnail */}
                <div
                  className="w-full bg-surface-light flex items-center justify-center"
                  style={{
                    aspectRatio:
                      video.aspectRatio === "9:16"
                        ? "9/16"
                        : video.aspectRatio === "1:1"
                        ? "1/1"
                        : "16/9",
                    maxHeight: 200,
                  }}
                >
                  {video.status === "ready" && video.videoPath ? (
                    <video
                      src={`/api/files/${video.videoPath.replace("./storage/", "")}`}
                      className="w-full h-full object-cover"
                      muted
                      preload="metadata"
                    />
                  ) : (
                    <Video className="w-10 h-10 text-foreground/15" />
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-medium text-sm truncate mb-2">
                    {video.title}
                  </h3>

                  <div className="flex items-center gap-2 mb-3">
                    {getStatusBadge(video.status)}
                    <span className="text-xs text-foreground/30">
                      {video.aspectRatio}
                    </span>
                    {video.vibe && (
                      <span className="text-xs text-foreground/30 capitalize">
                        {video.vibe.replace("_", " ")}
                      </span>
                    )}
                  </div>

                  {video.script?.content && (
                    <p className="text-xs text-foreground/40 line-clamp-2 mb-3">
                      {video.script.content}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-foreground/30 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(video.createdAt).toLocaleDateString()}
                    </span>

                    {video.status === "ready" && video.videoPath && (
                      <a
                        href={`/api/files/${video.videoPath.replace("./storage/", "")}`}
                        download
                        className="flex items-center gap-1 text-xs text-primary-light hover:underline"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
