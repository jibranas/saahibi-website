import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saahibi",
    short_name: "Saahibi",
    description: "Learn Arabic directly from the Quran.",
    start_url: "/",
    display: "standalone",
    background_color: "#12141F",
    theme_color: "#12141F",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
