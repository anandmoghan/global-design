import type { ReactNode } from 'react'

// The root of an app surface: .app (global app.css) gives the interface font and paper
// background. One accent for every app, so there is nothing per-app to point at.
export function AppRoot({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={['app', className].filter(Boolean).join(' ')}>{children}</div>
}
