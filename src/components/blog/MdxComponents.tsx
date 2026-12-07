import type { ComponentPropsWithoutRef, ReactNode } from "react";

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

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="not-prose my-8 rounded-2xl border border-primary bg-primary-soft px-6 py-4 text-text-primary">
      {children}
    </div>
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
  img: Img,
  a: Anchor,
};
