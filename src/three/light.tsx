import { Component, ReactNode } from 'react'
// Kept free of three.js imports so it can live in the main bundle.
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
export const announce = (kind: 'planet' | 'none') => window.dispatchEvent(new CustomEvent('neuralis:cursor', { detail: kind }))

/** WebGL health events: Stability (inside the Canvas) reports them, SceneHost (outside) reacts. */
export type GlState = 'lost' | 'restored'
export const GL_EVENT = 'neuralis:gl'
