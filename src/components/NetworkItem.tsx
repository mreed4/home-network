import type { ReactNode } from 'react'

type NetworkItemProps = {
  icon: ReactNode
  label: string
  description: ReactNode
  className?: string
  iconClassName?: string
}

function NetworkItem({ icon, label, description, className = '', iconClassName = '' }: NetworkItemProps) {
  return (
    <div className={`network-item ${className}`}>
      <span className={`network-item-icon ${iconClassName}`} aria-hidden="true">{icon}</span>
      <div className="network-item-text">
        <strong title={label}>{label}</strong>
        <small>{description}</small>
      </div>
    </div>
  )
}

export default NetworkItem
