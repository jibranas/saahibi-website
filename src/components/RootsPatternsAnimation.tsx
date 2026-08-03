"use client";

import { useMemo, useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";

type Ball = {
  id: number;
  x: number; // % of plot width
  y: number; // % of plot height
  size: number; // px
};

function seededBalls(count: number): Ball[] {
  // Deterministic pseudo-random so SSR/CSR match
  let seed = 42;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  return Array.from({ length: count }, (_, id) => ({
    id,
    x: 8 + next() * 82,
    y: 10 + next() * 78,
    size: 10 + Math.round(next() * 12),
  }));
}

const BALL_COUNT = 28;
const BALL_STAGGER = 0.04;
const BALLS_START = 1.15;
const PAYOFF_DELAY = BALLS_START + BALL_COUNT * BALL_STAGGER + 0.2;

const EASE = [0.22, 1, 0.36, 1] as const;

export default function RootsPatternsAnimation() {
  const balls = useMemo(() => seededBalls(BALL_COUNT), []);
  const chartRef = useRef<HTMLDivElement>(null);
  const inView = useInView(chartRef, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();

  const instant = Boolean(prefersReduced);
  const state = inView ? "show" : "hidden";

  const axisVariants = (delay: number): Variants => ({
    hidden: { scaleX: 0, scaleY: 0 },
    show: {
      scaleX: 1,
      scaleY: 1,
      transition: instant
        ? { duration: 0 }
        : { duration: 0.7, ease: EASE, delay },
    },
  });

  const labelVariants = (delay: number): Variants => ({
    hidden: { opacity: 0, y: 6 },
    show: {
      opacity: 1,
      y: 0,
      transition: instant
        ? { duration: 0 }
        : { duration: 0.5, ease: EASE, delay },
    },
  });

  const ballsContainer: Variants = {
    hidden: {},
    show: {
      transition: instant
        ? { duration: 0 }
        : { delayChildren: BALLS_START, staggerChildren: BALL_STAGGER },
    },
  };

  const ballVariants: Variants = {
    hidden: { opacity: 0, y: "-160%", scale: 0.6 },
    show: {
      opacity: 0.92,
      y: "0%",
      scale: 1,
      transition: instant
        ? { duration: 0 }
        : { type: "spring", stiffness: 280, damping: 18, mass: 0.6 },
    },
  };

  return (
    <div
      className="mx-auto mt-12 w-full max-w-2xl md:mt-16"
      role="img"
      aria-label="Chart showing that about 1,500 roots and a few patterns unlock around 20,000 Quranic words"
    >
      <div className="rounded-2xl border border-border bg-white/80 px-4 pb-5 pt-6 shadow-[0_16px_40px_-28px_rgba(18,62,51,0.35)] sm:px-6 sm:pb-6 sm:pt-8">
        <div ref={chartRef} className="relative mx-auto aspect-[4/3] w-full max-w-xl">
          {/* Plot area with padding for labels */}
          <div className="absolute inset-[12%_8%_18%_18%] sm:inset-[10%_6%_16%_16%]">
            {/* X axis */}
            <motion.div
              className="absolute bottom-0 left-0 h-[3px] w-full origin-left rounded-full bg-[#d9a441]"
              variants={axisVariants(0)}
              initial="hidden"
              animate={state}
            >
              <span
                aria-hidden
                className="absolute -right-1 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[10px] border-y-transparent border-l-[#d9a441]"
              />
            </motion.div>

            {/* Y axis */}
            <motion.div
              className="absolute bottom-0 left-0 h-full w-[3px] origin-bottom rounded-full bg-[#b3392f]"
              variants={axisVariants(0.5)}
              initial="hidden"
              animate={state}
            >
              <span
                aria-hidden
                className="absolute -top-1 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[10px] border-x-transparent border-b-[#b3392f]"
              />
            </motion.div>

            {/* Balls */}
            <motion.div
              className="absolute inset-0 overflow-visible"
              variants={ballsContainer}
              initial="hidden"
              animate={state}
            >
              {balls.map((ball) => (
                <motion.span
                  key={ball.id}
                  className="absolute rounded-full bg-[#1d5c46] shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.12)]"
                  variants={ballVariants}
                  style={{
                    left: `${ball.x}%`,
                    top: `${ball.y}%`,
                    width: ball.size,
                    height: ball.size,
                    marginLeft: -ball.size / 2,
                    marginTop: -ball.size / 2,
                  }}
                />
              ))}
            </motion.div>

            {/* Payoff label */}
            <motion.p
              className="absolute right-0 top-0 max-w-[11rem] text-right text-[11px] font-bold uppercase leading-snug tracking-[0.04em] text-[#1d5c46] sm:max-w-[14rem] sm:text-xs md:text-sm"
              variants={labelVariants(PAYOFF_DELAY)}
              initial="hidden"
              animate={state}
            >
              20,000 words — entire Quran
            </motion.p>
          </div>

          {/* Axis labels outside plot */}
          <motion.p
            className="absolute bottom-[4%] left-[18%] right-[8%] text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#d9a441] sm:left-[16%] sm:text-xs"
            variants={labelVariants(0.35)}
            initial="hidden"
            animate={state}
          >
            A few patterns
          </motion.p>
          <motion.p
            className="absolute bottom-[18%] left-0 top-[12%] flex w-[14%] items-center justify-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#b3392f] sm:w-[13%] sm:text-xs"
            variants={labelVariants(0.85)}
            initial="hidden"
            animate={state}
            style={{ writingMode: "vertical-rl", rotate: 180 }}
          >
            1500 roots
          </motion.p>
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-text-secondary md:text-[15px]">
        ~1,500 roots × a few patterns → the whole Quran
      </p>
    </div>
  );
}
