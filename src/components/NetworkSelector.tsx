import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Network, Router } from 'lucide-react'

export type NetworkSelection = 'dummy' | 'actual'

type NetworkSelectorProps = {
  selected: NetworkSelection
  onSelect: (network: NetworkSelection) => void
}

const networks = [
  { id: 'dummy', name: 'Dummy network', description: 'Explore sample devices', icon: Network },
  { id: 'actual', name: 'Actual network', description: 'No network connected', icon: Router },
] as const

function NetworkSelector({ selected, onSelect }: NetworkSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const currentNetwork = selected === 'dummy' ? networks[0] : networks[1]

  useEffect(() => {
    if (!isOpen) return

    function dismissOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', dismissOnOutsideClick)
    return () => document.removeEventListener('pointerdown', dismissOnOutsideClick)
  }, [isOpen])

  return (
    <div
      className="network-selector"
      ref={containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          setIsOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="network-selector-trigger"
        aria-label={`Network: ${currentNetwork.name}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'network-options' : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className={`network-selector-dot${selected === 'actual' ? ' unconnected' : ''}`} aria-hidden="true" />
        <span>{currentNetwork.name}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="network-options" id="network-options" role="group" aria-label="Choose a network">
          <div className="network-options-heading">YOUR NETWORKS</div>
          {networks.map(({ id, name, description, icon: Icon }) => (
            <button
              type="button"
              className={`network-option${selected === id ? ' selected' : ''}`}
              key={id}
              aria-pressed={selected === id}
              onClick={() => {
                onSelect(id)
                setIsOpen(false)
                buttonRef.current?.focus()
              }}
            >
              <span className="network-option-icon"><Icon size={17} aria-hidden="true" /></span>
              <span className="network-option-text"><strong>{name}</strong><small>{description}</small></span>
              {selected === id && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default NetworkSelector
