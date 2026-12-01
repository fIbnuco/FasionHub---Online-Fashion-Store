import { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/services/auth'
import { syncCart } from '@/services/cart'
import { useAuthStore } from '@/store/auth'
import { useCartStore } from '@/store/cart'
import { useUiStore } from '@/store/ui'
import type { User } from '@/types'
import { errorMessage } from '@/utils/error'

const meQuery = () => ({
  queryKey: ['me'],
  queryFn: authApi.me,
  retry: false,
  staleTime: 5 * 60 * 1000,
})

export function useAuth() {
  const query = useQuery(meQuery())
  const setUser = useAuthStore((state) => state.setUser)
  const storedUser = useAuthStore((state) => state.user)
  const user = query.data?.data.user ?? storedUser

  useEffect(() => {
    if (query.data) setUser(query.data.data.user)
  }, [query.data, setUser])

  return {
    user,
    isLoading: query.isLoading,
    isAdmin: user?.role === 'admin',
    isAuthenticated: Boolean(user),
  }
}

export function useAuthActions() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  const clear = useAuthStore((state) => state.clear)
  const replaceCart = useCartStore((state) => state.replace)
  const notify = useUiStore((state) => state.notify)
  const lines = useCartStore((state) => state.lines)

  const syncAfterLogin = async (user: User | null) => {
    if (!user || lines.length === 0) return
    try {
      const response = await syncCart(
        lines.map((line) => ({ variant_id: line.variant_id, quantity: line.quantity })),
      )
      replaceCart(response.data)
    } catch {
      notify({ variant: 'info', title: 'Keranjang lokal tetap disimpan', description: 'Sinkronisasi gagal, periksa kembali saat checkout.' })
    }
  }

  const login = useMutationWithToast({
    mutationFn: authApi.login,
    onSuccess: async (response) => {
      setUser(response.data)
      await syncAfterLogin(response.data)
      queryClient.invalidateQueries({ queryKey: ['me'] })
      notify({ variant: 'success', title: 'Selamat datang kembali!', description: `Halo, ${response.data.full_name}.` })
    },
  })

  const register = useMutationWithToast({
    mutationFn: authApi.register,
    onSuccess: async (response) => {
      setUser(response.data)
      await syncAfterLogin(response.data)
      queryClient.invalidateQueries({ queryKey: ['me'] })
      notify({ variant: 'success', title: 'Akun berhasil dibuat', description: 'Selamat berbelanja di FashionHub.' })
    },
  })

  const logout = useMutationWithToast({
    mutationFn: authApi.logout,
    onSuccess: () => {
      clear()
      queryClient.setQueryData(['me'], { data: { user: null } })
      queryClient.invalidateQueries({ queryKey: ['me'] })
      notify({ variant: 'success', title: 'Anda telah logout.' })
    },
  })

  return { login, register, logout }
}

function useMutationWithToast<TVariables, TData>(options: {
  mutationFn: (variables: TVariables) => Promise<TData>
  onSuccess: (data: TData) => Promise<void> | void
}) {
  const notify = useUiStore((state) => state.notify)
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: async (data) => {
      await options.onSuccess(data)
    },
    onError: (error) => {
      notify({ variant: 'error', title: 'Gagal', description: errorMessage(error) })
    },
  })
}

export function AuthBootstrap() {
  const { isLoading } = useAuth()
  const user = useAuthStore((state) => state.user)
  const syncedFor = useRef<number | null>(null)
  const lines = useCartStore((state) => state.lines)
  const replaceCart = useCartStore((state) => state.replace)

  useEffect(() => {
    if (isLoading || !user || syncedFor.current === user.id || lines.length === 0) return
    syncedFor.current = user.id
    syncCart(lines.map((line) => ({ variant_id: line.variant_id, quantity: line.quantity })))
      .then((response) => replaceCart(response.data))
      .catch(() => undefined)
  }, [isLoading, user, lines, replaceCart])

  return null
}
