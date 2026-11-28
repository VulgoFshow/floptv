'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { StreamConfig, PlaylistItem } from '@/types/database'
import { calculateSyncPosition } from '@/lib/utils'

export type SyncState = {
  config: StreamConfig | null
  playlist: PlaylistItem[]
  videoIndex: number
  seekTo: number
  isEnded: boolean
  isLoading: boolean
  error: string | null
}

/**
 * Core real-time synchronization hook.
 * 
 * The server (stream_config.stream_started_at + playlist) is the single source of truth.
 * Every client calculates the exact same position based on wall-clock time.
 * When admin changes something, Realtime pushes the new config and all clients jump together.
 */
export function useStreamSync() {
  const supabase = createClient()
  const [state, setState] = useState<SyncState>({
    config: null,
    playlist: [],
    videoIndex: 0,
    seekTo: 0,
    isEnded: false,
    isLoading: true,
    error: null,
  })

  const configRef = useRef<StreamConfig | null>(null)
  const playlistRef = useRef<PlaylistItem[]>([])

  const recompute = useCallback(() => {
    const config = configRef.current
    const playlist = playlistRef.current

    if (!config) return

    if (!config.tv_mode || !config.is_live) {
      // Free mode or offline — just use current index
      setState((s) => ({
        ...s,
        config,
        playlist,
        videoIndex: config.current_video_index || 0,
        seekTo: 0,
        isEnded: false,
        isLoading: false,
      }))
      return
    }

    const { videoIndex, seekTo, isEnded } = calculateSyncPosition(
      config.stream_started_at,
      playlist,
      config.current_video_index || 0,
      config.auto_repeat
    )

    setState({
      config,
      playlist,
      videoIndex,
      seekTo,
      isEnded,
      isLoading: false,
      error: null,
    })
  }, [])

  // Initial load + Realtime subscription
  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const [configRes, playlistRes] = await Promise.all([
          supabase.from('stream_config').select('*').eq('id', 1).single(),
          supabase
            .from('playlist_items')
            .select('*')
            .order('position', { ascending: true }),
        ])

        if (!mounted) return

        if (configRes.error) throw configRes.error
        if (playlistRes.error) throw playlistRes.error

        configRef.current = configRes.data
        playlistRef.current = playlistRes.data || []
        recompute()
      } catch (err: any) {
        if (mounted) {
          setState((s) => ({
            ...s,
            isLoading: false,
            error: err.message || 'Erro ao carregar transmissão',
          }))
        }
      }
    }

    load()

    // Realtime: stream_config changes (admin toggles, start time, etc.)
    const channelConfig = supabase
      .channel('stream_config_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stream_config' },
        (payload) => {
          configRef.current = payload.new as StreamConfig
          recompute()
        }
      )
      .subscribe()

    // Realtime: playlist changes
    const channelPlaylist = supabase
      .channel('playlist_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'playlist_items' },
        async () => {
          const { data } = await supabase
            .from('playlist_items')
            .select('*')
            .order('position', { ascending: true })
          playlistRef.current = data || []
          recompute()
        }
      )
      .subscribe()

    // Tick every 2s to keep position accurate even without events
    const interval = setInterval(recompute, 2000)

    return () => {
      mounted = false
      clearInterval(interval)
      supabase.removeChannel(channelConfig)
      supabase.removeChannel(channelPlaylist)
    }
  }, [supabase, recompute])

  return state
}
