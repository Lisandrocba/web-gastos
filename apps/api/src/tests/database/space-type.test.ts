import { SPACE_TYPES } from '@web-gastos/shared'
import { describe, expect, it } from 'vitest'

import { SpaceType } from '../../generated/prisma/client.ts'

describe('SpaceType (Prisma)', () => {
  it('el enum SpaceType de la base coincide con SPACE_TYPES de shared', () => {
    const prismaValues = Object.values(SpaceType)

    expect(prismaValues).toEqual([...SPACE_TYPES])
  })
})
