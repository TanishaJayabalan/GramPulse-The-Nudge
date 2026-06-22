import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Leaf,
  Sun,
  Moon,
  LayoutDashboard,
  PlusCircle,
  BarChart3,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { user, role, setRole, isFieldWorker } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const switchRole = (newRole: 'field_worker' | 'manager') => {
    setRole(newRole)
    navigate(newRole === 'manager' ? '/manager' : '/')
  }

  const navLinks = isFieldWorker
    ? [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/visits/new', label: 'New Visit', icon: PlusCircle },
      ]
    : [{ to: '/manager', label: 'Dashboard', icon: BarChart3 }]

  return (
    <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="hidden sm:block">
            <span className="text-lg font-bold tracking-tight">GramPulse</span>
            <p className="text-[10px] text-muted-foreground leading-none">Field Intelligence</p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to}>
              <Button
                variant={location.pathname === to ? 'default' : 'ghost'}
                size="sm"
                className="gap-2"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center rounded-lg border bg-muted/50 p-0.5">
            <button
              onClick={() => switchRole('field_worker')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                role === 'field_worker'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Field Worker
            </button>
            <button
              onClick={() => switchRole('manager')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                role === 'manager'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Manager
            </button>
          </div>

          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xs font-semibold text-primary">
                {user.name.split(' ').map((n) => n[0]).join('')}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-[10px] text-muted-foreground capitalize">
                {role.replace('_', ' ')}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t bg-card px-4 py-3 space-y-2">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setMobileOpen(false)}>
              <Button
                variant={location.pathname === to ? 'default' : 'ghost'}
                className="w-full justify-start gap-2"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            </Link>
          ))}
          <div className="flex gap-2 pt-2 border-t">
            <Button
              variant={role === 'field_worker' ? 'default' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => switchRole('field_worker')}
            >
              Field Worker
            </Button>
            <Button
              variant={role === 'manager' ? 'default' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => switchRole('manager')}
            >
              Manager
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
