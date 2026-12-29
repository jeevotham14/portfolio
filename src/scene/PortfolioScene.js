import * as THREE from 'three';
import { createCurvedPedestalText } from './CurvedText3D.js';
import {
  createProceduralBustPoints,
  createImageBustPoints,
  createDotTexture,
  updateBustBlastAnimation,
} from './PointCloudBust.js';
import { createStopDiorama, updateDioramaAnimation } from './Dioramas.js';

const THEME_PALETTES = {
  dark: {
    fog: new THREE.Color(0x09090a),
    wire: new THREE.Color(0x454548),
    wireOpacity: 0.62,
    disc: new THREE.Color(0x18181a),
    rim: new THREE.Color(0x3a3a3d),
    innerRing: new THREE.Color(0x2a2a2d),
    textFront: 0xf4f4f0,
    textSide: 0x7a7a7e,
    dust: new THREE.Color(0xa1a1aa),
  },
  light: {
    fog: new THREE.Color(0xefefec),
    wire: new THREE.Color(0xc4c4bf),
    wireOpacity: 0.72,
    disc: new THREE.Color(0xe3e3de),
    rim: new THREE.Color(0xc4c4be),
    innerRing: new THREE.Color(0xd2d2cc),
    textFront: 0x161618,
    textSide: 0x808084,
    dust: new THREE.Color(0x52525b),
  },
};

export class PortfolioScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.animationsEnabled = options.animationsEnabled ?? true;
    this.preset = options.preset || 'orbital';
    this.currentTheme = 'dark';
    this.currentStop = null;
    this.dotTex = createDotTexture();

    this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2(99, 99);
    this.nameHoverExternal = false;
    this.nameHover3D = false;
    this.hoveredCharIdx = -1;
    this.nameHoverAmount = 0;
    this.slideSpinOffset = 0;
    this.currentStopIndex = 0;

    // Interactive 3D letter pickup, throw physics & reverse-arc return state
    this.droppedLetters = [];
    this.fallingLetters = [];
    this.returningLetters = [];
    this.grabbedLetter = null;
    this.dragPlane = new THREE.Plane();
    this.dragHitPoint = new THREE.Vector3();
    this.camForward = new THREE.Vector3();
    this.onLettersChanged = options.onLettersChanged || null;
    this.onDotBlast = options.onDotBlast || null;
    this.onBlastStop = options.onBlastStop || null;

    this.drag = {
      active: false,
      lastX: 0,
      lastY: 0,
      yaw: 0,
      pitch: 0,
      targetYaw: 0,
      targetPitch: 0,
      velYaw: 0,
    };
    this.stageTarget = { x: 0, y: -1.35, z: 0, rotY: 0 };
    this.camTarget = { x: 0, y: 0.55, z: 9.8 };
    this.lookTarget = { x: 0, y: 0.1, z: 0 };

    this.rafId = null;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Dot-blast animation state (starts from single dot -> blast -> dotted portrait pop-out)
    this.blastActive = Boolean(this.animationsEnabled);
    this.blastElapsed = 0;

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._buildWireframeRoom();
    this._buildPedestalStage();
    this._buildAmbientParticles();
    this._bindEvents();

    if (options.portraitUrl) {
      this.loadPortraitImage(options.portraitUrl).catch(() => {});
    }

    this.renderOnce();
    if (this.animationsEnabled) {
      this._startLoop();
    }
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x09090a, 0.028);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 80);
    this.camera.position.set(this.camTarget.x, this.camTarget.y, this.camTarget.z);
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(-4.5, 6.5, 6.5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8dde6, 0.8);
    rimLight.position.set(5.5, 3.5, -5.0);
    this.scene.add(rimLight);
  }

  _buildWireframeRoom() {
    const roomGroup = new THREE.Group();
    const w = 13.5;
    const h = 6.2;
    const zFront = 9.0;
    const zBack = -14.0;

    const verts = [];
    const pushLine = (x1, y1, z1, x2, y2, z2) => {
      verts.push(x1, y1, z1, x2, y2, z2);
    };

    const cols = 10;
    const rows = 5;
    const depthSlices = 9;

    for (let i = 0; i <= cols; i++) {
      const x = -w + (i / cols) * (w * 2);
      pushLine(x, -h, zFront, x, -h, zBack);
      pushLine(x, h, zFront, x, h, zBack);
    }

    for (let j = 1; j < rows; j++) {
      const y = -h + (j / rows) * (h * 2);
      pushLine(-w, y, zFront, -w, y, zBack);
      pushLine(w, y, zFront, w, y, zBack);
    }

    for (let k = 0; k <= depthSlices; k++) {
      const z = zFront - (k / depthSlices) * (zFront - zBack);
      pushLine(-w, -h, z, w, -h, z);
      pushLine(-w, h, z, w, h, z);
      pushLine(-w, -h, z, -w, h, z);
      pushLine(w, -h, z, w, h, z);
    }

    for (let i = 1; i < cols; i++) {
      const x = -w + (i / cols) * (w * 2);
      pushLine(x, -h, zBack, x, h, zBack);
    }
    for (let j = 1; j < rows; j++) {
      const y = -h + (j / rows) * (h * 2);
      pushLine(-w, y, zBack, w, y, zBack);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));

    this.wireMat = new THREE.LineBasicMaterial({
      color: 0x454548,
      transparent: true,
      opacity: 0.62,
    });

    const lines = new THREE.LineSegments(geometry, this.wireMat);
    roomGroup.add(lines);

    this.roomGroup = roomGroup;
    this.scene.add(roomGroup);
  }

  _buildPedestalStage() {
    this.stageGroup = new THREE.Group();
    this.turntableGroup = new THREE.Group();

    const discGeo = new THREE.CylinderGeometry(3.82, 4.02, 0.42, 96);
    this.discMat = new THREE.MeshStandardMaterial({
      color: 0x18181a,
      roughness: 0.72,
      metalness: 0.16,
    });
    const discMesh = new THREE.Mesh(discGeo, this.discMat);
    discMesh.position.y = -0.21;
    this.turntableGroup.add(discMesh);

    const rimGeo = new THREE.TorusGeometry(3.81, 0.018, 16, 128);
    this.rimMat = new THREE.MeshStandardMaterial({
      color: 0x3a3a3d,
      roughness: 0.45,
      metalness: 0.4,
    });
    const rimMesh = new THREE.Mesh(rimGeo, this.rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.005;
    this.turntableGroup.add(rimMesh);

    const innerRingGeo = new THREE.RingGeometry(3.05, 3.07, 96);
    this.innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x2a2a2d,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, this.innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.004;
    this.turntableGroup.add(innerRing);

    // Subtle ground plane around pedestal so dropped 3D letters visually rest on the floor
    const floorShadowGeo = new THREE.RingGeometry(4.02, 7.6, 64);
    const floorShadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const floorShadow = new THREE.Mesh(floorShadowGeo, floorShadowMat);
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.position.y = -0.415;
    this.turntableGroup.add(floorShadow);

    // Bust container (used on Intro & Contact)
    this.bustGroup = new THREE.Group();
    this.bustGroup.position.set(0, 0.05, -0.25);
    this.bustPoints = createProceduralBustPoints(18000);
    this.bustGroup.add(this.bustPoints);

    // Single glowing center dot for the dot -> blast -> dotted portrait intro
    const seedGeo = new THREE.BufferGeometry();
    seedGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const seedMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.3,
      map: this.dotTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.seedDot = new THREE.Points(seedGeo, seedMat);
    this.seedDot.visible = false;
    this.bustGroup.add(this.seedDot);

    this.turntableGroup.add(this.bustGroup);

    // Dynamic diorama container
    this.dioramaAnchor = new THREE.Group();
    this.turntableGroup.add(this.dioramaAnchor);

    this.stageGroup.add(this.turntableGroup);
    this.scene.add(this.stageGroup);
  }

  _buildAmbientParticles() {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.dustMat = new THREE.PointsMaterial({
      color: 0xa1a1aa,
      size: 0.032,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });

    this.ambientDust = new THREE.Points(geo, this.dustMat);
    this.ambientDust.visible = this.animationsEnabled;
    this.scene.add(this.ambientDust);
  }

  triggerDotBlast() {
    if (!this.animationsEnabled) return;
    this.blastActive = true;
    this.blastElapsed = 0;
    this.onDotBlast?.();
  }

  async loadPortraitImage(src) {
    const newPoints = await createImageBustPoints(src);
    if (this.bustPoints) {
      this.bustGroup.remove(this.bustPoints);
      this.bustPoints.geometry.dispose();
      this.bustPoints.material.dispose();
    }
    this.bustPoints = newPoints;
    this.bustGroup.add(this.bustPoints);

    if (this.animationsEnabled) {
      this.triggerDotBlast();
    } else {
      this._resetPointsToBase();
      this.renderOnce();
    }
  }

  setStop(stop, index = 0, immediate = false) {
    const prevType = this.currentStop?.type;
    const prevIndex = this.currentStopIndex;
    this.currentStopIndex = index;
    this.currentStop = stop;
    const themeKey = stop.theme === 'light' ? 'light' : 'dark';
    this.currentTheme = themeKey;
    const pal = THEME_PALETTES[themeKey];

    // Clear any letters dropped on ground when navigating off the current stop
    this.resetDroppedLetters(true);

    // Add directional 3D rotating sweep on slide changes & reset manual bust spin
    this.drag.targetYaw = 0;
    this.drag.velYaw = 0;
    this.drag.targetPitch = 0;
    if (!immediate && index !== prevIndex) {
      const dir = index > prevIndex ? 1 : -1;
      this.slideSpinOffset += dir * Math.PI * 1.15;
    }

    this.scene.fog.color.copy(pal.fog);
    this.wireMat.color.copy(pal.wire);
    this.wireMat.opacity = pal.wireOpacity;
    this.discMat.color.copy(pal.disc);
    this.rimMat.color.copy(pal.rim);
    this.innerRingMat.color.copy(pal.innerRing);
    this.dustMat.color.copy(pal.dust);

    if (this.curvedTextGroup) {
      this.turntableGroup.remove(this.curvedTextGroup);
    }
    this.curvedTextGroup = createCurvedPedestalText(stop.pedestalText, {
      radius: 3.45,
      letterScale: 0.58,
      letterSpacing: 0.11,
      depth: 0.24,
      frontColor: pal.textFront,
      sideColor: pal.textSide,
    });
    this.curvedTextGroup.position.y = 0.01;
    this.curvedTextGroup.children.forEach((charHolder) => {
      charHolder.userData.homePos = charHolder.position.clone();
      charHolder.userData.homeRotY = charHolder.rotation.y;
      charHolder.userData.detached = false;
    });
    this.turntableGroup.add(this.curvedTextGroup);

    // Uniform Three.js pedestal + wireframe room + curved 3D letters on EVERY stop
    this.stageGroup.visible = true;
    if (this.roomGroup) this.roomGroup.visible = true;
    this.wireMat.opacity = pal.wireOpacity;

    const showBust = stop.diorama === 'bust' || stop.diorama === 'contact-clean';
    this.bustGroup.visible = showBust;
    if (stop.type === 'intro' && prevType && prevType !== 'intro' && this.animationsEnabled) {
      this.triggerDotBlast();
    } else if (stop.type !== 'intro') {
      this.onBlastStop?.();
      if (stop.type === 'contact' && this.blastActive) {
        // On Contact, show the settled portrait immediately without the Intro name blast
        this.blastActive = false;
        this._resetPointsToBase();
        if (this.bustPoints) {
          this.bustPoints.material.size = this.bustPoints.userData.baseSize || 0.04;
          this.bustPoints.material.opacity = 0.98;
        }
      }
    }

    while (this.dioramaAnchor.children.length > 0) {
      this.dioramaAnchor.remove(this.dioramaAnchor.children[0]);
    }
    this.activeDiorama = null;

    if (stop.diorama !== 'bust') {
      this.activeDiorama = createStopDiorama(stop, this.dotTex);
      this.dioramaAnchor.add(this.activeDiorama);
    }

    this._updateViewportFraming(immediate || !this.animationsEnabled);
  }

  _updateViewportFraming(immediate = false) {
    const stop = this.currentStop;
    if (!stop) return;
    const index = this.currentStopIndex;

    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    const isPortraitPhone = w < 600 && aspect < 1.0;
    const isTall = w < 900 || aspect <= 1.2;
    const isShortLandscape = h < 560 && aspect >= 1.2;
    const desktopScaleZ = w < 1320 && !isTall ? 10.0 * (1320 / Math.max(920, w)) : 10.0;

    let targetFov = 44;
    if (isPortraitPhone) {
      targetFov = Math.min(60, Math.max(48, Math.round(62 - (aspect - 0.42) * 24)));
    } else if (isTall && aspect < 1.0) {
      targetFov = 48;
    }

    if (this.camera.fov !== targetFov) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (isPortraitPhone) {
      const halfRad = THREE.MathUtils.degToRad(targetFov * 0.5);
      const neededZ = 4.35 / Math.max(0.18, Math.tan(halfRad) * aspect);
      const camZ = Math.max(13.8, Math.min(18.5, neededZ));
      this.stageTarget = {
        x: 0,
        y: 0.45,
        z: 0,
        rotY: stop.type === 'intro' || stop.type === 'contact' ? 0 : index % 2 === 0 ? -0.04 : 0.04,
      };
      this.camTarget = {
        x: 0,
        y: 0.45,
        z: camZ,
      };
      this.lookTarget = { x: 0, y: -1.35, z: 0 };
    } else if (isTall) {
      this.stageTarget = {
        x: 0,
        y: 0.42,
        z: 0,
        rotY: stop.type === 'intro' || stop.type === 'contact' ? 0 : index % 2 === 0 ? -0.04 : 0.04,
      };
      this.camTarget = {
        x: 0,
        y: 0.35,
        z: aspect < 1.0 ? Math.max(13.4, 4.3 / (Math.tan(THREE.MathUtils.degToRad(targetFov * 0.5)) * aspect)) : 13.4,
      };
      this.lookTarget = { x: 0, y: aspect < 1.0 ? -0.95 : 0.1, z: 0 };
    } else {
      const camZ = isShortLandscape ? Math.max(desktopScaleZ, 11.8) : desktopScaleZ;
      if (stop.type === 'intro') {
        this.stageTarget = { x: 0.45, y: -1.24, z: 0, rotY: 0 };
        this.camTarget = { x: 0, y: 0.58, z: camZ };
      } else if (stop.type === 'contact') {
        this.stageTarget = { x: 0, y: -1.24, z: 0, rotY: 0 };
        this.camTarget = { x: 0, y: 0.65, z: camZ };
      } else {
        const tilt = index % 2 === 0 ? -0.04 : 0.04;
        this.stageTarget = { x: 0, y: -1.24, z: 0, rotY: tilt };
        this.camTarget = { x: 0, y: 0.62, z: camZ };
      }
      this.lookTarget = { x: 0, y: 0.1, z: 0 };
    }

    if (immediate) {
      this.stageGroup.position.set(this.stageTarget.x, this.stageTarget.y, this.stageTarget.z);
      this.stageGroup.rotation.set(0, this.stageTarget.rotY, 0);
      this.camera.position.set(this.camTarget.x, this.camTarget.y, this.camTarget.z);
      this.camera.lookAt(this.lookTarget.x, this.lookTarget.y, this.lookTarget.z);
      updateDioramaAnimation(this.activeDiorama, 0, 0.016, false);
      this.renderOnce();
    }
  }

  setAnimationsEnabled(enabled) {
    this.animationsEnabled = Boolean(enabled);
    if (this.ambientDust) {
      this.ambientDust.visible = this.animationsEnabled;
    }

    if (this.animationsEnabled) {
      this.clock.getDelta();
      this.triggerDotBlast();
      this._startLoop();
    } else {
      this._stopLoop();
      this.blastActive = false;
      if (this.seedDot) this.seedDot.visible = false;
      this._resetPointsToBase();
      if (this.bustPoints) {
        this.bustPoints.material.opacity = 0.98;
        this.bustPoints.material.size = this.bustPoints.userData.baseSize || 0.04;
      }
      this.turntableGroup.rotation.set(0, 0, 0);
      this.bustGroup.position.set(0, 0.05, -0.25);
      this.drag.targetYaw = 0;
      this.drag.targetPitch = 0;
      this.drag.yaw = 0;
      this.drag.pitch = 0;
      this.stageGroup.position.set(this.stageTarget.x, this.stageTarget.y, this.stageTarget.z);
      this.stageGroup.rotation.set(0, this.stageTarget.rotY, 0);
      this.camera.position.set(this.camTarget.x, this.camTarget.y, this.camTarget.z);
      this.camera.lookAt(this.lookTarget.x, this.lookTarget.y, this.lookTarget.z);
      updateDioramaAnimation(this.activeDiorama, 0, 0.016, false);
      this.renderOnce();
    }
  }

  setAnimationPreset(preset) {
    this.preset = preset || 'orbital';
    if (this.preset !== 'pulse' && !this.blastActive) {
      this._resetPointsToBase();
    }
    if (!this.animationsEnabled) {
      this.renderOnce();
    }
  }

  setNameHovered(hovered) {
    this.nameHoverExternal = Boolean(hovered);
  }

  _getGroundYAt(wx, wz, extraHolder = null) {
    const dx = wx - this.stageGroup.position.x;
    const dz = wz - this.stageGroup.position.z;
    const dist = Math.hypot(dx, dz);
    let baseY = dist < 3.82 ? this.stageGroup.position.y + 0.01 : this.stageGroup.position.y - 0.42;

    // Stack/rest gently if landing directly atop another dropped letter
    for (const item of this.droppedLetters) {
      if (item.holder === extraHolder) continue;
      const d = Math.hypot(wx - item.holder.position.x, wz - item.holder.position.z);
      if (d < 0.42) {
        baseY = Math.max(baseY, item.holder.position.y + 0.24);
      }
    }
    return baseY;
  }

  resetDroppedLetters(silent = false) {
    if (this.grabbedLetter) {
      this.scene.remove(this.grabbedLetter.holder);
      this.grabbedLetter = null;
    }

    if (silent || !this.animationsEnabled) {
      for (const item of [...this.droppedLetters, ...this.returningLetters]) {
        const { holder } = item;
        this.scene.remove(holder);
        if (this.curvedTextGroup && holder.userData.homePos) {
          holder.position.copy(holder.userData.homePos);
          holder.rotation.set(0, holder.userData.homeRotY, 0);
          holder.scale.set(1, 1, 1);
          holder.userData.detached = false;
          this.curvedTextGroup.add(holder);
        }
      }
      this.droppedLetters = [];
      this.fallingLetters = [];
      this.returningLetters = [];
      if (!silent && this.onLettersChanged) {
        this.onLettersChanged(0);
      }
      return;
    }

    // Animate all thrown letters flying back along reverse parabolic arcs (last thrown returns first)
    const toReturn = this.droppedLetters.slice().reverse();
    this.droppedLetters = [];
    this.fallingLetters = [];

    toReturn.forEach((item, idx) => {
      const { holder } = item;
      this.returningLetters.push({
        holder,
        startPos: holder.position.clone(),
        startQuat: holder.quaternion.clone(),
        startScale: holder.scale.x,
        elapsed: -idx * 0.06, // staggered reverse wave
        duration: 0.68,
        arcHeight: 1.25 + (idx % 3) * 0.28,
        spinDir: idx % 2 === 0 ? 1 : -1,
      });
    });

    if (this.onLettersChanged) {
      this.onLettersChanged(0);
    }
  }

  _pickLetterAtPointer(clientX, clientY) {
    if (!this.stageGroup.visible || !this.curvedTextGroup) return null;
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    this.pointerNdc.set(nx, ny);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const droppedHolders = this.droppedLetters.map((d) => d.holder);
    if (droppedHolders.length > 0) {
      const dHits = this.raycaster.intersectObjects(droppedHolders, true);
      if (dHits.length > 0) {
        let obj = dHits[0].object;
        while (obj && !droppedHolders.includes(obj)) obj = obj.parent;
        if (obj) return { holder: obj, fromDropped: true };
      }
    }

    const pHits = this.raycaster.intersectObjects(this.curvedTextGroup.children, true);
    if (pHits.length > 0) {
      let obj = pHits[0].object;
      while (obj && obj.parent !== this.curvedTextGroup) obj = obj.parent;
      if (obj) return { holder: obj, fromDropped: false };
    }
    return null;
  }

  _resetPointsToBase() {
    if (!this.bustPoints) return;
    const pos = this.bustPoints.geometry.getAttribute('position');
    const base = this.bustPoints.geometry.getAttribute('basePosition');
    if (!pos || !base) return;
    pos.array.set(base.array);
    pos.needsUpdate = true;
  }

  _animatePointWave(time) {
    if (!this.bustPoints || !this.bustGroup.visible || this.blastActive) return;
    const pos = this.bustPoints.geometry.getAttribute('position');
    const base = this.bustPoints.geometry.getAttribute('basePosition');
    const phase = this.bustPoints.geometry.getAttribute('phase');
    if (!pos || !base || !phase) return;

    const arr = pos.array;
    const baseArr = base.array;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = baseArr[i3];
      const by = baseArr[i3 + 1];
      const bz = baseArr[i3 + 2];
      const wave = Math.sin(by * 3.4 - time * 2.4 + phase.array[i] * 0.25);
      const disp = Math.max(0, wave) * 0.032;
      arr[i3] = bx + bx * disp * 0.55;
      arr[i3 + 1] = by + Math.sin(time * 1.6 + phase.array[i]) * 0.008;
      arr[i3 + 2] = bz + disp;
    }
    pos.needsUpdate = true;
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h, false);
      if (this.currentStop) {
        this._updateViewportFraming(!this.animationsEnabled);
      }
    };

    this._onPointerMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.pointer.targetX = nx;
      this.pointer.targetY = ny;
      this.pointerNdc.set(nx, -ny);

      if (this.grabbedLetter) {
        const dx = e.clientX - this.grabbedLetter.startX;
        const dy = e.clientY - this.grabbedLetter.startY;
        if (Math.hypot(dx, dy) > 4) {
          this.grabbedLetter.moved = true;
        }
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPoint)) {
          const clampedX = Math.max(-5.8, Math.min(5.8, this.dragHitPoint.x));
          const clampedZ = Math.max(-3.2, Math.min(5.8, this.dragHitPoint.z));
          const minY = this.stageGroup.position.y - 0.35;
          const clampedY = Math.max(minY, Math.min(4.2, this.dragHitPoint.y));

          const now = performance.now();
          const dtMove = Math.max(0.008, (now - this.grabbedLetter.lastTime) / 1000);
          const nextTarget = new THREE.Vector3(clampedX, clampedY, clampedZ);

          // Track smoothed 3D throw velocity
          const instVel = nextTarget.clone().sub(this.grabbedLetter.targetPos).divideScalar(dtMove);
          instVel.clampLength(0, 14);
          this.grabbedLetter.vel.lerp(instVel, 0.45);
          this.grabbedLetter.lastTime = now;
          this.grabbedLetter.targetPos.copy(nextTarget);
        }
        return;
      }

      if (this.drag.active && this.animationsEnabled) {
        const dx = e.clientX - this.drag.lastX;
        const dy = e.clientY - this.drag.lastY;
        this.drag.lastX = e.clientX;
        this.drag.lastY = e.clientY;
        const deltaYaw = dx * 0.012;
        this.drag.targetYaw += deltaYaw;
        this.drag.velYaw = deltaYaw * 35;
        this.drag.targetPitch = Math.max(-0.24, Math.min(0.24, this.drag.targetPitch + dy * 0.004));
      }
    };

    this._onPointerDown = (e) => {
      if (!this.animationsEnabled) return;

      const picked = this._pickLetterAtPointer(e.clientX, e.clientY);
      if (picked) {
        const { holder, fromDropped } = picked;
        const worldPos = new THREE.Vector3();
        const worldQuat = new THREE.Quaternion();
        holder.getWorldPosition(worldPos);
        holder.getWorldQuaternion(worldQuat);

        if (fromDropped) {
          this.droppedLetters = this.droppedLetters.filter((d) => d.holder !== holder);
          this.fallingLetters = this.fallingLetters.filter((f) => f.holder !== holder);
        } else {
          this.curvedTextGroup.remove(holder);
        }

        holder.userData.detached = true;
        holder.position.copy(worldPos);
        holder.quaternion.copy(worldQuat);
        this.scene.add(holder);

        // Camera-tilted drag plane passing just in front of the letter so upward drag lifts high into the air
        this.camera.getWorldDirection(this.camForward);
        const planeNormal = this.camForward.clone().negate();
        planeNormal.y = Math.max(0.25, planeNormal.y + 0.35);
        planeNormal.normalize();
        const liftAnchor = worldPos.clone().add(new THREE.Vector3(0, 0.35, 0.45));
        this.dragPlane.setFromNormalAndCoplanarPoint(planeNormal, liftAnchor);

        this.grabbedLetter = {
          holder,
          startX: e.clientX,
          startY: e.clientY,
          lastTime: performance.now(),
          moved: false,
          targetPos: liftAnchor,
          vel: new THREE.Vector3(0, 0, 0),
        };
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      this.drag.active = true;
      this.drag.lastX = e.clientX;
      this.drag.lastY = e.clientY;
    };

    this._onPointerUp = (e) => {
      if (e && e.pointerType === 'touch') {
        this.pointer.targetX = 0;
        this.pointer.targetY = 0;
      }
      if (this.grabbedLetter) {
        const { holder, moved, vel } = this.grabbedLetter;
        const throwVel = vel.clone();

        // Quick tap without dragging gives a playful forward toss & tumble onto the pedestal/floor
        if (!moved || throwVel.length() < 0.8) {
          throwVel.set(
            (Math.random() - 0.5) * 2.2,
            3.6 + Math.random() * 1.2,
            1.6 + Math.random() * 1.4
          );
        } else {
          throwVel.y = Math.max(1.2, throwVel.y * 0.75);
          throwVel.multiplyScalar(0.85);
        }

        // Natural angular spin proportional to throw direction
        const angVel = new THREE.Vector3(
          (Math.random() - 0.5) * 6.5 + throwVel.z * 0.9,
          (Math.random() - 0.5) * 5.0 + throwVel.x * 0.6,
          (Math.random() - 0.5) * 6.5 - throwVel.x * 0.9
        );

        const entry = {
          holder,
          vel: throwVel,
          angVel,
          bounces: 0,
        };
        this.droppedLetters.push(entry);
        this.fallingLetters.push(entry);
        this.grabbedLetter = null;

        if (this.onLettersChanged) {
          this.onLettersChanged(this.droppedLetters.length);
        }
      }
      this.drag.active = false;
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  _startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, this.clock.getDelta());
      this.elapsed += dt;
      this._update(this.elapsed, dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _update(t, dt) {
    const lerpSpeed = Math.min(1, dt * 5.2);

    this.pointer.x += (this.pointer.targetX - this.pointer.x) * lerpSpeed;
    this.pointer.y += (this.pointer.targetY - this.pointer.y) * lerpSpeed;

    if (!this.drag.active && this.preset !== 'turntable') {
      // Silky inertial spin on the 3D bust/diorama after release, gradually relaxing when idle
      this.drag.targetYaw += this.drag.velYaw * dt;
      this.drag.velYaw *= Math.pow(0.9, dt * 60);
      this.drag.targetPitch *= Math.pow(0.94, dt * 60);
    }

    this.drag.yaw += (this.drag.targetYaw - this.drag.yaw) * Math.min(1, dt * 9);
    this.drag.pitch += (this.drag.targetPitch - this.drag.pitch) * Math.min(1, dt * 9);

    this.stageGroup.position.x += (this.stageTarget.x - this.stageGroup.position.x) * lerpSpeed;
    this.stageGroup.position.y += (this.stageTarget.y - this.stageGroup.position.y) * lerpSpeed;
    this.stageGroup.position.z += (this.stageTarget.z - this.stageGroup.position.z) * lerpSpeed;

    const parallaxX = this.pointer.x * 0.28;
    const parallaxY = -this.pointer.y * 0.16;

    this.camera.position.x += (this.camTarget.x + parallaxX - this.camera.position.x) * lerpSpeed;
    this.camera.position.y += (this.camTarget.y + parallaxY - this.camera.position.y) * lerpSpeed;
    this.camera.position.z += (this.camTarget.z - this.camera.position.z) * lerpSpeed;
    this.camera.lookAt(this.lookTarget.x, this.lookTarget.y, this.lookTarget.z);

    // Handle Dot Blast sequence when active & bust visible
    if (this.blastActive && this.bustGroup.visible) {
      this.blastElapsed += dt;
      const done = updateBustBlastAnimation(this.bustPoints, this.seedDot, this.blastElapsed);
      if (done) {
        this.blastActive = false;
        this._resetPointsToBase();
      }
    }

    // Smoothly decay slide-transition rotational sweep (snappy fast spin)
    this.slideSpinOffset *= Math.pow(0.76, dt * 60);
    if (Math.abs(this.slideSpinOffset) < 0.001) this.slideSpinOffset = 0;

    // Keep pedestal facing front with subtle parallax & slide spin; spin the 3D volumetric bust/diorama 360° on drag!
    if (this.preset === 'turntable') {
      this.turntableGroup.rotation.y = t * 0.35 + this.slideSpinOffset;
      this.turntableGroup.rotation.x = this.pointer.y * 0.05;
      this.bustGroup.rotation.y = this.drag.yaw;
      this.dioramaAnchor.rotation.y = this.drag.yaw;
      this.bustGroup.position.y = 0.05 + Math.sin(t * 1.4) * 0.035;
    } else if (this.preset === 'pulse') {
      this.turntableGroup.rotation.y =
        this.stageTarget.rotY + Math.sin(t * 0.55) * 0.09 + this.pointer.x * 0.14 + this.slideSpinOffset;
      this.turntableGroup.rotation.x = this.pointer.y * 0.06;
      this.bustGroup.rotation.y = this.drag.yaw;
      this.bustGroup.rotation.x = this.drag.pitch;
      this.dioramaAnchor.rotation.y = this.drag.yaw;
      this.dioramaAnchor.rotation.x = this.drag.pitch * 0.5;
      this.bustGroup.position.y = 0.05 + Math.sin(t * 1.8) * 0.04;
      this._animatePointWave(t);
    } else if (this.preset === 'cursor') {
      this.turntableGroup.rotation.y = this.stageTarget.rotY + this.pointer.x * 0.24 + this.slideSpinOffset;
      this.turntableGroup.rotation.x = this.pointer.y * 0.1;
      this.bustGroup.rotation.y = this.drag.yaw;
      this.dioramaAnchor.rotation.y = this.drag.yaw;
      this.bustGroup.position.y = 0.05;
    } else {
      this.turntableGroup.rotation.y =
        this.stageTarget.rotY + Math.sin(t * 0.5) * 0.09 + this.pointer.x * 0.14 + this.slideSpinOffset;
      this.turntableGroup.rotation.x = Math.cos(t * 0.4) * 0.025 + this.pointer.y * 0.06;
      this.bustGroup.rotation.y = this.drag.yaw;
      this.bustGroup.rotation.x = this.drag.pitch;
      this.dioramaAnchor.rotation.y = this.drag.yaw;
      this.bustGroup.position.y = 0.05 + Math.sin(t * 1.25) * 0.038;
    }

    // Animate held 3D letter (responsive velocity tilt & pop) and physics-driven thrown/falling letters
    if (this.grabbedLetter) {
      const { holder, targetPos, vel } = this.grabbedLetter;
      holder.position.lerp(targetPos, Math.min(1, dt * 20));
      holder.scale.lerp(new THREE.Vector3(1.16, 1.16, 1.16), Math.min(1, dt * 14));
      const tiltZ = Math.max(-0.5, Math.min(0.5, -vel.x * 0.05));
      const tiltX = Math.max(-0.45, Math.min(0.45, vel.z * 0.04 - 0.12));
      holder.rotation.z += (tiltZ - holder.rotation.z) * Math.min(1, dt * 12);
      holder.rotation.x += (tiltX - holder.rotation.x) * Math.min(1, dt * 12);
    }

    const gravity = -16.5;
    for (let i = this.fallingLetters.length - 1; i >= 0; i--) {
      const item = this.fallingLetters[i];
      const { holder, vel, angVel } = item;

      vel.y += gravity * dt;
      holder.position.addScaledVector(vel, dt);
      holder.position.x = Math.max(-6.2, Math.min(6.2, holder.position.x));
      holder.position.z = Math.max(-3.6, Math.min(6.0, holder.position.z));

      holder.rotation.x += angVel.x * dt;
      holder.rotation.y += angVel.y * dt;
      holder.rotation.z += angVel.z * dt;
      holder.scale.lerp(new THREE.Vector3(1.04, 1.04, 1.04), Math.min(1, dt * 10));

      // Offset resting Y slightly when lying tilted/flat so geometry rests cleanly on surface
      const tiltLift =
        Math.abs(Math.sin(holder.rotation.x)) * 0.14 +
        Math.abs(Math.sin(holder.rotation.z)) * 0.12;
      const surfaceY = this._getGroundYAt(holder.position.x, holder.position.z, holder) + tiltLift;

      if (holder.position.y <= surfaceY) {
        holder.position.y = surfaceY;
        if (Math.abs(vel.y) > 1.35 && item.bounces < 3) {
          vel.y = -vel.y * 0.38;
          vel.x *= 0.68;
          vel.z *= 0.68;
          angVel.multiplyScalar(0.55);
          item.bounces++;
        } else {
          // Settle naturally onto a clean resting angle (flat on back/face, side, or upright)
          const snapHalfPi = (a) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
          holder.rotation.x = snapHalfPi(holder.rotation.x);
          holder.rotation.z = snapHalfPi(holder.rotation.z);
          const finalLift =
            Math.abs(Math.sin(holder.rotation.x)) * 0.14 +
            Math.abs(Math.sin(holder.rotation.z)) * 0.12;
          holder.position.y = this._getGroundYAt(holder.position.x, holder.position.z, holder) + finalLift;
          vel.set(0, 0, 0);
          angVel.set(0, 0, 0);
          this.fallingLetters.splice(i, 1);
        }
      }
    }

    // Animate thrown letters flying back onto the pedestal in reverse arcs
    if (this.returningLetters.length > 0 && this.curvedTextGroup) {
      this.turntableGroup.updateMatrixWorld(true);
      this.curvedTextGroup.updateMatrixWorld(true);

      for (let i = this.returningLetters.length - 1; i >= 0; i--) {
        const ret = this.returningLetters[i];
        ret.elapsed += dt;
        if (ret.elapsed < 0) continue;

        const p = Math.min(1, ret.elapsed / ret.duration);
        // Smooth ease-in-out cubic
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

        // Compute live world-space destination on the pedestal arc
        const destWorld = ret.holder.userData.homePos.clone();
        this.curvedTextGroup.localToWorld(destWorld);

        const parentQuat = new THREE.Quaternion();
        this.curvedTextGroup.getWorldQuaternion(parentQuat);
        const homeLocalQuat = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0, ret.holder.userData.homeRotY, 0)
        );
        const destWorldQuat = parentQuat.multiply(homeLocalQuat);

        ret.holder.position.lerpVectors(ret.startPos, destWorld, ease);
        // Reverse throw parabolic arc
        ret.holder.position.y += Math.sin(p * Math.PI) * ret.arcHeight;
        ret.holder.position.z += Math.sin(p * Math.PI) * 0.45;

        ret.holder.quaternion.slerpQuaternions(ret.startQuat, destWorldQuat, ease);
        // Subtle reverse mid-air spin during return flight
        ret.holder.rotateZ(Math.sin(p * Math.PI) * 0.45 * ret.spinDir);

        const sc = ret.startScale + (1 - ret.startScale) * ease;
        ret.holder.scale.set(sc, sc, sc);

        if (p >= 1) {
          this.scene.remove(ret.holder);
          ret.holder.position.copy(ret.holder.userData.homePos);
          ret.holder.rotation.set(0, ret.holder.userData.homeRotY, 0);
          ret.holder.scale.set(1, 1, 1);
          ret.holder.userData.detached = false;
          this.curvedTextGroup.add(ret.holder);
          this.returningLetters.splice(i, 1);
        }
      }
    }

    updateDioramaAnimation(this.activeDiorama, t, dt, this.animationsEnabled);

    // Raycast & animate 3D curved pedestal name on hover
    if (this.stageGroup.visible && this.curvedTextGroup) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const droppedHolders = this.droppedLetters.map((d) => d.holder);
      const hits = this.raycaster.intersectObjects(
        [...this.curvedTextGroup.children, ...droppedHolders],
        true
      );
      if (hits.length > 0) {
        this.nameHover3D = true;
        let obj = hits[0].object;
        while (obj && obj.parent !== this.curvedTextGroup) obj = obj.parent;
        this.hoveredCharIdx = obj ? this.curvedTextGroup.children.indexOf(obj) : -1;
      } else {
        this.nameHover3D = false;
        this.hoveredCharIdx = -1;
      }

      const isHoveringName = this.nameHover3D || this.nameHoverExternal;
      this.nameHoverAmount += ((isHoveringName ? 1 : 0) - this.nameHoverAmount) * Math.min(1, dt * 9);
      if (!this.grabbedLetter) {
        this.canvas.style.cursor = this.nameHover3D ? 'pointer' : this.drag.active ? 'grabbing' : 'grab';
      }

      this.curvedTextGroup.children.forEach((charHolder, idx) => {
        const isDirect = idx === this.hoveredCharIdx;
        const dist = this.hoveredCharIdx >= 0 ? Math.abs(idx - this.hoveredCharIdx) : 0;
        const falloff = this.hoveredCharIdx >= 0 ? Math.max(0, 1 - dist * 0.28) : 1;
        const phase = idx * 0.65;

        // Free multi-axis organic float + stronger playful 3D wave/sway on hover
        const idleY = Math.sin(t * 1.45 + phase) * 0.016;
        const idleTiltX = Math.cos(t * 1.15 + phase) * 0.025;
        const idleTiltZ = Math.sin(t * 1.05 + phase) * 0.022;

        const hoverY = Math.sin(t * 6.5 - idx * 0.55) * 0.1 + 0.09;
        const targetY = idleY + this.nameHoverAmount * hoverY * (0.45 + 0.55 * falloff) + (isDirect ? 0.07 : 0);
        const targetScale = 1 + this.nameHoverAmount * (isDirect ? 0.15 : 0.045 * falloff);
        const targetTiltX = idleTiltX + this.nameHoverAmount * Math.sin(t * 5.8 - idx * 0.5) * 0.12;
        const targetTiltZ = idleTiltZ + this.nameHoverAmount * Math.cos(t * 5.2 - idx * 0.6) * 0.1;
        const targetRotY = charHolder.userData.homeRotY + this.nameHoverAmount * Math.sin(t * 4.2 + phase) * 0.09;

        charHolder.position.y += (targetY - charHolder.position.y) * Math.min(1, dt * 12);
        const s = charHolder.scale.y + (targetScale - charHolder.scale.y) * Math.min(1, dt * 12);
        charHolder.scale.set(s, s, s);
        charHolder.rotation.x += (targetTiltX - charHolder.rotation.x) * Math.min(1, dt * 10);
        charHolder.rotation.z += (targetTiltZ - charHolder.rotation.z) * Math.min(1, dt * 10);
        charHolder.rotation.y += (targetRotY - charHolder.rotation.y) * Math.min(1, dt * 10);
      });
    }

    if (this.ambientDust) {
      this.ambientDust.rotation.y = t * 0.025;
      this.ambientDust.position.y = Math.sin(t * 0.35) * 0.18;
    }

    if (this.roomGroup) {
      this.roomGroup.rotation.z = this.pointer.x * -0.012;
    }
  }

  renderOnce() {
    this.camera.lookAt(this.lookTarget.x, this.lookTarget.y, this.lookTarget.z);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this._stopLoop();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.renderer.dispose();
  }
}
