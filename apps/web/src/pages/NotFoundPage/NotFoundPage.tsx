import { Link } from '@tanstack/react-router'
import { Text } from 'millo-ui'

import { ES } from '../../translation/ES.ts'

export function NotFoundPage() {
  return (
    <div>
      <Text variant="h1">{ES.notFoundPage.title}</Text>
      <Text variant="bodyBase">{ES.notFoundPage.description}</Text>
      <Link to="/">{ES.notFoundPage.backToHome}</Link>
    </div>
  )
}
