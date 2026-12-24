import * as THREE from 'three';

/**
 * Generates a crisp circular sprite texture for point-cloud particles.
 */
export function createDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.58, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.86, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Samples dense 3D coordinates forming "JEEVOTHAM PAI K" in crisp dots above the pedestal.
 */
function sampleTextPoints(lines = ['JEEVOTHAM', 'PAI K']) {
  const canvas = document.createElement('canvas');
  const cw = 640;
  const ch = 260;
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, cw, ch);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 84px "JetBrains Mono", "Archivo", sans-serif';

  if (lines.length === 1) {
    ctx.fillText(lines[0], cw / 2, ch / 2);
  } else {
    ctx.fillText(lines[0], cw / 2, ch * 0.34);
    ctx.fillText(lines[1], cw / 2, ch * 0.68);
  }

  const { data } = ctx.getImageData(0, 0, cw, ch);
  const pts = [];
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      const i = (y * cw + x) * 4;
      if (data[i] > 120) {
        const wx = ((x / cw) - 0.5) * 4.7;
        const wy = (0.5 - (y / ch)) * 1.9 + 1.48;
        pts.push(wx, wy);
      }
    }
  }
  return pts;
}

function buildTextPositionsAttribute(pointCount, lines) {
  const sampled = sampleTextPoints(lines);
  const textPos = new Float32Array(pointCount * 3);
  const totalSampled = sampled.length / 2;

  if (totalSampled === 0) return textPos;

  for (let i = 0; i < pointCount; i++) {
    const sIdx = (i % totalSampled) * 2;
    const i3 = i * 3;
    textPos[i3] = sampled[sIdx] + (Math.random() - 0.5) * 0.016;
    textPos[i3 + 1] = sampled[sIdx + 1] + (Math.random() - 0.5) * 0.016;
    textPos[i3 + 2] = 0.25 + (Math.random() - 0.5) * 0.08;
  }
  return textPos;
}

/**
 * Procedural fallback bust if image fails to load.
 */
export function createProceduralBustPoints(pointCount = 18000) {
  const positions = new Float32Array(pointCount * 3);
  const basePositions = new Float32Array(pointCount * 3);
  const blastDirs = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const phases = new Float32Array(pointCount);

  for (let i = 0; i < pointCount; i++) {
    const u = Math.random() * 2 - 1;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const x = r * Math.cos(a) * 0.72;
    const y = u * 0.9 + 1.0;
    const z = r * Math.sin(a) * 0.72;

    const i3 = i * 3;
    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
    basePositions[i3] = x;
    basePositions[i3 + 1] = y;
    basePositions[i3 + 2] = z;

    const ba = Math.random() * Math.PI * 2;
    const bu = Math.random() * 2 - 1;
    const br = Math.sqrt(Math.max(0, 1 - bu * bu));
    const speed = 1.6 + Math.random() * 2.4;
    blastDirs[i3] = br * Math.cos(ba) * speed;
    blastDirs[i3 + 1] = bu * speed;
    blastDirs[i3 + 2] = br * Math.sin(ba) * speed;

    colors[i3] = 0.85;
    colors[i3 + 1] = 0.85;
    colors[i3 + 2] = 0.85;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const textPositions = buildTextPositionsAttribute(pointCount, ['JEEVOTHAM', 'PAI K']);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('basePosition', new THREE.BufferAttribute(basePositions, 3));
  geometry.setAttribute('textPosition', new THREE.BufferAttribute(textPositions, 3));
  geometry.setAttribute('blastDir', new THREE.BufferAttribute(blastDirs, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.PointsMaterial({
    size: 0.044,
    map: createDotTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.userData.isBust = true;
  return points;
}

/**
 * Converts a transparent portrait cutout image into a dense monochrome 3D point-cloud bust
 * with "JEEVOTHAM PAI K" text start positions + outward blast vectors.
 */
export function createImageBustPoints(imageSource) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const sampleW = 195;
      const aspect = img.height / img.width || 1.18;
      const sampleH = Math.round(sampleW * Math.min(1.45, Math.max(0.75, aspect)));

      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, sampleW, sampleH);

      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

      const posArr = [];
      const colArr = [];
      const phaseArr = [];
      const blastArr = [];

      // Track silhouette bounds (minX, maxX) per row so we can sculpt the 3D back hemisphere cleanly
      const rowMinX = new Float32Array(sampleH).fill(999);
      const rowMaxX = new Float32Array(sampleH).fill(-999);

      for (let py = 0; py < sampleH; py++) {
        for (let px = 0; px < sampleW; px++) {
          const i = (py * sampleW + px) * 4;
          const alpha = data[i + 3] / 255;
          if (alpha < 0.16) continue;
          const nx = (px / sampleW - 0.5) * 2;
          if (nx < rowMinX[py]) rowMinX[py] = nx;
          if (nx > rowMaxX[py]) rowMaxX[py] = nx;
        }
      }

      const pushVert = (wx, wy, wz, cVal) => {
        posArr.push(wx, wy, wz);
        const c = Math.max(0.18, Math.min(1, cVal));
        colArr.push(c, c, c);
        phaseArr.push(Math.random() * Math.PI * 2);

        const dx = wx;
        const dy = wy - 1.45;
        const dz = wz;
        const len = Math.hypot(dx, dy, dz) || 1;
        const speed = 1.65 + Math.random() * 2.55;
        blastArr.push(
          (dx / len + (Math.random() - 0.5) * 0.6) * speed,
          (dy / len + (Math.random() - 0.5) * 0.6) * speed,
          (dz / len + (Math.random() - 0.5) * 0.6) * speed
        );
      };

      const aspectScale = sampleH / sampleW;

      for (let py = 0; py < sampleH; py++) {
        const minX = rowMinX[py];
        const maxX = rowMaxX[py];
        const halfW = Math.max(0.05, (maxX - minX) * 0.5);
        const centerX = (minX + maxX) * 0.5;
        const ny = -(py / sampleH - 0.5) * 2;

        for (let px = 0; px < sampleW; px++) {
          const i = (py * sampleW + px) * 4;
          const alpha = data[i + 3] / 255;
          if (alpha < 0.16) continue;

          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          // Crisp high-contrast dot sampling so highlights glow pure white
          const keepProb = 0.42 + lum * 0.58;
          if (Math.random() > keepProb * alpha) continue;

          const nx = (px / sampleW - 0.5) * 2;
          const uRow = Math.max(-1, Math.min(1, (nx - centerX) / halfW));

          // Full 3D ellipsoidal curvature scaled by local silhouette width (head vs broad shoulders)
          const depthScale = ny > 0.08 ? 0.88 : 0.62;
          const cylDepth = Math.sqrt(Math.max(0, 1 - uRow * uRow)) * halfW * 1.95 * depthScale;
          const reliefDepth = lum * 0.24;
          const z = cylDepth + reliefDepth;

          const worldX = nx * 1.95;
          const worldY = ny * 1.95 * aspectScale + 1.48;
          const jx = (Math.random() - 0.5) * 0.014;
          const jy = (Math.random() - 0.5) * 0.014;

          // Bright studio contrast curve matching reference bust
          const bright = Math.pow(lum, 0.58) * 1.08 * alpha + 0.1;
          pushVert(worldX + jx, worldY + jy, z, bright);

          // Add matching 3D volumetric back hemisphere points so rotating 360 deg reveals full head & shoulders
          if (Math.random() < 0.52) {
            const backZ = -cylDepth * (ny > 0.08 ? 0.96 : 0.82);
            const backShade = (ny > 0.42 ? 0.36 : 0.28 + lum * 0.28) * alpha;
            pushVert(worldX + jx, worldY + jy, backZ, backShade);
          }
        }
      }

      const positions = new Float32Array(posArr);
      const basePositions = new Float32Array(posArr);
      const blastDirs = new Float32Array(blastArr);
      const colors = new Float32Array(colArr);
      const phases = new Float32Array(phaseArr);
      const textPositions = buildTextPositionsAttribute(posArr.length / 3, ['JEEVOTHAM', 'PAI K']);

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('basePosition', new THREE.BufferAttribute(basePositions, 3));
      geometry.setAttribute('textPosition', new THREE.BufferAttribute(textPositions, 3));
      geometry.setAttribute('blastDir', new THREE.BufferAttribute(blastDirs, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

      const material = new THREE.PointsMaterial({
        size: 0.043,
        map: createDotTexture(),
        vertexColors: true,
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        sizeAttenuation: true,
      });

      const points = new THREE.Points(geometry, material);
      points.userData.isBust = true;
      points.userData.baseSize = 0.043;
      resolve(points);
    };

    img.onerror = (err) => reject(err);
    img.src = imageSource;
  });
}

/**
 * Animates the bust points from:
 * 1) Dotted "JEEVOTHAM PAI K" wordmark shimmering above the pedestal (0..0.95s)
 * 2) Explosion outward from the letters (0.95..1.65s)
 * 3) Pop-out coalesce into Jeevotham's 3D dotted portrait (1.65..2.80s)
 */
export function updateBustBlastAnimation(bustPoints, seedDot, blastAge) {
  if (!bustPoints) return true;
  if (seedDot) seedDot.visible = false;

  const pos = bustPoints.geometry.getAttribute('position');
  const base = bustPoints.geometry.getAttribute('basePosition');
  const text = bustPoints.geometry.getAttribute('textPosition');
  const blast = bustPoints.geometry.getAttribute('blastDir');
  if (!pos || !base || !text || !blast) return true;

  const arr = pos.array;
  const baseArr = base.array;
  const textArr = text.array;
  const blastArr = blast.array;
  const count = pos.count;
  const centerY = 1.45;
  const baseSize = bustPoints.userData.baseSize || 0.04;

  // Phase 1: Hold & shimmer as dotted "JEEVOTHAM PAI K"
  if (blastAge < 0.95) {
    const p = blastAge / 0.95;
    const rippleAmp = 0.018 + p * 0.035;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const tx = textArr[i3];
      const ty = textArr[i3 + 1];
      const tz = textArr[i3 + 2];
      arr[i3] = tx;
      arr[i3 + 1] = ty + Math.sin(tx * 2.5 + blastAge * 6.0) * rippleAmp;
      arr[i3 + 2] = tz + Math.cos(ty * 3.0 + blastAge * 5.0) * rippleAmp;
    }
    pos.needsUpdate = true;
    bustPoints.material.opacity = 1.0;
    bustPoints.material.size = baseSize * (1.12 + Math.sin(p * Math.PI) * 0.25);
    return false;
  }

  // Phase 2: Explode outward from "JEEVOTHAM PAI K"
  if (blastAge < 1.65) {
    const p = (blastAge - 0.95) / 0.7;
    const easeOut = 1 - Math.pow(1 - p, 3);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      arr[i3] = textArr[i3] + blastArr[i3] * easeOut;
      arr[i3 + 1] = textArr[i3 + 1] + blastArr[i3 + 1] * easeOut;
      arr[i3 + 2] = textArr[i3 + 2] + blastArr[i3 + 2] * easeOut;
    }
    pos.needsUpdate = true;
    bustPoints.material.opacity = 0.96;
    bustPoints.material.size = baseSize * (1.65 - p * 0.35);
    return false;
  }

  // Phase 3: Pop-out & coalesce into Jeevotham's 3D dotted portrait
  if (blastAge < 2.8) {
    const p = (blastAge - 1.65) / 1.15;
    const c1 = 1.45;
    const c3 = c1 + 1;
    const spring = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    const inv = Math.max(0, 1 - spring);
    const popScale = 1 + Math.sin(p * Math.PI) * 0.08;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = baseArr[i3] * popScale;
      const by = (baseArr[i3 + 1] - centerY) * popScale + centerY;
      const bz = baseArr[i3 + 2] * popScale;

      const ex = textArr[i3] + blastArr[i3];
      const ey = textArr[i3 + 1] + blastArr[i3 + 1];
      const ez = textArr[i3 + 2] + blastArr[i3 + 2];

      arr[i3] = bx + (ex - bx) * inv;
      arr[i3 + 1] = by + (ey - by) * inv;
      arr[i3 + 2] = bz + (ez - bz) * inv;
    }
    pos.needsUpdate = true;
    bustPoints.material.opacity = 0.98;
    bustPoints.material.size = baseSize * (1.3 - p * 0.3);
    return false;
  }

  bustPoints.material.size = baseSize;
  bustPoints.material.opacity = 0.98;
  return true;
}
