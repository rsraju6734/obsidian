"use client";
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { HERO } from "@/config/hero";
import HeroScene, { type SceneTrack } from "./HeroScene";
import type { HeroRuntime } from "./hero-state";

type Props = {
  tracks: SceneTrack[];
  runtime: React.RefObject<HeroRuntime>;
  onSelect: (i: number) => void;
  onReady: () => void;
};

export default function HeroCanvas(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    setMobile(window.matchMedia("(max-width: 768px)").matches);
    const el = wrap.current;
    if (!el) return;
    // Pause rendering entirely once the hero is off-screen.
    const io = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, mobile ? 1.5 : 1.85]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
        camera={{ fov: HERO.camera.fov, position: [0, HERO.camera.y, HERO.camera.z], near: 0.1, far: 60 }}
        style={{ touchAction: "pan-y" }}
      >
        <HeroScene {...props} segments={mobile ? HERO.garment.segments.mobile : HERO.garment.segments.desktop} />
      </Canvas>
    </div>
  );
}
