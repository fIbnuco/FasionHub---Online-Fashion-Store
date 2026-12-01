import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthActions } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth'
import { isValidEmail, isValidPassword } from '@/utils/validators'

function toSafeReturnPath(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/'
  if (/[\r\n]/.test(value)) return '/'
  if (/^\/(?:login|register)(?:[?#]|$)/.test(value)) return '/'
  return value
}

function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="container-page grid min-h-[calc(100vh-8rem)] items-center gap-12 py-12 lg:grid-cols-2">
      <div className="hidden h-full min-h-[560px] overflow-hidden rounded-3xl lg:block">
        <img
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80"
          alt="Butik fashion FashionHub"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <div className="mt-6 border-t border-stone-200 pt-5 text-sm text-muted">{footer}</div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuthActions()
  const setUser = useAuthStore((state) => state.setUser)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const from = toSafeReturnPath((location.state as { from?: unknown } | null)?.from)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!isValidEmail(email)) return setError('Masukkan email yang valid.')
    if (!isValidPassword(password)) return setError('Password minimal 8 karakter.')
    setError('')
    login.mutate(
      { email, password },
      { onSuccess: (response) => { setUser(response.data); navigate(from, { replace: true }) } },
    )
  }

  return (
    <AuthShell
      eyebrow="Selamat datang kembali"
      title="Login ke akun Anda"
      subtitle="Kelola pesanan, alamat, dan keranjang Anda dalam satu tempat."
      footer={<>Belum punya akun? <Link to="/register" className="font-semibold text-accent hover:underline">Daftar sekarang</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" /></div>
        <div><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 8 karakter" /></div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        <Button type="submit" className="w-full" size="lg" disabled={login.isPending}>
          {login.isPending ? 'Memproses...' : 'Login'} <ArrowRight className="h-4 w-4" />
        </Button>
        <div className="rounded-lg bg-stone-50 p-3 text-xs text-muted">
          Demo: <span className="font-semibold">demo@fashionhub.local</span> / <span className="font-semibold">Demo12345!</span>
          <br />Admin: <span className="font-semibold">admin@fashionhub.local</span> / sesuai <span className="font-semibold">ADMIN_PASSWORD</span> di .env
        </div>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuthActions()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (fullName.trim().length < 2) return setError('Nama lengkap minimal 2 karakter.')
    if (!isValidEmail(email)) return setError('Masukkan email yang valid.')
    if (!isValidPassword(password)) return setError('Password minimal 8 karakter.')
    if (password !== confirm) return setError('Konfirmasi password tidak cocok.')
    setError('')
    register.mutate({ full_name: fullName, email, password }, { onSuccess: () => navigate('/') })
  }

  return (
    <AuthShell
      eyebrow="Bergabung dengan kami"
      title="Buat akun baru"
      subtitle="Nikmati checkout lebih cepat dan pantau pesanan Anda."
      footer={<>Sudah punya akun? <Link to="/login" className="font-semibold text-accent hover:underline">Login</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="name">Nama lengkap</Label><Input id="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nama Anda" /></div>
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" /></div>
        <div><Label htmlFor="password">Password</Label><Input id="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 8 karakter" /></div>
        <div><Label htmlFor="confirm">Konfirmasi password</Label><Input id="confirm" type="password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        <Button type="submit" className="w-full" size="lg" disabled={register.isPending}>
          {register.isPending ? 'Membuat akun...' : 'Daftar'} <CheckCircle2 className="h-4 w-4" />
        </Button>
      </form>
    </AuthShell>
  )
}
