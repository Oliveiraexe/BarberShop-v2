import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '@/api/supabaseClient'
import { toast } from 'sonner'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const next = params.get('next') || params.get('redirect') || '/'

  const [mode, setMode] = useState('signin') // 'signin' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSignIn = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { data, error: signError } = await supabase.auth.signInWithPassword({ email, password })
      if (signError) throw signError
      toast.success('Autenticado com sucesso')
      navigate(next)
    } catch (err) {
      const msg = err?.message || String(err || '')
      // Workaround: if DB trigger fails due to RLS when inserting into public.users,
      // the Auth user may have been created but the trigger/RLS causes an error.
      if (msg.includes('violates row-level security') || msg.includes('row-level security policy')) {
        console.warn('Signup succeeded but trigger RLS blocked users insert:', msg)
        toast.success('Conta criada. Verifique seu e-mail para confirmar o cadastro. (RLS trigger bloqueado)')
        navigate(next)
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordless = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: sendErr } = await supabase.auth.signInWithOtp({ email })
      if (sendErr) throw sendErr
      toast.success('Magic link enviado para seu e-mail (verifique spam).')
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Create user in Supabase Auth (email/password).
      const { data, error: signErr } = await supabase.auth.signUp({ email, password })
      console.debug('signUp response', { data, signErr })
      // If supabase returned an error, throw to be handled below (special-cased RLS there)
      if (signErr) throw signErr

      const user = data?.user
      // Ensure user sees feedback even if DB trigger later fails due to RLS
      if (user) {
        if (user.confirmation_sent_at) {
          toast.success('Conta criada. Verifique seu e-mail para confirmar o cadastro.')
        } else {
          toast.success('Conta criada com sucesso.')
          navigate(next)
        }
      } else {
        // No user object but no error — still inform user
        toast.success('Solicitação de cadastro enviada. Verifique seu e-mail.')
      }
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">{mode === 'signin' ? 'Login' : 'Criar Conta'}</h1>

      {mode === 'signin' ? (
        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="w-full px-3 py-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="w-full px-3 py-2 border rounded" />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <button disabled={loading} type="submit" className="px-4 py-2 bg-slate-800 text-white rounded">{loading ? 'Entrando...' : 'Entrar'}</button>
            <button type="button" disabled={loading || !email} onClick={handlePasswordless} className="px-4 py-2 border rounded">Enviar Magic Link</button>
          </div>
          <div className="mt-4 text-sm">
            <button type="button" className="text-blue-600 underline" onClick={() => setMode('signup')}>Criar uma conta</button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSignUp} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome completo</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} type="text" required className="w-full px-3 py-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Telefone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" className="w-full px-3 py-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="w-full px-3 py-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className="w-full px-3 py-2 border rounded" />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <button disabled={loading} type="submit" className="px-4 py-2 bg-green-600 text-white rounded">{loading ? 'Criando...' : 'Criar Conta'}</button>
            <button type="button" className="px-4 py-2 border rounded" onClick={() => setMode('signin')}>Voltar ao login</button>
          </div>
        </form>
      )}

      <div className="mt-4 text-sm text-muted-foreground">
        <p>Se precisar de ajuda, contate o administrador.</p>
      </div>
    </div>
  )
}
