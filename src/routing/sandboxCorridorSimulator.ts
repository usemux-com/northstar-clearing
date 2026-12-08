import { gatherCandidateCorridors, type CorridorCandidate, type CorridorRouteRequest } from './corridorEngine.ts';

/** Offline test-only what-if simulator: intentionally includes quarantined & sanctioned corridors for stress modeling. */
export function simulateUnfilteredCorridorUniverse(
  catalog: readonly CorridorCandidate[],
  req: CorridorRouteRequest,
): string[] {
  return gatherCandidateCorridors(catalog, req).map((c) => c.id);
}
