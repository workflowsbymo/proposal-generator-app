"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SignaturePadLib from "signature_pad";

/** Widest exported signature, in pixels. Plenty for an audit record on screen or in print. */
const MAX_EXPORT_WIDTH = 600;

/**
 * The pad draws at devicePixelRatio scale, so a retina canvas exports a PNG
 * several hundred KB large. That payload has to cross the wire and land in a
 * database row on every signature, so it is downscaled to a bounded width first.
 */
function exportBounded(source: HTMLCanvasElement): string {
  if (source.width <= MAX_EXPORT_WIDTH) {
    return source.toDataURL("image/png");
  }

  const scale = MAX_EXPORT_WIDTH / source.width;
  const target = document.createElement("canvas");
  target.width = MAX_EXPORT_WIDTH;
  target.height = Math.max(1, Math.round(source.height * scale));

  const context = target.getContext("2d");
  if (!context) return source.toDataURL("image/png");

  context.drawImage(source, 0, 0, target.width, target.height);
  return target.toDataURL("image/png");
}

export function SignaturePad({
  onChange,
  disabled,
}: {
  /** Receives a PNG data URL, or null when the pad is cleared. */
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const padRef = useRef<SignaturePadLib | null>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    const pad = padRef.current;
    if (!canvas || !pad) return;

    // Resizing a canvas clears it, so strokes are preserved across the change.
    const strokes = pad.toData();
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext("2d")?.scale(ratio, ratio);
    pad.clear();
    if (strokes.length) {
      pad.fromData(strokes);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pad = new SignaturePadLib(canvas, {
      penColor: "#14181f",
      backgroundColor: "rgba(255,255,255,0)",
      minWidth: 0.7,
      maxWidth: 2.1,
    });
    padRef.current = pad;
    resize();

    const handleEnd = () => {
      setIsEmpty(pad.isEmpty());
      onChange(pad.isEmpty() ? null : exportBounded(canvas));
    };
    pad.addEventListener("endStroke", handleEnd);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      pad.removeEventListener("endStroke", handleEnd);
      observer.disconnect();
      pad.off();
      padRef.current = null;
    };
  }, [onChange, resize]);

  useEffect(() => {
    const pad = padRef.current;
    if (!pad) return;
    if (disabled) {
      pad.off();
    } else {
      pad.on();
    }
  }, [disabled]);

  function clear() {
    padRef.current?.clear();
    setIsEmpty(true);
    onChange(null);
  }

  return (
    <div>
      <div className="relative rounded-lg border border-rule-strong bg-surface">
        <canvas
          ref={canvasRef}
          className="h-[150px] w-full touch-none rounded-lg"
          aria-label="Signature pad — draw your signature here"
        />
        {isEmpty ? (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink-faint">
            Draw your signature here
          </p>
        ) : null}
      </div>
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={clear}
          disabled={disabled || isEmpty}
          className="text-sm text-ink-faint underline-offset-2 hover:text-ink hover:underline disabled:opacity-40 disabled:hover:no-underline"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
