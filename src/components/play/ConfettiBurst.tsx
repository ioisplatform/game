import React, { useEffect, useRef } from 'react';

const CONFETTI_COLORS = [
  '#facc15',
  '#f59e0b',
  '#10b981',
  '#38bdf8',
  '#ec4899',
  '#a855f7',
  '#fb7185',
  '#fde047',
];

type ConfettiShape = 'rect' | 'circle' | 'ribbon';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  shape: ConfettiShape;
  rotation: number;
  rotationSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  phase: number;
  opacity: number;
  decayDelay: number;
}

export interface ConfettiBurstProps {
  active: boolean;
  durationMs?: number;
  onComplete?: () => void;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({
  active,
  durationMs = 2600,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const shapes: ConfettiShape[] = ['rect', 'rect', 'ribbon', 'circle'];
    const particles: ConfettiParticle[] = [];
    const totalCount = prefersReducedMotion ? 36 : 140;

    for (let i = 0; i < totalCount; i++) {
      const originType = i % 3;
      let startX = width * 0.5;
      let startY = height * 0.42;
      let vx = 0;
      let vy = 0;

      if (originType === 0) {
        // Center-stage celebration explosion
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const speed = 280 + Math.random() * 520;
        startX = width * 0.5 + (Math.random() - 0.5) * 40;
        startY = height * 0.46 + (Math.random() - 0.5) * 30;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed - 90;
      } else if (originType === 1) {
        // Left & right side cannons
        const fromLeft = i % 2 === 0;
        startX = fromLeft ? width * 0.14 : width * 0.86;
        startY = height * 0.68;
        const baseAngle = fromLeft ? -Math.PI * 0.36 : -Math.PI * 0.64;
        const angle = baseAngle + (Math.random() - 0.5) * 0.45;
        const speed = 420 + Math.random() * 440;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      } else {
        // Top celebratory shower
        startX = Math.random() * width;
        startY = -12 - Math.random() * 90;
        vx = (Math.random() - 0.5) * 140;
        vy = 110 + Math.random() * 210;
      }

      particles.push({
        x: startX,
        y: startY,
        vx,
        vy,
        size: 6 + Math.random() * 7,
        aspect: 0.45 + Math.random() * 0.75,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape: shapes[i % shapes.length],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 9,
        tiltAngle: Math.random() * Math.PI * 2,
        tiltSpeed: 4 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        opacity: 1,
        decayDelay: durationMs * (0.58 + Math.random() * 0.25),
      });
    }

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const gravity = prefersReducedMotion ? 160 : 640;
      const drag = 0.985;
      let aliveCount = 0;

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.vx *= drag;
          p.vy = p.vy * drag + gravity * dt;
          p.x += (p.vx + Math.sin(elapsed * 0.004 + p.phase) * 42) * dt;
          p.y += p.vy * dt;
          p.rotation += p.rotationSpeed * dt;
          p.tiltAngle += p.tiltSpeed * dt;
        }

        if (elapsed > p.decayDelay) {
          const fadeSpan = Math.max(250, durationMs - p.decayDelay);
          p.opacity = Math.max(0, 1 - (elapsed - p.decayDelay) / fadeSpan);
        }

        if (p.opacity <= 0.01 || p.y > height + 40) {
          continue;
        }
        aliveCount++;

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const flutterScale = prefersReducedMotion ? 1 : Math.cos(p.tiltAngle);
        ctx.scale(1, Math.max(0.2, Math.abs(flutterScale)));
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.85, -p.size * 0.22, p.size * 1.7, p.size * 0.44);
        } else {
          ctx.fillRect(
            -p.size * 0.5,
            -p.size * p.aspect,
            p.size,
            p.size * p.aspect * 2
          );
        }
        ctx.restore();
      }

      if (elapsed < durationMs && aliveCount > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
        onCompleteRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[130] pointer-events-none w-full h-full"
    />
  );
};
