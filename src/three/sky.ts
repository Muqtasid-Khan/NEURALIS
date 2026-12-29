import * as THREE from 'three'
/** A galaxy's sky parameters, shared by the galaxy scene and the universe view that pre-bakes it. Identity tints the sky only faintly. */
export function galaxySky(hex: string, index: number) {
  const color = new THREE.Color(hex), second = '#' + color.clone().offsetHSL(0.22, -0.1, -0.05).getHexString()
  return { second, a: '#' + color.clone().lerp(new THREE.Color('#16264f'), 0.62).getHexString(), b: '#' + new THREE.Color(second).lerp(new THREE.Color('#4a2a66'), 0.5).getHexString(), seed: index * 5.3 + 1.1, amount: 0.2 }
}
/** Phones above the light tier get the full-size sky: it is baked in a worker, so it costs no frame time. */
export const skyWidth = (tier: string) => tier === 'high' || (tier === 'balanced' && typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) ? 768 : tier === 'balanced' ? 512 : 384
