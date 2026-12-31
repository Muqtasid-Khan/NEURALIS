import { reconcileStats, type Content } from '../../api/_schema'
import { GALAXIES, PLANET_COUNT } from '../data/universe'

/**
 * The opening statistics are editable CMS text (`intro.stat1` / `intro.stat2`). When they are
 * plain planet / galaxy counts, reconcile them with the live registry so no surface can
 * announce a smaller universe than the app actually exposes — the published CMS document and
 * the old schema default both still said "97 PLANETS" after the registry grew to 100.
 */
export const reconcileUniverseStats = (content: Content): Content =>
  reconcileStats(content, PLANET_COUNT, GALAXIES.length)
