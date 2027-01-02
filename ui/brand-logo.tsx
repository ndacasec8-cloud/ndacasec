import { cn } from "@/ui/cn"

export type LogoStyle = "plain" | "rounded" | "circle"

export const BrandLogo = ({
  src,
  alt,
  logoStyle = "plain",
  className,
  onError,
}: {
  src: string
  alt: string
  logoStyle?: LogoStyle
  className?: string
  onError?: () => void
}) => (
  <img
    src={src}
    alt={alt}
    onError={onError}
    className={cn(
      "h-10 w-auto max-w-[180px] object-contain md:h-12",
      logoStyle === "rounded" ? "rounded-lg" : "",
      logoStyle === "circle" ? "h-10 w-10 rounded-full bg-white object-contain p-1 md:h-12 md:w-12" : "",
      className,
    )}
  />
)
