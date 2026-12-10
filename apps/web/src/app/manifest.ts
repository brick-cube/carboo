import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: "M Fly",
        short_name: "M Fly",
        description: "Find comfortable car and van trips across Canada.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        background_color: "#111111",
        theme_color: "#111111",
        icons: [
            { src: "/logo-2.png", sizes: "any", type: "image/png", purpose: "any" },
        ],
        categories: ["travel", "transportation"],
    };
}
