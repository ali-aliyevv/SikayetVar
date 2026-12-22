import type { MetadataRoute } from "next";
import messages from "../messages/az.json";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ŞikayətVar",
    short_name: "ŞikayətVar",
    description: messages.Meta.description,
    lang: "az",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ff385c",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
