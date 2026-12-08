"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

type Chip = {
  id: string;
  label: string;
  kind: "everyday" | "quranic";
  /** scatter position, % of panel */
  x: number;
  y: number;
  /** position after filtering, % of panel */
  fx: number;
  fy: number;
};

const CHIPS: Chip[] = [
  { id: "coffee", label: "coffee", kind: "everyday", x: 14, y: 18, fx: 0, fy: 6 },
  { id: "airport", label: "airport", kind: "everyday", x: 44, y: 11, fx: 46, fy: -6 },
  { id: "wedding", label: "wedding", kind: "everyday", x: 74, y: 20, fx: 92, fy: 8 },
  { id: "hotel", label: "hotel", kind: "everyday", x: 17, y: 52, fx: -2, fy: 58 },
  { id: "taxi", label: "taxi", kind: "everyday", x: 60, y: 78, fx: 66, fy: 96 },
  { id: "market", label: "market", kind: "everyday", x: 80, y: 60, fx: 98, fy: 66 },
  { id: "alhamd", label: "الحمد", kind: "quranic", x: 30, y: 34, fx: 31, fy: 38 },
  { id: "rabb", label: "رب", kind: "quranic", x: 55, y: 30, fx: 58, fy: 37 },
  { id: "sirat", label: "صراط", kind: "quranic", x: 36, y: 64, fx: 34, fy: 57 },
  { id: "ayah", label: "آية", kind: "quranic", x: 66, y: 68, fx: 61, fy: 57 },
];

const SCATTER_STAGGER = 0.07;
const FILTER_DELAY_MS = 1100;

export default function QuranOnlyAnimation() {
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [filtered, setFiltered] = useState(false);

  useEffect(() => {
    if (!inView) return;

    if (prefersReduced) {
      setFiltered(true);
      return;
    }

    const timer = window.setTimeout(() => setFiltered(true), FILTER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [inView, prefersReduced]);

  return (
    <div
      className="mx-auto mt-12 w-full max-w-2xl md:mt-16"
      role="img"
      aria-label="Everyday Arabic words fade away while Quranic words remain — only from the Quran"
    >
      <div className="rounded-2xl border border-border bg-surface px-4 pb-5 pt-6 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.8)] sm:px-6 sm:pb-6 sm:pt-8">
        <div
          ref={panelRef}
          className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden"
        >
          {CHIPS.map((chip, index) => {
            const isEveryday = chip.kind === "everyday";
            const struckOut = filtered && isEveryday;

            return (
              <motion.span
                key={chip.id}
                lang={isEveryday ? undefined : "ar"}
                className={`absolute whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${
                  isEveryday
                    ? "border border-border bg-surface-alt tracking-wide text-text-muted"
                    : "border border-[rgba(255,178,36,0.3)] bg-primary-soft text-primary"
                }`}
                initial={{
                  opacity: 0,
                  scale: 0.85,
                  x: "-50%",
                  y: "-50%",
                  left: `${chip.x}%`,
                  top: `${chip.y}%`,
                }}
                animate={
                  !inView
                    ? undefined
                    : filtered
                      ? {
                          opacity: isEveryday ? 0 : 1,
                          scale: isEveryday ? 0.7 : 1.06,
                          left: `${chip.fx}%`,
                          top: `${chip.fy}%`,
                          filter: isEveryday ? "blur(2px)" : "blur(0px)",
                          boxShadow: isEveryday
                            ? "0 0 0 0 rgba(255,178,36,0)"
                            : "0 10px 24px -12px rgba(255,178,36,0.35)",
                        }
                      : { opacity: 1, scale: 1 }
                }
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : filtered
                      ? {
                          duration: 0.85,
                          ease: [0.22, 1, 0.36, 1],
                          delay: isEveryday ? index * 0.05 : 0.12,
                        }
                      : {
                          type: "spring",
                          stiffness: 320,
                          damping: 24,
                          delay: index * SCATTER_STAGGER,
                        }
                }
              >
                <span
                  className={
                    struckOut ? "line-through decoration-text-muted" : undefined
                  }
                >
                  {chip.label}
                </span>
              </motion.span>
            );
          })}

          <motion.p
            className="absolute inset-x-0 bottom-[10%] text-center font-display text-2xl font-extrabold uppercase tracking-wide text-accent sm:text-3xl"
            initial={{ opacity: 0, y: 12 }}
            animate={filtered ? { opacity: 1, y: 0 } : undefined}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.55 }
            }
          >
            Only from the Quran
          </motion.p>
        </div>
      </div>

     
    </div>
  );
}
