"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

type Order = "usual" | "quran";

const EASE = [0.22, 1, 0.36, 1] as const;

function Emphasized({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\b[A-Z]{2,}\b)/).map((part, i) =>
        /^[A-Z]{2,}$/.test(part) ? (
          <span key={i} className="font-semibold text-primary">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

export default function WordOrder({
  word,
  rest,
  wordAt,
  usualMeaning,
  quranMeaning,
  tag,
}: {
  word: string;
  rest: string;
  wordAt: "start" | "end";
  usualMeaning: string;
  quranMeaning: string;
  tag?: string;
}) {
  const [order, setOrder] = useState<Order>("usual");
  const prefersReduced = useReducedMotion();
  const isQuran = order === "quran";
  const position = isQuran ? wordAt : wordAt === "start" ? "end" : "start";
  const where =
    position === "start"
      ? isQuran
        ? "moved to the front"
        : "at the front"
      : isQuran
        ? "moved to the end"
        : "at the end";
  const transition = prefersReduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 260, damping: 28 };

  const wordChip = (
    <motion.span
      key="word"
      layout
      transition={transition}
      className="relative shrink-0"
    >
      <span className="block rounded-xl border border-primary bg-primary-soft px-3 py-0.5 text-primary">
        {word}
      </span>
      <span
        className={`absolute top-full mt-1.5 whitespace-nowrap font-display text-xs font-semibold uppercase leading-none tracking-[0.12em] text-primary ${
          position === "start" ? "start-0" : "end-0"
        }`}
      >
        {where}
      </span>
    </motion.span>
  );
  const restText = (
    <motion.span key="rest" layout transition={transition} className="min-w-0">
      {rest}
    </motion.span>
  );

  const options: { id: Order; label: string }[] = [
    { id: "usual", label: "Usual order" },
    { id: "quran", label: "Quran's order" },
  ];

  return (
    <figure className="not-prose my-8 rounded-2xl border border-border bg-surface px-4 py-5 min-[360px]:px-5 md:px-6">
      <div
        role="radiogroup"
        aria-label="Word order"
        className="inline-flex rounded-full border border-border bg-background p-1"
      >
        {options.map((option) => {
          const selected = order === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setOrder(option.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors min-[360px]:px-4 ${
                selected
                  ? "bg-primary text-on-primary"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <p
        dir="rtl"
        lang="ar"
        className="mt-6 flex items-center gap-2 pb-6 text-lg leading-[1.9] text-text-primary min-[360px]:text-xl min-[400px]:text-2xl md:text-3xl"
      >
        {position === "start" ? (
          <>
            {wordChip}
            {restText}
          </>
        ) : (
          <>
            {restText}
            {wordChip}
          </>
        )}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <div aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={order}
              initial={prefersReduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="text-base leading-relaxed text-text-secondary"
            >
              “<Emphasized text={isQuran ? quranMeaning : usualMeaning} />”
            </motion.p>
          </AnimatePresence>
        </div>
        <AnimatePresence initial={false}>
          {isQuran && tag && (
            <motion.span
              initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="rounded-full border border-accent bg-accent-soft px-3 py-1 text-sm text-accent"
            >
              {tag}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </figure>
  );
}
