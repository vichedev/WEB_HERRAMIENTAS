import { Link } from 'react-router'
import { Compass } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { EmptyState } from '../components/States'

export default function AdminNotFound() {
  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="Página no encontrada"
        description="La sección que buscas no existe en el panel de administración."
        action={
          <Button as={Link} to="/admin" variant="secondary" size="sm">
            Volver al dashboard
          </Button>
        }
      />
    </Card>
  )
}
