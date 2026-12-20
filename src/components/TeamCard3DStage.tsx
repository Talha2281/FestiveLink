import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  PenTool,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { TeamCardNote, TeamCardPublic } from '../types';
import { buildOccasionPopupSculpture } from '../three/popupSculptures';
import {
  hitTestNotesAtUV,
  PAGE_HEIGHT_PX,
  PAGE_WIDTH_PX,
  renderCoverCanvas,
  renderInteriorPageCanvas,
  TEAM_OCCASION_DESIGNS,
} from '../utils/teamCardCanvas';

export interface TeamCard3DStageProps {
  card: TeamCardPublic;
  notes: TeamCardNote[];
  isCardOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  spreadIndex: number; // 0 => pages [0,1], 1 => [2,3], 2 => [4,5]
  onSpreadChange: (nextSpread: number) => void;
  canSign: boolean;
  isOwnerView: boolean;
  onOpenSignModal: (defaultPageIndex?: number) => void;
  onSelectNote: (note: TeamCardNote) => void;
  selectedNoteId?: string | null;
}

const PAGE_W = 2.05;
const PAGE_H = 2.72;
const BOOK_THICK = 0.036;

function detectSoftwareRenderer(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      (testCanvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (testCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m) m.dispose();
      });
    }
  });
}

export const TeamCard3DStage: React.FC<TeamCard3DStageProps> = ({
  card,
  notes,
  isCardOpen,
  onToggleOpen,
  spreadIndex,
  onSpreadChange,
  canSign,
  isOwnerView,
  onOpenSignModal,
  onSelectNote,
  selectedNoteId,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);

  const [viewMode, setViewMode] = useState<'3d' | 'flat'>('3d');
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [hoveredNote, setHoveredNote] = useState<{
    note: TeamCardNote;
    clientX: number;
    clientY: number;
  } | null>(null);

  const design = TEAM_OCCASION_DESIGNS[card.occasion] || TEAM_OCCASION_DESIGNS.birthday;
  const maxSpread = Math.max(0, Math.floor((card.pageCount - 1) / 2));

  // Offscreen canvases used both as CanvasTextures in 3D and source frames
  const coverCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftPageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightPageCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const coverTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const leftTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const rightTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Live mutable refs so Three.js render loop always sees current React props
  const isOpenRef = useRef(isCardOpen);
  const spreadRef = useRef(spreadIndex);
  const notesRef = useRef(notes);
  const hoveredNoteIdRef = useRef<string | null>(null);
  const selectedNoteIdRef = useRef<string | null>(selectedNoteId ?? null);
  const canSignRef = useRef(canSign);
  const onSelectNoteRef = useRef(onSelectNote);
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const pageTurnPulseRef = useRef<{ dir: -1 | 1; progress: number } | null>(null);
  const prevSpreadRef = useRef(spreadIndex);

  useEffect(() => {
    isOpenRef.current = isCardOpen;
  }, [isCardOpen]);

  useEffect(() => {
    if (prevSpreadRef.current !== spreadIndex) {
      pageTurnPulseRef.current = {
        dir: spreadIndex > prevSpreadRef.current ? 1 : -1,
        progress: 0,
      };
      prevSpreadRef.current = spreadIndex;
    }
    spreadRef.current = spreadIndex;
    setHoveredNote(null);
    hoveredNoteIdRef.current = null;
  }, [spreadIndex]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    selectedNoteIdRef.current = selectedNoteId ?? null;
  }, [selectedNoteId]);

  useEffect(() => {
    canSignRef.current = canSign;
  }, [canSign]);

  useEffect(() => {
    onSelectNoteRef.current = onSelectNote;
  }, [onSelectNote]);

  // Repaint Three.js textures whenever card, notes, spread, hover, or selection changes
  const redrawTextures = useCallback(() => {
    if (coverCanvasRef.current && coverTextureRef.current) {
      renderCoverCanvas(coverCanvasRef.current, card);
      coverTextureRef.current.needsUpdate = true;
    }
    const leftIdx = spreadIndex * 2;
    const rightIdx = spreadIndex * 2 + 1;
    if (leftPageCanvasRef.current && leftTextureRef.current) {
      renderInteriorPageCanvas(leftPageCanvasRef.current, card, leftIdx, notes, {
        hoveredNoteId: hoveredNote?.note.id ?? null,
        selectedNoteId: selectedNoteId ?? null,
      });
      leftTextureRef.current.needsUpdate = true;
    }
    if (rightPageCanvasRef.current && rightTextureRef.current) {
      renderInteriorPageCanvas(rightPageCanvasRef.current, card, rightIdx, notes, {
        hoveredNoteId: hoveredNote?.note.id ?? null,
        selectedNoteId: selectedNoteId ?? null,
      });
      rightTextureRef.current.needsUpdate = true;
    }
  }, [card, notes, spreadIndex, hoveredNote?.note.id, selectedNoteId]);

  useEffect(() => {
    redrawTextures();
  }, [redrawTextures]);

  // Ref holding dynamic 3D occasion sculpture group so changing occasion hot-swaps smoothly
  const popupContainerRef = useRef<THREE.Group | null>(null);
  useEffect(() => {
    const container = popupContainerRef.current;
    if (!container) return;
    while (container.children.length > 0) {
      const child = container.children[0];
      container.remove(child);
      disposeObjectTree(child);
    }
    const sculpture = buildOccasionPopupSculpture(card.occasion);
    container.add(sculpture);
  }, [card.occasion]);

  // Initialize Three.js WebGL Theatre Stage
  useEffect(() => {
    if (viewMode !== '3d') {
      setSceneReady(true);
      return;
    }

    const mountEl = mountRef.current;
    if (!mountEl) return;

    const testCanvas = document.createElement('canvas');
    const hasWebGL = Boolean(
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl')
    );
    if (!hasWebGL) {
      setWebglUnavailable(true);
      setViewMode('flat');
      setSceneReady(true);
      return;
    }

    setSceneReady(false);
    const isSoftwareGl = detectSoftwareRenderer();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      setViewMode('flat');
      setSceneReady(true);
      return;
    }

    const width = Math.max(mountEl.clientWidth, 320);
    const height = Math.max(mountEl.clientHeight, 320);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090f);
    scene.fog = new THREE.FogExp2(0x07090f, 0.052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    const defaultCamPos = new THREE.Vector3(0, 3.65, 4.9);
    const defaultTarget = new THREE.Vector3(0, 0.35, 0.05);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.enablePan = false;
    controls.update();

    resetCameraFnRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    // Theatre Lighting
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const spotLight = new THREE.SpotLight(0xfff1d0, 26, 22, Math.PI / 4, 0.55, 1.3);
    spotLight.position.set(1.2, 6.2, 3.4);
    spotLight.castShadow = !isSoftwareGl;
    spotLight.shadow.mapSize.set(1024, 1024);
    spotLight.shadow.bias = -0.0004;
    scene.add(spotLight);

    const rimFillLight = new THREE.PointLight(0xd4af37, 4.5, 10, 1.8);
    rimFillLight.position.set(-2.8, 2.2, -2.2);
    scene.add(rimFillLight);

    // Theatre Pedestal & Soft Contact Shadow Floor
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x080b12,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.22;
    floorMesh.receiveShadow = true;
    stageGroup.add(floorMesh);

    const plinthGeo = new THREE.CylinderGeometry(3.15, 3.35, 0.22, 56);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x111622,
      roughness: 0.55,
      metalness: 0.35,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.11;
    plinthMesh.receiveShadow = true;
    stageGroup.add(plinthMesh);

    const rimTorusGeo = new THREE.TorusGeometry(3.16, 0.025, 12, 72);
    const rimTorusMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(design.stageRimColor),
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.5,
    });
    const rimTorus = new THREE.Mesh(rimTorusGeo, rimTorusMat);
    rimTorus.rotation.x = Math.PI / 2;
    rimTorus.position.y = 0.005;
    stageGroup.add(rimTorus);

    // Soft radial contact shadow directly beneath the card
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
      grad.addColorStop(0, 'rgba(0,0,0,0.68)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    const contactMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 3.8),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.006;
    stageGroup.add(contactMesh);

    // Prepare Canvases & Textures
    const coverCanvas = document.createElement('canvas');
    coverCanvas.width = PAGE_WIDTH_PX;
    coverCanvas.height = PAGE_HEIGHT_PX;
    renderCoverCanvas(coverCanvas, card);
    coverCanvasRef.current = coverCanvas;

    const leftCanvas = document.createElement('canvas');
    leftCanvas.width = PAGE_WIDTH_PX;
    leftCanvas.height = PAGE_HEIGHT_PX;
    renderInteriorPageCanvas(leftCanvas, card, spreadRef.current * 2, notesRef.current, {
      selectedNoteId: selectedNoteIdRef.current,
    });
    leftPageCanvasRef.current = leftCanvas;

    const rightCanvas = document.createElement('canvas');
    rightCanvas.width = PAGE_WIDTH_PX;
    rightCanvas.height = PAGE_HEIGHT_PX;
    renderInteriorPageCanvas(rightCanvas, card, spreadRef.current * 2 + 1, notesRef.current, {
      selectedNoteId: selectedNoteIdRef.current,
    });
    rightPageCanvasRef.current = rightCanvas;

    const coverTex = new THREE.CanvasTexture(coverCanvas);
    coverTex.colorSpace = THREE.SRGBColorSpace;
    coverTex.anisotropy = isSoftwareGl ? 1 : 4;
    coverTextureRef.current = coverTex;

    const leftTex = new THREE.CanvasTexture(leftCanvas);
    leftTex.colorSpace = THREE.SRGBColorSpace;
    leftTex.anisotropy = isSoftwareGl ? 1 : 4;
    leftTextureRef.current = leftTex;

    const rightTex = new THREE.CanvasTexture(rightCanvas);
    rightTex.colorSpace = THREE.SRGBColorSpace;
    rightTex.anisotropy = isSoftwareGl ? 1 : 4;
    rightTextureRef.current = rightTex;

    // Book Rig (slides horizontally so closed book sits dead-center on pedestal, open spread centers on spine x=0)
    const bookRoot = new THREE.Group();
    bookRoot.position.set(isOpenRef.current ? 0 : -PAGE_W / 2, 0.025, 0);
    scene.add(bookRoot);

    const coverBoardMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.coverBg),
      roughness: 0.65,
      metalness: 0.12,
    });

    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe4,
      roughness: 0.8,
      metalness: 0.02,
    });

    // Right static wing (cover back board + interior right page)
    const rightBoard = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_W, BOOK_THICK, PAGE_H),
      coverBoardMat
    );
    rightBoard.position.set(PAGE_W / 2, BOOK_THICK / 2, 0);
    rightBoard.castShadow = true;
    rightBoard.receiveShadow = true;
    bookRoot.add(rightBoard);

    const rightPageGeo = new THREE.PlaneGeometry(PAGE_W - 0.04, PAGE_H - 0.04);
    const rightPageMat = new THREE.MeshStandardMaterial({
      map: rightTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    const rightPageMesh = new THREE.Mesh(rightPageGeo, rightPageMat);
    rightPageMesh.rotation.x = -Math.PI / 2;
    rightPageMesh.position.set(PAGE_W / 2, BOOK_THICK + 0.002, 0);
    rightPageMesh.receiveShadow = true;
    bookRoot.add(rightPageMesh);

    // Hinged Cover Group around spine (x = 0)
    const coverGroup = new THREE.Group();
    coverGroup.position.set(0, BOOK_THICK + 0.004, 0);
    coverGroup.rotation.z = isOpenRef.current ? Math.PI - 0.035 : 0;
    bookRoot.add(coverGroup);

    const coverSlab = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_W, BOOK_THICK, PAGE_H),
      coverBoardMat
    );
    coverSlab.position.set(PAGE_W / 2, BOOK_THICK / 2 + 0.003, 0);
    coverSlab.castShadow = true;
    coverSlab.receiveShadow = true;
    coverGroup.add(coverSlab);

    // Front cover artwork facing +Y when closed
    const frontCoverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PAGE_W - 0.02, PAGE_H - 0.02),
      new THREE.MeshStandardMaterial({
        map: coverTex,
        roughness: 0.52,
        metalness: 0.14,
      })
    );
    frontCoverMesh.rotation.x = -Math.PI / 2;
    frontCoverMesh.position.set(PAGE_W / 2, BOOK_THICK + 0.0045, 0);
    coverGroup.add(frontCoverMesh);

    // Inside left page mounted to underside of coverGroup so it faces +Y upright once rotated PI around Z
    const leftPageMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PAGE_W - 0.04, PAGE_H - 0.04),
      new THREE.MeshStandardMaterial({
        map: leftTex,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    leftPageMesh.rotation.set(Math.PI / 2, 0, Math.PI, 'XYZ');
    leftPageMesh.position.set(PAGE_W / 2, 0.001, 0);
    leftPageMesh.receiveShadow = true;
    coverGroup.add(leftPageMesh);

    // Subtle Spine Hinge Bridge
    const spineMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, PAGE_H, 12),
      coverBoardMat
    );
    spineMesh.rotation.x = Math.PI / 2;
    spineMesh.position.set(0, BOOK_THICK * 0.65, 0);
    bookRoot.add(spineMesh);

    // Turning Leaf Mesh (used solely for momentary flip animation between spreads)
    const turnLeafGroup = new THREE.Group();
    turnLeafGroup.position.set(0, BOOK_THICK + 0.008, 0);
    turnLeafGroup.visible = false;
    bookRoot.add(turnLeafGroup);

    const turnLeafMesh = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_W - 0.05, 0.008, PAGE_H - 0.05),
      paperEdgeMat
    );
    turnLeafMesh.position.set(PAGE_W / 2, 0.004, 0);
    turnLeafGroup.add(turnLeafMesh);

    // Center Pop-up Sculpture Container seated at book spine crease
    const popupContainer = new THREE.Group();
    popupContainer.position.set(0, BOOK_THICK + 0.004, -0.05);
    const initialScale = isOpenRef.current ? 1 : 0.001;
    popupContainer.scale.setScalar(initialScale);
    popupContainer.visible = isOpenRef.current;
    bookRoot.add(popupContainer);
    popupContainerRef.current = popupContainer;
    popupContainer.add(buildOccasionPopupSculpture(card.occasion));

    // Theatre Floating Sparkles (InstancedMesh)
    const sparkleCount = isSoftwareGl ? 24 : 44;
    const sparkleGeo = new THREE.OctahedronGeometry(0.022, 0);
    const sparkleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.coverFoil),
      emissive: new THREE.Color(design.coverFoil),
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8,
    });
    const sparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
    const sparkleMeta = Array.from({ length: sparkleCount }, (_, i) => ({
      angle: (i / sparkleCount) * Math.PI * 2,
      radius: 1.8 + (i % 7) * 0.35,
      baseY: 0.4 + (i % 5) * 0.48,
      speed: 0.18 + (i % 4) * 0.07,
      phase: i * 0.7,
    }));
    scene.add(sparkles);

    // Pre-allocated math helpers for zero per-frame garbage
    const dummyObj = new THREE.Object3D();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastHoverCheckMs = 0;
    let pointerDownPos: { x: number; y: number } | null = null;

    const performNoteHitTest = (clientX: number, clientY: number): TeamCardNote | null => {
      if (!isOpenRef.current) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects([leftPageMesh, rightPageMesh], false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      if (!hit.uv) return null;
      const pageIndex =
        hit.object === leftPageMesh ? spreadRef.current * 2 : spreadRef.current * 2 + 1;
      return hitTestNotesAtUV(notesRef.current, pageIndex, hit.uv.x, 1 - hit.uv.y);
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheckMs < 45) {
        if (hoveredNoteIdRef.current) {
          setHoveredNote((prev) =>
            prev ? { ...prev, clientX: ev.clientX, clientY: ev.clientY } : null
          );
        }
        return;
      }
      lastHoverCheckMs = now;
      const note = performNoteHitTest(ev.clientX, ev.clientY);
      const nextId = note?.id ?? null;
      if (nextId !== hoveredNoteIdRef.current) {
        hoveredNoteIdRef.current = nextId;
        renderer.domElement.style.cursor = note ? 'pointer' : 'grab';
      }
      if (note) {
        setHoveredNote({ note, clientX: ev.clientX, clientY: ev.clientY });
      } else {
        setHoveredNote(null);
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return;
      const hit = performNoteHitTest(ev.clientX, ev.clientY);
      if (hit) {
        onSelectNoteRef.current(hit);
      }
    };

    const handlePointerLeave = () => {
      hoveredNoteIdRef.current = null;
      renderer.domElement.style.cursor = 'grab';
      setHoveredNote(null);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const handleResize = () => {
      if (!mountEl) return;
      const w = Math.max(mountEl.clientWidth, 320);
      const h = Math.max(mountEl.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation State
    let currentOpenAngle = isOpenRef.current ? Math.PI - 0.035 : 0;
    let currentPopupScale = isOpenRef.current ? 1 : 0.001;
    let prevTime = performance.now();
    let rafId = 0;
    let disposed = false;

    const afterDraw = () => {
      if (isSoftwareGl && typeof (renderer.getContext() as WebGL2RenderingContext).fenceSync === 'function') {
        const gl2 = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) gl2.deleteSync(sync);
        gl2.flush();
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;
      const elapsed = now * 0.001;

      // Book cover hinge & center slide
      const targetAngle = isOpenRef.current ? Math.PI - 0.035 : 0;
      currentOpenAngle = THREE.MathUtils.damp(currentOpenAngle, targetAngle, 5.4, dt);
      coverGroup.rotation.z = currentOpenAngle;

      const openRatio = THREE.MathUtils.clamp(currentOpenAngle / (Math.PI - 0.035), 0, 1);
      bookRoot.position.x = THREE.MathUtils.lerp(-PAGE_W / 2, 0, openRatio);

      // Pop-up sculpture scale tied to cover clearance
      const targetPopup = isOpenRef.current && openRatio > 0.42 ? 1 : 0.001;
      currentPopupScale = THREE.MathUtils.damp(currentPopupScale, targetPopup, 6.2, dt);
      popupContainer.scale.setScalar(currentPopupScale);
      popupContainer.visible = currentPopupScale > 0.02;
      if (popupContainer.visible) {
        popupContainer.rotation.y = Math.sin(elapsed * 0.65) * 0.07;
      }

      // Page turn leaf sweep animation
      if (pageTurnPulseRef.current) {
        pageTurnPulseRef.current.progress += dt * 2.8;
        const p = Math.min(pageTurnPulseRef.current.progress, 1);
        turnLeafGroup.visible = isOpenRef.current && p < 1;
        const startA = pageTurnPulseRef.current.dir > 0 ? 0 : Math.PI - 0.04;
        const endA = pageTurnPulseRef.current.dir > 0 ? Math.PI - 0.04 : 0;
        turnLeafGroup.rotation.z = THREE.MathUtils.lerp(startA, endA, p);
        if (p >= 1) {
          turnLeafGroup.visible = false;
          pageTurnPulseRef.current = null;
        }
      }

      // Floating theatre dust motes
      for (let i = 0; i < sparkleCount; i++) {
        const m = sparkleMeta[i];
        const a = m.angle + elapsed * m.speed * 0.35;
        dummyObj.position.set(
          Math.cos(a) * m.radius,
          m.baseY + Math.sin(elapsed * 1.1 + m.phase) * 0.22,
          Math.sin(a) * m.radius * 0.78
        );
        dummyObj.rotation.set(elapsed + m.phase, elapsed * 0.8, 0);
        const pulse = 0.7 + Math.sin(elapsed * 2 + m.phase) * 0.3;
        dummyObj.scale.setScalar(pulse);
        dummyObj.updateMatrix();
        sparkles.setMatrixAt(i, dummyObj.matrix);
      }
      sparkles.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
      afterDraw();
    };

    setSceneReady(true);
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();

      coverTex.dispose();
      leftTex.dispose();
      rightTex.dispose();
      contactTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      popupContainerRef.current = null;
      resetCameraFnRef.current = null;
    };
  }, [viewMode, card.slug, card.occasion]);

  // Flat 2D Canvas refs for automatic/manual fallback
  const flatCoverRef = useRef<HTMLCanvasElement | null>(null);
  const flatLeftRef = useRef<HTMLCanvasElement | null>(null);
  const flatRightRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (viewMode !== 'flat') return;
    if (!isCardOpen && flatCoverRef.current) {
      renderCoverCanvas(flatCoverRef.current, card);
    }
    if (isCardOpen) {
      if (flatLeftRef.current) {
        renderInteriorPageCanvas(flatLeftRef.current, card, spreadIndex * 2, notes, {
          hoveredNoteId: hoveredNote?.note.id ?? null,
          selectedNoteId: selectedNoteId ?? null,
        });
      }
      if (flatRightRef.current) {
        renderInteriorPageCanvas(flatRightRef.current, card, spreadIndex * 2 + 1, notes, {
          hoveredNoteId: hoveredNote?.note.id ?? null,
          selectedNoteId: selectedNoteId ?? null,
        });
      }
    }
  }, [viewMode, isCardOpen, card, spreadIndex, notes, hoveredNote?.note.id, selectedNoteId]);

  const handleFlatPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageIndex: number
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const vFromTop = (e.clientY - rect.top) / rect.height;
    const hit = hitTestNotesAtUV(notes, pageIndex, u, vFromTop);
    if (hit) {
      setHoveredNote({ note: hit, clientX: e.clientX, clientY: e.clientY });
    } else {
      setHoveredNote(null);
    }
  };

  const handleFlatClick = (
    e: React.MouseEvent<HTMLCanvasElement>,
    pageIndex: number
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const vFromTop = (e.clientY - rect.top) / rect.height;
    const hit = hitTestNotesAtUV(notes, pageIndex, u, vFromTop);
    if (hit) {
      onSelectNote(hit);
    }
  };

  const tooltipLabel = useMemo(() => {
    if (!hoveredNote) return null;
    const n = hoveredNote.note;
    if (isOwnerView || n.isMine) {
      return `Signed by ${n.authorName} · Click to edit or delete`;
    }
    return `Signed by ${n.authorName}`;
  }, [hoveredNote, isOwnerView]);

  return (
    <div
      ref={stageWrapperRef}
      className="relative h-[calc(100vh-4.25rem)] min-h-[580px] w-full overflow-hidden bg-[#07090F] select-none"
    >
      {/* Dedicated WebGL Mount */}
      {viewMode === '3d' ? (
        <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D team card stage" />
      ) : (
        /* Flat 2D Fallback Spread */
        <div className="flex h-full w-full flex-col items-center justify-center overflow-auto bg-gradient-to-b from-[#07090F] via-[#0E131F] to-[#07090F] px-4 py-10 pb-28">
          {webglUnavailable && (
            <div className="mb-4 rounded-lg border border-[#C9A24D]/35 bg-[#121926] px-4 py-2 text-xs text-[#E8DFC5]">
              WebGL hardware rendering is unavailable on this browser — displaying Flat 2D Card View.
            </div>
          )}
          {!isCardOpen ? (
            <div className="flex flex-col items-center">
              <canvas
                ref={flatCoverRef}
                onClick={() => onToggleOpen(true)}
                className="max-h-[64vh] w-auto cursor-pointer rounded-xl border border-[#C9A24D]/40 shadow-2xl transition-transform hover:scale-[1.01]"
              />
            </div>
          ) : (
            <div className="grid max-w-4xl grid-cols-1 gap-2 rounded-2xl border border-[#C9A24D]/30 bg-[#111722] p-3 shadow-2xl md:grid-cols-2">
              <canvas
                ref={flatLeftRef}
                onPointerMove={(e) => handleFlatPointerMove(e, spreadIndex * 2)}
                onPointerLeave={() => setHoveredNote(null)}
                onClick={(e) => handleFlatClick(e, spreadIndex * 2)}
                className={`max-h-[60vh] w-full rounded-lg bg-[#FFFDF7] ${
                  hoveredNote?.note.pageIndex === spreadIndex * 2 ? 'cursor-pointer' : 'cursor-default'
                }`}
              />
              <canvas
                ref={flatRightRef}
                onPointerMove={(e) => handleFlatPointerMove(e, spreadIndex * 2 + 1)}
                onPointerLeave={() => setHoveredNote(null)}
                onClick={(e) => handleFlatClick(e, spreadIndex * 2 + 1)}
                className={`max-h-[60vh] w-full rounded-lg bg-[#FFFDF7] ${
                  hoveredNote?.note.pageIndex === spreadIndex * 2 + 1
                    ? 'cursor-pointer'
                    : 'cursor-default'
                }`}
              />
            </div>
          )}
        </div>
      )}

      {/* Theatre Loading Screen */}
      {!sceneReady && viewMode === '3d' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#07090F] text-[#F7F4EC]">
          <Sparkles className="mb-3 h-7 w-7 animate-spin text-[#D4AF37]" />
          <p className="font-display text-xl font-semibold tracking-tight">
            Preparing 3D Theatre Stage
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Lighting {design.label} pop-up sculpture & cardstock pages...
          </p>
        </div>
      )}

      {/* Closed Cover Primary "Open the card" Overlay */}
      {sceneReady && !isCardOpen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 flex flex-col items-center justify-center px-4 text-center">
          <button
            type="button"
            onClick={() => onToggleOpen(true)}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-[#F5C451]/60 bg-[#C9A24D] px-7 py-3.5 text-base font-bold text-[#090D16] shadow-2xl transition-transform hover:scale-105 hover:bg-[#DFB962]"
          >
            <Sparkles className="h-5 w-5" />
            Open the card
          </button>
          <p className="mt-2.5 text-xs font-medium tracking-wide text-[#CBD5E1]">
            {notes.length === 0
              ? 'Blank keepsake ready for your team signatures'
              : `${notes.length} team ${notes.length === 1 ? 'note' : 'notes'} inside · Drag to orbit in 3D`}
          </p>
        </div>
      )}

      {/* Hover Author Attribution Tooltip (Opaque solid surface — no backdrop blur over WebGL) */}
      {hoveredNote && tooltipLabel && (
        <div
          className="pointer-events-none fixed z-40 max-w-xs rounded-lg border border-[#D4AF37]/60 bg-[#0F1522] px-3 py-1.5 text-xs font-medium text-[#FAF6EC] shadow-xl"
          style={{
            left: Math.min(hoveredNote.clientX + 14, window.innerWidth - 260),
            top: Math.max(hoveredNote.clientY - 42, 16),
          }}
        >
          <p className="font-semibold text-[#F5C451]">{tooltipLabel}</p>
          {hoveredNote.note.noteType === 'text' && hoveredNote.note.textContent && (
            <p className="mt-0.5 line-clamp-2 text-[11px] text-[#CBD5E1]">
              “{hoveredNote.note.textContent}”
            </p>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Keeps 3D Viewport Open & Unobstructed) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center px-4">
        {controlsCollapsed ? (
          <button
            type="button"
            onClick={() => setControlsCollapsed(false)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#C9A24D]/40 bg-[#101624] px-4 py-2 text-xs font-semibold text-[#F7F4EC] shadow-lg hover:bg-[#192236]"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            Show Stage Controls
          </button>
        ) : (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#C9A24D]/30 bg-[#0F1522] px-3 py-2 shadow-2xl">
            <button
              type="button"
              onClick={() => onToggleOpen(!isCardOpen)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B2436] px-3.5 py-2 text-xs font-semibold text-[#FAF6EC] transition-colors hover:bg-[#243047]"
            >
              <Eye className="h-3.5 w-3.5 text-[#D4AF37]" />
              {isCardOpen ? 'Close Cover' : 'Open Card'}
            </button>

            {isCardOpen && (
              <div className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#0A0F1A] px-1.5 py-1">
                <button
                  type="button"
                  disabled={spreadIndex <= 0}
                  onClick={() => onSpreadChange(Math.max(0, spreadIndex - 1))}
                  aria-label="Previous spread"
                  className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-[#1B2436] disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-mono text-[11px] font-medium text-[#E2E8F0]">
                  Pages {spreadIndex * 2 + 1}–{spreadIndex * 2 + 2} / {card.pageCount}
                </span>
                <button
                  type="button"
                  disabled={spreadIndex >= maxSpread}
                  onClick={() => onSpreadChange(Math.min(maxSpread, spreadIndex + 1))}
                  aria-label="Next spread"
                  className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-[#1B2436] disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {canSign && (
              <button
                type="button"
                onClick={() => {
                  if (!isCardOpen) onToggleOpen(true);
                  onOpenSignModal(spreadIndex * 2);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C9A24D] px-4 py-2 text-xs font-bold text-[#090D16] transition-colors hover:bg-[#DFB962]"
              >
                <PenTool className="h-3.5 w-3.5" />
                Sign the card
              </button>
            )}

            {viewMode === '3d' && (
              <button
                type="button"
                onClick={() => resetCameraFnRef.current?.()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111827] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#1E293B]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#D4AF37]" />
                Reset Angle
              </button>
            )}

            {!webglUnavailable && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === '3d' ? 'flat' : '3d'))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111827] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#1E293B]"
              >
                <Layers className="h-3.5 w-3.5 text-[#D4AF37]" />
                {viewMode === '3d' ? 'Flat 2D View' : '3D Stage'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setControlsCollapsed(true)}
              aria-label="Hide stage controls"
              className="rounded-xl p-2 text-slate-400 hover:bg-[#1E293B] hover:text-white"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
