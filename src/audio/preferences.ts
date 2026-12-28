export interface AudioPrefs {
  enabled: boolean
  muted: boolean
  music: boolean
  sfx: boolean
  musicVolume: number
  sfxVolume: number
}

export type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>

export const AUDIO_STORAGE_KEY = 'noesitara-audio-v1'

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  // The soundscape starts by itself on the first visit, gently: a low default level and a slow
  // fade-in inside the engine keep it from ever startling anyone. Muting is remembered.
  enabled: true,
  muted: false,
  music: true,
  sfx: true,
  musicVolume: 0.32,
  sfxVolume: 0.4,
}

export const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)

const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)

/** Reads the persisted preferences, tolerating missing, corrupt or partial storage. */
export function loadPrefs(storage: PrefsStorage | null | undefined): AudioPrefs {
  if (!storage) return { ...DEFAULT_AUDIO_PREFS }
  let raw: string | null = null
  try { raw = storage.getItem(AUDIO_STORAGE_KEY) } catch { return { ...DEFAULT_AUDIO_PREFS } }
  if (!raw) return { ...DEFAULT_AUDIO_PREFS }
  try {
    const parsed = JSON.parse(raw) as Partial<Record<keyof AudioPrefs, unknown>> | null
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_AUDIO_PREFS }
    return {
      enabled: bool(parsed.enabled, DEFAULT_AUDIO_PREFS.enabled),
      muted: bool(parsed.muted, DEFAULT_AUDIO_PREFS.muted),
      music: bool(parsed.music, DEFAULT_AUDIO_PREFS.music),
      sfx: bool(parsed.sfx, DEFAULT_AUDIO_PREFS.sfx),
      musicVolume: typeof parsed.musicVolume === 'number' ? clamp01(parsed.musicVolume) : DEFAULT_AUDIO_PREFS.musicVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : DEFAULT_AUDIO_PREFS.sfxVolume,
    }
  } catch {
    return { ...DEFAULT_AUDIO_PREFS }
  }
}

/** Persists preferences; storage failures (private mode, quota) are ignored. */
export function savePrefs(storage: PrefsStorage | null | undefined, prefs: AudioPrefs): void {
  if (!storage) return
  try { storage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(prefs)) } catch { /* ignore */ }
}
