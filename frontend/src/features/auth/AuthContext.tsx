import { createContext, useContext, useState, ReactNode } from 'react'
import type { User, UserRole } from '@/types'

interface AuthContextType {
  user: User
  role: UserRole
  setRole: (role: UserRole) => void
  isFieldWorker: boolean
  isManager: boolean
}

const MOCK_USERS: Record<UserRole, User> = {
  field_worker: { id: 1, name: 'Priya Sharma', role: 'field_worker' },
  manager: { id: 2, name: 'Rajesh Kumar', role: 'manager' },
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole>(() => {
    const saved = localStorage.getItem('grampulse-role')
    return (saved as UserRole) || 'field_worker'
  })

  const setRole = (newRole: UserRole) => {
    setRoleState(newRole)
    localStorage.setItem('grampulse-role', newRole)
  }

  const user = MOCK_USERS[role]

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        isFieldWorker: role === 'field_worker',
        isManager: role === 'manager',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
