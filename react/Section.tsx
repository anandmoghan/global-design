import type { ReactNode } from 'react'

interface SectionProps {
  /** Small-caps label above the rule's content. */
  title: string
  /** A control at the end of the heading line, e.g. an Add button. */
  action?: ReactNode
  id?: string
  className?: string
  children: ReactNode
}

// A ruled section of an app page: a hairline, a .lbl heading, then the content. Use it instead of a
// card for anything that is read top to bottom (global ui.css: cards are for objects).
export function Section({ title, action, id, className = '', children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} className={`sect ${className}`.trim()}>
      <div className="sect__head">
        <h2 id={id ? `${id}-h` : undefined} className="lbl">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
