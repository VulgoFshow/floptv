import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Extract YouTube video ID from various URL formats */
export function extractYoutubeId(url: string): string | null {
  if (!url) return null
  // Already an ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim()

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
    /list=([a-zA-Z0-9_-]+)/, // playlist
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

/** Calculate current playback position in TV mode (server-authoritative) */
export function calculateSyncPosition(
  streamStartedAt: string | null,
  playlist: { duration_seconds: number | null }[],
  currentIndex: number,
  autoRepeat: boolean
): { videoIndex: number; seekTo: number; isEnded: boolean } {
  if (!streamStartedAt || playlist.length === 0) {
    return { videoIndex: 0, seekTo: 0, isEnded: false }
  }

  const started = new Date(streamStartedAt).getTime()
  const now = Date.now()
  let elapsed = (now - started) / 1000 // seconds

  if (elapsed < 0) elapsed = 0

  const durations = playlist.map((p) => p.duration_seconds || 0)
  const totalDuration = durations.reduce((a, b) => a + b, 0)

  if (totalDuration === 0) {
    return { videoIndex: currentIndex, seekTo: 0, isEnded: false }
  }

  if (autoRepeat) {
    elapsed = elapsed % totalDuration
  } else if (elapsed >= totalDuration) {
    return { videoIndex: playlist.length - 1, seekTo: durations[playlist.length - 1] || 0, isEnded: true }
  }

  let accumulated = 0
  for (let i = 0; i < durations.length; i++) {
    const dur = durations[i]
    if (elapsed < accumulated + dur) {
      return {
        videoIndex: i,
        seekTo: elapsed - accumulated,
        isEnded: false,
      }
    }
    accumulated += dur
  }

  // fallback
  return { videoIndex: playlist.length - 1, seekTo: 0, isEnded: true }
}
