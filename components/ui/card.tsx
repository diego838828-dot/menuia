import clsx from "clsx";

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("rounded-xl border border-ink-100 bg-white", className)} {...p} />;
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-200 p-10 text-center">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-ink-600 max-w-md mx-auto">{text}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
