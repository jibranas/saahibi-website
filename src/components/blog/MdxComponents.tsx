import type { ComponentPropsWithoutRef, ReactNode } from "react";
import WordOrder from "@/components/blog/WordOrder";

function Arabic({ children }: { children: ReactNode }) {
  return (
    <span
      dir="rtl"
      lang="ar"
      className="text-[1.3em] leading-loose text-root-letters"
    >
      {children}
    </span>
  );
}

function Ayah({
  children,
  reference,
}: {
  children: ReactNode;
  reference?: string;
}) {
  return (
    <figure className="not-prose my-8 rounded-2xl border border-border bg-surface px-6 py-5">
      <p
        dir="rtl"
        lang="ar"
        className="text-right text-2xl leading-[2.2] text-text-primary md:text-3xl"
      >
        {children}
      </p>
      {reference && (
        <figcaption className="mt-3 font-display text-sm font-semibold uppercase tracking-[0.12em] text-primary">
          {reference}
        </figcaption>
      )}
    </figure>
  );
}

const HIGHLIGHT_CLASSES = {
  red: "text-root-letters",
  amber: "text-primary",
  magenta: "text-accent",
} as const;

function Highlight({
  children,
  color = "red",
}: {
  children: ReactNode;
  color?: keyof typeof HIGHLIGHT_CLASSES;
}) {
  return (
    <strong className={`font-bold ${HIGHLIGHT_CLASSES[color] ?? HIGHLIGHT_CLASSES.red}`}>
      {children}
    </strong>
  );
}

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="not-prose my-8 rounded-2xl border border-primary bg-primary-soft px-6 py-4 text-text-primary">
      {children}
    </div>
  );
}

function Screenshot({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="not-prose my-8 block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="mx-auto w-full max-w-[300px] rounded-3xl border border-border-strong shadow-[0_28px_60px_-24px_rgba(0,0,0,0.8),0_0_80px_-30px_var(--primary-glow)]"
      />
    </span>
  );
}

function AppLinks({ android, ios }: { android: string; ios: string }) {
  const buttonClass =
    "inline-block rounded-full bg-primary px-6 py-3 text-center text-sm font-medium text-on-primary transition-opacity hover:opacity-90";
  return (
    <span className="not-prose my-8 flex flex-col justify-center gap-3 sm:flex-row">
      <a href={android} target="_blank" rel="noopener noreferrer" className={buttonClass}>
        Get it on Android
      </a>
      <a href={ios} target="_blank" rel="noopener noreferrer" className={buttonClass}>
        Get it on iPhone
      </a>
    </span>
  );
}

function Img(props: ComponentPropsWithoutRef<"img">) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img loading="lazy" className="rounded-2xl" {...props} />;
}

function Anchor(props: ComponentPropsWithoutRef<"a">) {
  const external = props.href?.startsWith("http");
  return (
    <a
      {...props}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    />
  );
}

export const mdxComponents = {
  Arabic,
  Ayah,
  Callout,
  Highlight,
  Screenshot,
  AppLinks,
  WordOrder,
  img: Img,
  a: Anchor,
};
