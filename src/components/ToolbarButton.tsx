import type { ComponentType } from 'react'
import type { LucideProps } from 'lucide-react'

type ToolbarButtonProps = {
  label: string
  icon: ComponentType<LucideProps>
  onClick: () => void
  active?: boolean
}

export const ToolbarButton = ({ label, icon: Icon, onClick, active = false }: ToolbarButtonProps) => (
  <button
    aria-label={label}
    className={`toolbar-button${active ? ' is-active' : ''}`}
    onClick={onClick}
    title={label}
    type="button"
  >
    <Icon aria-hidden="true" size={19} strokeWidth={2.1} />
  </button>
)

