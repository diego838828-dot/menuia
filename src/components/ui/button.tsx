import { forwardRef } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "dark" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

const variants = {
  primary: "bg-lime-400 text-ink-900 hover:bg-lime-300",
  dark: "bg-ink-900 text-white hover:bg-ink-800",
  outline: "border border-ink-200 bg-white text-ink-900 hover:bg-ink-50",
  ghost: "text-ink-600 hover:bg-ink-50",
  danger: "bg-red-600 text-white hover:bg-red-500",
};
const sizes = { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, ...rest }, ref
) {
  return (
    <button ref={ref} disabled={disabled || loading}
      className={clsx("inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed", variants[variant], sizes[size], className)}
      {...rest}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export function linkButtonClass(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md") {
  return clsx("inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors", variants[variant], sizes[size]);
}
