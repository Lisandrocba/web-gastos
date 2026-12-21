/**
 * Conceptos del dominio que comparten el front y el back.
 * Mantenerlos acá evita que cada app tenga su propia lista y se desincronicen.
 */

export const SPACE_TYPES = ['HOME', 'BUSINESS'] as const
export type SpaceType = (typeof SPACE_TYPES)[number]

export const MEMBER_ROLES = ['OWNER', 'EDITOR', 'VIEWER'] as const
export type MemberRole = (typeof MEMBER_ROLES)[number]

export const DEFAULT_CURRENCY = 'ARS'
