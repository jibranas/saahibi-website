"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { motion } from "motion/react";
import Image from "next/image";
import posthog from "posthog-js";
import QuranOnlyAnimation from "@/components/QuranOnlyAnimation";
import RootsPatternsAnimation from "@/components/RootsPatternsAnimation";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import StoreButtons from "@/components/StoreButtons";

const EASE = [0.22, 1, 0.36, 1] as const;

const FEATURES = [
  {
    title: "Learn grammar by patterns",
    body: "Saahibi trains you to recognize repeating Quranic word patterns - which is the real beauty of Quranic Arabic.",
    src: "/demo/quranic-grammar.mp4",
    reverse: false,
  },
  {
    title: "Build Quranic vocabulary",
    body: "Learn high-frequency words from the Quran, with meaning and audio, so vocabulary grows with understanding.",
    src: "/demo/quranic-vocab.mp4",
    reverse: true,
  },
  {
    title: "Go deeper than translation",
    body: "Every word can open to its root letters - so you see how the word carries depth.",
    src: "/demo/deep-understanding.mp4",
    reverse: false,
  },
] as const;

function PhoneVideo({
  src,
  className = "",
  autoPlayOnMount = false,
}: {
  src: string;
  className?: string;
  autoPlayOnMount?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    if (autoPlayOnMount) {
      void video.play().catch(() => {});
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!video) return;
        if (entry.isIntersecting) {
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [autoPlayOnMount, src]);

  return (
    <div ref={containerRef} className={`mx-auto w-full max-w-[300px] md:max-w-[340px] ${className}`}>
      <div className="rounded-[2.4rem] border-[6px] border-border-strong bg-surface-alt p-[10px] shadow-[0_28px_60px_-24px_rgba(0,0,0,0.8),0_0_80px_-30px_var(--primary-glow)]">
        <div className="overflow-hidden rounded-[1.85rem] bg-black">
          <video
            ref={videoRef}
            src={src}
            muted
            loop
            playsInline
            preload="metadata"
            className="aspect-[9/16] h-auto w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.65, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

function WaitlistForm({
  email,
  setEmail,
  isSubmitting,
  error,
  isSubmitSuccess,
  alreadyRegistered,
  onSubmit,
  inputRef,
  idPrefix,
}: {
  email: string;
  setEmail: (value: string) => void;
  isSubmitting: boolean;
  error: string | null;
  isSubmitSuccess: boolean;
  alreadyRegistered: boolean;
  onSubmit: (e: FormEvent) => void;
  inputRef?: Ref<HTMLInputElement>;
  idPrefix: string;
}) {
  if (isSubmitSuccess) {
    return (
      <div>
        <p className="text-sm font-medium text-primary md:text-base">
          {alreadyRegistered
            ? "You're already in the Saahibi network. Download Saahibi now:"
            : "You're in. Download Saahibi now:"}
        </p>
        <StoreButtons className="mt-4" />
      </div>
    );
  }

  return (
    <div>
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-stretch"
      >
        <label htmlFor={`${idPrefix}-email`} className="sr-only">
          Email
        </label>
        <input
          ref={inputRef}
          id={`${idPrefix}-email`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-[15px] text-text-primary outline-none transition placeholder:text-text-muted focus:border-primary"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="shrink-0 rounded-full bg-primary px-6 py-3 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? "Submitting…" : "Get Early Access"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      
    </div>
  );
}

function FeatureRow({
  title,
  body,
  src,
  reverse,
}: {
  title: string;
  body: string;
  src: string;
  reverse: boolean;
}) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2 md:gap-14 md:px-10">
      <Reveal className={reverse ? "md:order-2" : undefined}>
        <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl">
          {title}
        </h2>
        <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
          {body}
        </p>
      </Reveal>
      <Reveal
        className={reverse ? "md:order-1" : undefined}
        delay={0.15}
        y={32}
      >
        <PhoneVideo src={src} />
      </Reveal>
    </section>
  );
}

export default function LandingPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitSuccess, setIsSubmitSuccess] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const focusEmailForm = () => {
    posthog.capture("waitlist_cta_clicked", {
      cta_location: "header",
    });

    emailInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    emailInputRef.current?.focus();
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      const isExisting = Boolean(data.alreadyRegistered);
      posthog.capture(
        isExisting ? "waitlist_already_registered" : "waitlist_submission_completed"
      );
      setAlreadyRegistered(isExisting);
      setIsSubmitSuccess(true);
      setEmail("");
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formProps = {
    email,
    setEmail,
    isSubmitting,
    error,
    isSubmitSuccess,
    alreadyRegistered,
    onSubmit: handleSignup,
  };

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,178,36,0.08)_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(214,58,249,0.08)_0%,_transparent_45%)]"
      />

      <SiteHeader
        action={
          <button
            type="button"
            onClick={focusEmailForm}
            className="whitespace-nowrap rounded-full bg-primary px-3 py-2.5 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 min-[380px]:px-4 sm:px-5 md:px-6"
          >
            <span className="hidden sm:inline">Get </span>Early Access
          </button>
        }
      />

      <main className="pt-16 md:pt-[4.5rem]">
        {/* Hero */}
        <section className="relative mx-auto grid min-h-[calc(100vh-100px)] max-w-6xl items-center gap-12 px-6 pb-20 pt-4 md:grid-cols-2 md:gap-10 md:px-10 md:pb-28 md:pt-6 lg:gap-16">
          <div
            aria-hidden
            className="absolute right-[-20%] top-1/2 -z-0 hidden h-[90%] w-[80%] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,_rgba(255,178,36,0.12)_0%,_transparent_65%)] md:block"
          />

          <motion.div
            className="relative z-10 max-w-xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <Image
              src="/logo.png"
              alt="Saahibi logo"
              width={512}
              height={313}
              priority
              className="mb-4 h-auto w-24 md:w-32"
            />
            <p className="font-display text-5xl font-extrabold uppercase tracking-wide text-primary sm:text-6xl lg:text-[4.25rem]">
              Saahibi
            </p>
            <h1 className="mt-4 font-display text-[2.6rem] font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary sm:text-5xl lg:text-[3.5rem]">
              Learn Arabic to understand the Quran in{" "}
              <span className="whitespace-nowrap">
                <span className="relative mr-1 inline-block px-4 py-1">
                  <span className="relative z-10">minutes</span>
                  <svg
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[1.9em] w-[124%] -translate-x-1/2 -translate-y-1/2 overflow-visible text-accent"
                    viewBox="0 0 140 80"
                    preserveAspectRatio="none"
                    fill="none"
                  >
                    <motion.path
                      d="M14 40C12 16 40 8 70 9C104 10 126 18 125 40C124 62 100 70 70 69C38 68 16 62 14 40Z"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.95 }}
                      transition={{ duration: 0.85, ease: EASE, delay: 0.45 }}
                    />
                    <motion.path
                      d="M18 41C17 20 42 12 71 13C100 14 121 20 120 40C119 58 98 65 71 64C42 63 19 59 18 41Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.5 }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.6 }}
                    />
                  </svg>
                </span>
                ,
              </span>{" "}
              not months.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-text-secondary md:text-lg">
              Saahibi teaches Arabic grammar and vocabulary through the Quran&apos;s own words,
              not through words that never appear in it.
            </p>

            <div className="mt-8 md:mt-10">
              <WaitlistForm
                {...formProps}
                inputRef={emailInputRef}
                idPrefix="hero"
              />
            </div>
          </motion.div>

          <motion.div
            className="relative z-10 flex justify-center"
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
          >
            <PhoneVideo src="/demo/Area3.mp4" autoPlayOnMount />
          </motion.div>
        </section>

        {/* Who we built this for */}
        <section className="relative mx-auto max-w-6xl px-6 py-20 md:px-10 md:py-28">
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl lg:text-[3.25rem]">
              Who did we build this for?
            </h2>
          </Reveal>

          <Reveal
            className="mx-auto mt-12 grid max-w-4xl gap-12 md:mt-16 md:grid-cols-2 md:gap-16"
            delay={0.15}
            y={32}
          >
            <div>
              <p className="font-display text-base font-semibold uppercase tracking-[0.12em] text-accent">
                For
              </p>
              <p className="mt-3 text-base leading-relaxed text-text-secondary md:text-lg">
                Muslims who read and memorize the Quran, but have no idea what the words mean.
              </p>
            </div>
            <div>
              <p className="font-display text-base font-semibold uppercase tracking-[0.12em] text-accent">
                Who want
              </p>
              <p className="mt-3 text-base leading-relaxed text-text-secondary md:text-lg">
                To deeply understand the meaning of the Quran, without relying on translations.
              </p>
            </div>
          </Reveal>
        </section>

        {/* Feature: grammar */}
        <div className="py-8 md:py-16">
          <FeatureRow {...FEATURES[0]} />
        </div>

        {/* Two axes */}
        <section className="relative mx-auto max-w-6xl px-6 py-24 md:px-10 md:py-32">
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl lg:text-[3.25rem]">
              Don&apos;t memorize all the words in the Quran one by one
            </h2>
            <p className="mt-5 text-base leading-relaxed text-text-secondary md:text-lg">
              Most apps push you to grind ~20,000 unique words one by one. 
              Saahibi flips that - learn about 1,500 roots and a few patterns,
              and unlock the whole Quran systemically.
            </p>
          </Reveal>

          <RootsPatternsAnimation />
        </section>

        {/* Remaining feature rows */}
        <div className="space-y-24 py-8 md:space-y-32 md:py-16">
          {FEATURES.slice(1).map((feature) => (
            <FeatureRow key={feature.src} {...feature} />
          ))}
        </div>

        {/* Quran-only */}
        <section className="relative mx-auto max-w-6xl px-6 py-24 md:px-10 md:py-32">
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl lg:text-[3.25rem]">
              Only Arabic from the Quran
            </h2>
            <p className="mt-5 text-base leading-relaxed text-text-secondary md:text-lg">
              Other apps teach Arabic for the marketplace - travel, jobs, everyday chat. Saahibi only uses grammar and vocabulary
              that actually appear in the Quran, so every minute of study serves
              understanding the Quran.
            </p>
          </Reveal>

          <QuranOnlyAnimation />
        </section>

        {/* Closing CTA */}
        <section className="relative border-t border-border bg-surface px-6 py-20 md:px-10 md:py-24">
          <Reveal className="mx-auto max-w-xl text-center">
            <h2 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl">
              Start with Saahibi
            </h2>
            <p className="mt-4 text-base leading-relaxed text-text-secondary md:text-lg">
              Get early access and be among the first to learn Arabic directly
              from the Quran.
            </p>
            <div className="mt-8 text-left">
              <WaitlistForm {...formProps} idPrefix="footer" />
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
