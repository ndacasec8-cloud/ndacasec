import type { BrandLogoImage } from "@/server/customiser/document"
import { cn } from "@/ui/cn"

export type LogoStyle = "plain" | "rounded" | "circle"

export const BrandLogo = ({
  logo,
  logoStyle = "plain",
  size = "md",
  className,
  onError,
}: {
  logo: BrandLogoImage
  logoStyle?: LogoStyle
  size?: "sm" | "md"
  className?: string
  onError?: () => void
}) => {
  const circle = logoStyle === "circle"
  const rounded = logoStyle === "rounded"
  return (
    <span
      data-logo-style={logoStyle}
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        size === "sm" ? "h-10 max-h-10" : "h-10 max-h-10 md:h-12 md:max-h-12",
        circle
          ? size === "sm"
            ? "w-10 max-w-10 overflow-hidden rounded-full bg-[var(--color-card)] p-1.5"
            : "w-10 max-w-10 overflow-hidden rounded-full bg-[var(--color-card)] p-1.5 md:h-12 md:w-12 md:max-w-12 md:p-2"
          : "max-w-[180px] overflow-visible",
        rounded ? "rounded-lg bg-[var(--color-card)] px-1.5 py-0.5" : "",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt={logo.alt}
        onError={onError}
        className="h-auto max-h-full w-auto max-w-full object-contain"
      />
    </span>
  )
}
