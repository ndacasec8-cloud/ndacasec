import type { BrandLogoImage } from "@/server/customiser/document"
import { cn } from "@/ui/cn"

export type LogoStyle = "plain" | "rounded" | "circle"

export const BrandLogo = ({
  logo,
  logoStyle = "plain",
  className,
  onError,
}: {
  logo: BrandLogoImage
  logoStyle?: LogoStyle
  className?: string
  onError?: () => void
}) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={logo.src}
    alt={logo.alt}
    onError={onError}
    className={cn(
      "h-10 w-auto max-w-[180px] object-contain md:h-12",
      logoStyle === "rounded" ? "rounded-lg" : "",
      logoStyle === "circle" ? "h-10 w-10 rounded-full bg-white object-contain p-1 md:h-12 md:w-12" : "",
      className,
    )}
  />
)
