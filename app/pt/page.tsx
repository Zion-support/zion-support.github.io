// app/pt/page.tsx — Página inicial em português (locale starter).
// Keep Discovery and contact copy aligned with the published Portuguese experience.

import Link from 'next/link';
import { allServices } from '@/data/servicesData';

export const metadata = {
  title: 'Serviços de TI e Discovery de IA gratuito | Zion Tech Group',
  description: 'Explore serviços de TI, ferramentas de planejamento e o Discovery online gratuito da Zion. Continue a avaliação por e-mail com o Comercial.',
  alternates: { canonical: 'https://ziontechgroup.com/pt/' },
};

const serviceCount = allServices.length;

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-950">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(120,50,200,0.18),rgba(20,10,40,0.92))]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative container-page pt-32 pb-24">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-300 text-sm mb-6">
              <span className="text-green-400">●</span> {serviceCount} itens no catálogo de serviços
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              <span className="gradient-text">Serviços de IA e TI</span>
              <br />
              <span className="text-white">para o seu negócio</span>
            </h1>
            <p className="text-xl text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Explore {serviceCount} itens no catálogo de IA e TI. A Zion ajuda a detalhar o processo, os requisitos e o próximo passo antes de definir uma implementação.
            </p>
            <p className="mb-6 text-base text-slate-300">
              Responda ao questionário online, veja até quatro recomendações na hora e solicite um resumo por e-mail.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <Link href="/discovery/#dq" className="btn-primary text-lg px-10 py-4">
                Começar o Discovery gratuito
              </Link>
              <Link href="/pt/apps-network-showcase/" className="btn-secondary text-lg px-10 py-4">
                Explorar ferramentas e guias
              </Link>
              <a href="https://wa.me/5511976140076" className="btn-secondary text-lg px-10 py-4">WhatsApp comercial</a>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              <Link href="/dashboard" className="px-4 py-2 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-sm hover:bg-purple-500/30 hover:text-white transition-all font-medium">
                ⚡ Agent Dashboard
              </Link>
              <Link href="/search/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                🔍 Buscar Serviços
              </Link>
              <Link href="/services/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                🏭 Soluções
              </Link>
              <Link href="/pricing/" className="px-4 py-2 rounded-full bg-slate-800/60 border border-slate-700/60 text-slate-300 text-sm hover:bg-slate-700/80 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                💰 Preços
              </Link>
            </div>
            <div className="flex flex-wrap justify-center gap-8 text-slate-400 text-sm mb-12">
              {['Discovery gratuito', 'Avaliação por e-mail', 'Escopo por escrito', 'Condições confirmadas antes da execução'].map((t) => (
                <div key={t} className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {t}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto">
              <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/30 transition-colors">
                <div className="text-3xl font-bold gradient-text">{serviceCount}+</div>
                <div className="text-sm text-slate-400 mt-1">Serviços e soluções</div>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/30 transition-colors">
                <div className="text-3xl font-bold gradient-text">IA + TI</div>
                <div className="text-sm text-slate-400 mt-1">Serviços, ferramentas e guias</div>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/30 transition-colors">
                <div className="text-3xl font-bold gradient-text">Online</div>
                <div className="text-sm text-slate-400 mt-1">Questionário gratuito</div>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-6 border border-slate-700/50 hover:border-purple-500/30 transition-colors">
                <div className="text-3xl font-bold gradient-text">Por escrito</div>
                <div className="text-sm text-slate-400 mt-1">Escopo e condições combinados</div>
              </div>
            </div>
            <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm">
              <a href="mailto:commercial@ziontechgroup.com" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-300 hover:text-purple-300 hover:border-purple-500/30 transition-all">
                ✉ commercial@ziontechgroup.com
              </a>
              <a href="https://wa.me/5511976140076" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-300 hover:text-purple-300 hover:border-purple-500/30 transition-all">WhatsApp comercial</a>
              <span className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-400">
                📍 364 E Main St STE 1008, Middletown, DE 19709
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery */}
      <section className="py-14 bg-gradient-to-b from-slate-950 via-emerald-950/20 to-slate-950 border-y border-emerald-500/20">
        <div className="container-page">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm mb-6">
              <span className="text-green-400">●</span> Sempre Grátis · Online · Sem compromisso
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">
              Discovery de automação e IA
            </h2>
            <p className="text-slate-300 text-lg mb-8 max-w-3xl mx-auto leading-relaxed">
              Em uma visita com acesso pendente, o <Link href="/pt/apps/field-service-evidence-guide.html" className="underline">guia de evidências de campo</Link> ajuda a registrar a chegada e quem pode liberar a entrada. Use o <Link href="/pt/ai-form-builder/#visit-report" className="underline">exemplo de relatório do AI Form Builder</Link> para planejar a entrega ao responsável pelo aceite. O Discovery gratuito também indica recursos para outros processos.
            </p>
            <div className="flex flex-wrap justify-center gap-4 mb-8">
              <Link href="/discovery/#dq" className="btn-primary text-lg px-10 py-4">
                Começar o Discovery gratuito
              </Link>
              <Link href="/plans/" className="btn-secondary text-lg px-10 py-4">
                Ver planos e preços de implantação
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">⚡</div>
                <h3 className="text-white font-semibold mb-1">Recomendações na tela</h3>
                <p className="text-slate-400 text-sm">Veja até quatro recursos, guias ou serviços relacionados ao processo que você descreveu.</p>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">🔒</div>
                <h3 className="text-white font-semibold mb-1">Cópia por e-mail</h3>
                <p className="text-slate-400 text-sm">Solicite uma cópia do resumo. A tela informa quando o serviço de e-mail aceita o pedido.</p>
              </div>
              <div className="bg-slate-900/60 rounded-xl p-5 border border-emerald-500/20">
                <div className="text-2xl mb-2">📋</div>
                <h3 className="text-white font-semibold mb-1">Avaliação por escrito</h3>
                <p className="text-slate-400 text-sm">Se quiser aprofundar a análise, envie suas dúvidas ao Comercial e continue por e-mail.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-14 bg-slate-900/30 border-y border-slate-800/60">
        <div className="container-page">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-4">Precisa de mais do que ferramentas gratuitas?</h2>
            <p className="text-slate-300 mb-8 max-w-2xl mx-auto">
              Oferecemos implantação de IA, automação de TI, suporte gerenciado e integrações personalizadas para times que querem soluções prontas para produção.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="https://wa.me/5511976140076" className="btn-primary text-lg">WhatsApp comercial</a>
              <a href="mailto:commercial@ziontechgroup.com" className="btn-secondary text-lg">
                Falar com o Comercial por e-mail
              </a>
              <Link href="/discovery/#dq" className="btn-secondary text-lg">Começar o Discovery gratuito</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
