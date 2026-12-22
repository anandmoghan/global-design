import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'destructive' | 'accent' | 'gold' | 'warn' | 'muted' | 'fg'

// Status badge (global ui.css .badge): mono small caps in a hairline box. Only success and
// destructive change the look (.badge--ok, .badge--bad); every other tone is the plain badge.
const TONE_CLASS: Partial<Record<BadgeTone, string>> = { success: ' badge--ok', destructive: ' badge--bad' }

export function Badge({ tone = 'muted', pulse = false, children }: { tone?: BadgeTone; pulse?: boolean; children: ReactNode }) {
  return (
    <span className={`badge${TONE_CLASS[tone] ?? ''}`}>
      {pulse && <span className="badge__dot" aria-hidden />}
      {children}
    </span>
  )
}
