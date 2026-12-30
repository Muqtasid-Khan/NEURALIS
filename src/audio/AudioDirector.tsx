import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { audio } from './index'
import { ATMOSPHERES } from '../data/planetAtmospheres'

/**
 * Route-aware audio director. Renders nothing: it feeds the current route to the audio
 * manager (galaxy retuning, whoosh and planet-arrival effects) and installs the global
 * gesture, visibility and laboratory listeners once for the whole app.
 */
export default function AudioDirector() {
  const { pathname } = useLocation()
  useEffect(() => {
    audio.attach()
    // The soundscape begins by itself on a visit (softly, fading in); a first gesture only
    // needs to resume it when the browser blocks autoplay.
    void audio.autoStart()
    return () => audio.detach()
  }, [])
  useEffect(() => {
    const parts = pathname.split('/').filter(Boolean)
    const planetId = parts[0] === 'galaxy' ? (parts[2] ?? null) : null
    audio.setPlanet(planetId)
    audio.setRoute(pathname)
    audio.setEnvironment(
      planetId ? (ATMOSPHERES[planetId]?.family ?? null) : null,
      planetId ?? null,
    )
  }, [pathname])
  return null
}
