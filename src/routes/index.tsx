import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export const Route = createFileRoute("/")({ component: Home });

const gameReady = typeof window !== "undefined" ? import("@/game/main") : null;

function Home() {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = mountRef.current;
    const canvas = canvasRef.current;
    if (!node || !canvas || !gameReady) return;
    let stop: (() => void) | undefined;
    let dead = false;
    void gameReady.then((mod) => {
      if (dead) return;
      document.querySelector("[data-boot-splash]")?.remove();
      stop = mod.startStreetball(node, canvas);
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, []);
  return (
    <div className="sl-root">
      <canvas ref={canvasRef} className="sl-canvas" />
      <div className="sl-shell" data-boot-splash>
        <div className="sl-screen on" data-screen="intro">
          <p className="sl-kicker">Juicebox & Kerflooey present</p>
          <h1 className="sl-logo">
            JUICEBALL
          </h1>
          <p className="sl-tag">Style is the objective.</p>
          <p className="sl-skip">ANY KEY OR CLICK TO SKIP</p>
        </div>
      </div>
      <div ref={mountRef} />
    </div>
  );
}
