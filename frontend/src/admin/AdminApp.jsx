import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router'
import { PageLoader } from '@/components/ui/Spinner'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './components/Toast'
import { RequireAuth, RequireRole } from './components/Guards'
import AdminLayout from './components/AdminLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import AdminNotFound from './pages/AdminNotFound'

// Páginas más pesadas bajo demanda
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'))
const ToolsListPage = lazy(() => import('./pages/ToolsListPage'))
const ToolFormPage = lazy(() => import('./pages/ToolFormPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

/*
  Panel de administración. Montado en /admin/* desde src/router.jsx.
  Subrutas (relativas):
    login · (index) dashboard · categorias · herramientas · herramientas/nueva · herramientas/:id
    usuarios (solo rol admin) · perfil · * (404)
*/
export default function AdminApp() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SessionWatcher />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route
              element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="categorias" element={<CategoriesPage />} />
              <Route path="herramientas" element={<ToolsListPage />} />
              <Route path="herramientas/nueva" element={<ToolFormPage />} />
              <Route path="herramientas/:id" element={<ToolFormPage />} />
              <Route
                path="usuarios"
                element={
                  <RequireRole role="admin">
                    <UsersPage />
                  </RequireRole>
                }
              />
              <Route path="perfil" element={<ProfilePage />} />
              <Route path="*" element={<AdminNotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </ToastProvider>
  )
}

// Escucha 'maat:unauthorized' (401 con token, emitido por lib/api.js) y vuelve al login.
function SessionWatcher() {
  const { expire } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const onUnauthorized = () => {
      expire()
      toast.error('Tu sesión ha caducado. Vuelve a iniciar sesión.', { title: 'Sesión expirada' })
      if (!location.pathname.startsWith('/admin/login')) {
        const next = location.pathname + location.search
        navigate(`/admin/login?next=${encodeURIComponent(next)}`, { replace: true })
      }
    }
    window.addEventListener('maat:unauthorized', onUnauthorized)
    return () => window.removeEventListener('maat:unauthorized', onUnauthorized)
  }, [expire, toast, navigate, location.pathname, location.search])

  return null
}
