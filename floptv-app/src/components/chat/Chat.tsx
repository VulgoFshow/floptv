'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ChatMessage } from '@/types/database'
import type { User } from '@supabase/supabase-js'

export function Chat() {
  const supabase = createClient()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [username, setUsername] = useState('Anônimo')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      if (data.user) {
        supabase
          .from('profiles')
          .select('username, display_name')
          .eq('id', data.user.id)
          .single()
          .then(({ data: profile }) => {
            setUsername(profile?.display_name || profile?.username || data.user?.email?.split('@')[0] || 'User')
          })
      }
    })
  }, [supabase])

  // Load initial + realtime
  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80)
      setMessages((data || []).reverse())
    }
    load()

    const channel = supabase
      .channel('chat_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as ChatMessage].slice(-100))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async () => {
    if (!input.trim() || !user || sending) return
    setSending(true)
    try {
      await supabase.from('chat_messages').insert({
        user_id: user.id,
        username,
        message: input.trim().slice(0, 300),
      })
      setInput('')
    } catch (err) {
      console.error(err)
    } finally {
      setSending(false)
    }
  }, [input, user, username, sending, supabase])

  return (
    <div className="flex flex-col h-[420px] lg:h-[520px] rounded-2xl border border-white/10 bg-[#12121a]/60 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
        <h3 className="text-sm font-semibold tracking-wide text-white/90">CHAT AO VIVO</h3>
        <span className="text-xs text-white/40">{messages.length} msgs</span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {messages.length === 0 && (
          <p className="text-center text-white/30 text-sm mt-8">Seja o primeiro a enviar uma mensagem!</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="text-sm leading-snug">
            <span className="font-semibold text-pink-400 mr-1.5">{msg.username}</span>
            <span className="text-white/80 break-words">{msg.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-2 border-t border-white/5">
        {user ? (
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Digite sua mensagem..."
              maxLength={300}
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none focus:border-pink-500/50 transition-colors"
            />
            <button
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        ) : (
          <p className="text-center text-xs text-white/40 py-2">
            <a href="/auth" className="text-pink-400 hover:underline">Entre na sua conta</a> para conversar
          </p>
        )}
      </div>
    </div>
  )
}
