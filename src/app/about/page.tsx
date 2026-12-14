import type { Metadata } from "next";
import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "About Jibran Asif Shareef — Saahibi",
  description:
    "Jibran Asif Shareef studied Arabic at Markaz Ibn al-Qayyim under the supervision of Dr. Khalid al-Dhafeeri, and is building Saahibi to help Muslims understand the Quran's Arabic directly.",
};

const PROGRAM_URL =
  "https://markzibnqayyim.com/local/staticpage/view.php?page=enTamheedi_Detail";

const CERTIFICATE_IMAGES = [
  {
    src: "/about/certificate-header.png",
    width: 818,
    height: 330,
    alt: "Course completion certificate from Markaz Ibn al-Qayyim awarded to Jibran Asif Shareef",
  },
  {
    src: "/about/certificate-seal.png",
    width: 491,
    height: 163,
    alt: "Seal of Markaz Ibn al-Qayyim and signature of the center's supervisor, Dr. Khalid bin Dahwi al-Dhafeeri",
  },
];

const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/jibranasifshareef" },
  { label: "Portfolio", href: "https://jibran-portfolio-kappa.vercel.app/" },
  { label: "YouTube", href: "https://www.youtube.com/@jibranasifshareef" },
];

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-text-primary md:text-4xl">
      {children}
    </h2>
  );
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,178,36,0.08)_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(214,58,249,0.08)_0%,_transparent_45%)]"
      />
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:px-10 md:pt-36">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Image
            src="/about/jibran.jpg"
            alt="Jibran Asif Shareef"
            width={200}
            height={200}
            priority
            className="h-24 w-24 shrink-0 rounded-full border-2 border-primary object-cover md:h-28 md:w-28"
          />
          <div>
            <p className="font-display text-base font-semibold uppercase tracking-[0.12em] text-accent">
              About the founder
            </p>
            <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-6xl">
              Jibran Asif Shareef
            </h1>
          </div>
        </header>

        <section className="mt-12 rounded-3xl border border-primary bg-surface p-6 shadow-[0_0_80px_-30px_var(--primary-glow)] md:p-8">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-primary">
            Arabic credential
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-tight tracking-wide text-text-primary md:text-4xl">
            Studied Arabic at Markaz Ibn al&#8209;Qayyim
          </h2>
          <p lang="ar" dir="rtl" className="mt-2 text-3xl text-primary">
            مركز ابن القيم
          </p>

          <p className="mt-5 text-lg leading-relaxed text-text-secondary">
            Under the supervision of{" "}
            <strong className="text-text-primary">Dr. Khalid bin Dahwi al-Dhafeeri</strong> (
            <span lang="ar" dir="rtl" className="text-[1.15em]">
              د. خالد بن ضحوي الظفيري
            </span>
            ).
          </p>

          <div className="mt-8 space-y-3">
            {CERTIFICATE_IMAGES.map((image) => (
              <a
                key={image.src}
                href={image.src}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-2xl border border-border-strong bg-white transition-opacity hover:opacity-90"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  className="h-auto w-full"
                />
              </a>
            ))}
          </div>

          <a
            href={PROGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-block text-sm text-primary underline decoration-primary-soft underline-offset-4 hover:decoration-primary"
          >
            About the Tamheedi Program
          </a>
        </section>

        <section className="mt-16">
          <SectionHeading>Why I&apos;m building Saahibi</SectionHeading>
          <div className="mt-5 space-y-4 text-lg leading-relaxed text-text-secondary">
            <p>
              Studying Arabic showed me how much meaning lives in the
              Quran&apos;s own words: in a root, a pattern, or where a single word is placed in
              an ayah. That depth is what I write about on this blog.
            </p>
            <p>
              Most Arabic courses teach the language of the marketplace: airports, hotels, and
              small talk. I wanted a tool that teaches only the grammar and vocabulary that
              actually appear in the Quran, so every minute of study goes toward understanding
              it. That&apos;s Saahibi.
            </p>
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading>Where the lessons come from</SectionHeading>
          <div className="mt-5 space-y-4 text-lg leading-relaxed text-text-secondary">
            <p>The grammar and vocabulary in Saahibi draw on three sources I keep returning to:</p>
            <ul className="list-disc space-y-3 pl-5 marker:text-primary">
              <li>
                <strong className="text-text-primary">Noor al-Bayan</strong> (
                <span lang="ar" dir="rtl" className="text-[1.15em]">
                  نور البيان
                </span>
                ), the extended series that includes grammar, by{" "}
                <strong className="text-text-primary">Dr. Khalid bin Dahwi al-Dhafeeri</strong>,
                founder of Markaz Ibn al-Qayyim.
              </li>
              <li>
                <strong className="text-text-primary">Lisan ul Quran</strong> (
                <span lang="ar" dir="rtl" className="text-[1.15em]">
                  لسان القرآن
                </span>
                ), by Amir Sohail.
              </li>
              <li>
                The books from <strong className="text-text-primary">Arabic 101</strong>, the
                YouTube channel.
              </li>
            </ul>
            <p>
              I don&apos;t follow one strict definition for every term. Some books give very
              complex definitions, written for serious students of Islamic knowledge. Saahibi is
              for regular people, so I focus on how the rules are applied: how you see them in an
              ayah, and what they change in the meaning. Insha&apos;Allah, that still conforms to
              the concepts the scholars teach.
            </p>
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading>My day job</SectionHeading>
          <p className="mt-5 text-lg leading-relaxed text-text-secondary">
            I&apos;m a <strong className="text-text-primary">Product Manager at KPI Solutions</strong>,
            working on warehouse automation software.
          </p>
        </section>

        <section className="mt-16">
          <SectionHeading>Other things I&apos;ve built</SectionHeading>
          <a
            href="https://hhcourses.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary sm:flex-row sm:items-center"
          >
            <Image
              src="/about/hhcourses-logo.png"
              alt="HH Courses logo"
              width={256}
              height={256}
              className="h-20 w-20 shrink-0"
            />
            <div>
              <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-primary">
                HH Courses
              </h3>
              <p className="mt-2 leading-relaxed text-text-secondary">
                For regular people to gain Islamic knowledge in an easy, engaging, fun way.
              </p>
            </div>
          </a>
        </section>

        <section className="mt-16">
          <SectionHeading>Find me</SectionHeading>
          <div className="mt-6 flex flex-wrap gap-3">
            {LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border-strong px-5 py-2.5 text-sm font-medium text-text-primary transition-colors hover:border-primary hover:text-primary"
              >
                {link.label}
              </a>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
