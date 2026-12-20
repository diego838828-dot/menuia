import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="max-w-sm space-y-3">
        <h1 className="text-xl font-bold">Cardápio indisponível</h1>
        <p className="text-sm text-ink-600">Este cardápio não existe ou não está publicado no momento.</p>
        <Link href="/" className="text-sm font-semibold text-lime-700 hover:underline">Conhecer o MenuIA</Link>
      </div>
    </main>
  );
}
