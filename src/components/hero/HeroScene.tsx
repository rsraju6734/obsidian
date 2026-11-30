"use client";
/* eslint-disable react-hooks/immutability -- three.js scene objects and the shared runtime ref are mutated every frame inside useFrame by design (R3F pattern); React state is never touched here. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HERO } from "@/config/hero";
import { Garment, type GarmentHandle } from "./Garment";
import { bump, easeInOutCubic, easeOutCubic, lerp, smoothstep, type HeroRuntime } from "./hero-state";

export type SceneTrack = { slot: number; front: string; back: string | null };

type Props = {
  tracks: SceneTrack[];
  runtime: React.RefObject<HeroRuntime>;
  onSelect: (index: number) => void;
  onReady: () => void;
  segments: number;
};

const DEG = Math.PI / 180;

/** Per-garment physical state for follow-through and squash & stretch (critically under-damped springs). */
type Body = { px: number; py: number; vx: number; vy: number; roll: number; rollV: number; sq: number; sqV: number; landed: boolean; lift: number; glow: number; seenPulse: number };

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(40,34,28,1)");
  grd.addColorStop(0.45, "rgba(40,34,28,0.55)");
  grd.addColorStop(1, "rgba(40,34,28,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Secondary action: a few slow dust motes catching the studio light. */
function DustMotes({ count, runtime }: { count: number; runtime: React.RefObject<HeroRuntime> }) {
  const points = useRef<THREE.Points>(null!);
  const { geo, mat, seeds } = useMemo(() => {
    // Seeded PRNG: same layout every render/visit (pure, and no hydration surprises).
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 12;
      pos[i * 3 + 1] = (rand() - 0.5) * 6;
      pos[i * 3 + 2] = -3 + rand() * 5;
      seeds.set([rand() * 10, 0.05 + rand() * 0.12, 0.2 + rand() * 0.5, rand()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, "rgba(255,250,240,1)");
    grd.addColorStop(1, "rgba(255,250,240,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 32, 32);
    const mat = new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.55, depthWrite: false, color: "#d9cfbf", sizeAttenuation: true });
    return { geo, mat, seeds };
  }, [count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state) => {
    const rt = runtime.current;
    if (!rt || rt.reducedMotion) return;
    const t = state.clock.elapsedTime;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const [ph, sp, amp] = [seeds[i * 4]!, seeds[i * 4 + 1]!, seeds[i * 4 + 2]!];
      // gentle arcs: each mote drifts up on a slow sine path and wraps around
      let y = a.getY(i) + sp * 0.006;
      if (y > 3.2) y = -3.2;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t * 0.3 + ph) * 0.0015 * amp);
    }
    a.needsUpdate = true;
    mat.opacity = 0.5 * (1 - smoothstep(HERO.scroll.exit[0], HERO.scroll.exit[1], rt.progress));
  });
  return <points ref={points} geometry={geo} material={mat} />;
}

export default function HeroScene({ tracks, runtime, onSelect, onReady, segments }: Props) {
  const handles = useRef<(GarmentHandle | null)[]>([]);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const keyLight = useRef<THREE.DirectionalLight>(null!);
  const bodies = useRef<Body[]>([]);
  const angle = useRef<number>(HERO.orbit.startAngle);
  const clock = useRef({ start: -1, loaded: 0 });
  const { size, camera, gl } = useThree();
  const shadowTex = useMemo(() => shadowTexture(), []);
  const shadowMats = useMemo(
    () => tracks.map(() => new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })),
    [tracks, shadowTex],
  );
  useEffect(() => () => shadowMats.forEach((m) => m.dispose()), [shadowMats]);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  useEffect(() => {
    camera.position.set(0, HERO.camera.y, HERO.camera.z);
    camera.lookAt(0, HERO.camera.lookAtY, 0);
  }, [camera]);

  const step = 360 / Math.max(1, tracks.length);

  useFrame((state, rawDt) => {
    const rt = runtime.current;
    if (!rt) return;
    const dt = Math.max(1 / 240, Math.min(rawDt, 1 / 20));
    const time = state.clock.elapsedTime;
    if (clock.current.start < 0 && rt.ready) clock.current.start = time;
    const since = clock.current.start < 0 ? -1 : time - clock.current.start;
    const calm = rt.reducedMotion;

    const aspect = size.width / size.height;
    const portrait = aspect < 0.85;
    const wide = Math.min(1, Math.max(0.62, aspect / 1.7));
    const rx = portrait ? HERO.mobile.radiusX : HERO.orbit.radiusX * wide;
    const rz = portrait ? HERO.mobile.radiusZ : HERO.orbit.radiusZ;
    const orbitH = portrait ? HERO.mobile.height : HERO.orbit.height * Math.max(0.82, wide);
    const sp = portrait ? { ...HERO.spotlight, ...HERO.mobile.spotlight } : { ...HERO.spotlight, x: HERO.spotlight.x * Math.max(0.7, wide) };
    const floorY = portrait ? HERO.mobile.shadowFloorY : HERO.shadow.floorY;

    // Slow-in / slow-out on the scroll keyframes (pose to pose)
    const tRaw = smoothstep(HERO.scroll.toSpotlight[0], HERO.scroll.toSpotlight[1], rt.progress);
    const t = easeInOutCubic(tRaw);
    const e = easeInOutCubic(smoothstep(HERO.scroll.exit[0], HERO.scroll.exit[1], rt.progress));

    // Secondary action: the key light breathes very slightly, like a real studio strobe modelling lamp.
    if (keyLight.current) keyLight.current.intensity = HERO.lights.key.intensity * (calm ? 1 : 1 + Math.sin(time * 0.6) * 0.06);

    // ---- orbit angle ----
    if (rt.targetAngle !== null) {
      let diff = ((((rt.targetAngle - angle.current) % 360) + 540) % 360) - 180;
      angle.current += diff * (1 - Math.exp(-dt * 4.5));
      diff = ((((rt.targetAngle - angle.current) % 360) + 540) % 360) - 180;
      if (Math.abs(diff) < 0.05) rt.targetAngle = null;
    } else if (!calm && since >= 0) {
      const ramp = smoothstep(0.4, 2.2, since);
      angle.current += HERO.orbit.speed * HERO.orbit.direction * dt * ramp * (1 - tRaw) * (rt.hover >= 0 && tRaw === 0 ? 0.35 : 1);
    }

    if (tRaw < 0.02) {
      let best = 0,
        bestCos = -2;
      for (let i = 0; i < tracks.length; i++) {
        const c = Math.cos((angle.current + i * step) * DEG);
        if (c > bestCos) {
          bestCos = c;
          best = i;
        }
      }
      rt.frontIndex = best;
    }
    const spot = rt.spotlight >= 0 ? rt.spotlight : rt.frontIndex;

    if (!rt.dragging) {
      const target = Math.round(rt.dragYaw / Math.PI) * Math.PI;
      rt.dragYaw = lerp(rt.dragYaw, target, 1 - Math.exp(-dt * 3));
    }

    const nowMs = performance.now();
    gl.domElement.style.cursor = rt.hover >= 0 && tRaw < 0.05 ? "pointer" : "";

    for (let i = 0; i < tracks.length; i++) {
      const h = handles.current[i];
      if (!h?.group) continue;
      const b = (bodies.current[i] ??= { px: 0, py: 0, vx: 0, vy: 0, roll: 0, rollV: 0, sq: 0, sqV: 0, landed: false, lift: 0, glow: 0, seenPulse: 0 });
      const g = h.group;
      const th = (angle.current + i * step) * DEG;
      const depthF = (1 - Math.cos(th)) / 2;
      const fl = HERO.orbit.float;
      // Arcs: floating follows a figure-of-eight rather than a straight bob.
      const bob = calm ? 0 : Math.sin(time * fl.speed + i * 1.7) * fl.amplitude;
      const sway = calm ? 0 : Math.sin(time * fl.speed * 0.5 + i * 1.7) * fl.amplitude * 0.6;

      const introRaw = since < 0 ? 0 : (since - HERO.intro.delay - i * HERO.intro.stagger) / HERO.intro.duration;
      const introT = easeOutCubic(introRaw);

      // ---- base pose: orbit ----
      let x = rx * Math.sin(th) + sway;
      let y = HERO.orbit.baseY - HERO.orbit.backDrop * depthF + bob - (1 - introT) * HERO.intro.rise;
      let z = HERO.orbit.centerZ + rz * Math.cos(th);
      let hgt = orbitH;
      let yaw = Math.sin(th) * HERO.orbit.yawFollow;
      let op = Math.min(1, introRaw * 2.2);

      // ---- transition to scene 02 ----
      if (tRaw > 0) {
        if (i === spot) {
          // Anticipation: pull back a touch before swooping forward.
          const antic = bump(0, 0.32, tRaw);
          const swing = calm ? 0 : Math.sin(time * 0.45) * sp.idleYawSwing;
          x = lerp(x, sp.x, t);
          // Arc: rise up on the way over, settle into place.
          y = lerp(y, sp.y + bob * 0.6, t) + bump(0, 1, tRaw) * 0.55;
          z = lerp(z, sp.z, t) - antic * 0.45;
          hgt = lerp(hgt, sp.height, t) * (1 - antic * 0.05);
          yaw = lerp(yaw, swing + rt.dragYaw, t);
        } else {
          const side = Math.abs(Math.sin(th)) > 0.08 ? Math.sign(Math.sin(th)) : i % 2 ? 1 : -1;
          const tt = Math.pow(tRaw, 0.85);
          x = lerp(x, x + side * sp.scatter.x, tt);
          y = lerp(y, y + sp.scatter.y, tt) + bump(0, 1, tRaw) * 0.35; // arc out of frame
          z = lerp(z, z + sp.scatter.z, tt);
          yaw += side * tRaw * 0.5;
          op *= 1 - smoothstep(0, 0.7, tRaw);
        }
      }
      // ---- exit toward the store (arc up and away) ----
      if (e > 0 && i === spot) {
        y += e * (portrait ? 1.4 : 2.0);
        x += bump(0, 1, e) * 0.3;
        z -= e * 1.2;
        hgt *= 1 - e * 0.18;
        op *= 1 - smoothstep(0.15, 0.95, e);
      }

      // ---- exaggerated (but controlled) hover feedback ----
      const hovering = rt.hover === i && tRaw < 0.05;
      b.lift = lerp(b.lift, hovering ? 1 : 0, 1 - Math.exp(-dt * 10)); // snappy
      b.glow = lerp(b.glow, hovering ? 1 : 0, 1 - Math.exp(-dt * 8));
      y += b.lift * 0.14;
      hgt *= 1 + b.lift * 0.035;

      // ---- squash & stretch impulses ----
      if (!b.landed && introRaw >= 1) {
        b.landed = true;
        b.sqV -= calm ? 0 : 1.1; // landing squash
      }
      if (rt.pulseIndex === i && rt.pulseAt !== b.seenPulse) {
        b.seenPulse = rt.pulseAt;
        if (nowMs - rt.pulseAt < 500 && !calm) b.sqV -= 1.6;
      }
      // Rising out of the floor stretches the garment a little.
      const riseStretch = introRaw > 0 && introRaw < 1 ? (1 - introT) * 0.07 : 0;
      const k = 260,
        c = 13;
      b.sqV += (-k * b.sq - c * b.sqV) * dt;
      b.sq += b.sqV * dt;
      const s = Math.max(-0.12, Math.min(0.12, b.sq)) + riseStretch;

      // ---- follow-through: fabric trails its own motion ----
      const vx = (x - b.px) / dt;
      const vy = (y - b.py) / dt;
      b.vx = lerp(b.vx, vx, 0.2);
      b.vy = lerp(b.vy, vy, 0.2);
      b.px = x;
      b.py = y;
      const targetRoll = calm ? 0 : Math.max(-0.3, Math.min(0.3, -b.vx * 0.06)) + Math.sin(time * fl.speed * 0.8 + i) * fl.tilt;
      b.rollV += (-(b.roll - targetRoll) * 90 - b.rollV * 9) * dt;
      b.roll += b.rollV * dt;
      const pitch = calm ? 0 : Math.max(-0.2, Math.min(0.2, b.vy * 0.04));

      g.position.set(x, y, z);
      g.rotation.set(pitch, yaw, b.roll * (1 - t));
      // volume-preserving squash/stretch
      g.scale.set(hgt * (1 - s * 0.5), hgt * (1 + s), hgt);
      h.setOpacity(Math.max(0, op));
      h.setGlow(b.glow);

      const sh = shadows.current[i];
      if (sh) {
        const lift = Math.max(0, y - hgt / 2 - floorY);
        const w = hgt * h.aspect() * 0.62 * (1 + lift * 0.25) * (1 - s * 0.6);
        sh.position.set(x, floorY, z);
        sh.scale.set(w, HERO.shadow.height * hgt * 0.42 * (1 + lift * 0.2), 1);
        shadowMats[i]!.opacity = HERO.shadow.opacity * Math.max(0, op) * (1 - Math.min(0.6, lift * 0.35)) * (1 - depthF * 0.35);
      }
    }
  });

  return (
    <>
      <ambientLight intensity={HERO.lights.ambient} />
      <hemisphereLight args={[HERO.lights.hemisphere.sky, HERO.lights.hemisphere.ground, HERO.lights.hemisphere.intensity]} />
      <directionalLight ref={keyLight} position={HERO.lights.key.position} intensity={HERO.lights.key.intensity} />
      <directionalLight position={HERO.lights.rim.position} intensity={HERO.lights.rim.intensity} />
      <DustMotes count={segments > 80 ? 70 : 32} runtime={runtime} />
      {tracks.map((tr, i) => (
        <group key={tr.slot}>
          <Garment
            ref={(h) => {
              handles.current[i] = h;
            }}
            front={tr.front}
            back={tr.back}
            segments={segments}
            onLoaded={() => {
              clock.current.loaded++;
              if (clock.current.loaded >= tracks.length) onReady();
            }}
            onPointerDown={(ev) => {
              ev.stopPropagation();
              const rt = runtime.current;
              if (rt) {
                rt.pulseIndex = i;
                rt.pulseAt = performance.now();
              }
              onSelect(i);
            }}
            onPointerOver={() => {
              if (runtime.current) runtime.current.hover = i;
            }}
            onPointerOut={() => {
              if (runtime.current && runtime.current.hover === i) runtime.current.hover = -1;
            }}
          />
          <mesh
            ref={(m) => {
              shadows.current[i] = m;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            material={shadowMats[i]}
            renderOrder={-1}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>
      ))}
    </>
  );
}
