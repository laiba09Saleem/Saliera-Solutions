import { Link, useLocation } from 'react-router-dom'
import { LucideIcon, X } from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

interface SidebarProps {
  navItems: NavItem[]
  roleName: string
  onClose?: () => void
  mobileOpen?: boolean
}

export function Sidebar({ navItems, roleName, onClose, mobileOpen }: SidebarProps) {
  const location = useLocation()

  const content = (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between p-6 border-b border-fresh/20">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo.svg" alt="Saliera Solutions" className="h-9 w-9" />
          <span className="text-lg font-heading font-bold text-white">Saliera Solutions</span>
        </Link>
        {onClose && (
          <button onClick={onClose} className="text-mint hover:text-white lg:hidden">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Role badge */}
      <div className="px-6 py-3 border-b border-fresh/20">
        <span className="text-xs font-medium text-mint uppercase tracking-wider">{roleName}</span>
      </div>

      {/* Nav */}
      <nav className="p-4 flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  to={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors text-sm font-medium ${
                    isActive
                      ? 'bg-fresh text-white'
                      : 'text-mint hover:bg-fresh/20 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-col w-64 bg-forest h-screen sticky top-0 flex-shrink-0">
        {content}
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={onClose} />
          <div className="relative flex flex-col w-64 bg-forest h-screen">
            {content}
          </div>
        </div>
      )}
    </>
  )
}
