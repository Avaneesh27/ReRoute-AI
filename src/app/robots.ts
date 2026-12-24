import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/privacy", "/terms"],
        disallow: [
          "/api/",
          "/dashboard",
          "/shipments",
          "/conversations",
          "/human-takeover",
          "/testing",
          "/settings",
          "/chat/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
