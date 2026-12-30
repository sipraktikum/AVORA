import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SIAKUS", short_name: "SIAKUS", start_url: "/login",
    display: "standalone", background_color: "#f3f4fb", theme_color: "#4f46e5",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}