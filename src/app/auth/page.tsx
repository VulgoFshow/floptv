'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AuthPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push('/')
        router.refresh()
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error

        // Create profile
        if (data.user) {
          const username = email.split('@')[0]
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username,
            display_name: username,
            is_admin: false,
          })
        }

        setMessage('Conta criada! Verifique seu e-mail ou faça login.')
        setIsLogin(true)
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao autenticar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-[#0a0a0f] via-purple-950/30 to-[#0a0a0f]">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 glow-pink mb-3">
            <span className="font-black text-lg">TV</span>
          </div>
          <h1 className="text-2xl font-bold">FLOPTV</h1>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#12121a]/80 backdrop-blur-xl p-6 glow-purple">
          <h2 className="text-lg font-semibold mb-1">{isLogin ? 'ENTRAR' : 'CRIAR CONTA'}</h2>
          <p className="text-sm text-white/50 mb-6">
            {isLogin
              ? 'Acesse para conversar no chat ou administrar.'
              : 'Crie sua conta para participar do chat e curtir.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-white/60 mb-1.5">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-pink-500/60 transition-colors"
                placeholder="seu@email.com"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1.5">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-pink-500/60 transition-colors"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                {error}
              </div>
            )}
            {message && (
              <div className="text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl font-medium bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 transition-all disabled:opacity-50"
            >
              {loading ? 'Aguarde...' : isLogin ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <p className="text-center text-sm text-white/50 mt-5">
            {isLogin ? 'Não tem conta?' : 'Já tem conta?'}{' '}
            <button
              onClick={() => {
                setIsLogin(!isLogin)
                setError(null)
                setMessage(null)
              }}
              className="text-pink-400 hover:underline"
            >
              {isLogin ? 'Criar uma' : 'Entrar'}
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <Link href="/" className="text-sm text-white/40 hover:text-white/70 transition-colors">
            ← Voltar para o player
          </Link>
        </div>
      </div>
    </div>
  )
}
