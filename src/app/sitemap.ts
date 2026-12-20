import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: publicEnv.appUrl, changeFrequency: "monthly", priority: 1 }, { url: `${publicEnv.appUrl}/cadastro` }, { url: `${publicEnv.appUrl}/login` }];
}
