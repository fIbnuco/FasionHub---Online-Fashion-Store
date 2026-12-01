import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ProductCardSkeleton } from '@/components/ui/skeleton'

export function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="container-page grid grid-cols-2 gap-6 py-16 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/403" replace />
  return <Outlet />
}
