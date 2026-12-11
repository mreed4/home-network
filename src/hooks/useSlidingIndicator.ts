import { useLayoutEffect, useRef } from 'react'

function useSlidingIndicator(selection: string, enabled = true) {
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || !enabled) return
    if (typeof ResizeObserver === 'undefined') {
      container.removeAttribute('data-indicator-ready')
      return
    }

    function updateIndicator() {
      if (!container) return
      const selected = container.querySelector<HTMLElement>(':scope > [aria-selected="true"], :scope > [aria-pressed="true"]')
      if (!selected) {
        container.removeAttribute('data-indicator-ready')
        return
      }
      const groupRect = container.getBoundingClientRect()
      const selectedRect = selected.getBoundingClientRect()
      if (groupRect.width === 0 || selectedRect.width === 0 || selectedRect.height === 0) {
        container.removeAttribute('data-indicator-ready')
        return
      }
      container.style.setProperty('--indicator-x', `${selectedRect.left - groupRect.left - container.clientLeft}px`)
      container.style.setProperty('--indicator-y', `${selectedRect.top - groupRect.top - container.clientTop}px`)
      container.style.setProperty('--indicator-width', `${selectedRect.width}px`)
      container.style.setProperty('--indicator-height', `${selectedRect.height}px`)
      container.setAttribute('data-indicator-ready', 'true')
    }

    updateIndicator()
    const observer = new ResizeObserver(updateIndicator)
    observer.observe(container)
    for (const child of container.children) observer.observe(child)
    window.addEventListener('resize', updateIndicator)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateIndicator)
    }
  }, [selection, enabled])

  return containerRef
}

export default useSlidingIndicator
