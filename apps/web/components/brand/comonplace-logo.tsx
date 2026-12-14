import Image from "next/image";
import { cn } from "@/utils/classnames";

export type ComonPlaceLogoVariant =
  | "primary"
  | "mark"
  | "light"
  | "dark"
  | "compact"
  | "monochrome";

export type ComonPlaceLogoSize = "sm" | "md" | "lg";

export interface ComonPlaceLogoProps {
  variant?: ComonPlaceLogoVariant;
  size?: ComonPlaceLogoSize;
  subtitle?: string;
  className?: string;
}

const SIZE_MAP: Record<
  ComonPlaceLogoSize,
  { mark: number; text: string; sub: string }
> = {
  sm: { mark: 28, text: "text-sm", sub: "text-[10px]" },
  md: { mark: 36, text: "text-base", sub: "text-[11px]" },
  lg: { mark: 44, text: "text-lg", sub: "text-xs" },
};

/**
 * ComPlace identity using the original approved open-book C mark.
 * Primary/light variants use the stacked lockup; compact placements use
 * the standalone mark or the compact horizontal lockup.
 */
export function ComonPlaceLogo({
  variant = "primary",
  size = "md",
  subtitle,
  className,
}: ComonPlaceLogoProps) {
  const s = SIZE_MAP[size];
  const isLight = variant === "light";
  const isMarkOnly = variant === "mark";
  const isCompact = variant === "compact";

  return (
    <span
      className={cn(
        "inline-flex select-none shrink-0",
        isCompact
          ? "flex-row items-center gap-2"
          : "flex-col items-center justify-center gap-1",
        className,
      )}
      role="img"
      aria-label="ComPlace"
    >
      <span
        className={cn(
          "inline-flex items-center justify-center shrink-0",
          isLight && "rounded-md bg-white/95 p-0.5",
        )}
        style={{ width: s.mark, height: s.mark }}
      >
        <Image
          src="/brand/comonplace-mark.png"
          alt=""
          aria-hidden="true"
          width={s.mark}
          height={s.mark}
          className="h-full w-full object-contain"
          priority
        />
      </span>

      {!isMarkOnly && (
        <span className="flex flex-col items-center text-center leading-tight">
          <span
            className={cn(
              "font-serif font-bold tracking-tight",
              s.text,
              isLight ? "text-[#FFF9EC]" : "text-foreground",
            )}
          >
            ComPlace
          </span>
          {!isCompact && subtitle && (
            <span
              className={cn(
                "mt-1 font-sans leading-none",
                s.sub,
                isLight ? "text-[#FFF9EC]/80" : "text-muted-foreground",
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export const ComPlaceLogo = ComonPlaceLogo;
