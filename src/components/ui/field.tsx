import { forwardRef } from "react";
import clsx from "clsx";

const base = "w-full rounded-lg border bg-white px-3 text-sm placeholder:text-ink-400 focus:border-lime-600 focus:ring-1 focus:ring-lime-600 outline-none";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-ink-800">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-ink-400">{hint}</span>}
      {error && <span className="block text-xs text-red-600" role="alert">{error}</span>}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...p }, ref) {
    return <input ref={ref} className={clsx(base, "h-10", invalid ? "border-red-400" : "border-ink-200", className)} {...p} />;
  }
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...p }, ref) {
    return <textarea ref={ref} className={clsx(base, "py-2 min-h-[88px]", invalid ? "border-red-400" : "border-ink-200", className)} {...p} />;
  }
);
