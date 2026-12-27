import * as React from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------------------------------------------------------------------------
// Silk: one particle pool shared by every thread, so a bridge pulls on the
// lines it hangs from. Verlet integration, distance constraints.
// ---------------------------------------------------------------------------

const MAXP = 9000;
const MAXC = 9000;

function createSilk() {
  const X = new Float32Array(MAXP);
  const Y = new Float32Array(MAXP);
  const PX = new Float32Array(MAXP);
  const PY = new Float32Array(MAXP);
  const INV = new Float32Array(MAXP);
  const PIN = new Int32Array(MAXP).fill(-1);
  const CA = new Int32Array(MAXC);
  const CB = new Int32Array(MAXC);
  const CR = new Float32Array(MAXC);
  const CON = new Uint8Array(MAXC);
  const freeP = [];
  const freeC = [];
  for (let i = MAXP - 1; i >= 0; i--) freeP.push(i);
  for (let i = MAXC - 1; i >= 0; i--) freeC.push(i);
  const anchors = [];
  const freeA = [];
  const threads = [];
  let nextId = 1;

  const addAnchor = (a) => {
    const id = freeA.length ? freeA.pop() : anchors.length;
    anchors[id] = a;
    return id;
  };
  const hw = { p: 0, c: 0 };
  const particle = (x, y, anchor) => {
    const i = freeP.pop();
    if (i === undefined) return -1;
    hw.p = Math.max(hw.p, i + 1);
    X[i] = PX[i] = x;
    Y[i] = PY[i] = y;
    PIN[i] = anchor;
    INV[i] = anchor >= 0 ? 0 : 1;
    return i;
  };
  const constraint = (a, b, rest) => {
    const c = freeC.pop();
    if (c === undefined) return -1;
    hw.c = Math.max(hw.c, c + 1);
    CA[c] = a;
    CB[c] = b;
    CR[c] = rest;
    CON[c] = 1;
    return c;
  };
  const freeThread = (t) => {
    for (const c of t.cons) {
      CON[c] = 0;
      freeC.push(c);
    }
    for (const p of t.owned) {
      const a = PIN[p];
      if (a >= 0) {
        anchors[a] = null;
        freeA.push(a);
      }
      PIN[p] = -1;
      INV[p] = 0;
      freeP.push(p);
    }
    t.cons.length = 0;
    t.owned.length = 0;
    t.parts.length = 0;
  };
  const newThread = (anchorEl) => {
    const t = {
      id: nextId++,
      parts: [],
      cons: [],
      owned: [],
      state: 0,
      alpha: 1,
      born: 0,
      dieT: 0,
      dews: [],
      anchorEl,
      hostIds: [],
    };
    threads.push(t);
    return t;
  };
  const length = (t) => {
    let L = 0;
    for (let k = 1; k < t.parts.length; k++) {
      const a = t.parts[k - 1];
      const b = t.parts[k];
      L += Math.hypot(X[b] - X[a], Y[b] - Y[a]);
    }
    return L;
  };
  const unpin = (p) => {
    const a = PIN[p];
    if (a >= 0) {
      anchors[a] = null;
      freeA.push(a);
    }
    PIN[p] = -1;
    INV[p] = 1;
  };
  const span = (t, a, b, seg, slack) => {
    const d = Math.hypot(X[b] - X[a], Y[b] - Y[a]);
    const n = Math.max(2, Math.min(36, Math.round(d / seg)));
    const rest = (d * (1 + slack)) / n;
    let prev = a;
    t.parts.push(a);
    for (let k = 1; k < n; k++) {
      const f = k / n;
      const sag = Math.sin(Math.PI * f) * d * slack * 0.9;
      const p = particle(
        X[a] + (X[b] - X[a]) * f,
        Y[a] + (Y[b] - Y[a]) * f + sag,
        -1
      );
      if (p < 0) break;
      t.owned.push(p);
      t.parts.push(p);
      t.cons.push(constraint(prev, p, rest));
      prev = p;
    }
    t.parts.push(b);
    t.cons.push(constraint(prev, b, rest));
  };
  const sprinkleDew = (t, rand, scale) => {
    t.dews.length = 0;
    const L = length(t);
    const n = Math.floor(L / (24 + rand() * 30));
    for (let k = 0; k < n; k++) {
      const big = rand() < 0.18;
      t.dews.push(
        1 + rand() * (t.parts.length - 3),
        (big ? 1.5 + rand() * 1.1 : 0.55 + rand() * 0.75) * scale
      );
    }
  };

  return {
    X,
    Y,
    PX,
    PY,
    INV,
    PIN,
    CA,
    CB,
    CR,
    CON,
    anchors,
    threads,
    hw,
    addAnchor,
    particle,
    constraint,
    freeThread,
    newThread,
    length,
    unpin,
    span,
    sprinkleDew,
  };
}

function stepSilk(s, dt, time, rects, iters) {
  const { X, Y, PX, PY, INV, PIN, CA, CB, CR, CON, anchors, hw } = s;
  const g = 620 * dt * dt;
  for (let i = 0; i < hw.p; i++) {
    const a = PIN[i];
    if (a >= 0) {
      const an = anchors[a];
      if (!an) continue;
      if (an.el) {
        const r = rects.get(an.el);
        if (r) {
          X[i] = r.left + an.u * r.width;
          Y[i] = r.top + an.v * r.height;
        }
      } else {
        X[i] = an.sx;
        Y[i] = an.sy;
      }
      PX[i] = X[i];
      PY[i] = Y[i];
      continue;
    }
    if (INV[i] === 0) continue;
    const vx = (X[i] - PX[i]) * 0.986;
    const vy = (Y[i] - PY[i]) * 0.986;
    PX[i] = X[i];
    PY[i] = Y[i];
    const wind =
      Math.sin(time * 0.9 + X[i] * 0.006 + Y[i] * 0.004) * 9 * dt * dt;
    X[i] += vx + wind;
    Y[i] += vy + g * INV[i];
  }
  for (let it = 0; it < iters; it++) {
    for (let c = 0; c < hw.c; c++) {
      if (!CON[c]) continue;
      const a = CA[c];
      const b = CB[c];
      const wa = INV[a];
      const wb = INV[b];
      const w = wa + wb;
      if (w === 0) continue;
      const dx = X[b] - X[a];
      const dy = Y[b] - Y[a];
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (d <= CR[c]) continue;
      const k = ((d - CR[c]) / d / w) * 0.92;
      X[a] += dx * k * wa;
      Y[a] += dy * k * wa;
      X[b] -= dx * k * wb;
      Y[b] -= dy * k * wb;
    }
  }
}

// ---------------------------------------------------------------------------
// Legs: analytic 2-bone IK with the knee lifted up and out.
// ---------------------------------------------------------------------------

function solveKnee(hx, hy, hz, fx, fy, fz, l1, l2, px0, py0, pz0, out) {
  let dx = fx - hx;
  let dy = fy - hy;
  let dz = fz - hz;
  let d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  const maxD = (l1 + l2) * 0.999;
  const minD = Math.abs(l1 - l2) * 1.001 + 1e-6;
  const dc = Math.min(maxD, Math.max(minD, d));
  dx /= d;
  dy /= d;
  dz /= d;
  d = dc;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let px = px0;
  let py = py0;
  let pz = pz0;
  const dot = px * dx + py * dy + pz * dz;
  px -= dx * dot;
  py -= dy * dot;
  pz -= dz * dot;
  const pl = Math.sqrt(px * px + py * py + pz * pz) || 1;
  out[0] = hx + dx * a + (px / pl) * h;
  out[1] = hy + dy * a + (py / pl) * h;
  out[2] = hz + dz * a + (pz / pl) * h;
  out[3] = hx + dx * d;
  out[4] = hy + dy * d;
  out[5] = hz + dz * d;
  return out;
}

const GROUP = [0, 1, 0, 1, 1, 0, 1, 0];

const MODEL_FORWARD = new THREE.Vector3(0, 0, 1);
const MODEL_UP = new THREE.Vector3(0, 1, 0);

const SKIN_VERT = `
attribute vec3 mpos;
attribute vec2 _w;
varying vec3 vMpos;
varying vec2 vW;
`;
const SKIN_FRAG = `
uniform sampler2D uTop;
uniform sampler2D uFront;
uniform float uBlink;
uniform vec4 uEye;
uniform float uProj;
varying vec3 vMpos;
varying vec2 vW;
`;
const SKIN_COLOR = `
vec4 diffuseColor = vec4( diffuse, opacity );
vec3 base = vColor.rgb;
float rough = vColor.a;
if (uProj > 0.5) {
  vec2 ut = vec2(vMpos.x / 0.98 * 0.5 + 0.5, 0.5 - vMpos.z / 0.98 * 0.5);
  vec2 uf = vec2(vMpos.x / 0.48 * 0.5 + 0.5, vMpos.y / 0.4 * 0.5 + 0.5);
  vec3 ct = texture2D(uTop, ut).rgb;
  vec3 cf = texture2D(uFront, uf).rgb;
  base = base * max(0.0, 1.0 - vW.x - vW.y) + ct * vW.x + cf * vW.y;
  float inEye = step(uEye.x, vMpos.y) * step(vMpos.y, uEye.y) * step(abs(vMpos.x), uEye.z) * step(uEye.w, vMpos.z);
  float lidLine = mix(uEye.y + 0.01, uEye.x - 0.01, uBlink);
  if (inEye > 0.5 && vMpos.y > lidLine) {
    vec3 lid = texture2D(uFront, vec2(uf.x, (uEye.y + 0.035) / 0.4 * 0.5 + 0.5)).rgb;
    float shade = 0.75 + 0.25 * smoothstep(lidLine, lidLine + 0.04, vMpos.y);
    base = lid * shade;
    rough = 0.9;
  }
}
diffuseColor.rgb = base;
`;

const toFloat = (a) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) {
      out[i * a.itemSize + k] = a.getComponent(i, k);
    }
  }
  return new THREE.BufferAttribute(out, a.itemSize);
};

const segQ = new THREE.Vector3();
const segDist = (p, a, b) => {
  const ab = segQ.copy(b).sub(a);
  const t = Math.min(
    1,
    Math.max(
      0,
      (ab.x * (p.x - a.x) + ab.y * (p.y - a.y) + ab.z * (p.z - a.z)) /
        (ab.lengthSq() || 1)
    )
  );
  const dx = a.x + ab.x * t - p.x;
  const dy = a.y + ab.y * t - p.y;
  const dz = a.z + ab.z * t - p.z;
  return { d: Math.sqrt(dx * dx + dy * dy + dz * dz), t };
};

function buildRig(scene, top, front, knownTips) {
  scene.updateMatrixWorld(true);
  const fwd = MODEL_FORWARD.clone().normalize();
  const up = MODEL_UP.clone().normalize();
  const left = new THREE.Vector3().crossVectors(up, fwd).normalize();
  const basis = new THREE.Matrix4().makeBasis(fwd, left, up).invert();

  const meshes = [];
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  const geos = meshes.map((m) => {
    const src = m.geometry;
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(src.attributes)) {
      g.setAttribute(name, toFloat(src.attributes[name]));
    }
    if (src.index) g.setIndex(src.index.clone());
    g.applyMatrix4(m.matrixWorld);
    g.setAttribute('mpos', g.attributes.position.clone());
    g.applyMatrix4(basis);
    return g;
  });

  const box = new THREE.Box3();
  for (const g of geos) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const span = Math.max(box.max.x - box.min.x, box.max.y - box.min.y);
  const center = new THREE.Vector3(
    (box.min.x + box.max.x) / 2,
    (box.min.y + box.max.y) / 2,
    box.min.z
  );
  const norm = new THREE.Matrix4()
    .makeScale(1 / span, 1 / span, 1 / span)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));
  for (const g of geos) g.applyMatrix4(norm);

  const all = [];
  for (const g of geos) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      all.push(p.getX(i), p.getY(i), p.getZ(i));
    }
  }

  let bx0 = Infinity;
  let bx1 = -Infinity;
  let topZ = 0;
  for (let i = 0; i < all.length; i += 3) {
    if (Math.abs(all[i + 1]) < 0.03) {
      bx0 = Math.min(bx0, all[i]);
      bx1 = Math.max(bx1, all[i]);
      topZ = Math.max(topZ, all[i + 2]);
    }
  }
  const bodyLen = bx1 - bx0;
  let waistX = bx0 + bodyLen * 0.5;
  let narrow = Infinity;
  for (let f = 0.3; f <= 0.7; f += 0.02) {
    const x = bx0 + bodyLen * f;
    let w = 0;
    for (let i = 0; i < all.length; i += 3) {
      if (Math.abs(all[i] - x) < 0.008 && all[i + 2] > topZ * 0.35) {
        w = Math.max(w, Math.abs(all[i + 1]));
      }
    }
    if (w > 0 && w < narrow) {
      narrow = w;
      waistX = x;
    }
  }

  const cx = (waistX + bx1) / 2;
  let bodyR = 0;
  for (let i = 0; i < all.length; i += 3) {
    if (Math.abs(all[i] - cx) < 0.03 && all[i + 2] > topZ * 0.8) {
      bodyR = Math.max(bodyR, Math.abs(all[i + 1]));
    }
  }
  bodyR = Math.max(bodyR, 0.05);

  const ax = (bx0 + waistX) / 2;
  const ahl = (waistX - bx0) / 2;
  const ahw = ahl * 0.92;
  const inAbdomen = (x, y) =>
    ((x - ax) / (ahl * 1.08)) ** 2 + (y / (ahw * 1.08)) ** 2 < 1;
  const onAbdomen = (x, y) =>
    ((x - ax) / (ahl * 1.05)) ** 2 + (y / (ahl * 0.6)) ** 2 < 1;

  const sectors = [];
  for (let i = 0; i < all.length; i += 3) {
    const dx = all[i] - cx;
    const dy = all[i + 1];
    const r = Math.hypot(dx, dy);
    if (r < bodyR * 1.5 || inAbdomen(all[i], dy) || all[i + 2] > topZ * 0.38) {
      continue;
    }
    const ang = Math.atan2(dy, dx);
    let s = sectors.find(
      (q) => Math.abs(Math.atan2(Math.sin(q.a - ang), Math.cos(q.a - ang))) < 0.22
    );
    if (!s) {
      s = { a: ang, best: 0, p: new THREE.Vector3() };
      sectors.push(s);
    }
    if (r > s.best) {
      s.best = r;
      s.a = ang;
      s.p.set(all[i], all[i + 1], all[i + 2]);
    }
  }
  sectors.sort((a, b) => b.best - a.best);
  const legSectors = sectors.slice(0, 8);
  const L = legSectors.filter((s) => s.a > 0).sort((a, b) => a.a - b.a);
  const R = legSectors.filter((s) => s.a <= 0).sort((a, b) => b.a - a.a);
  const tips = knownTips
    ? Array.from(
        { length: 8 },
        (_, k) =>
          new THREE.Vector3(
            knownTips[k * 3],
            knownTips[k * 3 + 1],
            knownTips[k * 3 + 2]
          )
      )
    : [...L, ...R].map((s) => s.p.clone());

  const legs = [];
  const bones = [];
  const rootBone = new THREE.Bone();
  bones.push(rootBone);
  const abdomen = new THREE.Bone();
  abdomen.position.set(waistX, 0, topZ * 0.5);
  rootBone.add(abdomen);
  bones.push(abdomen);

  const legAng = tips.map((t) => Math.atan2(t.y, t.x - cx));
  for (let k = 0; k < tips.length; k++) {
    const tip = tips[k];
    const ang = legAng[k];
    const findKnee = (hip) => {
      const nx = -(tip.y - hip.y);
      const ny = tip.x - hip.x;
      const nl = Math.hypot(nx, ny) || 1;
      const L0 = Math.hypot(tip.x - hip.x, tip.y - hip.y);
      let knee = hip.clone().lerp(tip, 0.45).setZ(topZ * 0.8);
      let best = -Infinity;
      for (let i = 0; i < all.length; i += 3) {
        const px = all[i] - hip.x;
        const py = all[i + 1] - hip.y;
        if (Math.abs((px * nx + py * ny) / nl) > 0.025) continue;
        const along = (px * (tip.x - hip.x) + py * (tip.y - hip.y)) / L0;
        if (along < L0 * 0.18 || along > L0 * 0.75) continue;
        if (all[i + 2] > best) {
          best = all[i + 2];
          knee = new THREE.Vector3(all[i], all[i + 1], all[i + 2]);
        }
      }
      return knee;
    };
    const hipAt = (a) =>
      new THREE.Vector3(
        cx + Math.cos(a) * bodyR * 0.92,
        Math.sin(a) * bodyR * 0.92,
        topZ * 0.42
      );
    let hip = hipAt(ang);
    let knee = findKnee(hip);
    hip = hipAt(Math.atan2(knee.y, knee.x - cx));
    knee = findKnee(hip);
    const foot = tip.clone();
    const b1 = new THREE.Bone();
    b1.position.copy(hip);
    const b2 = new THREE.Bone();
    b2.position.copy(knee).sub(hip);
    b1.add(b2);
    rootBone.add(b1);
    bones.push(b1, b2);
    const d1 = knee.clone().sub(hip);
    const d2 = foot.clone().sub(knee);
    const restN = new THREE.Vector3().crossVectors(d1, d2);
    if (restN.lengthSq() < 1e-10) {
      restN
        .set(-Math.sin(ang), Math.cos(ang), 0)
        .cross(new THREE.Vector3(0, 0, 1));
    }
    const rdNorm = foot.clone().sub(hip).normalize();
    const rpVec = knee.clone().sub(hip);
    rpVec.sub(rdNorm.clone().multiplyScalar(rpVec.dot(rdNorm))).normalize();

    legs.push({
      hip,
      knee,
      foot,
      l1: d1.length(),
      l2: d2.length(),
      b1,
      b2,
      restN: restN.normalize(),
      rd: rdNorm,
      rp: rpVec,
      fx: 0,
      fy: 0,
      fz: 0,
      sx: 0,
      sy: 0,
      t: 0,
      stepping: false,
      dur: 0.14,
    });
  }

  const root = new THREE.Group();
  const uniforms = { uBlink: { value: 0 } };
  const eye = new THREE.Vector4(1, -1, 0, 1);

  geos.forEach((g, gi) => {
    const pos = g.attributes.position;
    const mp = g.attributes.mpos;
    const n = pos.count;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    const p = new THREE.Vector3();
    const c = g.attributes.color;

    for (let i = 0; i < n; i++) {
      p.set(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (
        c &&
        c.itemSize === 4 &&
        c.getW(i) < 0.3 &&
        p.x > waistX &&
        Math.hypot(p.x - cx, p.y) < bodyR * 1.2 &&
        p.z > topZ * 0.45
      ) {
        eye.x = Math.min(eye.x, mp.getY(i));
        eye.y = Math.max(eye.y, mp.getY(i));
        eye.z = Math.max(eye.z, Math.abs(mp.getX(i)));
        eye.w = Math.min(eye.w, mp.getZ(i));
      }
      const r = Math.hypot(p.x - cx, p.y);
      let done = false;
      const face = p.x > cx && Math.abs(p.y) < bodyR * 0.62;
      if (r > bodyR * 0.7 && !face && !onAbdomen(p.x, p.y)) {
        let best = -1;
        let bd = 0.07;
        let bt = 0;
        for (let k = 0; k < legs.length; k++) {
          const lg = legs[k];
          const d1 = segDist(p, lg.hip, lg.knee);
          const d2 = segDist(p, lg.knee, lg.foot);
          if (d1.d < bd) {
            bd = d1.d;
            best = k;
            bt = d1.t * 0.5;
          }
          if (d2.d < bd) {
            bd = d2.d;
            best = k;
            bt = 0.5 + d2.t * 0.5;
          }
        }
        if (best >= 0) {
          const bi = 2 + best * 2;
          const w2 = Math.min(1, Math.max(0, (bt - 0.44) / 0.12));
          const w0 = Math.min(1, Math.max(0, (0.08 - bt) / 0.08)) * (1 - w2);
          si[i * 4] = bi;
          si[i * 4 + 1] = bi + 1;
          si[i * 4 + 2] = 0;
          sw[i * 4] = (1 - w2) * (1 - w0);
          sw[i * 4 + 1] = w2;
          sw[i * 4 + 2] = w0;
          done = true;
        }
      }
      if (!done) {
        si[i * 4] = onAbdomen(p.x, p.y) ? 1 : 0;
        sw[i * 4] = 1;
      }
    }

    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    if (!g.attributes._w) {
      g.setAttribute('_w', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }

    const srcMat = meshes[gi].material;
    const hasColor = Boolean(c && c.itemSize === 4);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: hasColor,
      map: hasColor ? null : (srcMat.map ?? null),
      roughness: 1,
      metalness: 0,
      envMapIntensity: 1,
    });
    const proj = hasColor && top && front ? 1 : 0;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTop = { value: top };
      sh.uniforms.uFront = { value: front };
      sh.uniforms.uBlink = uniforms.uBlink;
      sh.uniforms.uEye = { value: eye };
      sh.uniforms.uProj = { value: proj };
      sh.vertexShader =
        SKIN_VERT +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvMpos = mpos;\nvW = _w;'
        );
      sh.fragmentShader =
        SKIN_FRAG +
        sh.fragmentShader
          .replace(
            'vec4 diffuseColor = vec4( diffuse, opacity );',
            hasColor
              ? SKIN_COLOR
              : 'vec4 diffuseColor = vec4( diffuse, opacity );'
          )
          .replace('#include <color_fragment>', '')
          .replace(
            '#include <roughnessmap_fragment>',
            hasColor
              ? 'float roughnessFactor = clamp(mix(0.08, 0.92, rough), 0.06, 1.0);'
              : '#include <roughnessmap_fragment>'
          );
    };

    const sm = new THREE.SkinnedMesh(g, mat);
    sm.castShadow = true;
    sm.frustumCulled = false;
    root.add(sm);
  });

  const first = root.children[0];
  first.add(rootBone);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  for (const sm of root.children) sm.bind(skeleton, new THREE.Matrix4());
  eye.x += (eye.y - eye.x) * 0.02;

  return {
    root,
    legs,
    abdomen,
    uniforms,
    spinneret: new THREE.Vector3(bx0 + 0.01, 0, topZ * 0.4),
    headFront: new THREE.Vector3(bx1, 0, topZ * 0.7),
    bodyLen,
  };
}

const isTyping = (el) =>
  Boolean(
    el &&
      (el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.isContentEditable)
  );

function mulberry(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const DEFAULT_TIPS = [
  0.5, 0.16, 0.03, 0.4, 0.23, 0.11, 0.02, 0.42, 0.04, -0.44, 0.31, 0.01, 0.5,
  -0.15, 0.03, 0.5, -0.24, 0.02, 0.32, -0.42, 0.02, -0.44, -0.34, 0.01,
];

// Extracted verbatim from embedded base64 assets into public/assets/
const DEFAULT_MODEL = '/assets/spider.glb';
const DEFAULT_TOP = '/assets/spider-top.webp';
const DEFAULT_FACE = '/assets/spider-face.webp';

export default function SilkSpiderCursor({
  anchorSelector = '[data-silk-anchor]',
  enterAnchorSelector = '',
  modelSrc = DEFAULT_MODEL,
  topTextureSrc,
  faceTextureSrc,
  size,
  silkColor = '#e4e4e7',
  bounceColor = '#18181b',
  shadowColor = '#000000',
  maxThreads = 120,
  fly = true,
  sleepAfter = 4500,
  enter = true,
  seedWebs = 0,
  clearKeys = ['Delete', 'Backspace'],
  position = 'fixed',
  zIndex = 45,
  maxDpr = 2,
  className = '',
}) {
  const wrapRef = React.useRef(null);
  const silkRef = React.useRef(null);
  const glRef = React.useRef(null);
  const opts = React.useRef({
    anchorSelector,
    enterAnchorSelector,
    size,
    silkColor,
    maxThreads,
    fly,
    sleepAfter,
    enter,
    clearKeys,
  });

  React.useEffect(() => {
    opts.current = {
      anchorSelector,
      enterAnchorSelector,
      size,
      silkColor,
      maxThreads,
      fly,
      sleepAfter,
      enter,
      clearKeys,
    };
  }, [
    anchorSelector,
    enterAnchorSelector,
    size,
    silkColor,
    maxThreads,
    fly,
    sleepAfter,
    enter,
    clearKeys,
  ]);

  React.useEffect(() => {
    const wrap = wrapRef.current;
    const silkCanvas = silkRef.current;
    const glCanvas = glRef.current;
    if (!wrap || !silkCanvas || !glCanvas) return;
    const ctx = silkCanvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = mulberry(0x5eed);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: glCanvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.4;

    const hemi = new THREE.HemisphereLight(
      0xfff6ec,
      new THREE.Color(bounceColor),
      0.55
    );
    hemi.position.set(0, 0, 1);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e8, 2.0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.6;
    scene.add(key, key.target);

    const rim = new THREE.DirectionalLight(0xd4d4d8, 0.85);
    scene.add(rim, rim.target);

    const camera = new THREE.PerspectiveCamera(20, 1, 1, 20000);
    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({
        color: new THREE.Color(shadowColor),
        opacity: 0.42,
      })
    );
    catcher.receiveShadow = true;
    scene.add(catcher);

    const blobCanvas = document.createElement('canvas');
    blobCanvas.width = blobCanvas.height = 64;
    const bctx = blobCanvas.getContext('2d');
    const bg = bctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    bg.addColorStop(0, 'rgba(0,0,0,0.55)');
    bg.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 64, 64);

    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(blobCanvas),
        transparent: true,
        depthWrite: false,
        color: new THREE.Color(shadowColor),
      })
    );
    blob.position.z = 0.2;
    scene.add(blob);

    const body = new THREE.Group();
    scene.add(body);
    let rig = null;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let S = 180;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      silkCanvas.width = Math.round(W * dpr);
      silkCanvas.height = Math.round(H * dpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      const fov = camera.fov * (Math.PI / 180);
      const dist = H / 2 / Math.tan(fov / 2);
      camera.aspect = W / H;
      camera.position.set(W / 2, -H / 2, dist);
      camera.near = dist * 0.5;
      camera.far = dist * 1.6;
      camera.lookAt(W / 2, -H / 2, 0);
      camera.updateProjectionMatrix();
      S = opts.current.size ?? clamp(Math.min(W, H * 1.4) * 0.22, 150, 300);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const resolveEnterPoint = () => {
      const sel = opts.current.enterAnchorSelector;
      const el = sel ? document.querySelector(sel) : null;
      if (el) {
        const r = el.getBoundingClientRect();
        const wr = wrap.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const topX = r.left - wr.left + r.width * 0.5;
          const topY = r.bottom - wr.top - 2;
          return {
            x: topX,
            topY,
            y: Math.min(H * 0.24, topY + Math.max(76, S * 1.9)),
          };
        }
      }
      const fallbackX = W * 0.84;
      return { x: fallbackX, topY: 56, y: Math.min(H * 0.24, 150) };
    };

    const enterPt = resolveEnterPoint();

    const sp = {
      x: enterPt.x,
      y: enterPt.topY,
      vx: 0,
      vy: 0,
      th: Math.PI / 2,
      pitch: 0,
      roll: 0,
      z: 0,
      vz: 0,
      mode: reduced ? 'idle' : opts.current.enter ? 'enter' : 'idle',
      t: 0,
      idleT: 0,
      blink: 0,
      sleep: 0,
      eyesClosed: 0,
      wake: 0,
      preferGroup: 0,
      ik: 0,
      enterX: enterPt.x,
      enterTopY: enterPt.topY,
      enterY: enterPt.y,
      landed: false,
    };
    if (sp.mode !== 'enter') {
      sp.x = enterPt.x;
      sp.y = enterPt.y;
      sp.landed = true;
    }
    const ptr = { x: sp.x, y: sp.y, has: false, lastMove: -1e9, ix: 0, iy: 0 };

    const silk = createSilk();
    let drag = null;
    let dragEl = null;
    let tackX = 0;
    let tackY = 0;
    let dropLine = null;
    let dropKillTimer = null;
    let anchorEls = [];
    let anchorScan = 0;
    const rects = new Map();

    const scanAnchors = () => {
      const root =
        position === 'fixed' ? document : (wrap.parentElement ?? document);
      anchorEls = Array.from(root.querySelectorAll(opts.current.anchorSelector));
    };
    scanAnchors();

    const toPage = (local, out) => {
      out.copy(local).applyMatrix4(rig ? rig.root.matrixWorld : body.matrixWorld);
      out.y = -out.y;
      return out;
    };
    const spinPage = new THREE.Vector3();
    const headPage = new THREE.Vector3();

    const anchorAt = (x, y, el) => {
      if (!el) return silk.addAnchor({ el: null, u: 0, v: 0, sx: x, sy: y });
      const r = rects.get(el);
      return silk.addAnchor({
        el,
        u: (x - r.left) / Math.max(1, r.width),
        v: (y - r.top) / Math.max(1, r.height),
        sx: x,
        sy: y,
      });
    };

    const startDrag = (x, y, el) => {
      const t = silk.newThread(el);
      const a = silk.particle(x, y, anchorAt(x, y, el));
      const s = silk.particle(
        x,
        y,
        silk.addAnchor({ el: null, u: 0, v: 0, sx: x, sy: y })
      );
      if (a < 0 || s < 0) return null;
      t.owned.push(a, s);
      t.parts.push(a, s);
      t.cons.push(silk.constraint(a, s, 0.5));
      t.born = sp.t;
      drag = t;
      dragEl = el;
      tackX = x;
      tackY = y;
      return t;
    };

    const dragSpinner = (t) => t.parts[t.parts.length - 1];

    const feedDrag = (x, y) => {
      if (!drag) return;
      const s = dragSpinner(drag);
      const an = silk.anchors[silk.PIN[s]];
      if (an) {
        an.sx = x;
        an.sy = y;
      }
      const prev = drag.parts[drag.parts.length - 2];
      const seg = Math.max(10, S * 0.07);
      const d = Math.hypot(x - silk.X[prev], y - silk.Y[prev]);
      if (d > seg && drag.parts.length < 60) {
        silk.unpin(s);
        silk.X[s] = silk.PX[s] = x;
        silk.Y[s] = silk.PY[s] = y;
        const c = drag.cons[drag.cons.length - 1];
        silk.CR[c] = d;
        const ns = silk.particle(
          x,
          y,
          silk.addAnchor({ el: null, u: 0, v: 0, sx: x, sy: y })
        );
        if (ns < 0) return;
        drag.owned.push(ns);
        drag.parts.push(ns);
        drag.cons.push(silk.constraint(s, ns, 0.5));
      } else {
        silk.CR[drag.cons[drag.cons.length - 1]] = Math.max(0.5, d);
      }
    };

    const setThreads = () => silk.threads.filter((t) => t.state === 1);

    const lay = (a, b, el) => {
      const t = silk.newThread(el);
      silk.span(t, a, b, Math.max(12, S * 0.08), 0.02 + rand() * 0.05);
      t.state = 1;
      t.born = -10;
      silk.sprinkleDew(t, rand, Math.sqrt(S / 220));
      return t;
    };

    const bridgeFrom = (t) => {
      const mid = t.parts[Math.floor(t.parts.length / 2)];
      let best = -1;
      let bd = S * 1.1;
      let host = null;
      for (const o of setThreads()) {
        if (o === t || o.parts.length < 4) continue;
        for (let k = 1; k < o.parts.length - 1; k++) {
          const p = o.parts[k];
          const d = Math.hypot(silk.X[p] - silk.X[mid], silk.Y[p] - silk.Y[mid]);
          if (d < bd && d > S * 0.18) {
            bd = d;
            best = p;
            host = o;
          }
        }
      }
      if (best < 0 || !host) return;
      const b = lay(mid, best, null);
      b.born = sp.t;
      b.hostIds.push(t.id, host.id);
    };

    const seed = (n) => {
      const els = anchorEls.filter((e) => {
        const r = rects.get(e);
        return !!r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < H;
      });
      if (els.length < 2) return;
      const pt = (el) => {
        const r = rects.get(el);
        return [
          r.left + r.width * (0.15 + rand() * 0.7),
          r.top + r.height * (0.08 + rand() * 0.45),
        ];
      };
      const made = [];
      for (let k = 0, tries = 0; k < n && tries < n * 12; tries++) {
        const A = els[Math.floor(rand() * els.length)];
        const ra = rects.get(A);
        const near = els.filter((e) => {
          if (e === A) return false;
          const r = rects.get(e);
          const d = Math.hypot(
            r.left + r.width / 2 - ra.left - ra.width / 2,
            r.top + r.height / 2 - ra.top - ra.height / 2
          );
          return d > S * 0.4 && d < Math.min(W, H) * 0.6;
        });
        if (!near.length) continue;
        const B = near[Math.floor(rand() * near.length)];
        const [ax, ay] = pt(A);
        const [bx, by] = pt(B);
        const pa = silk.particle(ax, ay, anchorAt(ax, ay, A));
        const pb = silk.particle(bx, by, anchorAt(bx, by, B));
        if (pa < 0 || pb < 0) break;
        const t = lay(pa, pb, A);
        t.owned.push(pa, pb);
        made.push(t);
        k++;
      }
      for (const t of made) if (rand() < 0.6) bridgeFrom(t);
    };
    let seeded = reduced || seedWebs <= 0;

    const kill = (t, burst) => {
      if (t.state === 2) return;
      t.state = 2;
      t.dieT = 0;
      for (const o of silk.threads) if (o.hostIds.includes(t.id)) kill(o, burst);
      for (const p of t.parts) {
        silk.unpin(p);
        if (burst) {
          silk.PX[p] = silk.X[p] - (rand() - 0.5) * 6;
          silk.PY[p] = silk.Y[p] + 1 + rand() * 3;
        }
      }
    };

    const attach = (x, y, el) => {
      if (!drag) return;
      const t = drag;
      const s = dragSpinner(t);
      const a0 = t.parts[0];
      const straight = Math.hypot(silk.X[a0] - x, silk.Y[a0] - y);
      if (straight < S * 0.1) {
        silk.freeThread(t);
        silk.threads.splice(silk.threads.indexOf(t), 1);
        drag = null;
        startDrag(x, y, el);
        return;
      }
      const an = silk.anchors[silk.PIN[s]];
      if (an) {
        const r = rects.get(el);
        an.el = el;
        an.u = (x - r.left) / Math.max(1, r.width);
        an.v = (y - r.top) / Math.max(1, r.height);
      }
      const parts = t.parts;
      const n = parts.length;
      for (let k = 1; k < n - 1; k++) {
        const p = parts[k];
        const f = k / (n - 1);
        silk.X[p] = silk.X[a0] + (x - silk.X[a0]) * f + (rand() - 0.5) * 3;
        silk.Y[p] = silk.Y[a0] + (y - silk.Y[a0]) * f;
        silk.PX[p] = silk.X[p] + (rand() - 0.5) * 2;
        silk.PY[p] = silk.Y[p] - 4 * Math.sin(Math.PI * f);
      }
      const slack = 0.015 + rand() * 0.05;
      const rest = (straight * (1 + slack)) / (n - 1);
      for (const c of t.cons) silk.CR[c] = rest;
      t.state = 1;
      t.born = sp.t;
      silk.sprinkleDew(t, rand, Math.sqrt(S / 220));
      drag = null;

      if (rand() < 0.75) bridgeFrom(t);
      const live = setThreads();
      const over = live.length - opts.current.maxThreads;
      for (let k = 0; k < over; k++) kill(live[k], false);
      startDrag(x, y, el);
    };

    const wake = () => {
      sp.mode = 'walk';
      sp.idleT = 0;
      sp.wake = 1;
      sp.vz += S * 0.7;
    };

    const clearAll = () => {
      for (const t of silk.threads) kill(t, true);
      drag = null;
      dragEl = null;
      if (sp.mode === 'sleep') wake();
      sp.vz += S * 0.9;
    };

    const flyS = {
      on: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      t: 0,
      caught: -1,
      wrapped: 0,
      next: 9 + rand() * 6,
      seed: 0,
      cx: 0,
      cy: 0,
    };
    const cocoons = [];

    const onMove = (x, y) => {
      const r = wrap.getBoundingClientRect();
      const nx = x - r.left;
      const ny = y - r.top;
      if (!ptr.has || Math.hypot(nx - ptr.x, ny - ptr.y) > 0.5) {
        ptr.lastMove = sp.t;
      }
      ptr.x = nx;
      ptr.y = ny;
      ptr.has = true;
    };
    const pm = (e) => onMove(e.clientX, e.clientY);
    const tm = (e) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };
    const kd = (e) => {
      if (!opts.current.clearKeys.includes(e.key)) return;
      if (isTyping(document.activeElement)) return;
      if (!silk.threads.length) return;
      clearAll();
    };
    window.addEventListener('pointermove', pm, { passive: true });
    window.addEventListener('pointerdown', pm, { passive: true });
    window.addEventListener('touchstart', tm, { passive: true });
    window.addEventListener('touchmove', tm, { passive: true });
    window.addEventListener('keydown', kd);

    let disposed = false;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const placeFeet = () => {
      if (!rig) return;
      const c = Math.cos(sp.th);
      const s = Math.sin(sp.th);
      for (const lg of rig.legs) {
        const lx = lg.foot.x * S;
        const ly = -lg.foot.y * S;
        lg.fx = sp.x + lx * c - ly * s;
        lg.fy = sp.y + lx * s + ly * c;
        lg.fz = 0;
      }
    };

    const texLoader = new THREE.TextureLoader();
    const loadTex = (src) =>
      new Promise((done) => {
        if (!src) return done(null);
        texLoader.load(
          src,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 4;
            done(t);
          },
          undefined,
          () => done(null)
        );
      });

    const own = modelSrc === DEFAULT_MODEL;
    Promise.all([
      loadTex(own ? (topTextureSrc ?? DEFAULT_TOP) : (topTextureSrc ?? '')),
      loadTex(own ? (faceTextureSrc ?? DEFAULT_FACE) : (faceTextureSrc ?? '')),
    ]).then(([top, front]) => {
      if (disposed || !modelSrc) return;
      loader.load(
        modelSrc,
        (gltf) => {
          if (disposed) return;
          rig = buildRig(gltf.scene, top, front, own ? DEFAULT_TIPS : null);
          body.add(rig.root);
          placeFeet();
        },
        undefined,
        () => {}
      );
    });

    const knee = [0, 0, 0, 0, 0, 0];
    const qA = new THREE.Quaternion();
    const qB = new THREE.Quaternion();
    const mA = new THREE.Matrix4();
    const mB = new THREE.Matrix4();
    const inv = new THREE.Matrix4();
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vN = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const nd1 = new THREE.Vector3();
    const nd2 = new THREE.Vector3();
    const fb2 = new THREE.Vector3();
    const qS = new THREE.Quaternion();
    const qT = new THREE.Quaternion();

    const frameRot = (d, n, d2, n2, out) => {
      const b1 = vC.crossVectors(n, d).normalize();
      mA.makeBasis(d, n, b1);
      const b2 = fb2.crossVectors(n2, d2).normalize();
      mB.makeBasis(d2, n2, b2);
      mA.transpose();
      mB.multiply(mA);
      return out.setFromRotationMatrix(mB);
    };

    const pluck = (x, y) => {
      const r = S * 0.08;
      for (const t of silk.threads) {
        if (t.state !== 1) continue;
        for (const p of t.parts) {
          if (silk.INV[p] === 0) continue;
          const d = Math.hypot(silk.X[p] - x, silk.Y[p] - y);
          if (d < r) silk.PY[p] -= 2.2 * (1 - d / r);
        }
      }
    };

    const updateLegs = (dt) => {
      if (!rig) return;
      const c = Math.cos(sp.th);
      const s = Math.sin(sp.th);
      const speed = Math.hypot(sp.vx, sp.vy);
      const walking = sp.mode === 'walk' || sp.mode === 'hunt';
      const tuck = sp.sleep;
      const dur = clamp(0.187 - (speed / Math.max(60, S)) * 0.033, 0.073, 0.187);
      const lead = dur * 0.95;
      const thresh = (walking ? 0.1 : 0.045) * S;
      const hang = sp.mode === 'enter' && !sp.landed;
      const errs = [];
      const homes = [];

      for (let i = 0; i < rig.legs.length; i++) {
        const lg = rig.legs[i];
        const k = 1 - tuck * 0.22;
        const lx = lg.foot.x * S * k;
        const ly = -lg.foot.y * S * k;
        const hx = sp.x + lx * c - ly * s + sp.vx * lead;
        const hy = sp.y + lx * s + ly * c + sp.vy * lead;
        homes.push(hx, hy);
        errs.push(Math.hypot(lg.fx - hx, lg.fy - hy));
        if (errs[i] > S * 0.6) {
          lg.fx = hx;
          lg.fy = hy;
          lg.stepping = false;
          errs[i] = 0;
        }
      }

      if (!hang) {
        const stepping = [false, false];
        for (let i = 0; i < 8; i++) {
          if (rig.legs[i].stepping) stepping[GROUP[i]] = true;
        }
        for (const g of [sp.preferGroup, 1 - sp.preferGroup]) {
          if (stepping[0] || stepping[1]) break;
          let worst = 0;
          for (let i = 0; i < 8; i++) {
            if (GROUP[i] === g) worst = Math.max(worst, errs[i]);
          }
          if (worst > thresh) {
            for (let i = 0; i < 8; i++) {
              if (GROUP[i] !== g || errs[i] < thresh * 0.3) continue;
              const lg = rig.legs[i];
              lg.stepping = true;
              lg.t = 0;
              lg.dur = dur * (0.9 + rand() * 0.2);
              lg.sx = lg.fx;
              lg.sy = lg.fy;
            }
            sp.preferGroup = 1 - g;
            stepping[g] = true;
          }
        }
      }

      for (let i = 0; i < rig.legs.length; i++) {
        const lg = rig.legs[i];
        if (hang) {
          const k = 0.62;
          const lx = lg.foot.x * S * k;
          const ly = -lg.foot.y * S * k;
          lg.fx = sp.x + lx * c - ly * s;
          lg.fy = sp.y + lx * s + ly * c;
          lg.fz = S * (0.05 + 0.025 * Math.sin(sp.t * 5 + i * 1.7));
          continue;
        }
        if (lg.stepping) {
          lg.t += dt / lg.dur;
          const f = Math.min(1, lg.t);
          const e = f * f * (3 - 2 * f);
          lg.fx = lg.sx + (homes[i * 2] - lg.sx) * e;
          lg.fy = lg.sy + (homes[i * 2 + 1] - lg.sy) * e;
          lg.fz =
            Math.sin(Math.PI * f) *
            S *
            (0.05 + Math.min(0.04, (speed / S) * 0.01));
          if (f >= 1) {
            lg.stepping = false;
            lg.fz = 0;
            pluck(lg.fx, lg.fy);
          }
        } else {
          lg.fz += (0 - lg.fz) * damp(20, dt);
        }
      }

      const facing =
        sp.mode === 'idle' && Math.abs(angDiff(sp.th, Math.PI / 2)) < 0.3;
      const ikTo = hang || sp.mode === 'sleep' || facing ? 0 : 1;
      sp.ik += (ikTo - sp.ik) * damp(ikTo ? 10 : 5, dt);
      if (sp.ik < 0.5) {
        for (let i = 0; i < rig.legs.length; i++) {
          const lg = rig.legs[i];
          lg.fx = homes[i * 2] - sp.vx * lead;
          lg.fy = homes[i * 2 + 1] - sp.vy * lead;
          lg.fz = 0;
          lg.stepping = false;
        }
      }

      rig.root.updateMatrixWorld(true);
      inv.copy(rig.root.matrixWorld).invert();
      const w = sp.ik;
      for (let i = 0; i < rig.legs.length; i++) {
        const lg = rig.legs[i];
        if (w < 0.001) {
          lg.b1.quaternion.identity();
          lg.b2.quaternion.identity();
        } else {
          vA.set(lg.fx, -lg.fy, lg.fz).applyMatrix4(inv);
          vC.copy(vA).sub(lg.hip).normalize();
          qS.setFromUnitVectors(lg.rd, vC);
          vB.copy(lg.rp).applyQuaternion(qS);
          solveKnee(
            lg.hip.x,
            lg.hip.y,
            lg.hip.z,
            vA.x,
            vA.y,
            vA.z,
            lg.l1,
            lg.l2,
            vB.x,
            vB.y,
            vB.z,
            knee
          );
          const d1 = vA
            .set(
              lg.knee.x - lg.hip.x,
              lg.knee.y - lg.hip.y,
              lg.knee.z - lg.hip.z
            )
            .normalize();
          const d2 = vB
            .set(
              lg.foot.x - lg.knee.x,
              lg.foot.y - lg.knee.y,
              lg.foot.z - lg.knee.z
            )
            .normalize();
          nd1
            .set(knee[0] - lg.hip.x, knee[1] - lg.hip.y, knee[2] - lg.hip.z)
            .normalize();
          nd2
            .set(knee[3] - knee[0], knee[4] - knee[1], knee[5] - knee[2])
            .normalize();
          const nn = vN.crossVectors(nd1, nd2);
          if (nn.lengthSq() < 1e-8) nn.copy(lg.restN);
          nn.normalize();
          frameRot(d1, lg.restN, nd1, nn, qA);
          frameRot(d2, lg.restN, nd2, nn, qB);
          qB.premultiply(qT.copy(qA).invert());
          lg.b1.quaternion.identity().slerp(qA, w);
          lg.b2.quaternion.identity().slerp(qB, w);
        }
        if (hang) {
          qT.setFromAxisAngle(lg.restN, Math.sin(sp.t * 5 + i * 1.7) * 0.14);
          lg.b1.quaternion.multiply(qT);
          qT.setFromAxisAngle(
            lg.restN,
            Math.sin(sp.t * 5 + i * 1.7 + 0.8) * 0.2
          );
          lg.b2.quaternion.multiply(qT);
        }
      }
    };

    const updateSpider = (dt) => {
      sp.t += dt;
      const o = opts.current;
      if (sp.mode === 'enter') {
        const t = sp.t;
        const dropT = 1.65;
        const p = Math.min(1, t / dropT);
        const ease = 1 - Math.pow(1 - p, 3);
        sp.x = sp.enterX + Math.sin(t * 2.1) * S * 0.04 * Math.exp(-t * 0.5);
        sp.y = sp.enterTopY + (sp.enterY - sp.enterTopY) * ease;
        if (t > dropT) {
          sp.y +=
            Math.sin((t - dropT) * 9) * S * 0.07 * Math.exp(-(t - dropT) * 3);
        }
        sp.th = Math.PI / 2 + Math.sin(t * 1.3) * 0.22 * Math.exp(-t * 0.4);
        sp.pitch += (0.55 - sp.pitch) * damp(3, dt);
        if (!dropLine) {
          const tl = silk.newThread(null);
          const a = silk.particle(
            sp.enterX,
            sp.enterTopY,
            silk.addAnchor({ el: null, u: 0, v: 0, sx: sp.enterX, sy: sp.enterTopY })
          );
          const b = silk.particle(
            sp.enterX,
            sp.enterTopY + 1,
            silk.addAnchor({ el: null, u: 0, v: 0, sx: sp.enterX, sy: sp.enterTopY + 1 })
          );
          tl.owned.push(a, b);
          tl.parts.push(a, b);
          tl.cons.push(silk.constraint(a, b, 1));
          tl.state = 1;
          dropLine = tl;
        }
        if (t > 2.45 && !sp.landed) {
          sp.landed = true;
          if (dropLine) {
            const end = dropLine.parts[dropLine.parts.length - 1];
            silk.unpin(end);
            silk.PY[end] = silk.Y[end] + 14;
            const tl = dropLine;
            dropKillTimer = setTimeout(() => kill(tl, false), 650);
          }
          sp.mode = 'idle';
          sp.idleT = 0.4;
          sp.vx = sp.vy = 0;
          placeFeet();
          ptr.x = sp.x;
          ptr.y = sp.y;
        }
        return;
      }

      const moved = ptr.has && sp.t - ptr.lastMove < 0.25;
      const huntFly =
        !reduced &&
        flyS.on &&
        flyS.caught >= 0 &&
        !moved &&
        sp.t - ptr.lastMove > 1.2;
      let tx = ptr.x;
      let ty = ptr.y;
      if (huntFly) {
        tx = silk.X[flyS.caught];
        ty = silk.Y[flyS.caught];
      }
      if (reduced) {
        tx = sp.x;
        ty = sp.y;
      }
      const dx = tx - sp.x;
      const dy = ty - sp.y;
      const dist = Math.hypot(dx, dy);

      if (sp.mode === 'sleep') {
        if (
          (moved && Math.hypot(ptr.x - ptr.ix, ptr.y - ptr.iy) > 4) ||
          (huntFly && flyS.t > 1.5)
        ) {
          wake();
        }
      } else if (moved || huntFly || dist > S * 0.12) {
        if (sp.mode !== 'walk' && sp.mode !== 'hunt') {
          sp.mode = 'walk';
          sp.idleT = 0;
        }
        if (huntFly) sp.mode = 'hunt';
        else if (sp.mode === 'hunt') sp.mode = 'walk';
      }

      if (sp.mode === 'walk' || sp.mode === 'hunt') {
        const maxV = Math.max(570, S * 3.375);
        const stop = sp.mode === 'hunt' ? S * 0.32 : 4;
        let want = Math.min(maxV, Math.max(0, dist - stop) * 4.35);
        const head = Math.atan2(dy, dx);
        const err = Math.abs(angDiff(sp.th, head));
        want *= clamp(Math.cos(err) * 1.4, 0.38, 1);
        const ux = dist > 0.001 ? dx / dist : 0;
        const uy = dist > 0.001 ? dy / dist : 0;
        sp.vx += (ux * want - sp.vx) * damp(9, dt);
        sp.vy += (uy * want - sp.vy) * damp(9, dt);
        const speed = Math.hypot(sp.vx, sp.vy);
        if (dist > 6) {
          const turn = angDiff(sp.th, head);
          sp.th +=
            clamp(turn, -10.5 * dt, 10.5 * dt) *
            Math.min(1, 0.5 + speed / Math.max(18, S * 0.3));
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.pitch += (0 - sp.pitch) * damp(9, dt);
        if (!moved && dist <= stop + 6 && speed < S * 0.06) {
          if (sp.mode === 'hunt') {
            flyS.wrapped += dt;
          } else {
            sp.mode = 'idle';
            sp.idleT = 0;
            ptr.ix = ptr.x;
            ptr.iy = ptr.y;
          }
        }
      } else {
        sp.vx += (0 - sp.vx) * damp(10, dt);
        sp.vy += (0 - sp.vy) * damp(10, dt);
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      }

      if (sp.mode === 'idle') {
        sp.idleT += dt;
        const face = Math.PI / 2;
        if (sp.idleT > 0.15) {
          sp.th += clamp(angDiff(sp.th, face), -4 * dt, 4 * dt);
        }
        const facing = Math.abs(angDiff(sp.th, face)) < 0.3;
        const rearTo = facing ? (reduced ? 0.6 : 0.85) : 0;
        sp.pitch += (rearTo - sp.pitch) * damp(4, dt);
        const bt = sp.idleT - 1.0;
        sp.blink =
          bt > 0 && bt < 0.18
            ? Math.sin((bt / 0.18) * Math.PI)
            : bt > 0.34 && bt < 0.52
              ? Math.sin(((bt - 0.34) / 0.18) * Math.PI)
              : 0;
        if (reduced) sp.blink = Math.max(0, Math.sin(sp.t * 0.9) * 40 - 39);
        if (!reduced && sp.idleT * 1000 > o.sleepAfter) {
          sp.mode = 'sleep';
          ptr.ix = ptr.x;
          ptr.iy = ptr.y;
        }
      }
      const sleeping = sp.mode === 'sleep';
      sp.sleep += ((sleeping ? 1 : 0) - sp.sleep) * damp(sleeping ? 1.4 : 7, dt);
      if (sleeping) sp.pitch += (0 - sp.pitch) * damp(2.5, dt);
      sp.eyesClosed = Math.max(sp.blink, sp.sleep);
      sp.wake = Math.max(0, sp.wake - dt * 2);

      sp.vz += (-sp.z * 160 - sp.vz * 14) * dt;
      sp.z += sp.vz * dt;
      const lat = -Math.sin(sp.th) * sp.vx + Math.cos(sp.th) * sp.vy;
      sp.roll += (clamp(-lat / (S * 30), -0.12, 0.12) - sp.roll) * damp(6, dt);
    };

    const placeBody = () => {
      const breathe = Math.sin(sp.t * (sp.sleep > 0.5 ? 1.6 : 2.6)) * 0.004;
      body.position.set(sp.x, -sp.y, sp.z - sp.sleep * S * 0.025);
      body.rotation.set(0, 0, 0);
      body.rotation.order = 'ZYX';
      body.rotation.z = -sp.th;
      body.rotation.y = -sp.pitch * 0.85;
      body.rotation.x = sp.roll;
      if (rig) {
        rig.root.scale.setScalar(S);
        const th = sp.pitch * 0.85;
        const px = (rig.legs[3].foot.x + rig.legs[7].foot.x) * 0.5 * S;
        rig.root.position.set(px * (Math.cos(th) - 1), 0, -px * Math.sin(th));
        rig.abdomen.rotation.y =
          sp.pitch * 0.5 +
          Math.sin(sp.t * 7) * 0.01 * Math.min(1, Math.hypot(sp.vx, sp.vy) / S);
        rig.abdomen.scale.setScalar(1 + breathe);
        rig.uniforms.uBlink.value = sp.eyesClosed;
      }
      body.updateMatrixWorld(true);
      if (rig) {
        toPage(rig.spinneret, spinPage);
        toPage(rig.headFront, headPage);
      } else {
        spinPage.set(
          sp.x - Math.cos(sp.th) * S * 0.2,
          sp.y - Math.sin(sp.th) * S * 0.2,
          0
        );
        headPage.set(
          sp.x + Math.cos(sp.th) * S * 0.15,
          sp.y + Math.sin(sp.th) * S * 0.15,
          0
        );
      }
    };

    const updateWebs = () => {
      if (reduced) return;
      if (dropLine && !sp.landed) {
        const end = dropLine.parts[dropLine.parts.length - 1];
        const an = silk.anchors[silk.PIN[end]];
        if (an) {
          an.sx = spinPage.x;
          an.sy = spinPage.y;
        }
        const a = dropLine.parts[0];
        silk.CR[dropLine.cons[0]] = Math.max(
          1,
          Math.hypot(spinPage.x - silk.X[a], spinPage.y - silk.Y[a])
        );
        return;
      }
      if (!sp.landed) return;
      const x = spinPage.x;
      const y = spinPage.y;
      let el = null;
      let area = Infinity;
      for (const e of anchorEls) {
        const r = rects.get(e);
        if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) {
          continue;
        }
        const a = r.width * r.height;
        if (a < area) {
          area = a;
          el = e;
        }
      }
      const walking = Math.hypot(sp.vx, sp.vy) > S * 0.1;
      if (!drag) {
        if (el && walking) startDrag(x, y, el);
        return;
      }
      feedDrag(x, y);
      if (el && walking) {
        const r = rects.get(el);
        const big = Math.max(r.width, r.height) > S * 1.3;
        if (el !== dragEl) attach(x, y, el);
        else if (big && Math.hypot(x - tackX, y - tackY) > S * 0.42) {
          attach(x, y, el);
        }
      }
      if (drag && silk.length(drag) > Math.hypot(W, H) * 0.9) {
        const t = drag;
        drag = null;
        dragEl = null;
        kill(t, false);
      }
    };

    const updateFly = (dt) => {
      if (reduced || !opts.current.fly) return;
      const f = flyS;
      if (!f.on) {
        f.next -= dt;
        if (f.next <= 0 && setThreads().length >= 3) {
          f.on = true;
          f.cx = 0;
          f.t = 0;
          f.caught = -1;
          f.wrapped = 0;
          f.seed = rand() * 100;
          const side = rand() < 0.5 ? -1 : 1;
          f.x = side < 0 ? -20 : W + 20;
          f.y = H * (0.15 + rand() * 0.6);
          f.vx = -side * 90;
          f.vy = 0;
        }
        return;
      }
      f.t += dt;
      if (f.caught < 0) {
        const n = f.seed;
        const ax =
          Math.sin(f.t * 1.7 + n) * 260 + Math.sin(f.t * 4.3 + n * 2) * 140;
        const ay =
          Math.cos(f.t * 1.3 + n * 3) * 220 + Math.sin(f.t * 5.1 + n) * 120;
        if (f.cx === 0 || rand() < dt * 0.4) {
          const live = setThreads();
          const t = live[Math.floor(rand() * live.length)];
          if (t) {
            const p = t.parts[Math.floor(t.parts.length / 2)];
            f.cx = silk.X[p];
            f.cy = silk.Y[p];
          }
        }
        const gx = f.cx || W * 0.5;
        const gy = f.cy || H * 0.45;
        f.vx += (ax + (gx - f.x) * 0.9) * dt;
        f.vy += (ay + (gy - f.y) * 0.9) * dt;
        const v = Math.hypot(f.vx, f.vy);
        const maxV = 230;
        if (v > maxV) {
          f.vx *= maxV / v;
          f.vy *= maxV / v;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.t > 1.2) {
          for (const t of silk.threads) {
            if (t.state !== 1) continue;
            for (let k = 1; k < t.parts.length - 1; k++) {
              const p = t.parts[k];
              const q = t.parts[k + 1];
              const ex = silk.X[q] - silk.X[p];
              const ey = silk.Y[q] - silk.Y[p];
              const u = clamp(
                ((f.x - silk.X[p]) * ex + (f.y - silk.Y[p]) * ey) /
                  (ex * ex + ey * ey || 1),
                0,
                1
              );
              if (
                Math.hypot(silk.X[p] + ex * u - f.x, silk.Y[p] + ey * u - f.y) <
                  6 &&
                silk.INV[p] > 0
              ) {
                f.caught = p;
                silk.PY[p] -= 6;
                break;
              }
            }
            if (f.caught >= 0) break;
          }
        }
        if (f.t > 16 || f.x < -60 || f.x > W + 60 || f.y < -60 || f.y > H + 60) {
          if (f.t > 3) {
            f.on = false;
            f.next = 14 + rand() * 10;
          }
        }
      } else {
        f.x = silk.X[f.caught];
        f.y = silk.Y[f.caught];
        if (silk.INV[f.caught] > 0 && f.wrapped < 0.01 && rand() < 0.12) {
          silk.PX[f.caught] += (rand() - 0.5) * 3;
          silk.PY[f.caught] += (rand() - 0.5) * 3;
        }
        const hostAlive = silk.threads.some(
          (t) => t.state === 1 && t.parts.includes(f.caught)
        );
        if (!hostAlive) {
          f.on = false;
          f.next = 12 + rand() * 10;
        } else if (f.wrapped > 1.6) {
          cocoons.push({ p: f.caught, t: 0, th: rand() * Math.PI });
          f.on = false;
          f.next = 16 + rand() * 12;
          if (sp.mode === 'hunt') {
            sp.mode = 'idle';
            sp.idleT = 0;
            ptr.x = sp.x;
            ptr.y = sp.y;
            ptr.ix = sp.x;
            ptr.iy = sp.y;
          }
        }
      }
    };

    const dew = document.createElement('canvas');
    dew.width = dew.height = 32;
    {
      const d = dew.getContext('2d');
      const g = d.createRadialGradient(16, 16, 2, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.28)');
      g.addColorStop(0.92, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      d.fillStyle = g;
      d.beginPath();
      d.arc(16, 16, 15, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = 'rgba(255,255,255,0.95)';
      d.beginPath();
      d.ellipse(11.5, 11, 3.2, 2.4, -0.6, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = 'rgba(10,20,80,0.25)';
      d.beginPath();
      d.ellipse(17, 23, 7, 3, 0, 0, Math.PI);
      d.fill();
    }

    const sprite = (w, h, paint) => {
      const c = document.createElement('canvas');
      c.width = w * 4;
      c.height = h * 4;
      const d = c.getContext('2d');
      d.scale(4, 4);
      d.translate(w / 2, h / 2);
      paint(d);
      return c;
    };

    const flyBody = sprite(24, 14, (d) => {
      const g = d.createLinearGradient(0, -4, 0, 4);
      g.addColorStop(0, '#5b5f66');
      g.addColorStop(0.5, '#1d1f24');
      g.addColorStop(1, '#0c0d10');
      d.fillStyle = g;
      d.beginPath();
      d.ellipse(-4.5, 0, 6, 3.6, 0, 0, Math.PI * 2);
      d.fill();
      d.beginPath();
      d.ellipse(1.8, 0, 3.6, 3.2, 0, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = 'rgba(255,255,255,0.18)';
      for (let k = 0; k < 3; k++) d.fillRect(-8 + k * 2.6, -2.8, 1.1, 5.6);
      d.fillStyle = '#8c1a12';
      for (const side of [-1, 1]) {
        d.beginPath();
        d.ellipse(5.2, side * 1.9, 1.9, 1.7, 0, 0, Math.PI * 2);
        d.fill();
      }
      d.fillStyle = 'rgba(255,220,210,0.7)';
      d.fillRect(5.4, -2.6, 0.7, 0.7);
    });

    const flyWing = sprite(20, 10, (d) => {
      const g = d.createLinearGradient(6, 0, -6, 0);
      g.addColorStop(0, 'rgba(235,240,255,0.65)');
      g.addColorStop(1, 'rgba(190,205,255,0.18)');
      d.fillStyle = g;
      d.beginPath();
      d.ellipse(0, 0, 8.5, 3.6, 0, 0, Math.PI * 2);
      d.fill();
      d.strokeStyle = 'rgba(40,40,60,0.35)';
      d.lineWidth = 0.35;
      d.stroke();
    });

    const flyWrap = sprite(26, 14, (d) => {
      d.fillStyle = 'rgba(250,252,255,0.92)';
      d.beginPath();
      d.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2);
      d.fill();
      d.strokeStyle = 'rgba(255,255,255,0.9)';
      d.lineWidth = 0.5;
      for (let k = 0; k < 6; k++) {
        d.beginPath();
        d.ellipse(0, 0, 11.2, 1.2, k * 0.5, 0, Math.PI * 2);
        d.stroke();
      }
    });

    const cocoonSprite = sprite(16, 22, (d) => {
      const g = d.createRadialGradient(-2, -3, 1, 0, 0, 9);
      g.addColorStop(0, 'rgba(255,255,255,0.98)');
      g.addColorStop(1, 'rgba(220,228,255,0.75)');
      d.fillStyle = g;
      d.beginPath();
      d.ellipse(0, 0, 5.5, 8.5, 0, 0, Math.PI * 2);
      d.fill();
      d.strokeStyle = 'rgba(255,255,255,0.8)';
      d.lineWidth = 0.5;
      for (let k = -3; k <= 3; k++) {
        d.beginPath();
        d.ellipse(0, k * 2.1, 5.6 - Math.abs(k) * 0.6, 1.2, 0.25, 0, Math.PI * 2);
        d.stroke();
      }
    });

    ctx.globalAlpha = 0.004;
    for (const c of [dew, flyBody, flyWing, flyWrap, cocoonSprite]) {
      ctx.drawImage(c, 0, 0, 2, 2);
      ctx.save();
      ctx.translate(4, 4);
      ctx.rotate(0.7);
      ctx.scale(0.9, 0.9);
      ctx.drawImage(c, 0, 0, 3, 3);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    const pathThread = (t) => {
      const { X, Y } = silk;
      const P = t.parts;
      ctx.moveTo(X[P[0]], Y[P[0]]);
      for (let k = 1; k < P.length - 1; k++) {
        const a = P[k];
        const b = P[k + 1];
        ctx.quadraticCurveTo(X[a], Y[a], (X[a] + X[b]) / 2, (Y[a] + Y[b]) / 2);
      }
      const last = P[P.length - 1];
      ctx.lineTo(X[last], Y[last]);
    };

    const drawFly = (time) => {
      const f = flyS;
      if (!f.on) return;
      const caught = f.caught >= 0;
      const wrap01 = Math.min(1, f.wrapped / 1.6);
      const ang = caught
        ? Math.sin(time * 23) * 0.3 * (1 - wrap01)
        : Math.atan2(f.vy, f.vx);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(ang);
      const s = clamp(S / 220, 0.7, 1.2);
      ctx.scale(s, s);
      ctx.globalAlpha = 0.22;
      ctx.drawImage(flyBody, -7, 3, 24, 14);
      ctx.globalAlpha = 1;
      const beat = caught
        ? Math.sin(time * 18) * 0.25 * (1 - wrap01)
        : Math.sin(time * 90);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * (0.5 + beat * 0.35));
        ctx.drawImage(flyWing, -16, side * 4.2 - 5, 20, 10);
        ctx.restore();
      }
      ctx.drawImage(flyBody, -12, -7, 24, 14);
      if (wrap01 > 0) {
        ctx.globalAlpha = wrap01;
        ctx.drawImage(flyWrap, -14.5, -7, 26, 14);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    const drawZ = (time) => {
      if (sp.sleep < 0.4) return;
      const a = (sp.sleep - 0.4) / 0.6;
      const base = clamp(S / 220, 0.7, 1.3);
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      for (let k = 0; k < 3; k++) {
        const ph = (time * 0.45 + k / 3) % 1;
        const x =
          headPage.x +
          S * 0.12 +
          ph * S * 0.16 +
          Math.sin(time * 1.4 + k * 2) * 4;
        const y = headPage.y - S * 0.12 - ph * S * 0.42;
        ctx.globalAlpha = a * Math.sin(ph * Math.PI);
        ctx.font = `italic 700 ${Math.round((14 + ph * 12) * base)}px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif`;
        ctx.fillText('z', x, y);
      }
      ctx.globalAlpha = 1;
    };

    const drawSilk = (time) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = opts.current.silkColor;

      const solid = [];
      for (const t of silk.threads) {
        if (t.parts.length < 2 || t.alpha <= 0.01) continue;
        const a =
          t.alpha *
          (t.state === 0 ? 0.75 : Math.min(1, 0.55 + (time - t.born) * 2));
        if (a >= 0.999) {
          solid.push(t);
          continue;
        }
        ctx.beginPath();
        pathThread(t);
        ctx.globalAlpha = a * 0.06;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = a * 0.52;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      if (solid.length) {
        ctx.beginPath();
        for (const t of solid) pathThread(t);
        ctx.globalAlpha = 0.06;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      ctx.beginPath();
      for (const t of solid) {
        if (t.parts.length < 4) continue;
        const { X, Y } = silk;
        const P = t.parts;
        for (let k = 0; k < P.length; k++) {
          const o = Math.sin(k * 1.9 + t.id) * 0.9;
          if (k === 0) ctx.moveTo(X[P[k]], Y[P[k]] + o);
          else ctx.lineTo(X[P[k]], Y[P[k]] + o);
        }
      }
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 0.4;
      ctx.stroke();

      for (const t of silk.threads) {
        if (!t.dews.length || t.alpha <= 0.02) continue;
        const { X, Y } = silk;
        const P = t.parts;
        for (let k = 0; k < t.dews.length; k += 2) {
          const f = t.dews[k];
          const i = Math.min(P.length - 2, Math.floor(f));
          const fr = f - i;
          const a = P[i];
          const b = P[i + 1];
          const x = X[a] + (X[b] - X[a]) * fr;
          let y = Y[a] + (Y[b] - Y[a]) * fr;
          let r = t.dews[k + 1];
          if (t.state === 2) {
            y += t.dieT * t.dieT * 260 * (0.6 + (k % 5) * 0.12);
            r *= 1 + t.dieT * 0.4;
          }
          const tw = 0.75 + 0.25 * Math.sin(time * 2.2 + k * 3.7 + t.id);
          ctx.globalAlpha = t.alpha * tw;
          const R = r * 2.1;
          ctx.drawImage(dew, x - R, y - R + r * 0.6, R * 2, R * 2);
        }
      }
      ctx.globalAlpha = 1;

      for (const c of cocoons) {
        const alive = silk.threads.some(
          (t) => t.state !== 2 && t.parts.includes(c.p)
        );
        if (!alive) c.t = -1;
        if (c.t < 0) continue;
        ctx.save();
        ctx.translate(silk.X[c.p], silk.Y[c.p] + 5);
        ctx.rotate(c.th * 0.3);
        ctx.drawImage(cocoonSprite, -8, -11, 16, 22);
        ctx.restore();
      }
      for (let k = cocoons.length - 1; k >= 0; k--) {
        if (cocoons[k].t < 0) cocoons.splice(k, 1);
      }

      drawFly(time);
      drawZ(time);
    };

    let raf = 0;
    let last = 0;
    let acc = 0;
    let lastScrollY = window.scrollY;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const t = now / 1000;
      let dt = last ? t - last : 1 / 60;
      last = t;
      dt = Math.min(dt, 1 / 20);

      // Shift unpinned silk particles with scroll delta so webs never whip into tangles
      const curScrollY = window.scrollY;
      const scrollDy = curScrollY - lastScrollY;
      lastScrollY = curScrollY;
      if (Math.abs(scrollDy) > 0.25) {
        const { Y, PY, PIN, hw } = silk;
        for (let i = 0; i < hw.p; i++) {
          if (PIN[i] < 0) {
            Y[i] -= scrollDy;
            PY[i] -= scrollDy;
          }
        }
        // Release active drag lines cleanly when scrolling pulls away from their anchor
        if (drag && drag.parts.length) {
          const a0 = drag.parts[0];
          const anchorDist = Math.hypot(sp.x - silk.X[a0], sp.y - silk.Y[a0]);
          if (
            silk.Y[a0] < -60 ||
            silk.Y[a0] > H + 60 ||
            anchorDist > Math.max(260, S * 5.2)
          ) {
            const oldDrag = drag;
            drag = null;
            dragEl = null;
            kill(oldDrag, false);
          }
        }
        // Fade out set threads that scrolled off-screen so webs never stretch vertically across sections
        for (const th of silk.threads) {
          if (th.state !== 1 || th === dropLine || th.parts.length < 2) continue;
          const p0 = th.parts[0];
          const p1 = th.parts[th.parts.length - 1];
          const y0 = silk.Y[p0];
          const y1 = silk.Y[p1];
          const bothOff =
            (y0 < -90 && y1 < -90) || (y0 > H + 90 && y1 > H + 90);
          const spanLen = Math.hypot(
            silk.X[p1] - silk.X[p0],
            y1 - y0
          );
          if (bothOff || spanLen > Math.max(W, H) * 0.72) {
            kill(th, false);
          }
        }
      }

      anchorScan -= dt;
      if (anchorScan <= 0) {
        scanAnchors();
        anchorScan = 1;
      }
      const wr = wrap.getBoundingClientRect();
      rects.clear();
      for (const e of anchorEls) {
        const r = e.getBoundingClientRect();
        rects.set(
          e,
          new DOMRect(r.left - wr.left, r.top - wr.top, r.width, r.height)
        );
      }

      if (!seeded) {
        seeded = true;
        seed(seedWebs);
      }
      updateSpider(dt);
      placeBody();
      updateLegs(dt);
      updateWebs();
      updateFly(dt);

      acc += dt;
      let steps = 0;
      while (acc >= 1 / 120 && steps < 4) {
        stepSilk(silk, 1 / 120, sp.t, rects, 4);
        acc -= 1 / 120;
        steps++;
      }
      if (steps === 4) acc = 0;
      for (let k = silk.threads.length - 1; k >= 0; k--) {
        const th = silk.threads[k];
        if (th.state === 2) {
          th.dieT += dt;
          th.alpha = Math.max(0, 1 - th.dieT / 0.85);
          if (th.dieT > 0.9) {
            silk.freeThread(th);
            silk.threads.splice(k, 1);
            if (th === dropLine) dropLine = null;
          }
        }
      }
      drawSilk(sp.t);

      const span = S * 1.25;
      key.position.set(sp.x - S * 0.9, -sp.y + S * 1.3, S * 3.2);
      key.target.position.set(sp.x, -sp.y, 0);
      const sc = key.shadow.camera;
      sc.left = -span;
      sc.right = span;
      sc.top = span;
      sc.bottom = -span;
      sc.near = 1;
      sc.far = S * 8;
      sc.updateProjectionMatrix();
      rim.position.set(sp.x + S, -sp.y - S * 1.5, S);
      rim.target.position.set(sp.x, -sp.y, 0);
      catcher.position.set(sp.x, -sp.y, 0);
      catcher.scale.set(span * 2.4, span * 2.4, 1);
      const blobS = S * (0.42 - sp.pitch * 0.05);
      blob.position.set(
        sp.x + Math.cos(sp.th) * S * 0.02 + S * 0.02,
        -sp.y - S * 0.03,
        0.2
      );
      blob.rotation.z = -sp.th;
      blob.scale.set(blobS * 1.25, blobS * 0.8, 1);
      blob.material.opacity = 0.75 - sp.z / (S * 0.5);

      if (rig) {
        const pad = S * 0.95;
        const x0 = clamp(sp.x - pad, 0, W);
        const x1 = clamp(sp.x + pad, 0, W);
        const y0 = clamp(sp.y - pad, 0, H);
        const y1 = clamp(sp.y + pad, 0, H);
        renderer.setScissorTest(true);
        renderer.setScissor(x0, H - y1, x1 - x0, y1 - y0);
        renderer.render(scene, camera);
      }
    };

    const start = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const vis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', vis);
    start();

    return () => {
      disposed = true;
      clearTimeout(dropKillTimer);
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('pointerdown', pm);
      window.removeEventListener('touchstart', tm);
      window.removeEventListener('touchmove', tm);
      window.removeEventListener('keydown', kd);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [
    modelSrc,
    topTextureSrc,
    faceTextureSrc,
    position,
    maxDpr,
    bounceColor,
    shadowColor,
    seedWebs,
  ]);

  const layer = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    maxWidth: 'none',
    pointerEvents: 'none',
  };

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={className}
      style={{
        position,
        inset: 0,
        width: '100%',
        height: position === 'fixed' ? '100svh' : undefined,
        pointerEvents: 'none',
        zIndex,
        overflow: 'hidden',
      }}
    >
      <canvas ref={silkRef} style={layer} />
      <canvas ref={glRef} style={layer} />
    </div>
  );
}
