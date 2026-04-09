import type { InputState } from "./types";
import { vec2 } from "./math";
import { CANVAS_W, CANVAS_H } from "./constants";

export function createInputState(): InputState {
  return {
    up: false, down: false, left: false, right: false,
    mousePos: vec2(CANVAS_W / 2, CANVAS_H / 2),
    mouseDown: false,
    touchDelta: null,
  };
}

export function bindInput(input: InputState, canvas: HTMLCanvasElement): () => void {
  const KEY_MAP: Record<string, keyof Pick<InputState, "up" | "down" | "left" | "right">> = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", s: "down", a: "left", d: "right",
    z: "up", q: "left",
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const dir = KEY_MAP[e.key];
    if (dir) { input[dir] = true; e.preventDefault(); }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const dir = KEY_MAP[e.key];
    if (dir) { input[dir] = false; }
  };

  const onMouseMove = (e: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    input.mousePos.x = e.clientX - rect.left;
    input.mousePos.y = e.clientY - rect.top;
  };

  const onMouseDown = () => { input.mouseDown = true; };
  const onMouseUp = () => { input.mouseDown = false; };

  // Touch joystick
  let touchOrigin: { x: number; y: number } | null = null;
  const onTouchStart = (e: TouchEvent) => {
    e.preventDefault();
    const t = e.touches[0];
    touchOrigin = { x: t.clientX, y: t.clientY };
  };
  const onTouchMove = (e: TouchEvent) => {
    e.preventDefault();
    if (!touchOrigin) return;
    const t = e.touches[0];
    const dx = t.clientX - touchOrigin.x;
    const dy = t.clientY - touchOrigin.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 5) {
      input.touchDelta = { x: dx / len, y: dy / len };
    }
  };
  const onTouchEnd = (e: TouchEvent) => {
    e.preventDefault();
    touchOrigin = null;
    input.touchDelta = null;
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mousedown", onMouseDown);
  canvas.addEventListener("mouseup", onMouseUp);
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd, { passive: false });

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    canvas.removeEventListener("mousemove", onMouseMove);
    canvas.removeEventListener("mousedown", onMouseDown);
    canvas.removeEventListener("mouseup", onMouseUp);
    canvas.removeEventListener("touchstart", onTouchStart);
    canvas.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("touchend", onTouchEnd);
  };
}