import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, Eye, EyeOff, LogIn, Lock, Mail } from 'lucide-react'
import Logo from '@/components/brand/Logo'
import Button from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import { ApiErrorBox } from '../components/Field'
import { isNetworkError } from '../lib/format'

function safeNext(raw) {
  if (raw && raw.startsWith('/admin') && !raw.startsWith('/admin/login')) return raw
  return '/admin'
}

export default function LoginPage() {
  const { user, loading, login } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const next = safeNext(params.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    document.title = 'Iniciar sesión · Admin MAAT-TOOLS'
  }, [])

  if (!loading && user) return <Navigate to={next} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Introduce tu email y contraseña.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(next, { replace: true })
    } catch (err) {
      if (err?.status === 401) setError('Email o contraseña incorrectos.')
      else if (isNetworkError(err)) setError('No se pudo conectar con el servidor. Inténtalo de nuevo en unos segundos.')
      else setError(err?.message || 'No se pudo iniciar sesión.')
      setBusy(false)
    }
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg bg-grid px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent-blue/10 blur-[100px]"
      />

      <div className="relative w-full max-w-sm animate-fade-up">
        <div className="mb-8 flex justify-center">
          <Link to="/" aria-label="Ir al sitio MAAT-TOOLS">
            <Logo className="[&_svg]:size-11 [&>span:last-child]:text-2xl" />
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface/90 p-6 shadow-2xl shadow-black/10 backdrop-blur-sm sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-fg">Panel de administración</h1>
            <p className="mt-1 text-sm text-muted">Inicia sesión para gestionar las herramientas</p>
          </div>

          <form onSubmit={submit} noValidate className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@maat-tools.local"
                  className="h-11 pl-10"
                  aria-invalid={!!error}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="login-password">Contraseña</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <Input
                  id="login-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 pl-10 pr-11"
                  aria-invalid={!!error}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-subtle transition hover:bg-surface hover:text-fg"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <ApiErrorBox messages={error ? [error] : null} />

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? <Spinner className="size-4 border-white/40 border-t-white" /> : <LogIn className="size-4" />}
              {busy ? 'Entrando…' : 'Iniciar sesión'}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-brand-500">
            <ArrowLeft className="size-4" /> Volver al sitio
          </Link>
        </p>
      </div>
    </div>
  )
}
