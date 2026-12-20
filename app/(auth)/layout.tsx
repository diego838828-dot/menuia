import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm mx-auto py-10">{children}</div>
        </div>
      </div>
      <aside className="hidden lg:flex flex-col justify-end bg-ink-900 p-12 text-white">
        <p className="text-3xl font-semibold leading-snug max-w-md text-balance">
          Inteligência que transforma cardápios em vendas.
        </p>
        <p className="mt-4 max-w-md text-ink-200">
          Descreva seus pratos, deixe a IA escrever nomes e descrições, revise e publique com QR Code.
        </p>
      </aside>
    </div>
  );
}
