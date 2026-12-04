import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import Navbar from '@/components/site/Navbar'
import Footer from '@/components/site/Footer'
import { PaletteProvider } from '@/components/site/CommandPalette'

// Sube al inicio al cambiar de ruta (no al cambiar filtros ?query) y respeta los #anclas.
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      let tries = 0
      let timer
      const tryScroll = () => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)))
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        else if (tries++ < 20) timer = setTimeout(tryScroll, 50)
      }
      tryScroll()
      return () => clearTimeout(timer)
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])
  return null
}

export default function PublicLayout() {
  return (
    <PaletteProvider>
      <ScrollManager />
      <a
        href="#contenido"
        className="sr-only z-[100] rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>
      <div className="flex min-h-dvh flex-col">
        <Navbar />
        <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <Footer />
      </div>
    </PaletteProvider>
  )
}
