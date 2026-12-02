import { CalendarDays, FolderOpen, Home, Image, Settings } from 'lucide-react'

const TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'planner', label: 'Calendar', icon: CalendarDays },
  { id: 'documents', label: 'Docs & Lists', icon: FolderOpen },
  { id: 'photos', label: 'Photos', icon: Image },
  { id: 'family', label: 'Setup', icon: Settings },
]

export default function TabBar({ tab, onChange }) {
  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={`tab-button${tab === id ? ' tab-active' : ''}`}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <Icon size={22} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
