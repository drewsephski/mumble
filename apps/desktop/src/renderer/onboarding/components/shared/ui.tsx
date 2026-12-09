import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Onboarding UI primitives, Tailwind-composed (shadcn-style). Everything is
 * drawn from the brand tokens in globals.css: flat fills, warm 1px borders,
 * pill buttons. Yellow fills always carry ink text.
 */

export const obButtonVariants = cva(
  "inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-[22px] py-3 text-sm font-semibold transition-[background-color,border-color,color,transform,filter] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring enabled:active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** The one primary action of a step, on the paper stage. */
        primary:
          "bg-primary text-primary-foreground enabled:hover:brightness-[0.94]",
        /** The primary action when it sits on the bold field itself. */
        field:
          "bg-ob-field-foreground text-ob-field focus-visible:outline-ob-field-foreground enabled:hover:opacity-90",
        soft: "border border-border bg-card text-foreground enabled:hover:border-foreground/25 enabled:hover:bg-accent",
        ghost:
          "px-3 text-muted-foreground enabled:hover:bg-accent enabled:hover:text-foreground",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export function ObButton({
  className,
  variant,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof obButtonVariants>) {
  return (
    <button
      type={type}
      className={cn(obButtonVariants({ variant }), className)}
      {...props}
    />
  );
}

/** Small outlined pill for secondary actions (skip, retry, grant). */
export function SkipPill({
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        "cursor-pointer whitespace-nowrap rounded-full border border-foreground/25 px-4 py-[9px] text-[13px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground/50 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A big either/or choice (where Mumble runs, whether to share usage data).
 * Behaves as a radio: the selected card gets an ink outline, a yellow wash
 * and a filled check mark, so selection never rests on colour alone.
 */
export function ChoiceCard({
  selected,
  disabled = false,
  className,
  children,
  ...props
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "role"> & {
  selected: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      className={cn(
        "relative flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        disabled
          ? "cursor-not-allowed border-border bg-card opacity-55"
          : selected
            ? "cursor-pointer border-foreground bg-primary/20 dark:border-primary dark:bg-primary/10"
            : "cursor-pointer border-border bg-card hover:border-foreground/30",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-150",
          selected
            ? "border-foreground bg-foreground text-background dark:border-primary dark:bg-primary dark:text-primary-foreground"
            : "border-input bg-transparent text-transparent",
        )}
        aria-hidden
      >
        <Check size={13} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  );
}

/** Icon tile used on permission rows and summary rows. */
export function Tile({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-muted text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Card row: icon tile + bold title + muted description + a trailing status
 * (permission rows, completion summary rows). Spacing/tile size vary per
 * screen, so they come in via classNames. */
export function InfoRow({
  className,
  tileClassName,
  icon,
  title,
  description,
  trailing,
}: {
  className?: string;
  tileClassName?: string;
  icon: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  trailing: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center rounded-2xl border border-border bg-card",
        className,
      )}
    >
      <Tile className={tileClassName}>{icon}</Tile>
      <div className="min-w-0 flex-1">
        <b className="block text-sm font-semibold">{title}</b>
        {description && (
          <span className="text-[13px] leading-snug text-muted-foreground">
            {description}
          </span>
        )}
      </div>
      {trailing}
    </div>
  );
}

/** "Done" mark at the end of a row: the same ink check disc as the progress list. */
export function DoneMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-background",
        className,
      )}
      aria-hidden
    >
      <Check size={14} strokeWidth={3} />
    </span>
  );
}
