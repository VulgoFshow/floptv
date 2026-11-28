'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { LikeTotal } from '@/types/database'

export function LikeRanking() {
  const supabase = createClient()
  const [ranking, setRanking] = useState<LikeTotal[]>([])
  const [totalLikes, setTotalLikes] = useState(0)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('like_totals')
        .select('*')
        .order('total', { ascending: false })
        .limit(10)
      setRanking(data || [])
      setTotalLikes((data || []).reduce((acc, r) => acc + r.total, 0))
    }
    load()

    const channel = supabase
      .channel('likes_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'like_totals' },
        () => load()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12121a]/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
        <h3 className="text-sm font-semibold tracking-wide text-white/90 flex items-center gap-1.5">
          <span>♥</span> RANKING DE CURTIDAS
        </h3>
        <span className="text-xs text-pink-400 font-medium">{totalLikes}</span>
      </div>

      <div className="p-3 space-y-1.5 max-h-48 overflow-y-auto">
        {ranking.length === 0 ? (
          <p className="text-center text-white/30 text-sm py-4">
            Toque na tela do vídeo para mandar curtidas!
          </p>
        ) : (
          ranking.map((item, i) => (
            <div
              key={item.user_id}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-black/30"
            >
              <span className="text-xs font-bold text-white/40 w-4">{i + 1}</span>
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-[10px] font-bold">
                {item.username.slice(0, 2).toUpperCase()}
              </div>
              <span className="flex-1 text-sm truncate">{item.username}</span>
              <span className="text-sm text-pink-400 font-medium flex items-center gap-1">
                ♥ {item.total}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
