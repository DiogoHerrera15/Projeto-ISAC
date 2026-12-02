import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAssinatura } from '../lib/useAssinatura'
import { formatarData, formatarMoeda } from '../lib/format'
import { PLANOS, PUBLICOS, cancelarAssinatura, pedidoPlanoDe, solicitarPlano } from '../services/assinaturas'
import { Aviso, Botao, BotaoLink, TituloPagina } from '../components/ui'

function CartaoPlano({ publico, id, plano, atual, pedido, aoAssinar, enviando }) {
  const ehAtual = atual?.plano === id
  const emAnalise = pedido?.status === 'em análise' && pedido.plano === id
  const avancado = id === 'avancado'
  return (
    <article
      className={`relative flex flex-col rounded-lg p-6 sm:p-8 border-2 ${
        avancado ? 'bg-mar text-white border-mar' : 'bg-white border-linha'
      }`}
    >
      {avancado && <span className="etiqueta absolute -top-4 right-6 text-lg">Mais completo</span>}
      <p className={`font-bold ${avancado ? 'text-white/80' : 'text-tinta-suave'}`}>
        {PUBLICOS[publico].curto} · {plano.nivel}
      </p>
      <h3 className={`text-5xl font-black ${avancado ? 'text-white' : ''}`}>{plano.nome}</h3>
      <p className="mt-4">
        <span className="font-display text-6xl font-black tabular-nums">{formatarMoeda(plano.preco)}</span>
        <span className={avancado ? 'text-white/80' : 'text-tinta-suave'}> /mês</span>
      </p>
      <ul className="mt-6 space-y-2 flex-1">
        {plano.beneficios.map((b) => (
          <li key={b} className="flex gap-2">
            <span aria-hidden="true" className={avancado ? 'text-maracuja' : 'text-mar'}>✓</span>
            {b}
          </li>
        ))}
      </ul>
      {ehAtual ? (
        <p className={`mt-8 rounded-md px-4 py-3 font-bold text-center ${avancado ? 'bg-white/15' : 'bg-ok-claro text-ok'}`}>
          {atual.gratuita ? 'Seu plano atual (gratuito)' : 'Seu plano atual'}
        </p>
      ) : emAnalise ? (
        <p className={`mt-8 rounded-md px-4 py-3 font-bold text-center ${avancado ? 'bg-white/15' : 'bg-maracuja/20 text-tinta'}`}>
          Pedido em análise pelo ISAC
        </p>
      ) : (
        <Botao
          tamanho="g"
          variante={avancado ? 'destaque' : 'primario'}
          className="mt-8 w-full"
          carregando={enviando === id}
          onClick={() => aoAssinar(id)}
        >
          {atual ? `Pedir mudança para ${plano.nome}` : `Pedir plano ${plano.nome}`}
        </Botao>
      )}
    </article>
  )
}

export default function Planos() {
  const [params, setParams] = useSearchParams()
  const publico = params.get('para') === 'vendedor' ? 'vendedor' : 'comprador'
  const { usuario, perfil } = useAuth()
  const atual = useAssinatura(publico)
  const pedido = usuario ? pedidoPlanoDe(usuario.email, publico) : null
  const navegar = useNavigate()
  const [enviando, setEnviando] = useState(null)
  const [msg, setMsg] = useState(null)

  async function aoAssinar(plano) {
    if (!usuario) {
      navegar('/entrar', { state: { voltarPara: `/planos?para=${publico}` } })
      return
    }
    setEnviando(plano)
    setMsg(null)
    await new Promise((r) => setTimeout(r, 500))
    solicitarPlano({ email: usuario.email, nome: perfil?.nome, publico, plano })
    setEnviando(null)
    setMsg({
      tipo: 'info',
      texto: `Pedido do plano ${PLANOS[publico][plano].nome} enviado. Ele passa a valer quando a administração do ISAC aprovar.`,
    })
  }

  function aoCancelar() {
    cancelarAssinatura(usuario.email, publico)
    setMsg({ tipo: 'info', texto: 'Assinatura cancelada.' })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <TituloPagina titulo="Planos">
        O ISAC Market não cobra comissão: quem vende fica com 100% do valor de cada venda. A plataforma e as atividades do
        ISAC são mantidas por uma assinatura mensal, com um plano básico e um avançado.
      </TituloPagina>

      <div role="tablist" className="inline-flex rounded-lg bg-white border-2 border-linha p-1 mb-10">
        {Object.entries(PUBLICOS).map(([id, p]) => (
          <button
            key={id}
            role="tab"
            aria-selected={publico === id}
            onClick={() => {
              setMsg(null)
              setParams({ para: id })
            }}
            className={`px-5 py-2 rounded-md font-bold cursor-pointer ${publico === id ? 'bg-mar text-white' : 'text-tinta-suave hover:text-tinta'}`}
          >
            {p.rotulo}
          </button>
        ))}
      </div>

      {!msg && pedido?.status === 'recusado' && (
        <Aviso tipo="erro" className="mb-8">
          Seu último pedido de plano ({PLANOS[publico][pedido.plano].nome}) foi recusado pela administração. Você pode fazer um novo pedido.
        </Aviso>
      )}

      {msg && (
        <Aviso tipo={msg.tipo} className="mb-8">
          {msg.texto}{' '}
          {msg.tipo === 'ok' && publico === 'vendedor' && (
            <Link to="/minha-loja" className="font-bold underline">Ir para minha loja</Link>
          )}
          {msg.tipo === 'ok' && publico === 'comprador' && (
            <Link to="/carrinho" className="font-bold underline">Ir para o carrinho</Link>
          )}
        </Aviso>
      )}

      <div className="grid gap-8 md:grid-cols-2 pt-4">
        {Object.entries(PLANOS[publico]).map(([id, plano]) => (
          <CartaoPlano key={id} publico={publico} id={id} plano={plano} atual={atual} pedido={pedido} aoAssinar={aoAssinar} enviando={enviando} />
        ))}
      </div>

      {atual && (
        <p className="mt-6 text-tinta-suave">
          Assinante desde {formatarData(atual.desde)}.{' '}
          <button className="font-bold text-alerta underline underline-offset-2 cursor-pointer" onClick={aoCancelar}>
            Cancelar assinatura
          </button>
        </p>
      )}

      <section className="mt-14 rounded-lg border-2 border-dashed border-mar/40 bg-mar-claro/60 p-6 sm:p-8 grid gap-6 md:grid-cols-[1fr_auto] items-center">
        <div>
          <h2 className="text-4xl font-extrabold">Assinatura gratuita para baixa renda</h2>
          <p className="mt-2 max-w-2xl">
            Famílias inscritas no CadÚnico, com renda de até meio salário mínimo por pessoa, podem usar o plano básico sem pagar
            nada. Preencha o formulário: a equipe do ISAC confere os dados e libera a gratuidade.
          </p>
        </div>
        <BotaoLink to={`/planos/gratuidade?para=${publico}`} tamanho="g">
          Pedir gratuidade
        </BotaoLink>
      </section>

      <p className="mt-8 text-sm text-tinta-suave">
        Valores ilustrativos, sujeitos à definição do ISAC. Todo plano precisa ser aprovado pela administração. Nesta versão o pagamento é simulado e nenhum valor é cobrado.
      </p>
    </div>
  )
}
