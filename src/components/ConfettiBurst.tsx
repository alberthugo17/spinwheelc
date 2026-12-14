import React, { useEffect, useRef } from 'react';

interface ConfettiBurstProps {
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  gravity: number;
  drag: number;
  opacity: number;
}

const CONFETTI_COLORS = [
  '#2563EB', // Cobalt Blue
  '#0D9488', // Deep Teal
  '#F59E0B', // Bright Amber
  '#E11D48', // Rose Red
  '#7C3AED', // Violet
  '#10B981', // Emerald
  '#EC4899', // Pink
  '#38BDF8', // Sky Blue
];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];

    const spawnBurst = (originX: number, originY: number, angleMin: number, angleMax: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = angleMin + Math.random() * (angleMax - angleMin);
        const speed = 7 + Math.random() * 11;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          width: 7 + Math.random() * 6,
          height: 4 + Math.random() * 5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.12,
          gravity: 0.24 + Math.random() * 0.1,
          drag: 0.985,
          opacity: 1,
        });
      }
    };

    // Left cannon, right cannon, and center shower for rich multi-directional burst
    spawnBurst(width * 0.12, height * 0.65, -Math.PI * 0.45, -Math.PI * 0.15, 55);
    spawnBurst(width * 0.88, height * 0.65, -Math.PI * 0.85, -Math.PI * 0.55, 55);
    spawnBurst(width * 0.5, height * 0.18, Math.PI * 0.15, Math.PI * 0.85, 40);

    let rafId: number | null = null;
    const startTime = performance.now();
    const maxDurationMs = 3600;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      let alive = 0;

      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;

        if (elapsed > maxDurationMs - 800) {
          p.opacity = Math.max(0, (maxDurationMs - elapsed) / 800);
        }

        if (p.y < height + 40 && p.opacity > 0.01) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
          ctx.restore();
        }
      }

      if (alive > 0 && elapsed < maxDurationMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [active]);

  if (!active) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-testid="confetti-canvas"
      aria-hidden="true"
      className="fixed inset-0 z-40 w-full h-full pointer-events-none"
    />
  );
};
