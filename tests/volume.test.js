import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stlVolume, grams } from '../src/volume.js';

// Closed box from (0,0,0) to (x,y,z) as 12 outward-facing triangles.
function boxTriangles(x, y, z) {
  const P = [[0,0,0],[x,0,0],[x,y,0],[0,y,0],[0,0,z],[x,0,z],[x,y,z],[0,y,z]];
  const faces = [
    [0,2,1],[0,3,2], // bottom
    [4,5,6],[4,6,7], // top
    [0,1,5],[0,5,4], // front
    [2,3,7],[2,7,6], // back
    [1,2,6],[1,6,5], // right
    [3,0,4],[3,4,7], // left
  ];
  return faces.map(f => f.map(i => P[i]));
}

function binarySTL(tris) {
  const buf = new ArrayBuffer(84 + tris.length * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, tris.length, true);
  tris.forEach((t, i) => {
    let o = 84 + i * 50 + 12; // skip normal
    for (const v of t) for (const c of v) { dv.setFloat32(o, c, true); o += 4; }
  });
  return buf;
}

function asciiSTL(tris) {
  const body = tris.map(t =>
    `  facet normal 0 0 0\n    outer loop\n${t.map(v => `      vertex ${v.join(' ')}\n`).join('')}    endloop\n  endfacet\n`
  ).join('');
  return new TextEncoder().encode(`solid cube\n${body}endsolid cube\n`).buffer;
}

const cube = boxTriangles(10, 10, 10);

test('binary 10 mm cube → 1.000 mL, 1.01 g', () => {
  const ml = stlVolume(binarySTL(cube));
  assert.equal(ml.toFixed(3), '1.000');
  assert.equal(grams(ml).toFixed(2), '1.01');
});

test('ASCII 10 mm cube → 1.000 mL, 1.01 g', () => {
  const ml = stlVolume(asciiSTL(cube));
  assert.equal(ml.toFixed(3), '1.000');
  assert.equal(grams(ml).toFixed(2), '1.01');
});

test('accepts a Node Buffer / typed array view', () => {
  assert.equal(stlVolume(Buffer.from(binarySTL(cube))).toFixed(3), '1.000');
});

test('calibration part: 1,346.24 mm³ → 1.346 mL, 1.36 g', () => {
  const ml = stlVolume(asciiSTL(boxTriangles(10, 10, 13.4624)));
  assert.equal(ml.toFixed(3), '1.346');
  assert.equal(grams(ml).toFixed(2), '1.36');
});

test('stlInfo reports triangle count and size', async () => {
  const { stlInfo } = await import('../src/volume.js');
  for (const stl of [binarySTL(boxTriangles(12, 14, 18.5)), asciiSTL(boxTriangles(12, 14, 18.5))]) {
    const info = stlInfo(stl);
    assert.equal(info.triangles, 12);
    assert.deepEqual(info.size.map(s => s.toFixed(2)), ['12.00', '14.00', '18.50']);
  }
});
