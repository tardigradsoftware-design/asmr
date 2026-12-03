// The 3D scene: a slab of cells on a round plate, a blade that chops, and the final reveal.
// render(t) is a pure function of time, so preview and final render show the same frame.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { planCuts, cutsDone, gridAt, pixelCount, maxCells } from './plan.js';
import { makeArtCanvas, colorSampler } from './art.js';

const CELL_H = 0.05;
const GAP = 0.0042;
const LIFT = 0.24;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

export function createPixelCut(canvas, { width, height, shadowSize = 2048 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 50);

  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-1.4, 3.2, 1.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 8 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.5));

  const plateMat = new THREE.MeshStandardMaterial({ roughness: 0.65 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.84, 0.1, 96), plateMat);
  plate.position.y = -0.05 - 0.012;
  plate.receiveShadow = true;
  scene.add(plate);

  const trayMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.024, 1.03), trayMat);
  tray.position.y = -0.012;
  tray.receiveShadow = true;
  tray.castShadow = true;
  scene.add(tray);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.112;
  ground.receiveShadow = true;
  scene.add(ground);

  const cellMat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0 });
  const cellGeo = new THREE.BoxGeometry(1, 1, 1);
  let cells = null;

  const blade = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 0.8, roughness: 0.24, envMapIntensity: 2.2 });
  const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.2, 1.25), steel);
  bladeMesh.position.y = 0.1;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.32), new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.55 }));
  handle.position.set(0, 0.15, -0.78);
  for (const m of [bladeMesh, handle]) { m.castShadow = true; blade.add(m); }
  scene.add(blade);

  const revealMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
  const revealPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), revealMat);
  revealPlane.rotation.x = -Math.PI / 2;
  revealPlane.position.y = CELL_H + 0.003;
  scene.add(revealPlane);

  let plan, sample, theme;
  const tmp = new THREE.Object3D();
  const col = new THREE.Color();

  function configure(cfg) {
    theme = cfg.theme;
    plan = planCuts({ cuts: cfg.cuts, seed: cfg.seed });
    const art = makeArtCanvas(cfg.art, 512, theme.slab);
    sample = colorSampler(art);
    if (revealMat.map) revealMat.map.dispose();
    const tex = new THREE.CanvasTexture(art);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    revealMat.map = tex;
    revealMat.needsUpdate = true;
    plateMat.color.set(theme.plate);
    trayMat.color.set(theme.groove);
    const need = maxCells(plan);
    if (!cells || cells.instanceMatrix.count < need) {
      if (cells) { scene.remove(cells); cells.dispose(); }
      cells = new THREE.InstancedMesh(cellGeo, cellMat, need);
      cells.castShadow = true;
      cells.receiveShadow = true;
      cells.frustumCulled = false;
      scene.add(cells);
    }
    return plan;
  }

  function lineOf(c) {
    return c.axis === 'x' ? { x: c.pos - 0.5, z: 0, rot: 0 } : { x: 0, z: c.pos - 0.5, rot: Math.PI / 2 };
  }

  function placeBlade(t, k) {
    const prev = plan.cuts[k - 1];
    const next = plan.cuts[k];
    const gapNext = next ? (prev ? next.t - prev.t : next.t) : 0.6;
    const down = Math.min(0.16, gapNext * 0.42);
    const up = Math.min(0.2, gapNext * 0.42);
    let pose;
    if (!prev) {
      const p = lineOf(next);
      const drop = smooth((t - (next.t - 0.9)) / 0.5);
      pose = { ...p, y: CELL_H + LIFT + (1 - drop) * 1.4 };
    } else if (!next) {
      const p = lineOf(prev);
      const rise = (t - prev.t) / 0.25;
      pose = { ...p, y: 0.004 + LIFT * smooth(rise) + Math.max(0, t - prev.t - 0.25) * 3 };
    } else {
      const a = lineOf(prev), b = lineOf(next);
      const move = smooth((t - prev.t - up) / Math.max(0.01, next.t - down - prev.t - up));
      const h = Math.min(smooth((t - prev.t) / up), smooth((next.t - t) / down));
      pose = { x: lerp(a.x, b.x, move), z: lerp(a.z, b.z, move), rot: lerp(a.rot, b.rot, move), y: 0.004 + LIFT * h };
    }
    blade.position.set(pose.x, pose.y, pose.z);
    blade.rotation.y = pose.rot;
  }

  function render(t) {
    const k = cutsDone(plan, t);
    const { xs, zs } = gridAt(plan, k);
    const last = k > 0 ? plan.cuts[k - 1] : null;
    const age = last ? t - last.t : 99;
    let n = 0;
    for (let j = 0; j < zs.length - 1; j++) {
      for (let i = 0; i < xs.length - 1; i++) {
        const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1];
        let rgb = sample(x0, x1, z0, z1);
        let dx = 0, dy = 0, dz = 0;
        if (last && age < 0.5) {
          const onX = last.axis === 'x';
          const lo = onX ? x0 : z0, hi = onX ? x1 : z1;
          if (lo === last.pos || hi === last.pos) {
            const side = lo === last.pos ? 1 : -1;
            const push = 0.011 * Math.exp(-age * 9) * Math.sin(Math.min(1, age / 0.04) * Math.PI / 2);
            if (onX) dx = side * push; else dz = side * push;
            dy = age < 0.2 ? 0.02 * Math.sin((age / 0.2) * Math.PI) : 0;
            // Before the cut this cell was part of a wider one: fade from that colour.
            const arr = onX ? xs : zs;
            const idx = onX ? i : j;
            const pLo = side === 1 ? arr[idx - 1] : lo;
            const pHi = side === 1 ? hi : arr[idx + 2];
            const parent = onX ? sample(pLo, pHi, z0, z1) : sample(x0, x1, pLo, pHi);
            const f = smooth(age / 0.2);
            rgb = [lerp(parent[0], rgb[0], f), lerp(parent[1], rgb[1], f), lerp(parent[2], rgb[2], f)];
          }
        }
        const w = Math.max(0.001, x1 - x0 - GAP), d = Math.max(0.001, z1 - z0 - GAP);
        tmp.position.set((x0 + x1) / 2 - 0.5 + dx, CELL_H / 2 + dy, (z0 + z1) / 2 - 0.5 + dz);
        tmp.scale.set(w, CELL_H, d);
        tmp.updateMatrix();
        cells.setMatrixAt(n, tmp.matrix);
        col.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);
        cells.setColorAt(n, col);
        n++;
      }
    }
    cells.count = n;
    cells.instanceMatrix.needsUpdate = true;
    cells.instanceColor.needsUpdate = true;

    placeBlade(t, k);

    // The picture stays pixelated to the end: the answer is shown as text only.
    revealMat.opacity = 0;
    revealPlane.visible = false;

    const dist = lerp(4.75, 4.4, smooth(t / plan.duration)) - 0.15 * smooth((t - plan.revealT) / 0.6);
    const el = 0.98;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist);
    camera.lookAt(0, -0.02, 0.1);
    renderer.render(scene, camera);
    return { cuts: k, pixels: pixelCount(plan, k) };
  }

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return { configure, render, resize, get plan() { return plan; } };
}
