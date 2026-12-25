import logoImg from "@/app/logo.png";
import { cn } from "@/lib/utils";

/*
 * app/logo.png is a 2000x2000 pure white-on-black lockup (no alpha channel).
 * Cropping to the exact artwork bounds + 2px padding removes the empty black
 * margins, and luminance masking turns black transparent while tinting the
 * logo with `currentColor` so it adapts cleanly to both light and dark themes.
 */
const IMAGE_SIZE = 2000;
const CROP = { x: 217, y: 751, w: 1543, h: 498 } as const;

type LogoProps = {
  className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <span
      className={cn(
        "relative inline-block h-9 shrink-0 overflow-hidden align-middle text-foreground transition-opacity duration-300 group-hover:opacity-80",
        className
      )}
      style={{ aspectRatio: `${CROP.w} / ${CROP.h}` }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bg-current"
        style={{
          width: `${(IMAGE_SIZE / CROP.w) * 100}%`,
          height: `${(IMAGE_SIZE / CROP.h) * 100}%`,
          left: `${(-CROP.x / CROP.w) * 100}%`,
          top: `${(-CROP.y / CROP.h) * 100}%`,
          maskImage: `url(${logoImg.src})`,
          maskMode: "luminance",
          maskRepeat: "no-repeat",
          maskSize: "100% 100%",
        }}
      />
      <span className="sr-only">Knowvy Technologies</span>
    </span>
  );
}
