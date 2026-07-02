// Shared UV atlas layout for the jersey garment. All regions in UV space (v = 0 at bottom).
// Regions are sized so texels are roughly square given the garment's world dimensions.
export const ATLAS = {
  front:   { u0: 0.02, v0: 0.44, u1: 0.48, v1: 0.98 },
  back:    { u0: 0.52, v0: 0.44, u1: 0.98, v1: 0.98 },
  sleeveL: { u0: 0.02, v0: 0.05, u1: 0.32, v1: 0.235 },
  sleeveR: { u0: 0.36, v0: 0.05, u1: 0.66, v1: 0.235 },
  collar:  { u0: 0.70, v0: 0.05, u1: 0.98, v1: 0.235 }
}

export const TEX_SIZE = 2048

// Convert a region to canvas pixel rect (canvas y = 0 at top)
export function rectOf(region, S = TEX_SIZE) {
  const r = ATLAS[region]
  return {
    x: r.u0 * S,
    y: (1 - r.v1) * S,
    w: (r.u1 - r.u0) * S,
    h: (r.v1 - r.v0) * S
  }
}
