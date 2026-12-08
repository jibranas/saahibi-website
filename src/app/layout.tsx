import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, DM_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  weight: ["600", "800"],
});

const quranFont = localFont({
  src: "./fonts/UthmanicHafs_V22.ttf",
  variable: "--font-quran",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Saahibi — Learn Arabic directly from the Quran",
  description:
    "Saahibi teaches Arabic grammar and vocabulary through the Quran's own words, not through words that never appear in it.",
};

export const viewport: Viewport = {
  themeColor: "#12141F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} ${barlowCondensed.variable} ${quranFont.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
