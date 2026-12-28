import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { audio } from './index'

/**
 * Route-aware audio director. Renders nothing: it feeds the current route to the audio
 * manager (galaxy retuning, whoosh and planet-arrival effects) and installs the global
 * gesture, visibility and laboratory listeners once for the whole app.
 */
export default function AudioDirector() {
  const { pathname } = useLocation()
  useEffect(() => {
    audio.attach()
    return () => audio.detach()
  }, [])
  useEffect(() => {
    audio.setRoute(pathname)
  }, [pathname])
  return null
}
