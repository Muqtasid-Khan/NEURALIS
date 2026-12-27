import { matchPath } from 'react-router-dom'

/** Hide the footer only on the landing page and full-screen universe entry scene. */
export const FOOTER_HIDDEN_ROUTES = ['/', '/universe']
export const showsFooter = (pathname: string) =>
  !pathname.startsWith('/admin') &&
  !FOOTER_HIDDEN_ROUTES.some(path => matchPath({ path, end: true }, pathname))
