'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { StreamConfig, PlaylistItem } from '@/types/database'
import { extractYoutubeId } from '@/lib/utils'

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [config, setConfig] = useState<StreamConfig | null>(null)
  const [playlist, setPlaylist] = useState<PlaylistItem[]>([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  // Form state
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [title, setTitle] = useState('FlopTv')
  const [description, setDescription] = useState('FlopTv ao vivo')
  const [isLive, setIsLive] = useState(false)
  const [tvMode, setTvMode] = useState(true)
  const [autoRepeat, setAutoRepeat] = useState(true)

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single()

      if (!profile?.is_admin) {
        setMessage('Você não tem permissão de admin.')
        setLoading(false)
        return
      }

      setIsAdmin(true)

      const { data: cfg } = await supabase.from('stream_config').select('*').eq('id', 1).single()
      if (cfg) {
        setConfig(cfg)
        setYoutubeUrl(cfg.youtube_url || cfg.youtube_id || '')
        setTitle(cfg.title || 'FlopTv')
        setDescription(cfg.description || '')
        setIsLive(cfg.is_live)
        setTvMode(cfg.tv_mode)
        setAutoRepeat(cfg.auto_repeat)
      }

      const { data: pl } = await supabase
        .from('playlist_items')
        .select('*')
        .order('position', { ascending: true })
      setPlaylist(pl || [])

      setLoading(false)
    }
    check()
  }, [supabase, router])

  async function saveTransmission() {
    setSaving(true)
    setMessage(null)
    try {
      const youtubeId = extractYoutubeId(youtubeUrl)

      const updates: Partial<StreamConfig> = {
        youtube_url: youtubeUrl || null,
        youtube_id: youtubeId,
        title,
        description,
        is_live: isLive,
        tv_mode: tvMode,
        auto_repeat: autoRepeat,
        updated_at: new Date().toISOString(),
      }

      // If turning live on and no start time, set it now
      if (isLive && !config?.stream_started_at) {
        updates.stream_started_at = new Date().toISOString()
      }

      const { error } = await supabase
        .from('stream_config')
        .update(updates)
        .eq('id', 1)

      if (error) throw error
      setMessage('Transmissão salva com sucesso!')
      setConfig((c) => (c ? { ...c, ...updates } as StreamConfig : null))
    } catch (err: any) {
      setMessage('Erro: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function startFromBeginning() {
    setSaving(true)
    try {
      const now = new Date().toISOString()
      const { error } = await supabase
        .from('stream_config')
        .update({
          stream_started_at: now,
          current_video_index: 0,
          interval_active: false,
          updated_at: now,
        })
        .eq('id', 1)
      if (error) throw error
      setMessage('Programação reiniciada! Todos saltaram para o início.')
      setConfig((c) => (c ? { ...c, stream_started_at: now, current_video_index: 0 } : null))
    } catch (err: any) {
      setMessage('Erro: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleInterval(active: boolean) {
    const { error } = await supabase
      .from('stream_config')
      .update({ interval_active: active, updated_at: new Date().toISOString() })
      .eq('id', 1)
    if (!error) {
      setConfig((c) => (c ? { ...c, interval_active: active } : null))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-pink-400 animate-pulse">Carregando painel...</div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{message || 'Acesso negado'}</p>
          <Link href="/" className="text-pink-400 hover:underline">Voltar</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-black/40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-xs font-black">
            TV
          </div>
          <span className="font-bold">FLOPTV</span>
          <span className="text-xs bg-purple-600/40 text-purple-200 px-2 py-0.5 rounded">ADMIN</span>
        </div>
        <Link href="/" className="text-sm text-white/60 hover:text-white flex items-center gap-1">
          ← Ver player
        </Link>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-5xl space-y-6">
        {message && (
          <div className={`rounded-xl px-4 py-3 text-sm ${message.includes('Erro') ? 'bg-red-500/10 text-red-300 border border-red-500/20' : 'bg-green-500/10 text-green-300 border border-green-500/20'}`}>
            {message}
          </div>
        )}

        {/* TRANSMISSÃO */}
        <section className="rounded-2xl border border-white/10 bg-[#12121a]/60 p-5 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <span className="text-pink-400">◉</span> TRANSMISSÃO
          </h2>
          <p className="text-sm text-white/50">Configure o vídeo do YouTube Live que aparece na home.</p>

          <div>
            <label className="block text-xs text-white/60 mb-1.5">Link do vídeo, live ou playlist do YouTube</label>
            <input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=... ou ID"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-pink-500/50"
            />
            <p className="text-xs text-white/30 mt-1">Aceita youtube.com/watch, youtu.be, /live/, /embed/ e playlists.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/60 mb-1.5">Título</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-pink-500/50"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1.5">Descrição</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-pink-500/50"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-2">
            <Toggle
              label="Ao vivo agora"
              description="Quando ligado, o player aparece para todos os visitantes."
              checked={isLive}
              onChange={setIsLive}
            />
            <Toggle
              label="Modo TV (sincronizado)"
              description="Todos assistem exatamente no mesmo ponto. Ninguém pode pausar, avançar ou voltar."
              checked={tvMode}
              onChange={setTvMode}
            />
            <Toggle
              label="Repetir automaticamente"
              description="Quando o vídeo termina, a programação recomeça do zero."
              checked={autoRepeat}
              onChange={setAutoRepeat}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={saveTransmission}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl font-medium bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 disabled:opacity-50 transition-all"
            >
              {saving ? 'Salvando...' : 'Salvar transmissão'}
            </button>
            <button
              onClick={startFromBeginning}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl font-medium bg-white/10 hover:bg-white/15 border border-white/10 disabled:opacity-50 transition-all"
            >
              Começar do início agora (para todos)
            </button>
          </div>

          {config?.stream_started_at && (
            <p className="text-xs text-white/40">
              Programação iniciada em: {new Date(config.stream_started_at).toLocaleString('pt-BR')}
            </p>
          )}
        </section>

        {/* INTERVALO */}
        <section className="rounded-2xl border border-white/10 bg-[#12121a]/60 p-5 space-y-4">
          <h2 className="text-lg font-semibold">INTERVALO</h2>
          <div className="flex gap-3">
            <button
              onClick={() => toggleInterval(true)}
              className="px-4 py-2 rounded-xl bg-yellow-600/20 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-600/30"
            >
              Pausar para todos
            </button>
            <button
              onClick={() => toggleInterval(false)}
              className="px-4 py-2 rounded-xl bg-green-600/20 text-green-300 border border-green-500/30 hover:bg-green-600/30"
            >
              Encerrar intervalo
            </button>
          </div>
          <p className="text-xs text-white/40">
            Status: {config?.interval_active ? '🔴 Em intervalo' : '🟢 No ar'}
          </p>
        </section>

        {/* PLACEHOLDER for more features */}
        <section className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-white/40 text-sm">
          Playlist, Programação e GC (Gerador de Caracteres) serão adicionados em seguida.
        </section>
      </main>
    </div>
  )
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-black/30">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-white/40">{description}</div>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors ${checked ? 'bg-pink-500' : 'bg-white/20'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`}
        />
      </button>
    </div>
  )
}
