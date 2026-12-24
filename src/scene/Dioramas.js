import * as THREE from 'three';
import { createDotTexture } from './PointCloudBust.js';

const ORANGE_DARK = new THREE.Color(0xff730f);
const ORANGE_LIGHT = new THREE.Color(0xe85d00);

function getPalette(theme) {
  const isLight = theme === 'light';
  return {
    isLight,
    primary: new THREE.Color(isLight ? 0x161618 : 0xf4f4f0),
    secondary: new THREE.Color(isLight ? 0x52525b : 0x8e8e93),
    accent: isLight ? ORANGE_LIGHT : ORANGE_DARK,
    chipBg: isLight ? '#141416' : '#f3f3f0',
    chipFg: isLight ? '#f3f3f0' : '#0c0c0d',
    chipPin: isLight ? 0x2a2a2e : 0xd4d4d8,
  };
}

function createPointCloudBuilder(dotTex, size = 0.036) {
  const pos = [];
  const col = [];

  const push = (x, y, z, color, jitter = 0.008) => {
    pos.push(
      x + (Math.random() - 0.5) * jitter,
      y + (Math.random() - 0.5) * jitter,
      z + (Math.random() - 0.5) * jitter
    );
    col.push(color.r, color.g, color.b);
  };

  const addBox = (cx, cy, cz, w, h, d, count, color, hollow = false, rotY = 0) => {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    for (let i = 0; i < count; i++) {
      let x = (Math.random() - 0.5) * w;
      let y = (Math.random() - 0.5) * h;
      let z = (Math.random() - 0.5) * d;
      if (hollow) {
        const edge = Math.floor(Math.random() * 12);
        if (edge < 4) {
          y = edge % 2 === 0 ? -h / 2 : h / 2;
          z = edge < 2 ? -d / 2 : d / 2;
        } else if (edge < 8) {
          x = edge % 2 === 0 ? -w / 2 : w / 2;
          z = edge < 6 ? -d / 2 : d / 2;
        } else {
          x = edge % 2 === 0 ? -w / 2 : w / 2;
          y = edge < 10 ? -h / 2 : h / 2;
        }
      } else {
        const face = Math.floor(Math.random() * 6);
        if (face === 0) x = w / 2;
        else if (face === 1) x = -w / 2;
        else if (face === 2) y = h / 2;
        else if (face === 3) y = -h / 2;
        else if (face === 4) z = d / 2;
        else z = -d / 2;
      }
      const rx = x * cos - z * sin;
      const rz = x * sin + z * cos;
      push(cx + rx, cy + y, cz + rz, color, 0.01);
    }
  };

  const addCylinder = (cx, cy, cz, r, h, count, color, striped = false) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * h;
      const rad = Math.random() > 0.25 ? r : Math.sqrt(Math.random()) * r;
      const onCap = Math.random() > 0.78;
      const px = Math.cos(a) * rad;
      const pz = Math.sin(a) * rad;
      const py = onCap ? (Math.random() > 0.5 ? h / 2 : -h / 2) : y;
      if (striped && Math.sin(py * 30) < -0.1) continue;
      push(cx + px, cy + py, cz + pz, color, 0.01);
    }
  };

  const addSphere = (cx, cy, cz, r, count, color, latitudeGrid = false) => {
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const sr = Math.sqrt(Math.max(0, 1 - u * u)) * r;
      const px = sr * Math.cos(a);
      const py = u * r;
      const pz = sr * Math.sin(a);
      if (latitudeGrid) {
        const lat = Math.abs(Math.sin(u * Math.PI * 5)) < 0.25;
        const lon = Math.abs(Math.sin(a * 6)) < 0.22;
        if (!lat && !lon && Math.random() < 0.7) continue;
      }
      push(cx + px, cy + py, cz + pz, color, 0.008);
    }
  };

  const addOctahedron = (cx, cy, cz, r, count, color) => {
    const verts = [
      [0, r * 1.35, 0],
      [0, -r * 1.35, 0],
      [r, 0, 0],
      [-r, 0, 0],
      [0, 0, r],
      [0, 0, -r],
    ];
    const edges = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];
    for (const [ia, ib] of edges) {
      addLine(verts[ia].map((v, k) => v + [cx, cy, cz][k]), verts[ib].map((v, k) => v + [cx, cy, cz][k]), Math.floor(count / 12), color);
    }
  };

  const addLine = (p1, p2, count, color) => {
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      push(
        p1[0] + (p2[0] - p1[0]) * t,
        p1[1] + (p2[1] - p1[1]) * t,
        p1[2] + (p2[2] - p1[2]) * t,
        color,
        0.008
      );
    }
  };

  const addRing = (cx, cy, cz, r, count, color, tiltX = 0, tiltY = 0) => {
    const euler = new THREE.Euler(tiltX, tiltY, 0);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      v.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(euler);
      push(cx + v.x, cy + v.y, cz + v.z, color, 0.008);
    }
  };

  const build = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('basePosition', new THREE.Float32BufferAttribute([...pos], 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const phases = new Float32Array(pos.length / 3);
    for (let i = 0; i < phases.length; i++) phases[i] = Math.random() * Math.PI * 2;
    geo.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.PointsMaterial({
      size,
      map: dotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      sizeAttenuation: true,
    });
    return new THREE.Points(geo, mat);
  };

  return { addBox, addCylinder, addSphere, addOctahedron, addLine, addRing, push, build };
}

function createMicrochipTag(label, palette) {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 24;
  ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
  const textWidth = ctx.measureText(label).width;
  const padX = 24;
  const w = Math.max(106, Math.ceil(textWidth + padX * 2));
  const h = 52;
  canvas.width = w;
  canvas.height = h;

  ctx.fillStyle = palette.chipBg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = palette.isLight ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = palette.chipFg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const worldW = (w / 140) * 0.82;
  const worldH = 0.31;
  const bodyGeo = new THREE.BoxGeometry(worldW, worldH, 0.07);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const pinCount = Math.max(3, Math.min(7, Math.floor(worldW / 0.15)));
  const pinGeo = new THREE.BoxGeometry(0.028, 0.06, 0.028);
  const pinMat = new THREE.MeshStandardMaterial({
    color: palette.chipPin,
    roughness: 0.35,
    metalness: 0.55,
  });
  for (let i = 0; i < pinCount; i++) {
    const px = -worldW * 0.38 + (i / Math.max(1, pinCount - 1)) * (worldW * 0.76);
    const topPin = new THREE.Mesh(pinGeo, pinMat);
    topPin.position.set(px, worldH * 0.5 + 0.03, 0);
    const botPin = new THREE.Mesh(pinGeo, pinMat);
    botPin.position.set(px, -worldH * 0.5 - 0.03, 0);
    group.add(topPin, botPin);
  }

  return group;
}

export function createStopDiorama(stop, dotTex) {
  const palette = getPalette(stop.theme);
  const group = new THREE.Group();
  group.userData.dioramaId = stop.diorama;
  group.userData.theme = stop.theme;
  group.userData.animatables = [];
  group.userData.chips = [];
  group.userData.enterTime = 0;

  const b = createPointCloudBuilder(dotTex, 0.036);

  switch (stop.diorama) {
    case 'unix-terminal': {
      // UNIXproject: terminal log window + stacked log docs + rotating Earth globe + frequency bar chart
      b.addBox(-0.2, 0.85, -0.25, 1.9, 1.35, 0.08, 3200, palette.primary, true);
      b.addLine([-1.05, 1.34, -0.2], [0.65, 1.34, -0.2], 260, palette.secondary);
      for (let row = 0; row < 5; row++) {
        const y = 1.12 - row * 0.19;
        b.addLine([-0.98, y, -0.18], [-0.62, y, -0.18], 180, palette.accent);
        b.addLine([-0.5, y, -0.18], [0.55 - (row % 2) * 0.2, y, -0.18], 320, palette.primary);
      }
      // Left stacked log files
      b.addBox(-1.45, 0.42, 0.2, 0.62, 0.72, 0.12, 1200, palette.secondary, false, 0.25);
      // Right 3D frequency bar chart
      [0.32, 0.65, 0.48, 0.82].forEach((bh, idx) => {
        b.addBox(0.95 + idx * 0.2, 0.15 + bh / 2, 0.35, 0.12, bh, 0.12, 420, idx === 3 ? palette.accent : palette.primary, false);
      });
      group.add(b.build());

      // Rotating wireframe point-cloud globe
      const globeBuilder = createPointCloudBuilder(dotTex, 0.038);
      globeBuilder.addSphere(0, 0, 0, 0.56, 2600, palette.primary, true);
      globeBuilder.addRing(0, 0, 0, 0.64, 480, palette.accent, 0.55, 0.2);
      const globe = globeBuilder.build();
      globe.position.set(1.05, 1.52, -0.15);
      group.add(globe);
      group.userData.animatables.push({ kind: 'spinY', mesh: globe, speed: 0.45 });
      break;
    }

    case 'wildfire-cnn': {
      // Wildfire CNN: 224x224 input grid + 4 Conv2D/MaxPool2D slabs + terrain w/ orange bounding boxes + F1 confusion matrix
      // Input image stack
      b.addBox(-1.65, 0.95, 0.1, 0.08, 0.92, 0.92, 1500, palette.secondary, true, 0.25);
      // 4 receding CNN feature-map layers
      [1.12, 0.88, 0.64, 0.44].forEach((sz, idx) => {
        const x = -0.98 + idx * 0.46;
        b.addBox(x, 1.05, -0.15, 0.1, sz, sz, 1100, idx === 3 ? palette.accent : palette.primary, true, 0.15);
        if (idx < 3) {
          b.addLine([x + 0.06, 1.05, -0.15], [x + 0.38, 1.05, -0.15], 160, palette.secondary);
        }
      });
      // Forest terrain base + trees
      b.addBox(1.08, 0.45, 0.1, 1.15, 0.22, 0.95, 1800, palette.secondary, false, -0.2);
      [-0.35, 0.0, 0.35].forEach((tx, idx) => {
        b.addCylinder(1.08 + tx, 0.72, 0.1 + (idx % 2) * 0.15, 0.12, 0.32, 320, palette.primary, false);
      });
      // Confusion matrix grid
      b.addBox(1.55, 1.35, -0.25, 0.58, 0.58, 0.04, 900, palette.primary, true);
      group.add(b.build());

      // Animated orange fire detection bounding boxes
      const fireBuilder = createPointCloudBuilder(dotTex, 0.04);
      fireBuilder.addBox(1.08, 0.82, 0.1, 0.38, 0.52, 0.38, 650, palette.accent, true, -0.2);
      fireBuilder.addBox(0.75, 0.74, 0.2, 0.26, 0.38, 0.26, 450, palette.accent, true, -0.2);
      const fireBox = fireBuilder.build();
      group.add(fireBox);
      group.userData.animatables.push({ kind: 'pulseY', mesh: fireBox, baseY: 0, amp: 0.06 });
      break;
    }

    case 'blockchain-dapp': {
      // Crowdfunding dApp: central 3D chained smart-contract lattice + spinning Ethereum crystal + donor wallet
      b.addBox(0, 0.88, -0.1, 1.05, 1.15, 1.05, 2400, palette.primary, true, 0.35);
      // Inner linked cube nodes
      [
        [-0.28, 0.65, 0.15],
        [0.28, 0.65, -0.15],
        [-0.28, 1.12, -0.15],
        [0.28, 1.12, 0.15],
      ].forEach(([cx, cy, cz], idx) => {
        b.addBox(cx, cy, cz, 0.28, 0.28, 0.28, 520, idx % 2 === 0 ? palette.accent : palette.primary, false);
      });
      // Wallet card on right
      b.addBox(1.32, 0.62, 0.25, 0.75, 0.55, 0.28, 1300, palette.secondary, true, -0.3);
      b.addLine([0.55, 0.75, 0], [0.95, 0.68, 0.15], 240, palette.accent);
      group.add(b.build());

      // Spinning Ethereum octahedron crystal
      const ethBuilder = createPointCloudBuilder(dotTex, 0.04);
      ethBuilder.addOctahedron(0, 0, 0, 0.42, 1200, palette.accent);
      ethBuilder.addRing(0, 0, 0, 0.56, 360, palette.primary, Math.PI / 2, 0);
      const eth = ethBuilder.build();
      eth.position.set(-1.18, 1.38, 0.1);
      group.add(eth);
      group.userData.animatables.push({ kind: 'spinY', mesh: eth, speed: 0.75 });
      break;
    }

    case 'text-to-sql': {
      // Text-to-SQL: natural language query bar -> neural translator -> multi-table relational schema + SQLite cylinder
      b.addBox(-1.25, 1.32, 0.15, 0.95, 0.42, 0.08, 1200, palette.primary, true, 0.25);
      b.addLine([-1.58, 1.34, 0.2], [-0.95, 1.34, 0.2], 220, palette.accent);
      // Relational schema board on right
      b.addBox(0.92, 1.15, -0.25, 1.55, 1.1, 0.06, 2600, palette.primary, true, -0.22);
      b.addBox(0.45, 1.38, -0.18, 0.52, 0.34, 0.04, 520, palette.secondary, true, -0.22);
      b.addBox(1.32, 1.38, -0.32, 0.52, 0.34, 0.04, 520, palette.secondary, true, -0.22);
      b.addLine([0.72, 1.38, -0.2], [1.05, 1.38, -0.28], 180, palette.accent);
      // Stacked SQL database cylinder
      b.addCylinder(-0.15, 0.32, 0.2, 0.46, 0.24, 950, palette.primary, false);
      b.addCylinder(-0.15, 0.64, 0.2, 0.46, 0.24, 950, palette.primary, false);
      b.addCylinder(-0.15, 0.96, 0.2, 0.46, 0.24, 950, palette.accent, false);
      group.add(b.build());
      break;
    }

    case 'legal-rag': {
      // Smart KA Nyaya: courthouse columns + RAG statute pipeline + swinging Scales of Justice
      // Courthouse base + 4 columns + pediment
      b.addBox(0.05, 0.24, -0.25, 1.5, 0.16, 0.85, 1500, palette.secondary, false);
      [-0.48, -0.16, 0.16, 0.48].forEach((cx) => {
        b.addCylinder(0.05 + cx, 0.72, -0.25, 0.075, 0.82, 420, palette.primary, false);
      });
      b.addLine([-0.75, 1.15, -0.25], [0.85, 1.15, -0.25], 340, palette.primary);
      b.addLine([-0.75, 1.15, -0.25], [0.05, 1.58, -0.25], 340, palette.primary);
      b.addLine([0.85, 1.15, -0.25], [0.05, 1.58, -0.25], 340, palette.primary);
      // Open statute book on right
      b.addBox(1.22, 0.55, 0.25, 0.78, 0.58, 0.08, 1200, palette.primary, true, -0.3);
      b.addLine([0.2, 0.85, 0], [0.85, 0.65, 0.2], 220, palette.accent);
      group.add(b.build());

      // Swinging Scales of Justice on left
      const scaleBuilder = createPointCloudBuilder(dotTex, 0.038);
      scaleBuilder.addLine([0, -0.55, 0], [0, 0.55, 0], 400, palette.primary);
      scaleBuilder.addLine([-0.55, 0.42, 0], [0.55, 0.42, 0], 420, palette.primary);
      scaleBuilder.addLine([-0.55, 0.42, 0], [-0.55, -0.05, 0], 200, palette.secondary);
      scaleBuilder.addLine([0.55, 0.42, 0], [0.55, -0.05, 0], 200, palette.secondary);
      scaleBuilder.addCylinder(-0.55, -0.08, 0, 0.26, 0.06, 520, palette.accent, false);
      scaleBuilder.addCylinder(0.55, -0.08, 0, 0.26, 0.06, 520, palette.accent, false);
      const scale = scaleBuilder.build();
      scale.position.set(-1.15, 0.95, 0.2);
      group.add(scale);
      group.userData.animatables.push({ kind: 'swayZ', mesh: scale, amp: 0.08 });
      break;
    }

    case 'react-ui': {
      // ReactJS App: layered responsive UI dashboards + rotating React orbital atom rings
      b.addBox(0.55, 0.95, -0.25, 1.55, 1.12, 0.06, 2600, palette.primary, true, -0.25);
      b.addBox(-1.15, 0.72, 0.15, 0.95, 0.72, 0.06, 1500, palette.secondary, true, 0.28);
      // Component hierarchy tree nodes
      b.addBox(-0.25, 1.55, 0, 0.26, 0.18, 0.06, 380, palette.accent, false);
      b.addLine([-0.25, 1.44, 0], [-0.58, 1.18, 0], 180, palette.secondary);
      b.addLine([-0.25, 1.44, 0], [0.08, 1.18, 0], 180, palette.secondary);
      group.add(b.build());

      // Rotating React atom rings + glowing orange nucleus
      const atomBuilder = createPointCloudBuilder(dotTex, 0.038);
      atomBuilder.addSphere(0, 0, 0, 0.14, 420, palette.accent, false);
      atomBuilder.addRing(0, 0, 0, 0.68, 650, palette.primary, 1.05, 0.35);
      atomBuilder.addRing(0, 0, 0, 0.68, 650, palette.primary, -1.05, -0.35);
      atomBuilder.addRing(0, 0, 0, 0.68, 650, palette.accent, 0.1, 1.4);
      const atom = atomBuilder.build();
      atom.position.set(-0.2, 0.85, 0.25);
      group.add(atom);
      group.userData.animatables.push({ kind: 'spinY', mesh: atom, speed: 0.65 });
      break;
    }

    case 'api-testing': {
      // Untested API: 3 angled HTTP endpoint cards + 3 tall server racks + animated orange test probe
      // 3 HTTP method bars on left
      [1.35, 0.95, 0.55].forEach((y, idx) => {
        b.addBox(-1.35, y, 0.15 - idx * 0.15, 0.82, 0.2, 0.12, 650, idx === 1 ? palette.accent : palette.primary, true, 0.25);
        b.addLine([-0.85, y, 0.1], [-0.35, 0.85, 0], 180, palette.secondary);
      });
      // Request/Response validation router box
      b.addBox(-0.15, 0.85, 0, 0.62, 0.42, 0.42, 1100, palette.primary, true);
      // 3 tall server racks on right
      [0.65, 1.05, 1.45].forEach((sx, idx) => {
        b.addBox(sx, 0.72 + idx * 0.08, -0.2 + idx * 0.12, 0.32, 1.05, 0.34, 1100, idx === 0 ? palette.primary : palette.secondary, true, -0.2);
      });
      group.add(b.build());

      // Animated orange test validation probe sweeping across servers
      const probeBuilder = createPointCloudBuilder(dotTex, 0.044);
      probeBuilder.addRing(0, 0, 0, 0.28, 520, palette.accent, 0, 0);
      probeBuilder.addLine([-0.14, 0, 0], [-0.02, -0.12, 0], 140, palette.accent);
      probeBuilder.addLine([-0.02, -0.12, 0], [0.18, 0.14, 0], 180, palette.accent);
      const probe = probeBuilder.build();
      probe.position.set(0.95, 1.45, 0.25);
      group.add(probe);
      group.userData.animatables.push({ kind: 'scanX', mesh: probe, center: 1.02, amp: 0.42, baseY: 1.48 });
      break;
    }

    case 'skills-orbit': {
      // Skills: central interconnected neural-network core
      const nodes = [
        [0, 1.05, 0],
        [-1.05, 1.45, 0.2],
        [1.05, 1.45, -0.2],
        [-0.95, 0.55, -0.25],
        [0.95, 0.55, 0.25],
        [0, 1.75, 0.1],
      ];
      nodes.forEach((n, idx) => {
        b.addRing(n[0], n[1], n[2], idx === 0 ? 0.32 : 0.18, 420, idx === 0 ? palette.accent : palette.primary, 0.4, idx * 0.6);
        if (idx > 0) {
          b.addLine(nodes[0], n, 240, palette.secondary);
        }
      });
      group.add(b.build());
      break;
    }

    case 'contact-clean':
    default:
      break;
  }

  // Scale all 3D point-cloud sculptures up ~1.48x to command the central 3D room just like the reference
  const isSculptureStop = stop.diorama !== 'contact-clean' && stop.diorama !== 'bust';
  if (isSculptureStop) {
    const sculptureScale = stop.diorama === 'skills-orbit' ? 1.38 : 1.48;
    group.children.forEach((child) => {
      child.scale.multiplyScalar(sculptureScale);
      if (child.position.y > 0) {
        child.position.multiplyScalar(sculptureScale);
      }
    });
    for (const anim of group.userData.animatables) {
      if (anim.amp !== undefined && anim.kind === 'pulseY') anim.amp *= sculptureScale;
      if (anim.center !== undefined) anim.center *= sculptureScale;
      if (anim.amp !== undefined && anim.kind === 'scanX') anim.amp *= sculptureScale;
      if (anim.baseY !== undefined) anim.baseY *= sculptureScale;
    }
  }

  // Add floating 3D microchip tech tags that swoop cleanly into orbit on stop entrance
  const tags = stop.techTags || [];
  const isOrbit = stop.diorama === 'contact-clean' || stop.diorama === 'skills-orbit';
  tags.forEach((tag, i) => {
    const chip = createMicrochipTag(tag, palette);
    const angle = (i / Math.max(1, tags.length)) * Math.PI * 1.5 - Math.PI * 0.75;
    const radius = stop.diorama === 'contact-clean' ? 3.15 : isOrbit ? 2.5 : 2.35 + (i % 2) * 0.42;
    const baseY = isOrbit ? 1.25 + (i % 3) * 0.48 : 0.78 + ((i * 0.46) % 1.85);

    const targetPos = new THREE.Vector3(
      Math.sin(angle) * radius,
      baseY,
      Math.cos(angle) * radius * 0.42 - 0.25
    );
    // Start spread outward & scaled down so chips swoop in dynamically when slide loads
    chip.position.copy(targetPos).multiplyScalar(1.65);
    chip.position.y += 0.6;
    chip.scale.set(0.2, 0.2, 0.2);
    chip.rotation.y = angle * 0.32;

    chip.userData.basePos = targetPos;
    chip.userData.orbitAngle = (i / Math.max(1, tags.length)) * Math.PI * 2;
    chip.userData.orbitRadius = radius;
    chip.userData.phase = i * 1.15;
    chip.userData.isOrbit = isOrbit;

    group.add(chip);
    group.userData.chips.push(chip);
  });

  return group;
}

export function updateDioramaAnimation(group, t, dt, animationsEnabled) {
  if (!group) return;

  group.userData.enterTime = Math.min(1, (group.userData.enterTime || 0) + dt * 1.6);
  const e = group.userData.enterTime;
  const easeOut = 1 - Math.pow(1 - e, 3);

  for (const item of group.userData.animatables || []) {
    if (!animationsEnabled) continue;
    if (item.kind === 'spinY') {
      item.mesh.rotation.y = t * item.speed;
    } else if (item.kind === 'pulseY') {
      item.mesh.position.y = item.baseY + Math.sin(t * 2.2) * item.amp;
    } else if (item.kind === 'swayZ') {
      item.mesh.rotation.z = Math.sin(t * 1.4) * item.amp;
    } else if (item.kind === 'scanX') {
      item.mesh.position.x = item.center + Math.sin(t * 1.5) * item.amp;
      item.mesh.position.y = item.baseY + Math.cos(t * 2.1) * 0.08;
    }
  }

  for (const chip of group.userData.chips || []) {
    if (!animationsEnabled) {
      chip.position.copy(chip.userData.basePos);
      chip.rotation.set(0, chip.userData.basePos ? Math.atan2(chip.userData.basePos.x, 3) * 0.3 : 0, 0);
      chip.scale.set(1, 1, 1);
      continue;
    }
    const s = 0.2 + easeOut * 0.8;
    chip.scale.set(s, s, s);
    const ph = chip.userData.phase;

    if (chip.userData.isOrbit) {
      const a = chip.userData.orbitAngle + t * 0.28;
      const ox = Math.sin(a) * chip.userData.orbitRadius + Math.cos(t * 0.9 + ph) * 0.14;
      const oz = Math.cos(a) * 1.75 + Math.sin(t * 0.75 + ph) * 0.12;
      const oy = chip.userData.basePos.y + Math.sin(t * 1.15 + ph) * 0.14;
      chip.position.lerp(new THREE.Vector3(ox, oy, oz), Math.min(1, dt * 7));
      chip.rotation.x = Math.sin(t * 0.95 + ph) * 0.16;
      chip.rotation.y = Math.sin(a) * 0.35 + Math.cos(t * 0.8 + ph) * 0.12;
      chip.rotation.z = Math.cos(t * 0.85 + ph) * 0.11;
    } else {
      // Free multi-axis 3D Lissajous drift & gentle rotational float
      const tx = chip.userData.basePos.x + Math.sin(t * 0.85 + ph * 1.3) * 0.16;
      const ty = chip.userData.basePos.y + Math.sin(t * 1.15 + ph) * 0.14;
      const tz = chip.userData.basePos.z + Math.cos(t * 0.75 + ph * 0.9) * 0.16;
      chip.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 7));
      chip.rotation.x = Math.sin(t * 0.9 + ph) * 0.14;
      chip.rotation.y = Math.sin(chip.userData.basePos.x * 0.35) + Math.cos(t * 0.7 + ph) * 0.18;
      chip.rotation.z = Math.cos(t * 1.05 + ph) * 0.1;
    }
  }
}
