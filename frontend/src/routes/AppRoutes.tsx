import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { FieldWorkerDashboard } from '@/pages/FieldWorkerDashboard'
import { CreateVisitPage } from '@/pages/CreateVisitPage'
import { DebriefPage } from '@/pages/DebriefPage'
import { ManagerDashboard } from '@/pages/ManagerDashboard'
import { VisitsListPage } from '@/pages/VisitsListPage'
import { useAuth } from '@/features/auth/AuthContext'

function ProtectedManagerRoute({ children }: { children: React.ReactNode }) {
  const { isManager } = useAuth()
  if (!isManager) return <Navigate to="/" replace />
  return <>{children}</>
}

function ProtectedFieldWorkerRoute({ children }: { children: React.ReactNode }) {
  const { isFieldWorker } = useAuth()
  if (!isFieldWorker) return <Navigate to="/manager" replace />
  return <>{children}</>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          index
          element={
            <ProtectedFieldWorkerRoute>
              <FieldWorkerDashboard />
            </ProtectedFieldWorkerRoute>
          }
        />
        <Route
          path="visits"
          element={
            <ProtectedFieldWorkerRoute>
              <VisitsListPage />
            </ProtectedFieldWorkerRoute>
          }
        />
        <Route
          path="visits/new"
          element={
            <ProtectedFieldWorkerRoute>
              <CreateVisitPage />
            </ProtectedFieldWorkerRoute>
          }
        />
        <Route path="visits/:id/debrief" element={<DebriefPage />} />
        <Route
          path="visits/:id/edit"
          element={
            <ProtectedFieldWorkerRoute>
              <CreateVisitPage />
            </ProtectedFieldWorkerRoute>
          }
        />
        <Route
          path="manager"
          element={
            <ProtectedManagerRoute>
              <ManagerDashboard />
            </ProtectedManagerRoute>
          }
        />
      </Route>
    </Routes>
  )
}
