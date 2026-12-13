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
  sm: { mark: 48, text: "text-xl", sub: "text-[10px]" },
  md: { mark: 76, text: "text-3xl", sub: "text-xs" },
  lg: { mark: 112, text: "text-4xl", sub: "text-sm" },
};

/**
 * ComPlace identity: transparent stacked wordmark, or standalone symbol.
 * The historical export name is retained to avoid breaking existing imports.
 */
export function ComonPlaceLogo({
  variant = "primary",
  size = "md",
  subtitle,
  className,
}: ComonPlaceLogoProps) {
  const s = SIZE_MAP[size];
  const isMarkOnly = variant === "mark";
  const isLight = variant === "light";
  const isMonochrome = variant === "monochrome";

  return (
    <span
      className={cn(
        "inline-flex flex-col items-center justify-center gap-1.5 select-none shrink-0",
        className,
      )}
      role="img"
      aria-label="ComPlace"
    >
      <Image
        src={
          isMonochrome
            ? "/brand/complace-mark-mono.svg"
            : "/brand/complace-mark.svg"
        }
        alt=""
        aria-hidden="true"
        width={s.mark}
        height={s.mark}
        priority
        className={cn(
          "h-auto w-auto object-contain",
          isLight && "brightness-0 invert",
        )}
        style={{ width: s.mark, height: s.mark }}
      />
      {!isMarkOnly && (
        <span className="flex flex-col items-center text-center leading-none">
          <span
            className={cn(
              "font-sans font-extrabold tracking-[-0.055em]",
              s.text,
              isLight ? "text-white" : "text-[#092D5C]",
            )}
          >
            ComPlace
          </span>
          {subtitle && (
            <span
              className={cn(
                "mt-1 font-sans font-medium tracking-wide",
                s.sub,
                isLight ? "text-white/80" : "text-muted-foreground",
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
