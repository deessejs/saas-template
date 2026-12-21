import type { NextConfig } from "next"
import { withContentCollections } from "@content-collections/next"
import { vercelPreviewAppUrl } from "@workspace/env/schema"

const previewAppUrl = vercelPreviewAppUrl(process.env)

const nextConfig: NextConfig = {
  ...(process.env.NEXT_PUBLIC_APP_URL !== undefined || !previewAppUrl
    ? {}
    : { env: { NEXT_PUBLIC_APP_URL: previewAppUrl } }),
  transpilePackages: ["@workspace/ui"],
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  serverExternalPackages: ["shiki"],
  images: {
    // Covers are external URLs (Unsplash, Cloudinary, etc.) — restrict to
    // domains you actually use. See https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
}

export default withContentCollections(nextConfig)
