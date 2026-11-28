'use client'

import { Header } from '@/components/layout/Header'
import { SyncedPlayer } from '@/components/player/SyncedPlayer'
import { Chat } from '@/components/chat/Chat'
import { LikeRanking } from '@/components/ranking/LikeRanking'
import { useStreamSync } from '@/hooks/useStreamSync'

export default function HomePage() {
  const { config } = useStreamSync()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-3 sm:px-4 py-4 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Player column */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="aspect-video w-full relative">
              <SyncedPlayer className="absolute inset-0 w-full h-full" />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {config?.title || 'FLOPTV'}
                </h1>
                <p className="text-sm text-white/60 mt-0.5">
                  {config?.description || 'FlopTv ao vivo'}
                </p>
              </div>
              <div className="text-right text-xs text-white/50 shrink-0">
                <div>Toque no vídeo para curtir</div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <LikeRanking />
            <Chat />
          </div>
        </div>
      </main>
    </div>
  )
}
