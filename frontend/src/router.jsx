import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import PublicLayout from './pages/PublicLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import { PageLoader } from './components/ui/Spinner.jsx'

// Las páginas secundarias se cargan bajo demanda (code splitting por ruta).
const page = (loader) => () => loader().then((m) => ({ Component: m.default }))

// El panel admin se carga bajo demanda y gestiona sus propias subrutas (/admin/*).
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    hydrateFallbackElement: <PageLoader />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'herramientas', lazy: page(() => import('./pages/ToolsPage.jsx')) },
      { path: 'categoria/:slug', lazy: page(() => import('./pages/CategoryPage.jsx')) },
      { path: 'herramienta/:slug', lazy: page(() => import('./pages/ToolPage.jsx')) },
      { path: '*', lazy: page(() => import('./pages/NotFoundPage.jsx')) },
    ],
  },
  {
    path: '/admin/*',
    element: (
      <Suspense fallback={<PageLoader />}>
        <AdminApp />
      </Suspense>
    ),
  },
])
