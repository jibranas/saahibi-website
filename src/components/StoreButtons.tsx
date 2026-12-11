import Image from "next/image";
import type { ReactNode } from "react";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@/lib/storeLinks";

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
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#e5e5e5] bg-white px-8 py-3 font-bold text-[#333] transition-colors hover:bg-[#f7f7f7]"
    >
      {icon}
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs font-normal">{eyebrow}</span>
        <span className="text-lg font-bold">{label}</span>
      </span>
    </a>
  );
}

export default function StoreButtons({ className = "" }: { className?: string }) {
  return (
    <div className={`flex w-full max-w-[280px] flex-col gap-4 ${className}`}>
      <StoreButton
        href={GOOGLE_PLAY_URL}
        icon={
          <Image
            src="/store/google-play-icon.png"
            alt=""
            width={32}
            height={32}
            className="h-8 w-auto"
          />
        }
        eyebrow="DOWNLOAD ON THE"
        label="Google Play"
      />
      <StoreButton
        href={APP_STORE_URL}
        icon={
          <svg
            aria-hidden
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-8 w-auto"
          >
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
          </svg>
        }
        eyebrow="DOWNLOAD ON THE"
        label="App Store"
      />
    </div>
  );
}
