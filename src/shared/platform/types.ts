export type RemoteKey = 'left' | 'up' | 'right' | 'down' | 'enter' | 'back'

export interface Platform {
  name: string
  keys: Record<RemoteKey, number>
  registerKeys(): void
  exit(): void
}
