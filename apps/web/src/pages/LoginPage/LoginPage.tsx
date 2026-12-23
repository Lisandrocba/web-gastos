import { Text } from 'millo-ui'

import { ES } from '../../translation/ES.ts'

/**
 * Lugar reservado de la pantalla de inicio de sesión: es adonde lleva una sesión vencida mientras
 * no exista el login real (LIS-22 reemplaza su contenido).
 */
export function LoginPage() {
  return (
    <div>
      <Text variant="h1">{ES.loginPage.title}</Text>
      <Text variant="bodyBase">{ES.loginPage.underConstruction}</Text>
    </div>
  )
}
