import Link from "next/link";
import { ArrowRight, Check, MessageCircle, PauseCircle, QrCode, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { linkButtonClass } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";

const wrap = "mx-auto max-w-6xl px-5";
const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-sm font-semibold uppercase tracking-wide text-lime-700">{children}</p>;
const Sample = () => <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-600">Exemplo ilustrativo</span>;

export function Hero() {
  return (
    <section className="bg-gradient-to-b from-lime-50 to-white">
      <div className={`${wrap} grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_0.9fr]`}>
        <div>
          <p className="inline-block rounded-full bg-lime-200 px-3 py-1 text-sm font-semibold text-lime-900">Inteligência que transforma cardápios em vendas</p>
          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-balance sm:text-5xl lg:text-6xl">Seu cardápio digital, escrito pela IA e pronto para vender.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-600">Informe seus pratos e ingredientes. A IA cria nomes, descrições e categorias. Você revisa, publica com QR Code e recebe pedidos pelo WhatsApp.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/cadastro" className={linkButtonClass("primary", "lg")}>Começar gratuitamente <ArrowRight className="h-5 w-5" /></Link>
            <a href="#como-funciona" className={linkButtonClass("outline", "lg")}>Ver como funciona</a>
          </div>
          <p className="mt-4 text-sm text-ink-600">Plano gratuito, sem cartão de crédito.</p>
        </div>
        <PhoneDemo />
      </div>
    </section>
  );
}

function PhoneDemo() {
  const items = [
    { name: "Risoto de cogumelos", desc: "Arroz arbóreo cremoso, mix de cogumelos frescos e parmesão.", price: "R$ 58,00" },
    { name: "Carpaccio da casa", desc: "Finas fatias de carne, alcaparras, rúcula e lascas de queijo.", price: "R$ 42,00" },
    { name: "Tiramisù", desc: "Sobremesa italiana com café e mascarpone.", price: "R$ 24,00" },
  ];
  return (
    <div className="mx-auto w-full max-w-[300px]" role="img" aria-label="Exemplo ilustrativo de cardápio digital no celular, com valores fictícios">
      <div className="rounded-[2.5rem] border-[10px] border-ink-900 bg-white shadow-2xl">
        <div className="h-24 rounded-t-[1.8rem] bg-lime-400" />
        <div className="px-4 pb-4">
          <div className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl border-4 border-white bg-ink-900 text-lg font-bold text-lime-400">T</div>
          <p className="mt-2 font-bold">Trattoria Exemplo</p>
          <div className="mt-3 flex gap-1.5 text-xs font-medium"><span className="rounded-full bg-lime-400 px-2.5 py-1">Entradas</span><span className="rounded-full bg-ink-50 px-2.5 py-1">Massas</span><span className="rounded-full bg-ink-50 px-2.5 py-1">Sobremesas</span></div>
          <ul className="mt-3 divide-y divide-ink-100">
            {items.map((i) => <li key={i.name} className="py-2.5"><p className="text-sm font-semibold">{i.name}</p><p className="text-xs text-ink-600">{i.desc}</p><p className="mt-0.5 text-xs font-bold">{i.price}</p></li>)}
          </ul>
          <div aria-hidden="true" className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-lime-400 py-2.5 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Pedir pelo WhatsApp</div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-ink-400">Exemplo ilustrativo com valores fictícios</p>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    ["1", "Descreva seus pratos", "Nome, ingredientes e, se quiser, o preço. Informe também o tipo de culinária e o estilo desejado."],
    ["2", "A IA escreve, você decide", "Receba nomes atrativos, descrições e categorias. Edite tudo antes de salvar."],
    ["3", "Publique e compartilhe", "Seu cardápio ganha um endereço próprio e um QR Code para imprimir e colocar nas mesas."],
  ];
  return (
    <section id="como-funciona" className="scroll-mt-20 py-20">
      <div className={wrap}>
        <Eyebrow>Como funciona</Eyebrow>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold text-balance sm:text-4xl">Do rascunho ao cardápio no ar em três passos</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <li key={n} className="rounded-2xl border border-ink-100 p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-lime-400 font-bold">{n}</span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3><p className="mt-1.5 text-ink-600">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function AiDemo() {
  return (
    <section className="bg-ink-900 py-20 text-white">
      <div className={wrap}>
        <div className="flex flex-wrap items-center gap-3"><Eyebrow><span className="text-lime-400">Gerador de IA</span></Eyebrow><Sample /></div>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold text-balance sm:text-4xl">De uma lista simples a um texto que dá vontade de pedir</h2>
        <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-2xl border border-ink-600 bg-ink-800 p-6">
            <p className="text-sm font-medium text-ink-200">Você informa</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-ink-400">Prato</dt><dd>risoto cogumelo</dd></div>
              <div><dt className="text-ink-400">Ingredientes</dt><dd>arroz arbóreo, cogumelos, parmesão, manteiga</dd></div>
              <div><dt className="text-ink-400">Estilo</dt><dd>Sofisticado e acolhedor</dd></div>
              <div><dt className="text-ink-400">Preço</dt><dd>não informado</dd></div>
            </dl>
          </div>
          <div className="grid place-items-center text-lime-400" aria-hidden="true"><Sparkles className="h-8 w-8 rotate-90 lg:rotate-0" /></div>
          <div className="rounded-2xl border border-lime-400/60 bg-ink-800 p-6">
            <p className="text-sm font-medium text-lime-400">A IA devolve</p>
            <p className="mt-4 text-xl font-semibold">Risoto Cremoso de Cogumelos</p>
            <p className="mt-2 text-ink-200">Arroz arbóreo cozido lentamente, finalizado com manteiga, cogumelos selecionados e parmesão. Cremoso do primeiro ao último garfo.</p>
            <p className="mt-4 text-sm"><span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-900">Preço sugerido pela IA</span> <span className="text-ink-200">Você confirma ou ajusta antes de publicar.</span></p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Benefits() {
  const items = [
    [Sparkles, "Textos que vendem", "Nomes e descrições profissionais, escritos com base nos ingredientes que você informou."],
    [SlidersHorizontal, "Você no controle", "Tudo é editável. Preços sugeridos pela IA ficam identificados e precisam da sua confirmação para publicar."],
    [QrCode, "QR Code pronto", "Baixe em PNG ou SVG e imprima para mesas, balcão e embalagens."],
    [MessageCircle, "Pedidos pelo WhatsApp", "O cliente toca no botão e abre a conversa com o seu número, já com uma mensagem inicial."],
    [PauseCircle, "Sempre atualizado", "Pause pratos esgotados, ajuste preços e reordene categorias. A mudança aparece na hora."],
    [ShieldCheck, "Dados isolados", "Cada restaurante só acessa os próprios dados, e o plano pago só é liberado após a confirmação do pagamento no servidor."],
  ] as const;
  return (
    <section id="recursos" className="scroll-mt-20 py-20">
      <div className={wrap}>
        <Eyebrow>Benefícios para restaurantes</Eyebrow>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold text-balance sm:text-4xl">Menos tempo escrevendo cardápio, mais tempo atendendo</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([Icon, t, d]) => (
            <div key={t} className="rounded-2xl border border-ink-100 p-6">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-lime-100 text-lime-800"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1.5 text-sm text-ink-600">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export type LandingPlan = { tier: string; name: string; priceCents: number; features: string[] };

export function Pricing({ plans }: { plans: LandingPlan[] }) {
  return (
    <section id="planos" className="scroll-mt-20 bg-ink-50 py-20">
      <div className={wrap}>
        <Eyebrow>Planos e preços</Eyebrow>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold text-balance sm:text-4xl">Comece grátis e evolua quando precisar</h2>
        {!plans.length ? (
          <p className="mt-8 text-ink-600">Crie sua conta gratuita para ver os planos e valores atuais.</p>
        ) : (
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {plans.map((p) => {
              const hl = p.tier === "pro";
              return (
                <div key={p.tier} className={`flex flex-col rounded-2xl bg-white p-7 ${hl ? "border-2 border-lime-500 shadow-lg" : "border border-ink-100"}`}>
                  <div className="flex items-center justify-between"><h3 className="text-xl font-bold">{p.name}</h3>{hl && <span className="rounded-full bg-lime-400 px-2.5 py-0.5 text-xs font-semibold">Mais escolhido</span>}</div>
                  <p className="mt-4"><span className="text-4xl font-bold">{p.priceCents === 0 ? "Grátis" : formatBRL(p.priceCents)}</span>{p.priceCents > 0 && <span className="text-ink-600"> /mês</span>}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-600" />{f}</li>)}</ul>
                  <Link href="/cadastro" className={`${linkButtonClass(hl ? "primary" : "dark", "lg")} mt-7`}>{p.priceCents === 0 ? "Começar gratuitamente" : `Criar conta e assinar o ${p.name}`}</Link>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-6 text-sm text-ink-600">Assinaturas mensais pagas pelo Mercado Pago. Você cria a conta gratuitamente e faz o upgrade dentro do painel, e pode cancelar quando quiser.</p>
      </div>
    </section>
  );
}

const faq = [
  ["Preciso pagar para começar?", "Não. Você cria a conta e monta o primeiro cardápio no plano Gratuito, sem cartão de crédito. Os limites atuais de cada plano estão na seção de planos."],
  ["A IA define os preços do meu cardápio?", "Não. Os preços que você informar são mantidos exatamente como estão. Se deixar em branco, a IA pode sugerir um valor, sempre identificado como sugestão, e o cardápio só é publicado depois que você confirmar cada um."],
  ["Posso editar o que a IA escreveu?", "Sim. O resultado abre em uma tela de revisão, onde você edita nomes, descrições, categorias e preços antes de salvar. Depois de salvo, continua totalmente editável."],
  ["Como meus clientes acessam o cardápio?", "Cada restaurante tem um endereço próprio no formato /menu/nome-do-restaurante e um QR Code para baixar e imprimir. O cardápio é adaptado para celular."],
  ["Como funcionam os pedidos?", "O botão de WhatsApp abre uma conversa com o número que você configurou. O MenuIA não processa pedidos nem pagamentos dos seus clientes: a combinação do pedido acontece entre vocês, no WhatsApp."],
  ["Posso cancelar a assinatura?", "Sim, a qualquer momento na página Assinatura do painel. Seu plano volta para o Gratuito e seus dados são mantidos."],
  ["Meus dados ficam separados dos de outros restaurantes?", "Sim. Cada conta só acessa os próprios dados, com regras aplicadas no banco de dados. A liberação de planos pagos depende da confirmação do pagamento pelo Mercado Pago ao nosso servidor."],
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-3xl px-5">
        <Eyebrow>Perguntas frequentes</Eyebrow>
        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Tire suas dúvidas</h2>
        <div className="mt-8 divide-y divide-ink-100 rounded-2xl border border-ink-100">
          {faq.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{q}<span className="text-xl text-lime-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary>
              <p className="mt-3 text-ink-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-5 pb-20">
      <div className="mx-auto max-w-6xl rounded-3xl bg-ink-900 px-6 py-14 text-center text-white">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold text-balance sm:text-4xl">Coloque seu cardápio no ar hoje</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-200">Crie a conta gratuita, gere o texto com a IA e compartilhe o QR Code com seus clientes.</p>
        <Link href="/cadastro" className={`${linkButtonClass("primary", "lg")} mt-8`}>Começar gratuitamente</Link>
      </div>
    </section>
  );
}
