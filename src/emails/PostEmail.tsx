import { Heading, Img, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import { theme } from "../lib/theme";
import Layout, { bodyText, CtaButton, displayHeading } from "./Layout";

export type PostEmailProps = {
  title: string;
  description?: string;
  date: string;
  url: string;
  coverUrl?: string;
  children?: ReactNode;
};

export default function PostEmail({
  title,
  description,
  date,
  url,
  coverUrl,
  children,
}: PostEmailProps) {
  return (
    <Layout preview={description || title}>
      <Text
        style={{
          fontFamily: theme.fontSans,
          fontSize: "13px",
          color: theme.textMuted,
          margin: "0 0 10px",
        }}
      >
        {date}
      </Text>
      <Heading as="h1" style={{ ...displayHeading, fontSize: "34px" }}>
        {title}
      </Heading>
      {coverUrl && (
        <Img
          src={coverUrl}
          alt=""
          width="100%"
          style={{
            width: "100%",
            borderRadius: "16px",
            border: `1px solid ${theme.border}`,
            margin: "24px 0 8px",
          }}
        />
      )}
      <Section style={{ paddingTop: "16px" }}>
        {children ?? (description && <Text style={bodyText}>{description}</Text>)}
      </Section>
      <Section style={{ padding: "12px 0 0" }}>
        <CtaButton href={url}>Read on the site</CtaButton>
      </Section>
    </Layout>
  );
}

PostEmail.PreviewProps = {
  title: "Your final inheritance",
  description:
    "Two reflections from Surat Maryam: the Name Ibrahim chose when warning his father, and the two kinds of inheritance.",
  date: "August 9, 2026",
  url: "https://saahibi.com/blog/your-final-inheritance",
  coverUrl: "https://saahibi.com/blog/your-final-inheritance/image-0.png",
} satisfies PostEmailProps;
