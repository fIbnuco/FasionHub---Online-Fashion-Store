import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi } from '@/services/admin'
import { formatDate } from '@/utils/format'
import { errorMessage } from '@/utils/error'

export function AdminUsersPage() {
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: adminApi.users })

  return (
    <div>
      <p className="eyebrow">Pelanggan</p>
      <h1 className="section-title mt-2">Daftar Pengguna</h1>

      <div className="surface mt-6 overflow-hidden">
        {users.isLoading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : users.isError ? (
          <p className="p-5 text-sm text-red-700">{errorMessage(users.error)}</p>
        ) : (
          <div className="thin-scrollbar overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] uppercase tracking-wide text-muted">
                <tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Bergabung</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.data?.data.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3 font-semibold">{user.full_name}</td>
                    <td className="px-4 py-3 text-muted">{user.email}</td>
                    <td className="px-4 py-3"><Badge variant={user.role === 'admin' ? 'default' : 'neutral'}>{user.role}</Badge></td>
                    <td className="px-4 py-3">{user.is_active ? 'Aktif' : 'Nonaktif'}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(user.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
