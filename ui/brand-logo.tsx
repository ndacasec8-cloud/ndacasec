import Image from "next/image"
import type { BrandLogoImage } from "@/server/customiser/document"
import { cn } from "@/ui/cn"

export const BrandLogo = ({ logo, className }: { logo: BrandLogoImage; className?: string }) => (
  <span className={cn("inline-flex items-center justify-center rounded-lg bg-white p-1", className)}>
    <Image src={logo.src} alt={logo.alt} width={160} height={56} unoptimized className="h-full w-auto max-w-full object-contain" />
  </span>
)
