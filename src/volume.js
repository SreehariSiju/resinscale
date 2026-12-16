// Enclosed volume of an STL mesh, in millilitres (STL units assumed to be mm).
// Signed tetrahedron method: sum of v0 · (v1 × v2) over all triangles, ÷ 6, absolute value.
// mm³ ÷ 1000 = mL.

export const DEFAULT_RESIN_FACTOR = 1.01; // g/mL — Form 4B, True Cast V1, 0.025 mm layers

const triple = (a, b, c, d, e, f, g, h, k) =>
  a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);

/**
 * Volume, triangle count and bounding-box size of an STL.
 * @param {ArrayBuffer|ArrayBufferView} input  raw bytes of a binary or ASCII STL
 * @returns {{ml:number, triangles:number, size:[number,number,number]}}
 */
export function stlInfo(input) {
  const buf = input instanceof ArrayBuffer ? input : input.buffer;
  const off = input instanceof ArrayBuffer ? 0 : input.byteOffset;
  const len = input.byteLength;
  const dv = new DataView(buf, off, len);
  let v = 0, tris = 0;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const grow = (x, y, z) => {
    if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x;
    if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y;
    if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z;
  };
  const n = len >= 84 ? dv.getUint32(80, true) : 0;

  if (len === 84 + n * 50) {
    // Binary: 80-byte header, uint32 count, then 50-byte triangles (normal + 3 vertices + attr).
    for (let i = 0, o = 96; i < n; i++, o += 50) {
      const a = dv.getFloat32(o, true), b = dv.getFloat32(o + 4, true), c = dv.getFloat32(o + 8, true),
        d = dv.getFloat32(o + 12, true), e = dv.getFloat32(o + 16, true), f = dv.getFloat32(o + 20, true),
        g = dv.getFloat32(o + 24, true), h = dv.getFloat32(o + 28, true), k = dv.getFloat32(o + 32, true);
      v += triple(a, b, c, d, e, f, g, h, k);
      grow(a, b, c); grow(d, e, f); grow(g, h, k);
    }
    tris = n;
  } else {
    // ASCII: read every "vertex x y z" in groups of three.
    const text = new TextDecoder().decode(new Uint8Array(buf, off, len));
    const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
    let m, p = [];
    while ((m = re.exec(text))) {
      const x = +m[1], y = +m[2], z = +m[3];
      p.push(x, y, z); grow(x, y, z);
      if (p.length === 9) { v += triple(...p); p = []; tris++; }
    }
  }
  const size = tris ? hi.map((h, i) => h - lo[i]) : [0, 0, 0];
  return { ml: Math.abs(v / 6) / 1000, triangles: tris, size };
}

/** Enclosed volume in mL. */
export const stlVolume = input => stlInfo(input).ml;

/** Predicted weight in grams. */
export const grams = (ml, factor = DEFAULT_RESIN_FACTOR) => ml * factor;
