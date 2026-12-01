import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ForbiddenPage } from '@/pages/ForbiddenPage'

describe('halakan status', () => {
  it('menampilkan halaman 404', () => {
    render(<MemoryRouter><NotFoundPage /></MemoryRouter>)
    expect(screen.getByText('404')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /kembali ke beranda/i })).toHaveAttribute('href', '/')
  })

  it('menampilkan halaman 403', () => {
    render(<MemoryRouter><ForbiddenPage /></MemoryRouter>)
    expect(screen.getByText('Akses ditolak')).toBeInTheDocument()
  })
})
