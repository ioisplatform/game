import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, Mic, MicOff, Sparkles } from 'lucide-react';
import { RoomSeatClient } from '../../types/playHub';

interface Kbc3DVoiceStudioProps {
  seats: RoomSeatClient[];
  hotSeatUserId?: string | null;
  hotSeatPlayerName?: string | null;
  currentUserId: string;
  phase?: 'playing' | 'locked' | 'revealed_correct' | 'won_crorepati' | 'lost' | 'quit';
  onGrabSeat: (seatIndex: number) => void;
  onLeaveSeat: () => void;
}

type CameraPreset = 'stage' | 'wide' | 'overhead';

const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3(0, 0.7, 0);
const _tmpColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createMahashayScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#091442');
    grad.addColorStop(0.5, '#172554');
    grad.addColorStop(1, '#04091e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('कंप्यूटर महाशय · LIVE', 256, 86);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('कौन बनेगा IOIS COINS WINNER 🏆', 256, 146);

    ctx.fillStyle = '#a5f3fc';
    ctx.font = '18px sans-serif';
    ctx.fillText('DIGITAL 3D VOICE STUDIO', 256, 198);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy || 1);
  tex.needsUpdate = true;
  return tex;
}

export const Kbc3DVoiceStudio: React.FC<Kbc3DVoiceStudioProps> = ({
  seats,
  hotSeatUserId,
  hotSeatPlayerName,
  currentUserId,
  phase = 'playing',
  onGrabSeat,
  onLeaveSeat,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const seatsRef = useRef<RoomSeatClient[]>(seats);
  const hotSeatRef = useRef<string | null | undefined>(hotSeatUserId);
  const phaseRef = useRef(phase);
  const onGrabSeatRef = useRef(onGrabSeat);
  const presetRef = useRef<CameraPreset>('stage');
  const transitionActiveRef = useRef(false);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('stage');
  const [hoveredSeat, setHoveredSeat] = useState<number | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  seatsRef.current = seats;
  hotSeatRef.current = hotSeatUserId;
  phaseRef.current = phase;
  onGrabSeatRef.current = onGrabSeat;

  const normalizedUid = currentUserId.trim().toUpperCase();
  const mySeat = seats.find((s) => s.userId?.toUpperCase() === normalizedUid);

  const selectPreset = (p: CameraPreset) => {
    presetRef.current = p;
    transitionActiveRef.current = true;
    setCameraPreset(p);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(300, container.clientWidth || 640);
    const height = Math.max(200, container.clientHeight || 260);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04071a);
    scene.fog = new THREE.FogExp2(0x04071a, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 4.4, 8.8);
    camera.lookAt(0, 0.7, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 4.5;
    controls.maxDistance = 14;
    controls.target.set(0, 0.7, 0);
    controls.addEventListener('start', () => {
      transitionActiveRef.current = false;
    });

    // Balanced 3-Point Studio Rig
    const hemi = new THREE.HemisphereLight(0x818cf8, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffd27d, 2.1);
    keyLight.position.set(5, 9, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const stageSpot = new THREE.SpotLight(0x6366f1, 16, 20, Math.PI / 4, 0.65, 1.5);
    stageSpot.position.set(0, 7.2, 0.5);
    scene.add(stageSpot);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Studio Floor + Concentric Golden KBC Rings (Composite Group)
    const floorGroup = new THREE.Group();
    const baseFloorGeo = new THREE.CircleGeometry(11, 48);
    const baseFloorMat = new THREE.MeshStandardMaterial({
      color: 0x070d2c,
      roughness: 0.45,
      metalness: 0.35,
    });
    const baseFloor = new THREE.Mesh(baseFloorGeo, baseFloorMat);
    baseFloor.rotation.x = -Math.PI / 2;
    baseFloor.receiveShadow = !isSoftwareGl;
    floorGroup.add(baseFloor);
    disposables.push(baseFloorGeo, baseFloorMat);

    const ringRadii = [1.85, 3.65, 5.2, 6.8];
    const rotatingRings: THREE.Mesh[] = [];
    ringRadii.forEach((rad, i) => {
      const rGeo = new THREE.TorusGeometry(rad, i % 2 === 0 ? 0.045 : 0.028, 12, 64);
      const rMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xfbbf24 : 0x38bdf8,
        emissive: i % 2 === 0 ? 0xb45309 : 0x0284c7,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.18,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.y = 0.025 + i * 0.006;
      floorGroup.add(rMesh);
      rotatingRings.push(rMesh);
      disposables.push(rGeo, rMat);
    });
    scene.add(floorGroup);

    // 2. Central Hot Seat + Host Desk "कंप्यूटर महाशय" (Composite Group)
    const centerGroup = new THREE.Group();
    const podiumGeo = new THREE.CylinderGeometry(1.55, 1.8, 0.24, 32);
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x111d4a,
      metalness: 0.65,
      roughness: 0.28,
    });
    const podium = new THREE.Mesh(podiumGeo, podiumMat);
    podium.position.y = 0.12;
    podium.receiveShadow = !isSoftwareGl;
    centerGroup.add(podium);
    disposables.push(podiumGeo, podiumMat);

    // Host Computer Mahashay Desk
    const deskBaseGeo = new THREE.BoxGeometry(1.25, 0.68, 0.46);
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.24,
    });
    const desk = new THREE.Mesh(deskBaseGeo, deskMat);
    desk.position.set(0, 0.58, -0.58);
    desk.castShadow = !isSoftwareGl;
    centerGroup.add(desk);
    disposables.push(deskBaseGeo, deskMat);

    const screenTex = createMahashayScreenTexture(renderer.capabilities.getMaxAnisotropy());
    const screenGeo = new THREE.PlaneGeometry(1.06, 0.54);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 1.18, -0.56);
    screenMesh.rotation.x = -0.15;
    centerGroup.add(screenMesh);
    disposables.push(screenTex, screenGeo, screenMat);

    // Hot Seat Chair (3-part composite)
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.92,
      roughness: 0.16,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      metalness: 0.2,
      roughness: 0.55,
    });
    disposables.push(goldTrimMat, leatherMat);

    const chairStemGeo = new THREE.CylinderGeometry(0.14, 0.28, 0.36, 16);
    const chairStem = new THREE.Mesh(chairStemGeo, goldTrimMat);
    chairStem.position.set(0, 0.42, 0.52);
    centerGroup.add(chairStem);

    const chairSeatGeo = new THREE.BoxGeometry(0.76, 0.14, 0.72);
    const chairSeat = new THREE.Mesh(chairSeatGeo, leatherMat);
    chairSeat.position.set(0, 0.64, 0.52);
    centerGroup.add(chairSeat);

    const chairBackGeo = new THREE.BoxGeometry(0.76, 0.88, 0.14);
    const chairBack = new THREE.Mesh(chairBackGeo, leatherMat);
    chairBack.position.set(0, 1.06, 0.84);
    chairBack.rotation.x = 0.08;
    centerGroup.add(chairBack);
    disposables.push(chairStemGeo, chairSeatGeo, chairBackGeo);

    // Overhead Volumetric Spotlight Cone
    const coneGeo = new THREE.ConeGeometry(2.35, 6.2, 28, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spotCone = new THREE.Mesh(coneGeo, coneMat);
    spotCone.position.set(0, 3.4, 0.1);
    centerGroup.add(spotCone);
    disposables.push(coneGeo, coneMat);

    scene.add(centerGroup);

    // 3. 8 Radial Digital 3D Voice Seat Pods (Composite + Clickable Proxy on Layer 1)
    const seatPods: Array<{
      index: number;
      group: THREE.Group;
      ringMat: THREE.MeshStandardMaterial;
      orbMat: THREE.MeshStandardMaterial;
      orbMesh: THREE.Mesh;
      haloMesh: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      proxy: THREE.Mesh;
    }> = [];

    const podBaseGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.16, 20);
    const podRingGeo = new THREE.TorusGeometry(0.5, 0.045, 10, 28);
    const podOrbGeo = new THREE.SphereGeometry(0.24, 18, 14);
    const podHaloGeo = new THREE.TorusGeometry(0.62, 0.024, 8, 28);
    const proxyGeo = new THREE.CylinderGeometry(0.7, 0.7, 1.5, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(podBaseGeo, podRingGeo, podOrbGeo, podHaloGeo, proxyGeo, proxyMat);

    const radius = 3.75;
    for (let i = 0; i < 8; i++) {
      // Arrange cleanly in a welcoming studio arc facing camera (-140deg to +140deg)
      const angle = ((i - 3.5) / 3.5) * (Math.PI * 0.74);
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius * 0.88 + 0.35;

      const group = new THREE.Group();
      group.position.set(x, 0.02, z);

      const podBaseMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.6,
        roughness: 0.3,
      });
      const podBase = new THREE.Mesh(podBaseGeo, podBaseMat);
      podBase.position.y = 0.08;
      group.add(podBase);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6,
        metalness: 0.7,
        roughness: 0.25,
      });
      const ringMesh = new THREE.Mesh(podRingGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.17;
      group.add(ringMesh);

      const orbMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.8,
        metalness: 0.35,
        roughness: 0.2,
      });
      const orbMesh = new THREE.Mesh(podOrbGeo, orbMat);
      orbMesh.position.y = 0.62;
      group.add(orbMesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0,
      });
      const haloMesh = new THREE.Mesh(podHaloGeo, haloMat);
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.position.y = 0.24;
      group.add(haloMesh);

      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.y = 0.75;
      proxy.userData = { seatIndex: i };
      proxy.layers.enable(1);
      group.add(proxy);

      disposables.push(podBaseMat, ringMat, orbMat, haloMat);
      scene.add(group);
      seatPods.push({ index: i, group, ringMat, orbMat, orbMesh, haloMesh, haloMat, proxy });
    }

    // Raycaster strictly on layer 1 seat proxies
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const clickProxies = seatPods.map((p) => p.proxy);
    let lastMoveTs = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTs < 50) return;
      lastMoveTs = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickProxies, false);
      if (hits.length > 0) {
        const sIdx = Number(hits[0].object.userData.seatIndex);
        renderer.domElement.style.cursor = 'pointer';
        setHoveredSeat(sIdx);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredSeat(null);
      }
    };

    const handleClick = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickProxies, false);
      if (hits.length > 0) {
        const sIdx = Number(hits[0].object.userData.seatIndex);
        onGrabSeatRef.current(sIdx);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(280, Math.floor(entry.contentRect.width));
        const ch = Math.max(200, Math.floor(entry.contentRect.height));
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Rotate golden rings softly
      rotatingRings.forEach((r, idx) => {
        r.rotation.z += dt * (idx % 2 === 0 ? 0.18 : -0.14);
      });

      // Mood lighting matched to KBC Phase
      const curPhase = phaseRef.current;
      if (curPhase === 'locked') _tmpColor.setHex(0xfbbf24);
      else if (curPhase === 'revealed_correct' || curPhase === 'won_crorepati') _tmpColor.setHex(0x34d399);
      else if (curPhase === 'lost') _tmpColor.setHex(0xfb7185);
      else _tmpColor.setHex(0x6366f1);

      stageSpot.color.lerp(_tmpColor, 1 - Math.exp(-5 * dt));
      coneMat.color.copy(stageSpot.color);
      coneMat.opacity = curPhase === 'locked' ? 0.17 : 0.11;

      // Sync 8 3D Voice Seat Pods live
      const currentSeats = seatsRef.current;
      const activeHotId = hotSeatRef.current?.toUpperCase() || '';
      seatPods.forEach((pod, idx) => {
        const seat = currentSeats[idx];
        const occupied = Boolean(seat?.userId);
        const isHot = Boolean(seat?.userId && seat.userId.toUpperCase() === activeHotId);
        const isTalking = Boolean(occupied && seat?.speaking && !seat?.muted);

        if (isTalking) {
          pod.ringMat.color.setHex(0x34d399);
          pod.ringMat.emissive.setHex(0x10b981);
          pod.orbMat.color.setHex(0x6ee7b7);
          pod.orbMat.emissive.setHex(0x059669);
          pod.haloMat.opacity = 0.72;
          const pulse = 1 + Math.sin(elapsed * 9 + idx) * 0.14;
          pod.haloMesh.scale.set(pulse, pulse, 1);
          pod.orbMesh.position.y = THREE.MathUtils.damp(pod.orbMesh.position.y, 0.84, 8, dt);
        } else if (isHot) {
          pod.ringMat.color.setHex(0xfbbf24);
          pod.ringMat.emissive.setHex(0xd97706);
          pod.orbMat.color.setHex(0xfde047);
          pod.orbMat.emissive.setHex(0xb45309);
          pod.haloMat.opacity = 0.35;
          pod.haloMesh.scale.set(1.06, 1.06, 1);
          pod.orbMesh.position.y = THREE.MathUtils.damp(pod.orbMesh.position.y, 0.76, 6, dt);
        } else if (occupied) {
          pod.ringMat.color.setHex(0x818cf8);
          pod.ringMat.emissive.setHex(0x4f46e5);
          pod.orbMat.color.setHex(0xc7d2fe);
          pod.orbMat.emissive.setHex(0x4338ca);
          pod.haloMat.opacity = 0;
          pod.orbMesh.position.y = THREE.MathUtils.damp(pod.orbMesh.position.y, 0.68, 6, dt);
        } else {
          pod.ringMat.color.setHex(0x38bdf8);
          pod.ringMat.emissive.setHex(0x0284c7);
          pod.orbMat.color.setHex(0x7dd3fc);
          pod.orbMat.emissive.setHex(0x0369a1);
          pod.haloMat.opacity = 0;
          pod.orbMesh.position.y = 0.56 + Math.sin(elapsed * 2 + idx) * 0.05;
        }
      });

      // Smooth damped camera preset transitions
      if (transitionActiveRef.current) {
        const preset = presetRef.current;
        if (preset === 'wide') _camPosTarget.set(0, 5.2, 10.8);
        else if (preset === 'overhead') _camPosTarget.set(0, 10.2, 3.2);
        else _camPosTarget.set(0, 4.4, 8.8);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.5, dt);
        controls.target.lerp(_camLookTarget, 1 - Math.exp(-4.5 * dt));
        if (camera.position.distanceTo(_camPosTarget) < 0.05) {
          transitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      envTarget.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    };
  }, []);

  const hoveredSeatObj = hoveredSeat !== null ? seats[hoveredSeat] : null;

  return (
    <div className="relative rounded-2xl border border-amber-400/35 bg-[#04071a] overflow-hidden shadow-xl">
      {/* Minimal Top-Left Title Badge */}
      <div className="pointer-events-none absolute top-2.5 left-3 z-10 flex items-center gap-2 rounded-lg bg-[#070d2c]/90 border border-amber-400/35 px-2.5 py-1 text-[11px] font-extrabold text-amber-200">
        <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>Digital 3D KBC Voice Studio</span>
        {hotSeatPlayerName && (
          <span className="text-sky-300 font-bold">· हॉट सीट: {hotSeatPlayerName}</span>
        )}
      </div>

      {/* Hover Seat Tooltip */}
      {hoveredSeatObj && (
        <div className="pointer-events-none absolute top-2.5 right-3 z-10 rounded-lg bg-[#070d2c]/95 border border-sky-400/50 px-2.5 py-1 text-[11px] font-bold text-white">
          {hoveredSeatObj.userId
            ? `Seat #${hoveredSeatObj.seatIndex + 1}: ${hoveredSeatObj.fullName}`
            : `क्लिक करें — Seat #${hoveredSeatObj.seatIndex + 1} Grab करें & KBC खेलें`}
        </div>
      )}

      {/* Isolated WebGL Container (Zero React children inside) */}
      <div ref={mountRef} className="w-full h-[210px] sm:h-[245px]" />

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 max-w-[95%]">
        <button
          type="button"
          onClick={() => setHudCollapsed((v) => !v)}
          className="px-2.5 py-0.5 rounded-t-lg bg-[#070d2c]/95 border border-b-0 border-amber-400/30 text-[10px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
        >
          {hudCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span>{hudCollapsed ? '3D Controls' : 'Hide HUD'}</span>
        </button>

        {!hudCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[#070d2c]/95 border border-amber-400/35 px-2.5 py-1.5 shadow-lg">
            {(
              [
                { id: 'stage', label: 'Hot Seat' },
                { id: 'wide', label: 'Wide 3D' },
                { id: 'overhead', label: 'Top View' },
              ] as const
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => selectPreset(cam.id)}
                className={`min-h-[30px] px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition ${
                  cameraPreset === cam.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-indigo-950/90 text-slate-200 hover:bg-indigo-900'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>{cam.label}</span>
              </button>
            ))}

            {mySeat ? (
              <button
                type="button"
                onClick={onLeaveSeat}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <MicOff className="w-3 h-3" />
                <span>सीट #{mySeat.seatIndex + 1} छोड़ें</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const free = seats.find((s) => !s.userId && !s.locked);
                  if (free) onGrabSeat(free.seatIndex);
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center gap-1 cursor-pointer"
              >
                <Mic className="w-3 h-3" />
                <span>3D Seat Grab करें &amp; KBC खेलें</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
