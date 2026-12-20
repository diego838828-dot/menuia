"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

type Kind = "success" | "error";
type Toast = { id: number; kind: Kind; message: string };
const Ctx = createContext<{ notify: (kind: Kind, message: string) => void }>({ notify: () => {} });

export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = (id: number) => setItems((l) => l.filter((t) => t.id !== id));
  const notify = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, kind, message }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 5000);
  }, []);

  return (
    <Ctx.Provider value={{ notify }}>
      {children}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:w-96" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`animate-toast-in flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg bg-white ${t.kind === "success" ? "border-lime-500" : "border-red-400"}`}>
            {t.kind === "success" ? <CheckCircle2 className="h-5 w-5 text-lime-600 shrink-0" /> : <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />}
            <p className="flex-1">{t.message}</p>
            <button onClick={() => dismiss(t.id)} aria-label="Fechar" className="text-ink-400 hover:text-ink-900"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
