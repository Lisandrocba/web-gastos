import { Link } from '@tanstack/react-router'
import { Text } from 'millo-ui'

export function NotFoundPage() {
  return (
    <div>
      <Text variant="h1">Página no encontrada</Text>
      <Text variant="bodyBase">La dirección que abriste no existe.</Text>
      <Link to="/">Volver al inicio</Link>
    </div>
  )
}
