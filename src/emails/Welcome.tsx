import { Heading, Section, Text } from "@react-email/components";
import { theme } from "../lib/theme";
import Layout, { bodyText, CtaButton, displayHeading, siteUrl } from "./Layout";

export default function WelcomeEmail() {
  return (
    <Layout
      preview="You're on the Saahibi waitlist. Here's what to expect."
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
        Thank you for joining the waitlist. Saahibi teaches Arabic grammar and
        vocabulary through the Quran&apos;s own words, so every minute of study
        brings you closer to understanding what you recite.
      </Text>
      <Text style={bodyText}>
        We&apos;ll email you as soon as the app is ready. In the meantime,
        you&apos;ll get our occasional newsletter with short reflections on
        Quranic Arabic: roots, patterns, and the beauty of word choice.
      </Text>
      <Section style={{ padding: "8px 0 4px" }}>
        <CtaButton href={`${siteUrl}/blog`}>Read the blog</CtaButton>
      </Section>
      <Text style={{ ...bodyText, marginTop: "24px", marginBottom: 0 }}>
        Just reply to this email if you have questions. We read every reply.
      </Text>
    </Layout>
  );
}
