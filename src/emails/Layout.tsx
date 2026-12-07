import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";
import { theme } from "../lib/theme";

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://saahibi.com"
).replace(/\/$/, "");

export function CtaButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: theme.primary,
        color: theme.onPrimary,
        borderRadius: "999px",
        padding: "14px 28px",
        fontFamily: theme.fontSans,
        fontSize: "15px",
        fontWeight: 600,
        textDecoration: "none",
      }}
    >
      {children}
    </Button>
  );
}

export const displayHeading: CSSProperties = {
  fontFamily: theme.fontDisplay,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.02em",
  lineHeight: 1.1,
  color: theme.textPrimary,
  margin: 0,
};

export const bodyText: CSSProperties = {
  fontFamily: theme.fontSans,
  fontSize: "16px",
  lineHeight: 1.7,
  color: theme.textSecondary,
  margin: "0 0 16px",
};

export default function Layout({
  preview,
  children,
  showUnsubscribe = true,
}: {
  preview: string;
  children: ReactNode;
  showUnsubscribe?: boolean;
}) {
  const postalAddress = process.env.NEWSLETTER_POSTAL_ADDRESS;

  return (
    <Html lang="en" dir="ltr">
      <Head>
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: theme.background,
          margin: 0,
          padding: "32px 0",
          fontFamily: theme.fontSans,
        }}
      >
        <Container style={{ maxWidth: "600px", padding: "0 20px" }}>
          <Section style={{ paddingBottom: "24px" }}>
            <Link href={siteUrl} style={{ textDecoration: "none" }}>
              <span
                style={{
                  display: "inline-block",
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: theme.accent,
                  marginRight: "10px",
                  verticalAlign: "middle",
                }}
              />
              <span
                style={{
                  ...displayHeading,
                  fontSize: "30px",
                  color: theme.primary,
                  verticalAlign: "middle",
                }}
              >
                Saahibi
              </span>
            </Link>
          </Section>

          <Section
            style={{
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              borderRadius: "24px",
              padding: "32px 28px",
            }}
          >
            {children}
          </Section>

          <Section style={{ padding: "24px 8px 0", textAlign: "center" }}>
            <Text
              style={{
                fontSize: "13px",
                lineHeight: 1.6,
                color: theme.textMuted,
                margin: "0 0 8px",
              }}
            >
              Saahibi — learn Arabic directly from the Quran.
            </Text>
            <Text
              style={{
                fontSize: "13px",
                lineHeight: 1.6,
                color: theme.textMuted,
                margin: 0,
              }}
            >
              <Link href={`${siteUrl}/blog`} style={{ color: theme.textSecondary }}>
                Read the blog
              </Link>
              {showUnsubscribe && (
                <>
                  {"  ·  "}
                  <Link
                    href="{{{RESEND_UNSUBSCRIBE_URL}}}"
                    style={{ color: theme.textSecondary }}
                  >
                    Unsubscribe
                  </Link>
                </>
              )}
            </Text>
            {postalAddress && (
              <Text
                style={{
                  fontSize: "12px",
                  color: theme.textMuted,
                  margin: "12px 0 0",
                }}
              >
                {postalAddress}
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
