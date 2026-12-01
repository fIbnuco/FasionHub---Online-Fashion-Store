import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Header } from '@/components/header'
import { LoginPage, RegisterPage } from '@/pages/AuthPage'

const { loginMutate, registerMutate, mockUser } = vi.hoisted(() => ({
  loginMutate: vi.fn(),
  registerMutate: vi.fn(),
  mockUser: {
    id: 1,
    email: 'demo@fashionhub.local',
    full_name: 'Pelanggan Demo',
    role: 'customer' as const,
    is_active: true,
  },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: null, isAdmin: false, isAuthenticated: false, isLoading: false }),
  useAuthActions: () => ({
    login: { mutate: loginMutate, isPending: false },
    register: { mutate: registerMutate, isPending: false },
    logout: { mutate: vi.fn(), isPending: false },
  }),
}))

vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onSelect }: { children: ReactNode; onSelect?: () => void }) => (
    <button type="button" onClick={onSelect}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <div />,
}))

function LoginFromProbe() {
  const location = useLocation()
  const from = (location.state as { from?: unknown } | null)?.from
  return <div data-testid="login-from">{typeof from === 'string' ? from : `type:${typeof from}`}</div>
}

function renderLogin(from: unknown) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state: { from } }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/catalog" element={<div>Halaman Katalog</div>} />
        <Route path="/" element={<div>Beranda</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

function submitLogin() {
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'demo@fashionhub.local' } })
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123!' } })
  fireEvent.click(screen.getByRole('button', { name: /login/i }))
}

describe('redirect login', () => {
  beforeEach(() => {
    loginMutate.mockReset()
    registerMutate.mockReset()
    loginMutate.mockImplementation(
      (_variables: unknown, options?: { onSuccess?: (data: { data: typeof mockUser }) => void }) => {
        options?.onSuccess?.({ data: mockUser })
      },
    )
    registerMutate.mockImplementation((_variables: unknown, options?: { onSuccess?: () => void }) => {
      options?.onSuccess?.()
    })
  })

  it('Header mengirim return URL berupa string', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/catalog?gender=women']}>
          <Header />
          <LoginFromProbe />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /login/i }))

    expect(screen.getByTestId('login-from')).toHaveTextContent('/catalog?gender=women')
  })

  it('kembali ke halaman internal setelah login', () => {
    renderLogin('/catalog?gender=women')
    submitLogin()
    expect(screen.getByText('Halaman Katalog')).toBeInTheDocument()
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example'])(
    'menolak return URL eksternal %s',
    (from) => {
      renderLogin(from)
      submitLogin()
      expect(screen.getByText('Beranda')).toBeInTheDocument()
    },
  )

  it('mengabaikan return URL berbentuk objek', () => {
    renderLogin({ pathname: '/catalog', search: '?gender=women' })
    submitLogin()
    expect(screen.getByText('Beranda')).toBeInTheDocument()
  })

  it('registrasi tetap diarahkan ke beranda', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Beranda</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Pelanggan Baru' } })
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'baru@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } })
    fireEvent.change(screen.getByLabelText(/konfirmasi password/i), { target: { value: 'Password123!' } })
    fireEvent.click(screen.getByRole('button', { name: /daftar/i }))

    expect(screen.getByText('Beranda')).toBeInTheDocument()
  })
})
