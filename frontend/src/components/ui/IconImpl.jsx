import { DynamicIcon, iconNames } from 'lucide-react/dynamic'

// Implementación real (chunk aparte: incluye el mapa de ~2000 iconos de lucide).
export default function IconImpl({ name, ...props }) {
  const n = iconNames.includes(name) ? name : 'wrench'
  return <DynamicIcon name={n} {...props} />
}
