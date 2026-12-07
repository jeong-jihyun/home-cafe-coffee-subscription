import type { MetadataRoute } from "next";
import { getBeans } from "@/lib/beans";
import { GUIDES } from "@/data/guides";
const SITE = "https://beanly-homecafe.vercel.app";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const beans = await getBeans().catch(() => []);
  return [
    ...["", "/beans", "/taste", "/origins", "/guide", "/privacy"].map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly" as const })),
    ...GUIDES.map((g) => ({ url: `${SITE}/guide/${g.slug}` })),
    ...beans.map((b) => ({ url: `${SITE}/beans/${b.id}` })),
  ];
}
