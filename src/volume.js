// Enclosed volume of an STL mesh, in millilitres (STL units assumed to be mm).
// Signed tetrahedron method: sum of v0 · (v1 × v2) over all triangles, ÷ 6, absolute value.
// mm³ ÷ 1000 = mL.

export const DEFAULT_RESIN_FACTOR = 1.01; // g/mL — Form 4B, True Cast V1, 0.025 mm layers

const triple = (a, b, c, d, e, f, g, h, k) =>
  a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);

/**
 * @param {ArrayBuffer|ArrayBufferView} input  raw bytes of a binary or ASCII STL
 * @returns {number} volume in mL
 */
export function stlVolume(input) {
  const buf = input instanceof ArrayBuffer ? input : input.buffer;
  const off = input instanceof ArrayBuffer ? 0 : input.byteOffset;
  const len = input.byteLength;
  const dv = new DataView(buf, off, len);
  let v = 0;
  const n = len >= 84 ? dv.getUint32(80, true) : 0;

  if (len === 84 + n * 50) {
    // Binary: 80-byte header, uint32 count, then 50-byte triangles (normal + 3 vertices + attr).
    for (let i = 0, o = 96; i < n; i++, o += 50) {
      v += triple(
        dv.getFloat32(o, true), dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true),
        dv.getFloat32(o + 12, true), dv.getFloat32(o + 16, true), dv.getFloat32(o + 20, true),
        dv.getFloat32(o + 24, true), dv.getFloat32(o + 28, true), dv.getFloat32(o + 32, true)
      );
    }
  } else {
    // ASCII: read every "vertex x y z" in groups of three.
    const text = new TextDecoder().decode(new Uint8Array(buf, off, len));
    const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
    let m, p = [];
    while ((m = re.exec(text))) {
      p.push(+m[1], +m[2], +m[3]);
      if (p.length === 9) { v += triple(...p); p = []; }
    }
  }
  return Math.abs(v / 6) / 1000;
}

/** Predicted weight in grams. */
export const grams = (ml, factor = DEFAULT_RESIN_FACTOR) => ml * factor;
