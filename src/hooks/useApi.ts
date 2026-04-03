import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useVoices() {
  return useSWR("/api/voice/list", fetcher);
}

export function useAvatars() {
  return useSWR("/api/avatar/list", fetcher);
}

export function useVideos() {
  return useSWR("/api/video/list", fetcher);
}

export function useVideoStatus(videoId: string | null, shouldPoll: boolean) {
  return useSWR(
    videoId && shouldPoll ? `/api/video/status?videoId=${videoId}` : null,
    fetcher,
    { refreshInterval: shouldPoll ? 10000 : 0 }
  );
}
