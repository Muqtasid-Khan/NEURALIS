import { useSyncExternalStore } from 'react'
import { AudioManager } from './manager'
import type { AudioSnapshot } from './types'

/** Single shared audio manager for the whole application. */
export const audio = new AudioManager()

// Development-only handle so verification scripts can read diagnostics without touching the UI.
if (typeof window !== 'undefined' && (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) {
  (window as unknown as { __noesitaraAudio?: AudioManager }).__noesitaraAudio = audio
}

/** Subscribes a component to the audio state. */
export function useAudio(): AudioSnapshot {
  return useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot)
}

export { AudioManager } from './manager'
export type { AudioSnapshot, AudioStatus, SfxName, EngineLike, AudioContextLike } from './types'
export type { AudioPrefs } from './preferences'
