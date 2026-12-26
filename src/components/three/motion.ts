import { useSyncExternalStore } from "react";

/** The pause button's choice, shared by all scenes and kept on this device. */
const KEY = "sde-3d-motion";
const REDUCED = "(prefers-reduced-motion: reduce)";
const listeners = new Set<() => void>();
let choice: "on" | "off" | null | undefined;

function read(): boolean {
  if (choice === undefined) {
    try {
      const saved = localStorage.getItem(KEY);
      choice = saved === "on" || saved === "off" ? saved : null;
    } catch {
      choice = null;
    }
  }
  // Without a choice the system setting decides; pressing Play is an explicit wish for motion.
  return choice ? choice === "on" : !matchMedia(REDUCED).matches;
}

export function setMotion(on: boolean): void {
  choice = on ? "on" : "off";
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  for (const tell of listeners) tell();
}

function subscribe(tell: () => void) {
  const media = matchMedia(REDUCED);
  listeners.add(tell);
  media.addEventListener("change", tell);
  return () => {
    listeners.delete(tell);
    media.removeEventListener("change", tell);
  };
}

export const useMotion = () => useSyncExternalStore(subscribe, read, () => false);

/**
 * "good": show the scene. "weak": it would run on the processor or a small device, so the still
 * drawing stays unless the person asks for 3D. "none": no WebGL.
 */
export function support3d(): "good" | "weak" | "none" {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return "none";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) return "weak";
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) < 2) return "weak";
  return (nav.hardwareConcurrency || 8) < 3 ? "weak" : "good";
}
