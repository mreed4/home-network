import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'

function ResponsiveControls({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    function dismissOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', dismissOnOutsideClick)
    return () => document.removeEventListener('pointerdown', dismissOnOutsideClick)
  }, [isOpen])

  return (
    <div
      className="dashboard-actions"
      ref={containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen && !event.defaultPrevented) {
          event.preventDefault()
          setIsOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="controls-menu-trigger"
        aria-expanded={isOpen}
        aria-controls="dashboard-controls-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Controls
      </button>
      <div id="dashboard-controls-panel" className={`dashboard-actions-panel${isOpen ? ' is-open' : ''}`}>
        {children}
      </div>
    </div>
  )
}

export default ResponsiveControls
