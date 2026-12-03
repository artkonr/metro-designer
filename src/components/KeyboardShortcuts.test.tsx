import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { KeyboardShortcuts } from './KeyboardShortcuts'

describe('KeyboardShortcuts', () => {
  it('renders nothing while closed', () => {
    const { container } = render(<KeyboardShortcuts open={false} onClose={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders grouped shortcuts and closes through the callback', () => {
    const onClose = vi.fn()
    render(<KeyboardShortcuts open onClose={onClose} />)

    expect(screen.getByRole('heading', { name: 'Navigation' })).toBeInTheDocument()
    expect(screen.getByText('New line group')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close keyboard shortcuts' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when clicking outside the window', () => {
    const onClose = vi.fn()
    const { container } = render(<KeyboardShortcuts open onClose={onClose} />)

    fireEvent.mouseDown(container.firstChild!)

    expect(onClose).toHaveBeenCalledOnce()
  })
})
