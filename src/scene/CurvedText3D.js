import * as THREE from 'three';

/**
 * Generates crisp 3D extruded vector letter shapes and places them
 * along a circular arc on the front rim of the pedestal.
 */

function rectShape(x, y, w, h) {
  const s = new THREE.Shape();
  s.moveTo(x, y);
  s.lineTo(x + w, y);
  s.lineTo(x + w, y + h);
  s.lineTo(x, y + h);
  s.closePath();
  return s;
}

function buildGlyphGeometry(char, extrudeSettings) {
  const c = char.toUpperCase();
  const shape = new THREE.Shape();
  const W = 0.68;
  const H = 1.0;
  const T = 0.17; // stroke thickness

  const addPolygon = (pts, target = shape) => {
    target.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) target.lineTo(pts[i][0], pts[i][1]);
    target.closePath();
  };

  const addHolePolygon = (pts) => {
    const hole = new THREE.Path();
    hole.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) hole.lineTo(pts[i][0], pts[i][1]);
    hole.closePath();
    shape.holes.push(hole);
  };

  const roundedLoop = (outerW, outerH, innerInset) => {
    const r = outerW * 0.45;
    shape.moveTo(r, 0);
    shape.lineTo(outerW - r, 0);
    shape.quadraticCurveTo(outerW, 0, outerW, r);
    shape.lineTo(outerW, outerH - r);
    shape.quadraticCurveTo(outerW, outerH, outerW - r, outerH);
    shape.lineTo(r, outerH);
    shape.quadraticCurveTo(0, outerH, 0, outerH - r);
    shape.lineTo(0, r);
    shape.quadraticCurveTo(0, 0, r, 0);

    const ir = Math.max(0.06, r - innerInset);
    const hole = new THREE.Path();
    hole.moveTo(innerInset + ir, innerInset);
    hole.lineTo(outerW - innerInset - ir, innerInset);
    hole.quadraticCurveTo(outerW - innerInset, innerInset, outerW - innerInset, innerInset + ir);
    hole.lineTo(outerW - innerInset, outerH - innerInset - ir);
    hole.quadraticCurveTo(
      outerW - innerInset,
      outerH - innerInset,
      outerW - innerInset - ir,
      outerH - innerInset
    );
    hole.lineTo(innerInset + ir, outerH - innerInset);
    hole.quadraticCurveTo(innerInset, outerH - innerInset, innerInset, outerH - innerInset - ir);
    hole.lineTo(innerInset, innerInset + ir);
    hole.quadraticCurveTo(innerInset, innerInset, innerInset + ir, innerInset);
    shape.holes.push(hole);
  };

  let advance = W;

  switch (c) {
    case 'A': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T + 0.08, 0.28],
        [W - T - 0.08, 0.28],
        [W - T, 0],
        [W, 0],
        [W * 0.6, H],
        [W * 0.4, H],
      ]);
      addHolePolygon([
        [0.24, 0.44],
        [W - 0.24, 0.44],
        [W * 0.5, 0.84],
      ]);
      break;
    }
    case 'B': {
      addPolygon([
        [0, 0],
        [W * 0.82, 0],
        [W, 0.14],
        [W, 0.4],
        [W * 0.85, 0.51],
        [W * 0.96, 0.62],
        [W * 0.96, 0.86],
        [W * 0.78, H],
        [0, H],
      ]);
      addHolePolygon([
        [T, 0.16],
        [W * 0.78, 0.16],
        [W * 0.78, 0.42],
        [T, 0.42],
      ]);
      addHolePolygon([
        [T, 0.58],
        [W * 0.74, 0.58],
        [W * 0.74, 0.84],
        [T, 0.84],
      ]);
      break;
    }
    case 'C': {
      addPolygon([
        [0.14, 0],
        [W, 0],
        [W, T],
        [T + 0.04, T],
        [T, 0.24],
        [T, H - 0.24],
        [T + 0.04, H - T],
        [W, H - T],
        [W, H],
        [0.14, H],
        [0, H - 0.18],
        [0, 0.18],
      ]);
      break;
    }
    case 'D': {
      addPolygon([
        [0, 0],
        [W * 0.76, 0],
        [W, 0.22],
        [W, H - 0.22],
        [W * 0.76, H],
        [0, H],
      ]);
      addHolePolygon([
        [T, T],
        [W * 0.7, T],
        [W - T, 0.28],
        [W - T, H - 0.28],
        [W * 0.7, H - T],
        [T, H - T],
      ]);
      break;
    }
    case 'E': {
      addPolygon([
        [0, 0],
        [W, 0],
        [W, T],
        [T, T],
        [T, 0.42],
        [W * 0.82, 0.42],
        [W * 0.82, 0.58],
        [T, 0.58],
        [T, H - T],
        [W, H - T],
        [W, H],
        [0, H],
      ]);
      advance = W * 0.94;
      break;
    }
    case 'F': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.42],
        [W * 0.8, 0.42],
        [W * 0.8, 0.58],
        [T, 0.58],
        [T, H - T],
        [W, H - T],
        [W, H],
        [0, H],
      ]);
      advance = W * 0.92;
      break;
    }
    case 'G': {
      addPolygon([
        [0.14, 0],
        [W, 0],
        [W, 0.52],
        [0.36, 0.52],
        [0.36, 0.36],
        [W - T, 0.36],
        [W - T, T],
        [T, T],
        [T, H - T],
        [W, H - T],
        [W, H],
        [0.14, H],
        [0, H - 0.16],
        [0, 0.16],
      ]);
      break;
    }
    case 'H': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.41],
        [W - T, 0.41],
        [W - T, 0],
        [W, 0],
        [W, H],
        [W - T, H],
        [W - T, 0.58],
        [T, 0.58],
        [T, H],
        [0, H],
      ]);
      break;
    }
    case 'I': {
      advance = 0.28;
      addPolygon([
        [0.04, 0],
        [0.24, 0],
        [0.24, H],
        [0.04, H],
      ]);
      break;
    }
    case 'J': {
      advance = 0.56;
      addPolygon([
        [0.12, 0],
        [0.44, 0],
        [0.56, 0.16],
        [0.56, H],
        [0.56 - T, H],
        [0.56 - T, T],
        [0.16, T],
        [0.16, 0.3],
        [0, 0.3],
        [0, 0.14],
      ]);
      break;
    }
    case 'K': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.42],
        [W - 0.2, 0],
        [W, 0],
        [0.28, 0.5],
        [W, H],
        [W - 0.2, H],
        [T, 0.58],
        [T, H],
        [0, H],
      ]);
      break;
    }
    case 'L': {
      advance = 0.58;
      addPolygon([
        [0, 0],
        [advance, 0],
        [advance, T],
        [T, T],
        [T, H],
        [0, H],
      ]);
      break;
    }
    case 'M': {
      advance = 0.84;
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.66],
        [advance * 0.5 - 0.06, 0.22],
        [advance * 0.5 + 0.06, 0.22],
        [advance - T, 0.66],
        [advance - T, 0],
        [advance, 0],
        [advance, H],
        [advance - 0.18, H],
        [advance * 0.5, 0.45],
        [0.18, H],
        [0, H],
      ]);
      break;
    }
    case 'N': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.66],
        [W - T, 0],
        [W, 0],
        [W, H],
        [W - T, H],
        [W - T, 0.34],
        [T, H],
        [0, H],
      ]);
      break;
    }
    case 'O':
    case '0': {
      advance = 0.72;
      roundedLoop(advance, H, T);
      break;
    }
    case 'P': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.42],
        [W * 0.84, 0.42],
        [W, 0.56],
        [W, 0.86],
        [W * 0.84, H],
        [0, H],
      ]);
      addHolePolygon([
        [T, 0.58],
        [W - T, 0.58],
        [W - T, H - T],
        [T, H - T],
      ]);
      break;
    }
    case 'Q': {
      advance = 0.74;
      roundedLoop(0.7, H, T);
      const tail = new THREE.Shape();
      tail.moveTo(0.42, 0.24);
      tail.lineTo(0.56, 0.24);
      tail.lineTo(0.74, -0.04);
      tail.lineTo(0.58, -0.04);
      tail.closePath();
      const geo1 = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      const geo2 = new THREE.ExtrudeGeometry(tail, extrudeSettings);
      return { geometries: [geo1, geo2], advance };
    }
    case 'R': {
      addPolygon([
        [0, 0],
        [T, 0],
        [T, 0.42],
        [0.34, 0.42],
        [W - 0.18, 0],
        [W, 0],
        [0.52, 0.44],
        [W, 0.56],
        [W, 0.86],
        [W * 0.82, H],
        [0, H],
      ]);
      addHolePolygon([
        [T, 0.58],
        [W - T, 0.58],
        [W - T, H - T],
        [T, H - T],
      ]);
      break;
    }
    case 'S': {
      addPolygon([
        [0, 0],
        [W * 0.86, 0],
        [W, 0.15],
        [W, 0.44],
        [W * 0.84, 0.58],
        [T, 0.58],
        [T, H - T],
        [W - 0.04, H - T],
        [W - 0.04, H],
        [0.14, H],
        [0, H - 0.15],
        [0, 0.55],
        [0.15, 0.42],
        [W - T, 0.42],
        [W - T, T],
        [0, T],
      ]);
      break;
    }
    case 'T': {
      advance = 0.68;
      addPolygon([
        [advance * 0.5 - T * 0.5, 0],
        [advance * 0.5 + T * 0.5, 0],
        [advance * 0.5 + T * 0.5, H - T],
        [advance, H - T],
        [advance, H],
        [0, H],
        [0, H - T],
        [advance * 0.5 - T * 0.5, H - T],
      ]);
      break;
    }
    case 'U': {
      addPolygon([
        [0.14, 0],
        [W - 0.14, 0],
        [W, 0.16],
        [W, H],
        [W - T, H],
        [W - T, T],
        [T, T],
        [T, H],
        [0, H],
        [0, 0.16],
      ]);
      break;
    }
    case 'V': {
      addPolygon([
        [W * 0.4, 0],
        [W * 0.6, 0],
        [W, H],
        [W - 0.19, H],
        [W * 0.5, 0.24],
        [0.19, H],
        [0, H],
      ]);
      break;
    }
    case 'W': {
      advance = 0.92;
      addPolygon([
        [0.16, 0],
        [0.32, 0],
        [advance * 0.5, 0.58],
        [advance - 0.32, 0],
        [advance - 0.16, 0],
        [advance, H],
        [advance - 0.17, H],
        [advance - 0.26, 0.32],
        [advance * 0.5 + 0.08, H],
        [advance * 0.5 - 0.08, H],
        [0.26, 0.32],
        [0.17, H],
        [0, H],
      ]);
      break;
    }
    case 'X': {
      addPolygon([
        [0, 0],
        [0.19, 0],
        [W * 0.5, 0.38],
        [W - 0.19, 0],
        [W, 0],
        [W * 0.62, 0.5],
        [W, H],
        [W - 0.19, H],
        [W * 0.5, 0.62],
        [0.19, H],
        [0, H],
        [W * 0.38, 0.5],
      ]);
      break;
    }
    case 'Y': {
      addPolygon([
        [W * 0.5 - T * 0.5, 0],
        [W * 0.5 + T * 0.5, 0],
        [W * 0.5 + T * 0.5, 0.44],
        [W, H],
        [W - 0.19, H],
        [W * 0.5, 0.6],
        [0.19, H],
        [0, H],
        [W * 0.5 - T * 0.5, 0.44],
      ]);
      break;
    }
    case 'Z': {
      addPolygon([
        [0, 0],
        [W, 0],
        [W, T],
        [0.23, T],
        [W, H - T],
        [W, H],
        [0, H],
        [0, H - T],
        [W - 0.23, H - T],
        [0, T],
      ]);
      break;
    }
    case '.': {
      advance = 0.24;
      const dot = rectShape(0.03, 0, 0.18, 0.18);
      return { geometries: [new THREE.ExtrudeGeometry(dot, extrudeSettings)], advance };
    }
    case '-': {
      advance = 0.45;
      const bar = rectShape(0.05, 0.42, 0.35, 0.16);
      return { geometries: [new THREE.ExtrudeGeometry(bar, extrudeSettings)], advance };
    }
    case '@': {
      advance = 0.86;
      // Outer C-like spiral with inner loop for clear '@' silhouette
      addPolygon([
        [0.64, 0.08],
        [0.16, 0.08],
        [0.02, 0.24],
        [0.02, 0.78],
        [0.18, 0.94],
        [0.68, 0.94],
        [0.84, 0.78],
        [0.84, 0.3],
        [0.7, 0.2],
        [0.54, 0.2],
        [0.54, 0.68],
        [0.3, 0.68],
        [0.24, 0.6],
        [0.24, 0.34],
        [0.32, 0.24],
        [0.56, 0.24],
        [0.56, 0.36],
        [0.38, 0.36],
        [0.38, 0.54],
        [0.68, 0.54],
        [0.68, 0.34],
        [0.72, 0.34],
        [0.72, 0.74],
        [0.62, 0.82],
        [0.24, 0.82],
        [0.14, 0.72],
        [0.14, 0.28],
        [0.22, 0.2],
        [0.64, 0.2],
      ]);
      break;
    }
    case '1': {
      advance = 0.42;
      addPolygon([
        [0.06, 0],
        [0.38, 0],
        [0.38, 0.14],
        [0.29, 0.14],
        [0.29, H],
        [0.14, H],
        [0.02, 0.82],
        [0.08, 0.7],
        [0.16, 0.82],
        [0.16, 0.14],
        [0.06, 0.14],
      ]);
      break;
    }
    case '2': {
      addPolygon([
        [0, 0],
        [W, 0],
        [W, T],
        [0.23, T],
        [W, 0.56],
        [W, H - 0.14],
        [W * 0.82, H],
        [0.16, H],
        [0, H - 0.16],
        [0, 0.68],
        [T, 0.68],
        [T, H - T],
        [W - T, H - T],
        [W - T, 0.58],
        [0, 0.14],
      ]);
      break;
    }
    case ' ': {
      return { geometries: [], advance: 0.36 };
    }
    default: {
      // Clean solid block fallback for unsupported punctuation or digits
      advance = 0.5;
      const fallback = rectShape(0.06, 0.08, 0.38, 0.84);
      return { geometries: [new THREE.ExtrudeGeometry(fallback, extrudeSettings)], advance };
    }
  }

  return {
    geometries: [new THREE.ExtrudeGeometry(shape, extrudeSettings)],
    advance,
  };
}

/**
 * Creates a Three.js Group with curved 3D extruded letters facing outward
 * along the front rim of a circular pedestal.
 */
export function createCurvedPedestalText(text, options = {}) {
  const {
    radius = 3.65,
    letterScale = 0.58,
    letterSpacing = 0.12,
    depth = 0.24,
    frontColor = 0xf4f4f4,
    sideColor = 0x7a7a7a,
  } = options;

  const group = new THREE.Group();
  const cleanText = (text || 'YOUR NAME').trim().toUpperCase();

  // Uniform letter height across all pedestals (Intro, Projects, Skills, Contact)
  const len = cleanText.length;
  const effectiveScale = letterScale * (len > 16 ? 13.5 / len : 0.82);
  const effectiveSpacing = letterSpacing * (len > 13 ? 0.78 : 0.92);

  const extrudeSettings = {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  };

  const frontMat = new THREE.MeshStandardMaterial({
    color: frontColor,
    roughness: 0.34,
    metalness: 0.1,
  });

  const sideMat = new THREE.MeshStandardMaterial({
    color: sideColor,
    roughness: 0.55,
    metalness: 0.22,
  });

  const glyphs = [];
  let totalWidth = 0;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const built = buildGlyphGeometry(ch, extrudeSettings);
    const scaledAdvance = built.advance * effectiveScale;
    glyphs.push({ ...built, scaledAdvance });
    totalWidth += scaledAdvance + (i < cleanText.length - 1 ? effectiveSpacing : 0);
  }

  const totalAngle = Math.min(Math.PI * 1.15, totalWidth / radius);
  let cursor = -totalWidth * 0.5;

  for (let i = 0; i < glyphs.length; i++) {
    const glyph = glyphs[i];
    const centerOffset = cursor + glyph.scaledAdvance * 0.5;
    const angle = totalWidth > 0 ? (centerOffset / totalWidth) * totalAngle : 0;

    if (glyph.geometries.length > 0) {
      const charHolder = new THREE.Group();
      charHolder.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      charHolder.rotation.y = angle;

      for (const geo of glyph.geometries) {
        geo.scale(effectiveScale, effectiveScale, 1);
        geo.translate(-glyph.scaledAdvance * 0.5, 0, -depth * 0.5);
        const mesh = new THREE.Mesh(geo, [frontMat, sideMat]);
        charHolder.add(mesh);
      }

      group.add(charHolder);
    }

    cursor += glyph.scaledAdvance + effectiveSpacing;
  }

  return group;
}
