'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export interface Tab {
  href: string
  label: string
  icon: ReactNode
  /** Active only on this exact path; otherwise on any path under it. */
  exact?: boolean
  /** Overrides the path match, for tabs driven by query parameters. */
  active?: boolean
  /** Shows an unread dot on the icon. */
  dot?: boolean
}

function isActive(tab: Tab, pathname: string): boolean {
  if (tab.active !== undefined) return tab.active
  if (tab.exact) return pathname === tab.href || pathname === `${tab.href}/`
  return pathname.startsWith(tab.href)
}

// Fixed bottom tabs (global ui.css .tbar). Pair with .with-tab-bar on the page body.
// `extra` is a last <li class="tbar__item"> (e.g. a popup-menu tab).
export function TabBar({ tabs, label = 'App', extra }: { tabs: Tab[]; label?: string; extra?: ReactNode }) {
  const pathname = usePathname()

  return (
    <nav aria-label={label} className={tabs.length + (extra ? 1 : 0) > 5 ? 'tbar tbar--dense' : 'tbar'}>
      <ul className="tbar__list">
        {tabs.map((tab) => {
          const active = isActive(tab, pathname)
          return (
            <li key={tab.href} className="tbar__item">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => window.scrollTo({ top: 0 })}
                className="tbar__link"
              >
                <span className="tbar__icon">
                  {tab.icon}
                  {tab.dot && <span className="tbar__dot" aria-hidden />}
                </span>
                <span className="tbar__label">{tab.label}</span>
              </Link>
            </li>
          )
        })}
        {extra}
      </ul>
    </nav>
  )
}
