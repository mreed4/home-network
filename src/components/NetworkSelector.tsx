import { useEffect, useRef, useState } from 'react'
import { Check, ChevronUp, Network, Router } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function NetworkSelector() {
  const { selectedNetwork, setSelectedNetwork, discovery, knownNetworks, currentNetwork, viewedNetwork, selectKnownNetwork } = useNetworkContext()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const actualName = viewedNetwork?.name ?? discovery.snapshot?.networkName ?? 'Actual network'
  const currentName = selectedNetwork === 'dummy' ? 'Dummy network' : actualName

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
      className="network-selector"
      ref={containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          event.preventDefault()
          setIsOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="network-selector-trigger"
        aria-label={`Network: ${currentName}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'network-options' : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="network-selector-dot" aria-hidden="true" />
        <span>{currentName}</span>
        <ChevronUp size={14} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="network-options" id="network-options" role="group" aria-label="Choose a network">
          <div className="network-options-heading">YOUR NETWORKS</div>
          <button type="button" className={`network-option${selectedNetwork === 'dummy' ? ' selected' : ''}`}
            aria-pressed={selectedNetwork === 'dummy'} onClick={() => {
              setSelectedNetwork('dummy')
              setIsOpen(false)
              buttonRef.current?.focus()
            }}>
            <span className="network-option-icon"><Network size={17} aria-hidden="true" /></span>
            <span className="network-option-text"><strong>Dummy network</strong><small>Explore sample devices</small></span>
            {selectedNetwork === 'dummy' && <Check size={16} aria-hidden="true" />}
          </button>
          {knownNetworks.length === 0 && <button type="button" className={`network-option${selectedNetwork === 'actual' ? ' selected' : ''}`}
            aria-pressed={selectedNetwork === 'actual'} onClick={() => {
              setSelectedNetwork('actual')
              setIsOpen(false)
              buttonRef.current?.focus()
            }}>
            <span className="network-option-icon"><Router size={17} aria-hidden="true" /></span>
            <span className="network-option-text"><strong>{actualName}</strong><small>Scan your current network</small></span>
            {selectedNetwork === 'actual' && <Check size={16} aria-hidden="true" />}
          </button>}
          {knownNetworks.map((network) => {
            const selected = selectedNetwork === 'actual' && viewedNetwork?.id === network.id
            return <button type="button" className={`network-option${selected ? ' selected' : ''}`}
              key={network.id} aria-pressed={selected} onClick={() => {
                selectKnownNetwork(network.id)
                setIsOpen(false)
                buttonRef.current?.focus()
              }}>
              <span className="network-option-icon"><Router size={17} aria-hidden="true" /></span>
              <span className="network-option-text"><strong>{network.name ?? 'Unnamed network'}</strong><small>{network.id === currentNetwork?.id ? 'Current connection' : 'Saved network'} - {network.routeKey}</small></span>
              {selected && <Check size={16} aria-hidden="true" />}
            </button>
          })}
        </div>
      )}
    </div>
  )
}

export default NetworkSelector
