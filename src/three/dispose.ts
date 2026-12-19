import { DependencyList, useEffect, useMemo } from 'react'
/**
 * useMemo for GPU resources (geometries, materials, textures): the previous value is disposed when the deps change
 * and the current one when the component unmounts, so tier changes and navigation never strand GPU memory.
 */
export function useDisposable<T extends { dispose(): void } | null>(factory: () => T, deps: DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const v = useMemo(factory, deps)
  useEffect(() => () => { v?.dispose() }, [v])
  return v
}
