'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Header } from '@/components/layout/Header'
import Link from 'next/link'
import type { ScheduleItem } from '@/types/database'

export default function ProgramacaoPage() {
  const [items, setItems] = useState<ScheduleItem[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('schedule')
      .select('*')
      .order('starts_at', { ascending: true })
      .then(({ data }) => {
        setItems(data || [])
        setLoading(false)
      })
  }, [supabase])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">PROGRAMAÇÃO</h1>
            <p className="text-sm text-white/50 mt-1">Grade da FlopTv, atualizada em tempo real.</p>
          </div>
          <Link href="/" className="text-sm text-white/50 hover:text-white">
            ← Voltar
          </Link>
        </div>

        {loading ? (
          <p className="text-white/40 animate-pulse">Carregando...</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#12121a]/50 p-10 text-center">
            <p className="text-white/50">Nenhum programa marcado por enquanto. Volte mais tarde!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#12121a]/60 p-4 flex gap-4"
              >
                <div className="text-pink-400 font-mono text-sm shrink-0 w-24">
                  {new Date(item.starts_at).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
                <div>
                  <h3 className="font-semibold">{item.title}</h3>
                  {item.description && (
                    <p className="text-sm text-white/50 mt-0.5">{item.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
