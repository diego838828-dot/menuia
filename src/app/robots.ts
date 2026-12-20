import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/menu/"], disallow: ["/dashboard", "/admin", "/api", "/auth"] }],
    sitemap: `${publicEnv.appUrl}/sitemap.xml`,
  };
}
