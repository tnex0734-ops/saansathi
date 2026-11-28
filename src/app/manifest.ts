import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saansathi — Family Air-Action Planner",
    short_name: "Saansathi",
    description:
      "Turn local air-quality context and household routines into practical daily actions.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f2",
    theme_color: "#1f5b50",
    icons: [
      {
        src: "/brand/saansathi-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
