import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bhandara Samiti — free & low-cost meals in Delhi",
    short_name: "Bhandara",
    description:
      "Find free and low-cost bhandaras, langar and community meals across Delhi, with the written address and serving times.",
    start_url: "/bhandaras",
    display: "standalone",
    background_color: "#f3f0e8",
    theme_color: "#284be8",
    lang: "en-IN",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
