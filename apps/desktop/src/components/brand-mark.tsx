import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** The squiggle "m" of the Mumble logo, in the logo's own 128-unit space. */
export const SQUIGGLE_PATH =
  "M14 72 C14 50 20 35 33.5 35 C47 35 45.5 52 47.5 62 C49 69 51 72 55 72 C59 72 61 69 62.5 62 C64.5 52 63 35 76.5 35 C89.5 35 88.5 51 91 62 C92.7 69.5 96 72 102 72";

/**
 * The logo tile: a rounded square with the squiggle inside. `tile` and `mark`
 * are any CSS colours, so the same drawing serves the yellow tile of the app
 * icon and the ink tile the README uses on a yellow field.
 */
export function LogoTile({
  className,
  tile = "var(--sun)",
  mark = "var(--ink)",
}: {
  className?: string;
  tile?: string;
  mark?: string;
}) {
  return (
    <svg
      viewBox="0 0 128 128"
      className={cn("size-8 shrink-0", className)}
      aria-hidden
    >
      <rect width="128" height="128" rx="29" fill={tile} />
      <g transform="translate(16.2 25.8) scale(0.7134)">
        <path
          d={`${SQUIGGLE_PATH} H120`}
          fill="none"
          stroke={mark}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * The brand motif: the squiggle running on into a long straight line (speech
 * becoming a line of text). The line stretches to the element's width while
 * the squiggle keeps its shape. `progress` (0..1) draws only part of the line
 * solid and leaves the rest as a faint track; `draw` animates it once.
 */
export function SquiggleRule({
  className,
  progress = 1,
  draw = false,
}: {
  className?: string;
  progress?: number;
  draw?: boolean;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <div
      className={cn("flex h-6 items-end text-current", className)}
      aria-hidden
    >
      <svg viewBox="6 27 96 53" className="h-full shrink-0 overflow-visible">
        <path
          d={SQUIGGLE_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={draw ? 1 : undefined}
          className={draw ? "animate-ob-draw" : undefined}
          style={
            draw
              ? ({
                  strokeDasharray: 1,
                  "--ob-draw-length": 1,
                } as CSSProperties)
              : undefined
          }
        />
      </svg>
      {/* The stroke is 16 of the 53 units tall and sits on the baseline. */}
      <div className="relative h-[30.2%] flex-1">
        <div className="absolute inset-0 rounded-r-full bg-current opacity-20" />
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-r-full bg-current transition-[width] duration-500 ease-out",
            draw && "origin-left animate-ob-rule",
          )}
          style={{ width: `${clamped * 100}%` }}
        />
      </div>
    </div>
  );
}
