import { useRef, useState, type PointerEvent, type ReactNode, type WheelEvent } from "react";

const MIN_SCALE = 0.25;
const MAX_SCALE = 8;

export function ZoomPanControls({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  function clampScale(next: number) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
  }

  function onWheel(e: WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    setScale((s) => clampScale(s * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    (e.target as Element).setPointerCapture(e.pointerId);
    dragState.current = { startX: e.clientX, startY: e.clientY, originX: translate.x, originY: translate.y };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setTranslate({ x: dragState.current.originX + dx, y: dragState.current.originY + dy });
  }

  function onPointerUp() {
    dragState.current = null;
  }

  function reset() {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }

  return (
    <div className="zoom-pan">
      <div className="zoom-pan-toolbar">
        <button type="button" onClick={() => setScale((s) => clampScale(s * 1.25))} aria-label="Zoom in">
          +
        </button>
        <button type="button" onClick={() => setScale((s) => clampScale(s / 1.25))} aria-label="Zoom out">
          −
        </button>
        <button type="button" onClick={reset} aria-label="Reset view">
          Reset
        </button>
      </div>
      <div
        className="zoom-pan-viewport"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="zoom-pan-content"
          style={{ transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
