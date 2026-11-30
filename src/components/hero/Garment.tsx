"use client";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { buildShell, loadGarment, type GarmentShape } from "./garment-geometry";
import { HERO } from "@/config/hero";

export type GarmentHandle = {
  group: THREE.Group;
  setOpacity: (o: number) => void;
  /** Hover/feedback glow, 0..1 */
  setGlow: (g: number) => void;
  /** world-height of the garment = group.scale (geometry is 1 unit tall) */
  aspect: () => number;
};

type Props = {
  front: string;
  back: string | null;
  segments: number;
  onPointerDown?: (e: { stopPropagation: () => void }) => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
  onLoaded?: () => void;
};

function makeMaterial() {
  return new THREE.MeshPhysicalMaterial({
    transparent: false,
    alphaTest: 0.62,
    roughness: HERO.garment.roughness,
    metalness: 0,
    sheen: HERO.garment.sheen,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color("#ffffff"),
    emissive: new THREE.Color("#fff8ee"),
    emissiveIntensity: 0,
    side: THREE.FrontSide,
  });
}

/**
 * One garment: inflated front shell + inflated back shell (rotated 180°).
 * Swapping `front`/`back` URLs rebuilds geometry from the new image's alpha,
 * so any client photo slots straight in.
 */
export const Garment = forwardRef<GarmentHandle, Props>(function Garment({ front, back, segments, onPointerDown, onPointerOver, onPointerOut, onLoaded }, ref) {
  const group = useRef<THREE.Group>(null!);
  const [shapes, setShapes] = useState<{ f: GarmentShape; b: GarmentShape | null } | null>(null);
  const frontMat = useMemo(makeMaterial, []);
  const backMat = useMemo(makeMaterial, []);
  const opacity = useRef(1);

  useEffect(() => {
    let alive = true;
    Promise.all([loadGarment(front), back ? loadGarment(back).catch(() => null) : Promise.resolve(null)])
      .then(([f, b]) => {
        if (!alive) return;
        setShapes({ f, b });
        onLoaded?.();
      })
      .catch((e) => console.warn(e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front, back]);

  const geos = useMemo(() => {
    if (!shapes) return null;
    const depth = HERO.garment.depth;
    const f = buildShell(shapes.f, segments, depth, 1);
    const b = buildShell(shapes.b ?? shapes.f, segments, depth * 0.9, 1);
    return { f, b };
  }, [shapes, segments]);

  useEffect(
    () => () => {
      geos?.f.dispose();
      geos?.b.dispose();
    },
    [geos],
  );
  useEffect(
    () => () => {
      frontMat.dispose();
      backMat.dispose();
    },
    [frontMat, backMat],
  );

  useEffect(() => {
    if (!shapes) return;
    frontMat.map = shapes.f.texture;
    frontMat.needsUpdate = true;
    if (shapes.b) {
      backMat.map = shapes.b.texture;
      backMat.color.set("#ffffff");
    } else {
      // No back photo: reuse the front, slightly darkened so it reads as the reverse.
      backMat.map = shapes.f.texture;
      backMat.color.set("#e6e3de");
    }
    backMat.needsUpdate = true;
  }, [shapes, frontMat, backMat]);

  useImperativeHandle(
    ref,
    () => ({
      get group() {
        return group.current;
      },
      setOpacity(o: number) {
        if (Math.abs(opacity.current - o) < 0.002) return;
        opacity.current = o;
        const transparent = o < 0.995;
        for (const m of [frontMat, backMat]) {
          m.opacity = o;
          if (m.transparent !== transparent) {
            m.transparent = transparent;
            m.needsUpdate = true;
          }
        }
        group.current.visible = o > 0.01;
      },
      setGlow(v: number) {
        frontMat.emissiveIntensity = v * 0.14;
        backMat.emissiveIntensity = v * 0.14;
      },
      aspect: () => shapes?.f.aspect ?? 1,
    }),
    [frontMat, backMat, shapes],
  );

  // The back shell is rotated 180° about Y, so a back-view photo reads correctly from behind.
  return (
    <group ref={group} visible={!!geos}>
      {geos && (
        <>
          <mesh geometry={geos.f} material={frontMat} onPointerDown={onPointerDown} onPointerOver={onPointerOver} onPointerOut={onPointerOut} />
          <mesh geometry={geos.b} material={backMat} rotation={[0, Math.PI, 0]} onPointerDown={onPointerDown} onPointerOver={onPointerOver} onPointerOut={onPointerOut} />
        </>
      )}
    </group>
  );
});
