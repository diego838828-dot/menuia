import Link from "next/link";
import QRCode from "qrcode";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card, EmptyState } from "@/components/ui/card";
import { linkButtonClass } from "@/components/ui/button";
import { CopyLink } from "@/components/dashboard/copy-link";

export const metadata = { title: "QR Codes" };

export default async function Page() {
  const s = await requireSession();
  const { data: restaurants } = await createClient().from("restaurants")
    .select("id, name, slug, menus(id, is_published)").eq("owner_id", s.userId).order("created_at");

  const items = await Promise.all((restaurants ?? []).map(async (r) => {
    const url = `${publicEnv.appUrl}/menu/${r.slug}`;
    const menus = (r.menus ?? []) as { id: string; is_published: boolean }[];
    const png = await QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M", color: { dark: "#12170d", light: "#ffffff" } });
    const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#12170d", light: "#ffffff" } });
    return { ...r, url, png, svgHref: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, published: menus.some((m) => m.is_published) };
  }));

  return (
    <>
      <PageHeader title="QR Codes" description="Imprima o QR Code e coloque nas mesas ou no balcão. Ele abre o cardápio publicado do restaurante." />
      {!items.length ? (
        <EmptyState title="Nenhum restaurante cadastrado" text="Cadastre um restaurante para gerar o QR Code do cardápio."
          action={<Link href="/dashboard/restaurantes/novo" className={linkButtonClass()}>Cadastrar restaurante</Link>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map((i) => (
            <Card key={i.id} className="p-5 space-y-4">
              <div>
                <p className="font-semibold">{i.name}</p>
                <p className="break-all text-sm text-ink-600">{i.url}</p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.png} alt={`QR Code do cardápio de ${i.name}`} className="mx-auto w-full max-w-[240px] rounded-lg border border-ink-100" />
              {!i.published && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Nenhum cardápio publicado. Quem escanear verá “Cardápio indisponível” até você publicar.</p>}
              <div className="flex flex-wrap gap-2">
                <a href={i.png} download={`qrcode-${i.slug}.png`} className={linkButtonClass("dark", "sm")}>Baixar PNG</a>
                <a href={i.svgHref} download={`qrcode-${i.slug}.svg`} className={linkButtonClass("outline", "sm")}>Baixar SVG</a>
                <CopyLink url={i.url} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
