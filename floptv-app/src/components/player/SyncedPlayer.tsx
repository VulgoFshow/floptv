'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useStreamSync } from '@/hooks/useStreamSync'
import { extractYoutubeId } from '@/lib/utils'

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady: () => void
  }
}

type Props = {
  className?: string
}

export function SyncedPlayer({ className }: Props) {
  const { config, playlist, videoIndex, seekTo, isEnded, isLoading } = useStreamSync()
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<any>(null)
  const [ready, setReady] = useState(false)
  const [apiLoaded, setApiLoaded] = useState(false)
  const lastSeekRef = useRef<number>(-1)
  const lastVideoIdRef = useRef<string | null>(null)

  // Load YouTube IFrame API
  useEffect(() => {
    if (window.YT && window.YT.Player) {
      setApiLoaded(true)
      return
    }

    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    const firstScript = document.getElementsByTagName('script')[0]
    firstScript.parentNode?.insertBefore(tag, firstScript)

    window.onYouTubeIframeAPIReady = () => setApiLoaded(true)
  }, [])

  const getCurrentVideoId = useCallback(() => {
    if (!config) return null

    // Priority: single youtube_id from config, then playlist
    if (config.youtube_id) return config.youtube_id
    if (config.youtube_url) {
      const id = extractYoutubeId(config.youtube_url)
      if (id) return id
    }

    if (playlist.length > 0 && playlist[videoIndex]) {
      return playlist[videoIndex].youtube_id
    }

    return null
  }, [config, playlist, videoIndex])

  // Create / recreate player when video changes
  useEffect(() => {
    if (!apiLoaded || !containerRef.current || !config?.is_live) return

    const videoId = getCurrentVideoId()
    if (!videoId) return

    // Same video — just seek if needed
    if (playerRef.current && lastVideoIdRef.current === videoId) {
      if (config.tv_mode && Math.abs(seekTo - lastSeekRef.current) > 2) {
        try {
          playerRef.current.seekTo(seekTo, true)
          lastSeekRef.current = seekTo
        } catch {}
      }
      return
    }

    // Destroy previous
    if (playerRef.current) {
      try {
        playerRef.current.destroy()
      } catch {}
      playerRef.current = null
    }

    lastVideoIdRef.current = videoId

    playerRef.current = new window.YT.Player(containerRef.current, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: config.tv_mode ? 0 : 1, // hide controls in TV mode
        modestbranding: 1,
        rel: 0,
        showinfo: 0,
        fs: 1,
        playsinline: 1,
        enablejsapi: 1,
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
      events: {
        onReady: (event: any) => {
          setReady(true)
          if (config.tv_mode && seekTo > 1) {
            event.target.seekTo(seekTo, true)
            lastSeekRef.current = seekTo
          }
          event.target.playVideo()
        },
        onStateChange: (event: any) => {
          // If ended and auto_repeat + tv_mode, the recompute will handle next video
          if (event.data === window.YT.PlayerState.ENDED && config.auto_repeat) {
            // let the sync tick handle it
          }
        },
        onError: (event: any) => {
          console.error('YouTube player error', event.data)
        },
      },
    })
  }, [apiLoaded, config, getCurrentVideoId, seekTo, videoIndex])

  // Continuous soft-sync while playing (correct drift)
  useEffect(() => {
    if (!config?.tv_mode || !ready || !playerRef.current) return

    const interval = setInterval(() => {
      try {
        const current = playerRef.current.getCurrentTime?.() ?? 0
        if (Math.abs(current - seekTo) > 3) {
          playerRef.current.seekTo(seekTo, true)
          lastSeekRef.current = seekTo
        }
      } catch {}
    }, 4000)

    return () => clearInterval(interval)
  }, [config?.tv_mode, ready, seekTo])

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center bg-black/80 rounded-2xl ${className}`}>
        <div className="text-pink-400 animate-pulse text-lg tracking-widest">CARREGANDO...</div>
      </div>
    )
  }

  if (!config?.is_live) {
    return (
      <div className={`flex flex-col items-center justify-center bg-gradient-to-br from-purple-950/80 to-black rounded-2xl border border-purple-500/20 ${className}`}>
        <div className="w-16 h-16 rounded-full bg-purple-900/50 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-white mb-1">FORA DO AR</h3>
        <p className="text-purple-300/70 text-sm">Nenhuma transmissão no momento. Volte em breve!</p>
      </div>
    )
  }

  if (config.interval_active) {
    return (
      <div className={`flex flex-col items-center justify-center bg-gradient-to-br from-pink-950/60 to-black rounded-2xl border border-pink-500/30 ${className}`}>
        <div className="text-4xl mb-4">⏸</div>
        <h3 className="text-2xl font-bold text-pink-400 mb-2">INTERVALO</h3>
        <p className="text-white/80 text-lg">{config.interval_message || 'Já voltamos!'}</p>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-black ${className}`}>
      <div ref={containerRef} className="w-full h-full absolute inset-0" />
      {/* Fallback overlay while loading player */}
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-10">
          <div className="text-pink-500 font-bold tracking-[0.3em] animate-pulse">FLOPTV</div>
        </div>
      )}
    </div>
  )
}
