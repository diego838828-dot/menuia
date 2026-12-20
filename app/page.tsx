import { createPublicClient } from "@/lib/supabase/public";
import { Header } from "@/components/landing/header";
import { Footer } from "@/components/landing/footer";
import { AiDemo, Benefits, Faq, FinalCta, Hero, HowItWorks, Pricing, type LandingPlan } from "@/components/landing/sections";

export const revalidate = 300; // preços vêm do banco e são atualizados a cada 5 minutos

async function loadPlans(): Promise<LandingPlan[]> {
  try {
    const { data } = await createPublicClient().from("plans").select("tier, name, price_cents, features").order("price_cents");
    return (data ?? []).map((p) => ({ tier: p.tier, name: p.name, priceCents: p.price_cents, features: Array.isArray(p.features) ? (p.features as string[]) : [] }));
  } catch {
    return [];
  }
}

export default async function Home() {
  const plans = await loadPlans();
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Ir para o conteúdo</a>
      <Header />
      <main id="conteudo">
        <Hero /><HowItWorks /><AiDemo /><Benefits /><Pricing plans={plans} /><Faq /><FinalCta />
      </main>
      <Footer />
    </>
  );
}
