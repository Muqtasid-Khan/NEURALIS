/** Names of the short, synthesized effects the soundscape can play. */
export type SfxName = 'galaxy' | 'planet' | 'hover' | 'result' | 'correct' | 'complete'

export type AudioStatus = 'idle' | 'starting' | 'running' | 'suspended' | 'blocked' | 'unavailable'

/** Immutable view of the audio state consumed by React through useSyncExternalStore. */
export interface AudioSnapshot {
  /** The visitor has explicitly switched sound on at least once (persisted). */
  enabled: boolean
  /** Master mute. Muting keeps the music / effects preferences intact. */
  muted: boolean
  music: boolean
  sfx: boolean
  musicVolume: number
  sfxVolume: number
  status: AudioStatus
}

/** Minimal AudioContext surface the manager needs, so it can be replaced in tests. */
export interface AudioContextLike {
  state: string
  currentTime: number
  resume(): Promise<void>
  suspend(): Promise<void>
  close(): Promise<void>
  onstatechange: (() => void) | null
}

/** The engine is loaded lazily (dynamic import) the first time sound is enabled. */
export interface EngineLike {
  startMusic(): void
  stopMusic(fadeSeconds?: number): void
  setMusicVolume(volume: number): void
  setSfxVolume(volume: number): void
  setGalaxy(galaxyId: string): void
  /** Selects the planetary weather layer (atmosphere family) or null for open space. */
  setEnvironment?(family: string | null, planetId?: string | null): void
  /** Selects a planet-specific score, or returns to the open-space score. */
  setPlanet?(planetId: string | null): void
  sfx(name: SfxName, delaySeconds?: number): void
  startTransition?(kind: 'galaxy' | 'planet'): void
  stopTransition?(): void
  dispose(): void
}

export type EngineModule = {
  createEngine: (ctx: unknown) => EngineLike
}
