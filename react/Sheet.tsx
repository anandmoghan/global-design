'use client'

import { useEffect, useRef, type ReactNode } from 'react'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

// A bottom sheet on phones and a centred panel on wider screens (global ui.css .scrim and .sheet):
// for forms and details that would crowd the page. Escape and the scrim close it; focus moves into it.
export function Sheet({ title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="sheet sheet--narrow">
        <div className="sheet__head">
          <h3>{title}</h3>
          <button type="button" className="text-link" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </>
  )
}
