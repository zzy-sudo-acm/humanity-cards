import { useRef, useState } from 'react';
import { soundEngine } from '../../../engine/soundEngine';
import { CameraRig } from '../../cameraRig';
import { syncHighDpiCanvas } from './UrCinematicShell';

export function createCueFlags() {
  return {
    extract: false, breach: false, act1: false, act2: false, act3: false, act4: false,
    cardEmerge: false, headerReveal: false, triumph: false,
  };
}

type Cue = [delayMs: number, play: () => void];
type DrawFrame = (elapsed: number, dt: number, w: number, h: number) => boolean;

export function useUrTimeline(onReachedTriumph: () => void) {
  const latest = useRef(onReachedTriumph);
  latest.current = onReachedTriumph;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const [timeline] = useState(() => {
    const camera = new CameraRig();
    let notified = false;
    let frame: number | undefined;
    let timers: number[] = [];
    let resizeObserver: ResizeObserver | null = null;

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      soundEngine.stopCinematicAudio();
    }

    function skip() {
      stop();
      camera.reset();
      if (cameraContainerRef.current) {
        cameraContainerRef.current.style.transform = '';
      }
      const canvas = canvasRef.current;
      if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }

    function notify() {
      if (notified) return;
      notified = true;
      latest.current();
    }

    function reduced(act2: Cue, act4: Cue, finish: () => void) {
      notified = false;
      timers = [act2, act4].map(([ms, play]) => window.setTimeout(play, ms));
      timers.push(
        window.setTimeout(() => {
          finish();
          notify();
        }, 2200)
      );
      return stop;
    }

    function moveCamera(dt: number) {
      const cam = camera.update(dt, false);
      if (cameraContainerRef.current) {
        cameraContainerRef.current.style.transform = `translate3d(${(cam.tx + cam.impulseX).toFixed(2)}px, ${(cam.ty + cam.impulseY).toFixed(2)}px, 0) scale(${cam.scale.toFixed(4)})`;
      }
    }

    function play(ctx: CanvasRenderingContext2D, draw: DrawFrame, settled: () => void) {
      notified = false;
      let size = syncHighDpiCanvas(ctx.canvas, ctx);
      let needsSync = false;

      // Track CSS layout box changes (window resize or fixed/relative switch) without
      // triggering synchronous layout or reallocating GPU canvas buffers on CameraRig CSS scale.
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          needsSync = true;
        });
        resizeObserver.observe(ctx.canvas);
      }

      const start = performance.now();
      let last = start;
      function tick(now: number) {
        // Audio uses wall time. Bound physics steps when frames drop.
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        if (needsSync || !resizeObserver || ctx.canvas.width === 0) {
          size = syncHighDpiCanvas(ctx.canvas, ctx);
          needsSync = false;
        } else {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        if (draw(Math.max(0, (now - start) / 1000), dt, size.w, size.h)) {
          frame = requestAnimationFrame(tick);
        } else {
          frame = undefined;
          if (resizeObserver) {
            resizeObserver.disconnect();
            resizeObserver = null;
          }
          ctx.clearRect(0, 0, size.w, size.h);
          settled();
        }
      }
      frame = requestAnimationFrame(tick);
      return stop;
    }

    return { camera, canvasRef, cameraContainerRef, skip, notify, reduced, moveCamera, play };
  });
  return timeline;
}
