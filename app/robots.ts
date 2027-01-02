import type { MetadataRoute } from "next"
import { getAppUrl } from "@/server/config/env"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/system", "/student", "/alumni", "/employer", "/counsellor", "/account", "/api"],
    },
    sitemap: `${getAppUrl().replace(/\/$/, "")}/sitemap.xml`,
  }
}
