import type { MetadataRoute } from "next";
const SITE = "https://beanly-homecafe.vercel.app";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/my", "/subscription", "/login", "/api"] }], sitemap: `${SITE}/sitemap.xml` };
}
