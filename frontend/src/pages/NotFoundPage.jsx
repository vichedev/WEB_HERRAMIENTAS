import NotFound from '@/components/site/NotFound'
import { useDocumentTitle } from '@/components/site/helpers'

export default function NotFoundPage() {
  useDocumentTitle('Página no encontrada')
  return <NotFound />
}
