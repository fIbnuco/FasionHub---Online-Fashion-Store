import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (value) => value === 1 || value === totalPages || Math.abs(value - page) <= 1,
  )

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Paginasi produk">
      <Button variant="outline" size="icon" disabled={page === 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {pages.map((value, index) => (
        <span key={value} className="flex items-center gap-1.5">
          {index > 0 && value - pages[index - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Button
            variant={value === page ? 'default' : 'outline'}
            size="icon"
            onClick={() => onChange(value)}
            aria-current={value === page ? 'page' : undefined}
          >
            {value}
          </Button>
        </span>
      ))}
      <Button variant="outline" size="icon" disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  )
}
