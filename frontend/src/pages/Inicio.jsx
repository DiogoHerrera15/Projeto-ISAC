import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { formatarMoeda } from '../lib/format'
import { PLANOS } from '../services/assinaturas'
import ProdutoCard from '../components/ProdutoCard'
import { BotaoLink, Carregando } from '../components/ui'

/** Plaquinha: resumo dos planos e a regra principal (sem comissão). */
function ResumoPlanos() {
  const linha = (publico) =>
    Object.values(PLANOS[publico]).map((p) => (
      <li key={p.nome} className="flex items-baseline justify-between gap-3 border-t border-linha py-2">
        <span>
          <strong>{p.nome}</strong> <span className="text-tinta-suave text-sm">{p.nivel}</span>
        </span>
        <span className="font-display text-2xl font-extrabold tabular-nums">
          {formatarMoeda(p.preco)}
          <span className="text-sm font-sans font-normal text-tinta-suave">/mês</span>
        </span>
      </li>
    ))
  return (
    <div className="bg-white text-tinta rounded-lg p-6 sm:p-8 shadow-[0_18px_0_-6px_rgba(0,0,0,0.18)] rotate-[-1.2deg]">
      <p className="font-bold text-tinta-suave">Numa venda de R$ 50,00</p>
      <p className="font-display font-black text-6xl leading-none mt-1 text-mar">R$ 50,00</p>
      <p className="mt-1 font-bold">ficam com quem vendeu. Sem comissão.</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="font-bold text-sm uppercase tracking-wide text-tinta-suave">Quem compra</p>
          <ul className="mt-1">{linha('comprador')}</ul>
        </div>
        <div>
          <p className="font-bold text-sm uppercase tracking-wide text-tinta-suave">Quem vende</p>
          <ul className="mt-1">{linha('vendedor')}</ul>
        </div>
      </div>
      <p className="mt-4 text-sm text-tinta-suave">
        Baixa renda?{' '}
        <Link to="/planos/gratuidade" className="font-bold text-mar underline">
          Peça a assinatura gratuita
        </Link>
      </p>
    </div>
  )
}

const PASSOS = [
  ['Escolha um plano', 'Quem vende e quem compra assinam o plano Básico ou o Avançado. Baixa renda pode pedir a gratuidade.'],
  ['Quem vende publica', 'Abre a loja no site e cadastra os produtos com foto, descrição, preço e quantidade disponível.'],
  ['Quem compra faz o pedido', 'Escolhe os produtos, põe no carrinho e finaliza. A loja recebe o contato para combinar a entrega.'],
  ['A loja fica com tudo', 'Não há comissão sobre as vendas. As assinaturas mantêm a plataforma e as atividades do ISAC.'],
]

export default function Inicio() {
  const [produtos, setProdutos] = useState(null)
  const [lojas, setLojas] = useState([])

  useEffect(() => {
    api
      .listarProdutosPagina({ limite: 8 })
      .then((r) => setProdutos(r.itens))
      .catch(() => setProdutos([]))
    api.listarLojasAtivas().then(setLojas).catch(() => {})
  }, [])

  return (
    <>
      <section className="bg-mar text-white overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:pt-16 grid gap-12 lg:grid-cols-[1.15fr_1fr] items-center">
          <div>
            <h1 className="text-white font-black text-[clamp(3.25rem,9vw,6.25rem)] leading-[0.88] tracking-tight">
              Feito no Cabo.
              <br />
              Vendido aqui.
            </h1>
            <p className="mt-6 text-xl text-white/90 max-w-xl">
              Doces, bordados, verduras e outros produtos de quem vende na comunidade. Sem comissão: quem vende fica com todo
              o valor, e uma assinatura mensal mantém a plataforma e as atividades do ISAC.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <BotaoLink to="/produtos" variante="destaque" tamanho="g">
                Ver produtos
              </BotaoLink>
              <BotaoLink to="/planos" tamanho="g" variante="claro">
                Ver planos
              </BotaoLink>
            </div>
          </div>
          <ResumoPlanos />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <h2 className="text-5xl font-extrabold">Chegou agora</h2>
          <Link to="/produtos" className="font-bold text-mar underline underline-offset-4 decoration-2">
            Ver todos os produtos
          </Link>
        </div>
        {produtos === null ? (
          <Carregando />
        ) : produtos.length === 0 ? (
          <p className="text-tinta-suave">Ainda não há produtos publicados. Que tal ser a primeira loja?</p>
        ) : (
          <div className="grid gap-x-4 sm:gap-x-6 gap-y-10 grid-cols-2 lg:grid-cols-4">
            {produtos.map((p) => (
              <ProdutoCard key={p.id} produto={p} />
            ))}
          </div>
        )}
      </section>

      {lojas.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 mt-24">
          <h2 className="text-5xl font-extrabold mb-8">Quem vende aqui</h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lojas.map((l) => (
              <li key={l.id} className="border-t-4 border-mar pt-4">
                <Link to={`/lojas/${l.id}`} className="font-display text-3xl font-extrabold hover:text-mar">
                  {l.nome}
                </Link>
                {l.descricao && <p className="mt-2 text-tinta-suave">{l.descricao}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="como-funciona" className="mx-auto max-w-6xl px-4 mt-24 scroll-mt-24">
        <h2 className="text-5xl font-extrabold">Como funciona</h2>
        <p className="mt-3 text-tinta-suave max-w-2xl">
          O ISAC não fica com parte das vendas. A plataforma é mantida por assinaturas mensais, com um plano básico e um
          avançado para quem compra e para quem vende. Famílias de baixa renda inscritas no CadÚnico podem pedir a{' '}
          <Link to="/planos/gratuidade" className="font-bold text-mar underline">assinatura gratuita</Link>.
        </p>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PASSOS.map(([titulo, texto], i) => (
            <li key={titulo}>
              <span className="etiqueta text-3xl">{i + 1}</span>
              <h3 className="mt-3 font-sans text-xl font-bold">{titulo}</h3>
              <p className="mt-1 text-tinta-suave">{texto}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
