import { useEffect, useRef, useState } from 'react';
import { TextButton } from '../TextButton';
import { useUiText } from '../../lib/i18n';

// A box to sign in with a finger, a pen or the mouse. Each stroke ends by handing the drawing up as a PNG (a data URL,
// transparent behind the ink) so the caller can send it; Clear empties it and hands up null. The ink is always dark,
// in light and dark mode, since it is printed on a white page.
export interface SignaturePadLabels {
  clear: string;
  hint: string;
}

const TEXT: { en: SignaturePadLabels; fr: SignaturePadLabels } = {
  en: { clear: 'Clear', hint: 'Sign here with your finger or the mouse' },
  fr: { clear: 'Effacer', hint: 'Signez ici avec le doigt ou la souris' },
};

export interface SignaturePadProps {
  /** Called with the drawing as a PNG data URL after each stroke, and null once cleared. */
  onChange: (png: string | null) => void;
  /** Names the box for screen readers (the visible label is the caller's FormLabel). */
  id?: string;
  'aria-label'?: string;
  /** Height of the box in pixels; it takes the whole width. */
  height?: number;
  disabled?: boolean;
  labels?: Partial<SignaturePadLabels>;
  className?: string;
}

const INK = '#111827';

// The drawing cut down to the ink and a small margin: the box is wide on a computer, and a signature that fills a tenth
// of it would print tiny once fitted on the document's signature line. Falls back to the whole box when the pixels
// cannot be read.
function inkPng(canvas: HTMLCanvasElement): string {
  try {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const data = ctx?.getImageData?.(0, 0, width, height)?.data;
    if (!data) return canvas.toDataURL('image/png');
    let top = height, left = width, right = -1, bottom = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] === 0) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
    if (right < 0) return canvas.toDataURL('image/png');
    const margin = 8;
    left = Math.max(0, left - margin);
    top = Math.max(0, top - margin);
    const w = Math.min(width, right + margin + 1) - left;
    const h = Math.min(height, bottom + margin + 1) - top;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const outCtx = out.getContext('2d');
    if (!outCtx) return canvas.toDataURL('image/png');
    outCtx.drawImage(canvas, left, top, w, h, 0, 0, w, h);
    return out.toDataURL('image/png');
  } catch {
    return canvas.toDataURL('image/png');
  }
}

export function SignaturePad({ onChange, id, 'aria-label': ariaLabel, height = 180, disabled, labels, className = '' }: SignaturePadProps) {
  const t = { ...useUiText(TEXT), ...labels };
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);
  // The same, for the resize handler, which is set up once.
  const hasInk = useRef(false);

  // The canvas follows its box at the screen's pixel density, so the ink stays sharp. When the box changes width (a
  // scrollbar appears, the phone turns), what was drawn is kept, stretched to the new size, and handed up again.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const { width } = canvas.getBoundingClientRect();
      if (!width) return;
      if (canvas.width === Math.round(width * ratio) && canvas.height === Math.round(height * ratio)) return;
      // What is drawn now, before the canvas is resized (which empties it).
      let kept: HTMLCanvasElement | null = null;
      if (hasInk.current && canvas.width && canvas.height) {
        kept = document.createElement('canvas');
        kept.width = canvas.width;
        kept.height = canvas.height;
        kept.getContext('2d')?.drawImage(canvas, 0, 0);
      }
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = INK;
        ctx.fillStyle = INK;
        ctx.lineWidth = 2.2;
        if (kept) {
          ctx.drawImage(kept, 0, 0, width, height);
          onChange(inkPng(canvas));
        }
      }
    };
    fit();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    observer?.observe(canvas);
    return () => observer?.disconnect();
    // onChange is the caller's; a new one each render must not clear the drawing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const p = point(e);
    last.current = p;
    const ctx = e.currentTarget.getContext('2d');
    // A tap leaves a dot.
    ctx?.beginPath();
    ctx?.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
    ctx?.fill();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || disabled) return;
    e.preventDefault();
    const p = point(e);
    const ctx = e.currentTarget.getContext('2d');
    if (ctx && last.current) {
      ctx.beginPath();
      ctx.moveTo(last.current.x, last.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    last.current = p;
  }

  function end(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setEmpty(false);
    hasInk.current = true;
    onChange(inkPng(e.currentTarget));
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setEmpty(true);
    hasInk.current = false;
    onChange(null);
  }

  return (
    <div className={className}>
      <div className="relative rounded-lg border border-gray-300 bg-white dark:border-white/20">
        <canvas
          ref={canvasRef}
          id={id}
          role="img"
          aria-label={ariaLabel ?? t.hint}
          style={{ height, width: '100%', touchAction: 'none', display: 'block' }}
          className={disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair'}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
          onPointerCancel={end}
        />
        {empty && (
          <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-gray-400">{t.hint}</p>
        )}
        <div className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-gray-300" />
      </div>
      <div className="mt-1 flex justify-end">
        <TextButton type="button" onClick={clear} disabled={disabled || empty}>{t.clear}</TextButton>
      </div>
    </div>
  );
}
