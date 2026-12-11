import { Heading, Img, Link, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import { theme } from "../lib/theme";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "../lib/storeLinks";
import Layout, { bodyText, displayHeading, siteUrl } from "./Layout";

function StoreButton({
  href,
  icon,
  eyebrow,
  label,
}: {
  href: string;
  icon: ReactNode;
  eyebrow: string;
  label: string;
}) {
  return (
    <table
      role="presentation"
      cellPadding={0}
      cellSpacing={0}
      style={{ margin: "0 0 12px" }}
    >
      <tbody>
        <tr>
          <td
            {...{ bgcolor: theme.surfaceAlt }}
            style={{
              backgroundColor: theme.surfaceAlt,
              border: `1px solid ${theme.borderStrong}`,
              borderRadius: "16px",
            }}
          >
            <Link
              href={href}
              style={{
                display: "block",
                width: "220px",
                padding: "10px 24px",
                color: theme.textPrimary,
                fontFamily: theme.fontSans,
                textDecoration: "none",
              }}
            >
              <table
                role="presentation"
                cellPadding={0}
                cellSpacing={0}
                style={{ margin: "0 auto" }}
              >
                <tbody>
                  <tr>
                    <td style={{ paddingRight: "10px", verticalAlign: "middle" }}>
                      {icon}
                    </td>
                    <td style={{ verticalAlign: "middle", lineHeight: 1.2 }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: "11px",
                          color: theme.textSecondary,
                        }}
                      >
                        {eyebrow}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "18px",
                          fontWeight: 700,
                          color: theme.textPrimary,
                        }}
                      >
                        {label}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </Link>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export default function WelcomeEmail() {
  return (
    <Layout
      preview="Welcome to Saahibi early access. Download the app."
      showUnsubscribe={false}
    >
      <Text
        style={{
          fontFamily: theme.fontDisplay,
          fontSize: "14px",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.12em",
          color: theme.accent,
          margin: "0 0 12px",
        }}
      >
        You&apos;re in
      </Text>
      <Heading as="h1" style={{ ...displayHeading, fontSize: "36px" }}>
        Welcome to Saahibi
      </Heading>
      <Text style={{ ...bodyText, marginTop: "20px" }}>
        Thank you for signing up for early access. Saahibi teaches Arabic
        grammar and vocabulary through the Quran&apos;s own words, so every
        minute of study brings you closer to understanding what you recite.
      </Text>
      <Text style={bodyText}>
        The app is available now. Download it on your phone and start your
        first lesson:
      </Text>
      <Section style={{ padding: "8px 0 4px" }}>
        <StoreButton
          href={APP_STORE_URL}
          icon={
            <Img
              src={`${siteUrl}/store/apple-icon.png`}
              alt="Apple"
              width="28"
              height="28"
            />
          }
          eyebrow="DOWNLOAD ON THE"
          label="App Store"
        />
        <StoreButton
          href={GOOGLE_PLAY_URL}
          icon={
            <Img
              src={`${siteUrl}/store/google-play-icon.png`}
              alt="Google Play"
              width="28"
              height="28"
            />
          }
          eyebrow="DOWNLOAD ON THE"
          label="Google Play"
        />
      </Section>
      <Text style={{ ...bodyText, marginTop: "16px" }}>
        You&apos;ll also get my occasional newsletter with short reflections on
        Quranic Arabic: roots, patterns, and the beauty of word choice.{" "}
        <Link href={`${siteUrl}/blog`} style={{ color: theme.primary }}>
          Read the blog
        </Link>
        .
      </Text>
      <Text style={{ ...bodyText, marginTop: "24px", marginBottom: 0 }}>
        Just reply to this email if you have questions. I read every reply.
      </Text>
    </Layout>
  );
}
