import React, { useEffect, useRef } from 'react';
import {
  SPIN_DURATION_MS,
  easeOutQuartic,
  getSegmentColor,
  getSegmentIndexAtRotation,
  normalizeAngle,
} from '../utils/spinLogic';
import { playTickSound, playWinChime } from '../utils/sound';

interface SpinWheelProps {
  segments: string[];
  isSpinning: boolean;
  rotation: number;
  targetRotation: number | null;
  muted: boolean;
  onSpinClick: () => void;
  onSpinComplete: (finalRotation: number) => void;
}

const CENTER = 220;
const RADIUS = 196;

function polarToCartesian(cx: number, cy: number, r: number, angleDegClockwiseFromTop: number) {
  const rad = ((angleDegClockwiseFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startAngleDeg);
  const end = polarToCartesian(cx, cy, r, endAngleDeg);
  const largeArcFlag = endAngleDeg - startAngleDeg <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

export const SpinWheel: React.FC<SpinWheelProps> = ({
  segments,
  isSpinning,
  rotation,
  targetRotation,
  muted,
  onSpinClick,
  onSpinComplete,
}) => {
  const wheelGroupRef = useRef<SVGGElement | null>(null);
  const pointerRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const onSpinCompleteRef = useRef(onSpinComplete);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    onSpinCompleteRef.current = onSpinComplete;
  }, [onSpinComplete]);

  // Keep resting transform synced when not animating
  useEffect(() => {
    if (!isSpinning && wheelGroupRef.current) {
      wheelGroupRef.current.style.transform = `rotate(${rotation}deg)`;
    }
  }, [isSpinning, rotation]);

  // Drive smooth 5-second animation via requestAnimationFrame (no 60Hz React state updates)
  useEffect(() => {
    if (!isSpinning || targetRotation === null) {
      return;
    }

    const startRotation = rotation;
    const totalDelta = targetRotation - startRotation;
    const startTime = performance.now();
    const segmentCount = segments.length;
    let lastSliceIdx = getSegmentIndexAtRotation(startRotation, segmentCount);
    let pointerTimeout: number | null = null;

    const triggerPointerTick = () => {
      playTickSound(mutedRef.current);
      if (pointerRef.current) {
        pointerRef.current.style.transform = 'translateX(-50%) rotate(-14deg)';
        if (pointerTimeout !== null) {
          window.clearTimeout(pointerTimeout);
        }
        pointerTimeout = window.setTimeout(() => {
          if (pointerRef.current) {
            pointerRef.current.style.transform = 'translateX(-50%) rotate(0deg)';
          }
        }, 55);
      }
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      const eased = easeOutQuartic(progress);
      const currentAngle = startRotation + totalDelta * eased;

      if (wheelGroupRef.current) {
        wheelGroupRef.current.style.transform = `rotate(${currentAngle}deg)`;
      }

      const currentSliceIdx = getSegmentIndexAtRotation(currentAngle, segmentCount);
      if (currentSliceIdx !== lastSliceIdx && progress < 0.995) {
        lastSliceIdx = currentSliceIdx;
        triggerPointerTick();
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        if (wheelGroupRef.current) {
          wheelGroupRef.current.style.transform = `rotate(${targetRotation}deg)`;
        }
        if (pointerRef.current) {
          pointerRef.current.style.transform = 'translateX(-50%) rotate(0deg)';
        }
        playWinChime(mutedRef.current);
        onSpinCompleteRef.current(targetRotation);
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (pointerTimeout !== null) {
        window.clearTimeout(pointerTimeout);
      }
    };
  }, [isSpinning, targetRotation, rotation, segments.length]);

  const sliceAngle = segments.length > 0 ? 360 / segments.length : 360;

  return (
    <div className="relative flex flex-col items-center select-none">
      <div className="relative w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] md:w-[440px] md:h-[440px]">
        {/* Top 12 o'clock pointer */}
        <svg
          ref={pointerRef}
          viewBox="0 0 40 44"
          aria-hidden="true"
          className="absolute -top-3 left-1/2 z-20 w-9 h-10 drop-shadow-md transition-transform duration-75 ease-out"
          style={{
            transform: 'translateX(-50%) rotate(0deg)',
            transformOrigin: '50% 6px',
          }}
        >
          <path
            d="M20 42 L4 10 C2.5 6.5 5 2 9 2 L31 2 C35 2 37.5 6.5 36 10 Z"
            fill="#0F172A"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="11" r="3.5" fill="#FFFFFF" />
        </svg>

        {/* Wheel SVG */}
        <svg
          viewBox="0 0 440 440"
          role="img"
          aria-label={`Roda undian dengan ${segments.length} nama: ${segments.join(', ')}`}
          data-testid="spinwheel-svg"
          data-spinning={isSpinning ? 'true' : 'false'}
          data-rotation={normalizeAngle(rotation).toFixed(2)}
          className="w-full h-full drop-shadow-[0_14px_34px_rgba(15,23,42,0.12)]"
        >
          {/* Outer clean bezel */}
          <circle cx={CENTER} cy={CENTER} r={RADIUS + 14} fill="#FFFFFF" />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS + 13}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="2"
          />

          {/* Rotating slices group */}
          <g
            ref={wheelGroupRef}
            style={{
              transformOrigin: `${CENTER}px ${CENTER}px`,
              transform: `rotate(${rotation}deg)`,
              willChange: 'transform',
            }}
          >
            {segments.length === 1 ? (
              <g>
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill={getSegmentColor(0).fill}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <text
                  x={CENTER}
                  y={CENTER - RADIUS * 0.56}
                  fill={getSegmentColor(0).text}
                  fontSize="24"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {segments[0]}
                </text>
              </g>
            ) : (
              segments.map((name, index) => {
                const startAngle = index * sliceAngle;
                const endAngle = (index + 1) * sliceAngle;
                const midAngle = startAngle + sliceAngle / 2;
                const color = getSegmentColor(index);
                const pegPos = polarToCartesian(CENTER, CENTER, RADIUS - 6, startAngle);

                const fontSize =
                  segments.length <= 5
                    ? name.length > 9
                      ? 18
                      : 22
                    : segments.length <= 8
                      ? 17
                      : 14;

                const displayLabel =
                  name.length > 14 ? `${name.slice(0, 12)}…` : name;

                return (
                  <g key={`${name}-${index}`}>
                    <path
                      d={createSlicePath(CENTER, CENTER, RADIUS, startAngle, endAngle)}
                      fill={color.fill}
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <text
                      x={CENTER}
                      y={CENTER - RADIUS * 0.61}
                      fill={color.text}
                      fontSize={fontSize}
                      fontWeight="700"
                      letterSpacing="-0.01em"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${midAngle}, ${CENTER}, ${CENTER})`}
                    >
                      {displayLabel}
                    </text>
                    {/* Subtle rim peg at each slice boundary */}
                    <circle
                      cx={pegPos.x}
                      cy={pegPos.y}
                      r="3.2"
                      fill="#FFFFFF"
                      fillOpacity="0.85"
                    />
                  </g>
                );
              })
            )}
          </g>

          {/* Center hub ring */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="36"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="2"
          />
        </svg>

        {/* Accessible interactive center spin hub */}
        <button
          type="button"
          onClick={onSpinClick}
          disabled={isSpinning || segments.length === 0}
          aria-label={isSpinning ? 'Sedang memutar roda' : 'Putar roda'}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-900 text-white text-xs sm:text-sm font-bold tracking-tight shadow-md flex items-center justify-center transition-transform duration-150 hover:scale-105 hover:bg-slate-800 active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 cursor-pointer"
        >
          {isSpinning ? '•••' : 'Putar'}
        </button>
      </div>
    </div>
  );
};
