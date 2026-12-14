import { evaluate } from "@mdx-js/mdx";
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import PostEmail from "@/emails/PostEmail";
import { bodyText, CtaButton, displayHeading } from "@/emails/Layout";
import { absoluteUrl, formatPostDate, type Post } from "@/lib/blog";
import { theme } from "@/lib/theme";

const arabic: CSSProperties = {
  fontFamily: theme.fontArabic,
  color: theme.rootLetters,
  fontSize: "1.25em",
};

const highlightColors = {
  red: theme.rootLetters,
  amber: theme.primary,
  magenta: theme.accent,
} as const;

const emailComponents = {
  Highlight: ({
    children,
    color = "red",
  }: {
    children: ReactNode;
    color?: keyof typeof highlightColors;
  }) => (
    <strong style={{ fontWeight: 700, color: highlightColors[color] ?? highlightColors.red }}>
      {children}
    </strong>
  ),
  p: (props: ComponentPropsWithoutRef<"p">) => <p style={bodyText} {...props} />,
  h2: (props: ComponentPropsWithoutRef<"h2">) => (
    <h2 style={{ ...displayHeading, fontSize: "26px", margin: "28px 0 12px" }} {...props} />
  ),
  h3: (props: ComponentPropsWithoutRef<"h3">) => (
    <h3 style={{ ...displayHeading, fontSize: "22px", margin: "24px 0 10px" }} {...props} />
  ),
  a: ({ href = "", ...props }: ComponentPropsWithoutRef<"a">) => (
    <a href={absoluteUrl(href)} style={{ color: theme.primary }} {...props} />
  ),
  strong: (props: ComponentPropsWithoutRef<"strong">) => (
    <strong style={{ color: theme.textPrimary }} {...props} />
  ),
  blockquote: (props: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      style={{
        borderLeft: `3px solid ${theme.accent}`,
        margin: "20px 0",
        padding: "2px 0 2px 16px",
        color: theme.textPrimary,
      }}
      {...props}
    />
  ),
  ul: (props: ComponentPropsWithoutRef<"ul">) => (
    <ul style={{ ...bodyText, paddingLeft: "22px" }} {...props} />
  ),
  ol: (props: ComponentPropsWithoutRef<"ol">) => (
    <ol style={{ ...bodyText, paddingLeft: "22px" }} {...props} />
  ),
  li: (props: ComponentPropsWithoutRef<"li">) => (
    <li style={{ margin: "0 0 6px" }} {...props} />
  ),
  hr: () => (
    <hr style={{ border: "none", borderTop: `1px solid ${theme.border}`, margin: "28px 0" }} />
  ),
  img: ({ src = "", alt = "" }: ComponentPropsWithoutRef<"img">) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={absoluteUrl(String(src))}
      alt={alt}
      width="100%"
      style={{ width: "100%", borderRadius: "16px", margin: "8px 0 16px" }}
    />
  ),
  Arabic: ({ children }: { children: ReactNode }) => (
    <span dir="rtl" lang="ar" style={arabic}>
      {children}
    </span>
  ),
  Ayah: ({ children, reference }: { children: ReactNode; reference?: string }) => (
    <div
      style={{
        backgroundColor: theme.surfaceAlt,
        border: `1px solid ${theme.border}`,
        borderRadius: "16px",
        padding: "18px 20px",
        margin: "20px 0",
      }}
    >
      <p
        dir="rtl"
        lang="ar"
        style={{
          margin: 0,
          textAlign: "right",
          fontFamily: theme.fontArabic,
          fontSize: "24px",
          lineHeight: 2,
          color: theme.textPrimary,
        }}
      >
        {children}
      </p>
      {reference && (
        <p
          style={{
            margin: "8px 0 0",
            fontFamily: theme.fontDisplay,
            fontSize: "13px",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            color: theme.primary,
          }}
        >
          {reference}
        </p>
      )}
    </div>
  ),
  Screenshot: ({ src, alt }: { src: string; alt: string }) => (
    <div style={{ textAlign: "center", margin: "24px 0" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={absoluteUrl(src)}
        alt={alt}
        width="260"
        style={{
          width: "260px",
          maxWidth: "100%",
          borderRadius: "20px",
          border: `1px solid ${theme.borderStrong}`,
        }}
      />
    </div>
  ),
  AppLinks: ({ android, ios }: { android: string; ios: string }) => (
    <div style={{ textAlign: "center", margin: "24px 0" }}>
      {[
        { href: android, label: "Get it on Android" },
        { href: ios, label: "Get it on iPhone" },
      ].map(({ href, label }) => (
        <div key={label} style={{ margin: "0 0 12px" }}>
          <CtaButton href={href}>{label}</CtaButton>
        </div>
      ))}
    </div>
  ),
  WordOrder: ({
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
  }) => {
    const chip = (
      <span
        style={{
          backgroundColor: theme.primarySoft,
          border: `1px solid ${theme.primary}`,
          borderRadius: "10px",
          color: theme.primary,
          padding: "0 10px",
        }}
      >
        {word}
      </span>
    );
    const rows = [
      { label: "Usual order", start: wordAt !== "start", meaning: usualMeaning },
      { label: "Quran's order", start: wordAt === "start", meaning: quranMeaning, tag },
    ];
    return (
      <div style={{ margin: "20px 0" }}>
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              backgroundColor: theme.surfaceAlt,
              border: `1px solid ${theme.border}`,
              borderRadius: "16px",
              padding: "16px 20px",
              margin: "0 0 12px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontFamily: theme.fontDisplay,
                fontSize: "13px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.12em",
                color: theme.primary,
              }}
            >
              {row.label}
            </p>
            <p
              dir="rtl"
              lang="ar"
              style={{
                margin: "8px 0",
                textAlign: "right",
                fontFamily: theme.fontArabic,
                fontSize: "24px",
                lineHeight: 2,
                color: theme.textPrimary,
              }}
            >
              {row.start ? (
                <>
                  {chip} {rest}
                </>
              ) : (
                <>
                  {rest} {chip}
                </>
              )}
            </p>
            <p style={{ ...bodyText, margin: 0, color: theme.textSecondary }}>
              “{row.meaning}”
              {row.tag && (
                <span style={{ color: theme.accent }}>
                  {"  ·  "}
                  {row.tag}
                </span>
              )}
            </p>
          </div>
        ))}
      </div>
    );
  },
  Callout: ({ children }: { children: ReactNode }) => (
    <div
      style={{
        backgroundColor: theme.primarySoft,
        border: `1px solid ${theme.primary}`,
        borderRadius: "16px",
        padding: "14px 20px",
        margin: "20px 0",
        color: theme.textPrimary,
      }}
    >
      {children}
    </div>
  ),
};

export function postEmailSubject(post: Post) {
  return post.title.trim();
}

type PostEmailSource = Pick<
  Post,
  "slug" | "title" | "description" | "date" | "cover" | "content" | "format"
>;

/** `coverUrl` overrides the cover, e.g. for previewing a draft whose cover isn't deployed yet. */
export async function buildPostEmail(
  post: PostEmailSource,
  { coverUrl, preview }: { coverUrl?: string; preview?: string } = {}
) {
  const { default: Content } = await evaluate(post.content, {
    ...runtime,
    format: post.format,
    remarkPlugins: [remarkGfm],
  });

  return (
    <PostEmail
      title={post.title}
      description={preview ?? post.description}
      date={formatPostDate(post.date)}
      url={absoluteUrl(`/blog/${post.slug}`)}
      coverUrl={coverUrl ?? (post.cover ? absoluteUrl(post.cover) : undefined)}
    >
      <Content components={emailComponents} />
    </PostEmail>
  );
}
