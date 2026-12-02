import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { codigoPedido, formatarDataHora, formatarMoeda, mensagemDeErro } from '../lib/format'
import StatusPedido from '../components/StatusPedido'
import RelatorioVendas from '../components/RelatorioVendas'
import {
  EMAIL_GRATUIDADE,
  PLANOS,
  PUBLICOS,
  aoMudarAssinaturas,
  aprovarPedidoGratuidade,
  aprovarPedidoPlano,
  concederGratuidade,
  listarAssinaturas,
  listarPedidosGratuidade,
  listarPedidosPlano,
  recusarPedidoGratuidade,
  recusarPedidoPlano,
} from '../services/assinaturas'
import { ItensDoPedido } from './MeusPedidos'
import { Abas, Aviso, Botao, Campo, Carregando, Selecao, TituloPagina, Vazio } from '../components/ui'

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
function Resumo({ pedidos, irParaPendentes }) {
  const pendentes = pedidos.filter((p) => p.status === 'pendente')
  const valorPendente = pendentes.reduce((s, p) => s + p.valor_total, 0)

  return (
    <div className="space-y-10">
      {pendentes.length > 0 && (
        <Aviso tipo="atencao" className="flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong>
              {pendentes.length} {pendentes.length === 1 ? 'pedido aguarda' : 'pedidos aguardam'} confirmação de pagamento
            </strong>{' '}
            ({formatarMoeda(valorPendente)} em vendas das lojas).
          </span>
          <Botao tamanho="p" onClick={irParaPendentes}>
            Ver pedidos pendentes
          </Botao>
        </Aviso>
      )}
      <RelatorioVendas />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------
function LinhaPedido({ pedido, aoAlterar }) {
  const [aberto, setAberto] = useState(false)
  const [acao, setAcao] = useState(null) // 'confirmar' | 'cancelar'
  const [cancelarAberto, setCancelarAberto] = useState(false)
  const [erro, setErro] = useState('')

  async function executar(tipo) {
    setAcao(tipo)
    setErro('')
    try {
      if (tipo === 'confirmar') await api.confirmarPagamento(pedido.id)
      else await api.cancelarPedido(pedido.id)
      await aoAlterar()
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setAcao(null)
    }
  }

  return (
    <li className="bg-white border-2 border-linha rounded-lg">
      <div className="p-4 sm:p-5 grid gap-3 sm:grid-cols-[1fr_auto] items-center">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to={`/pedidos/${pedido.id}`} className="font-display text-2xl font-extrabold hover:text-mar hover:underline">
            {codigoPedido(pedido.id)}
          </Link>
          <StatusPedido status={pedido.status} />
          <span className="text-sm text-tinta-suave">{formatarDataHora(pedido.criado_em)}</span>
          <span className="w-full text-sm">
            {pedido.cliente?.nome || 'Cliente'}
            {pedido.cliente?.telefone && <span className="text-tinta-suave"> · {pedido.cliente.telefone}</span>}
          </span>
        </div>
        <div className="flex items-baseline gap-4 sm:justify-end">
          <span className="font-display text-3xl font-black tabular-nums">{formatarMoeda(pedido.valor_total)}</span>
        </div>
      </div>
      <div className="px-4 sm:px-5 pb-4 flex flex-wrap items-center gap-3">
        {pedido.status === 'pendente' && !cancelarAberto && (
          <>
            <Botao tamanho="p" onClick={() => executar('confirmar')} carregando={acao === 'confirmar'}>
              Confirmar pagamento (simulado)
            </Botao>
            <Botao tamanho="p" variante="perigo" onClick={() => setCancelarAberto(true)}>
              Cancelar pedido
            </Botao>
          </>
        )}
        {cancelarAberto && pedido.status === 'pendente' && (
          <>
            <span className="font-bold">Cancelar e devolver o estoque?</span>
            <Botao tamanho="p" variante="perigo" onClick={() => executar('cancelar')} carregando={acao === 'cancelar'}>
              Sim, cancelar pedido
            </Botao>
            <Botao variante="texto" onClick={() => setCancelarAberto(false)}>
              Manter pedido
            </Botao>
          </>
        )}
        {pedido.confirmado_em && (
          <span className="text-sm text-tinta-suave">Confirmado em {formatarDataHora(pedido.confirmado_em)}</span>
        )}
        <button
          className="ml-auto text-sm font-bold text-mar underline underline-offset-2 cursor-pointer"
          aria-expanded={aberto}
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? 'Ocultar itens' : `Ver ${pedido.itens.length} ${pedido.itens.length === 1 ? 'item' : 'itens'}`}
        </button>
      </div>
      {erro && <Aviso tipo="erro" className="mx-5 mb-4">{erro}</Aviso>}
      {aberto && (
        <div className="border-t border-linha px-4 sm:px-5 py-4">
          <ItensDoPedido itens={pedido.itens} />
        </div>
      )}
    </li>
  )
}

function Pedidos({ pedidos, filtro, setFiltro, aoAlterar }) {
  const lista = filtro ? pedidos.filter((p) => p.status === filtro) : pedidos
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <label htmlFor="filtro-status" className="font-bold">
          Mostrar
        </label>
        <Selecao id="filtro-status" className="max-w-xs" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todos os pedidos</option>
          <option value="pendente">Aguardando pagamento</option>
          <option value="confirmado">Pagamento confirmado</option>
          <option value="cancelado">Cancelados</option>
        </Selecao>
        <span className="text-tinta-suave">{lista.length} pedidos</span>
      </div>
      {lista.length === 0 ? (
        <Vazio titulo="Nenhum pedido aqui" />
      ) : (
        <ul className="space-y-4">
          {lista.map((p) => (
            <LinhaPedido key={p.id} pedido={p} aoAlterar={aoAlterar} />
          ))}
        </ul>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Lojas e produtos
// ---------------------------------------------------------------------------
function Interruptor({ ligado, aoMudar, rotulo }) {
  const [enviando, setEnviando] = useState(false)
  return (
    <button
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={enviando}
      onClick={async () => {
        setEnviando(true)
        try {
          await aoMudar(!ligado)
        } finally {
          setEnviando(false)
        }
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
        ligado ? 'bg-ok' : 'bg-linha'
      }`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white transition-transform ${ligado ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}

function Lojas() {
  const [lojas, setLojas] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('') // falha ao abrir/fechar uma loja (não esconde a tabela)
  const carregar = useCallback(() => api.todasLojas().then(setLojas).catch((e) => setErro(mensagemDeErro(e))), [])
  useEffect(() => {
    carregar()
  }, [carregar])

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>
  if (!lojas) return <Carregando />
  if (!lojas.length) return <Vazio titulo="Nenhuma loja cadastrada" />

  return (
    <div className="overflow-x-auto">
      {aviso && <Aviso tipo="erro" className="mb-4">{aviso}</Aviso>}
      <table className="w-full text-left min-w-[640px]">
        <thead className="text-sm text-tinta-suave border-b-2 border-linha">
          <tr>
            <th className="py-2 font-normal">Loja</th>
            <th className="py-2 font-normal">Responsável</th>
            <th className="py-2 font-normal text-right">Produtos</th>
            <th className="py-2 font-normal">Aberta</th>
          </tr>
        </thead>
        <tbody>
          {lojas.map((l) => (
            <tr key={l.id} className="border-b border-linha">
              <td className="py-3">
                <Link to={`/lojas/${l.id}`} className="font-bold hover:underline">
                  {l.nome}
                </Link>
                <span className="block text-sm text-tinta-suave">desde {formatarDataHora(l.criado_em).split(' ')[0]}</span>
              </td>
              <td className="py-3">
                {l.vendedor?.nome}
                <span className="block text-sm text-tinta-suave">{l.vendedor?.telefone}</span>
              </td>
              <td className="py-3 text-right tabular-nums">{l.total_produtos}</td>
              <td className="py-3">
                <Interruptor
                  ligado={l.ativa}
                  rotulo={`Loja ${l.nome} aberta`}
                  aoMudar={async (v) => {
                    setAviso('')
                    try {
                      await api.atualizarLoja(l.id, { ativa: v })
                    } catch (e) {
                      setAviso(mensagemDeErro(e))
                    }
                    await carregar()
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Produtos() {
  const [produtos, setProdutos] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('') // falha ao pausar/reativar um produto (não esconde a tabela)
  const carregar = useCallback(() => api.todosProdutos().then(setProdutos).catch((e) => setErro(mensagemDeErro(e))), [])
  useEffect(() => {
    carregar()
  }, [carregar])

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>
  if (!produtos) return <Carregando />
  if (!produtos.length) return <Vazio titulo="Nenhum produto cadastrado" />

  return (
    <div className="overflow-x-auto">
      {aviso && <Aviso tipo="erro" className="mb-4">{aviso}</Aviso>}
      <table className="w-full text-left min-w-[640px]">
        <thead className="text-sm text-tinta-suave border-b-2 border-linha">
          <tr>
            <th className="py-2 font-normal">Produto</th>
            <th className="py-2 font-normal">Loja</th>
            <th className="py-2 font-normal text-right">Preço</th>
            <th className="py-2 font-normal text-right">Estoque</th>
            <th className="py-2 font-normal">No catálogo</th>
          </tr>
        </thead>
        <tbody>
          {produtos.map((p) => (
            <tr key={p.id} className="border-b border-linha">
              <td className="py-3">
                <Link to={`/produtos/${p.id}`} className="font-bold hover:underline">
                  {p.nome}
                </Link>
              </td>
              <td className="py-3">
                {p.loja?.nome}
                {p.loja?.ativa === false && <span className="block text-sm text-alerta">loja fechada</span>}
              </td>
              <td className="py-3 text-right tabular-nums">{formatarMoeda(p.preco)}</td>
              <td className={`py-3 text-right tabular-nums ${p.estoque === 0 ? 'text-alerta font-bold' : ''}`}>{p.estoque}</td>
              <td className="py-3">
                <Interruptor
                  ligado={p.ativo}
                  rotulo={`${p.nome} no catálogo`}
                  aoMudar={async (v) => {
                    setAviso('')
                    try {
                      await api.atualizarProduto(p.id, { ativo: v })
                    } catch (e) {
                      // Ex.: o vendedor editou o produto no meio tempo (versão desatualizada);
                      // recarregar traz a versão nova e a pessoa pode tentar de novo.
                      setAviso(mensagemDeErro(e))
                    }
                    await carregar()
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Assinaturas (substituem a comissão sobre as vendas)
// ---------------------------------------------------------------------------
function Assinaturas() {
  const [, setVersao] = useState(0)
  useEffect(() => aoMudarAssinaturas(() => setVersao((v) => v + 1)), [])
  const { linhas, receitaMensal, pagantes, gratuitas } = listarAssinaturas()
  const pedidosGratuidade = listarPedidosGratuidade()
  const pedidosPlano = listarPedidosPlano()
  const planosEmAnalise = pedidosPlano.filter((p) => p.status === 'em análise').length
  const [form, setForm] = useState({ email: '', publico: 'comprador' })
  const [msg, setMsg] = useState(null)

  function conceder(e) {
    e.preventDefault()
    try {
      concederGratuidade({ email: form.email, publico: form.publico })
      setMsg({ tipo: 'ok', texto: `Gratuidade liberada para ${form.email.trim().toLowerCase()}.` })
      setForm((f) => ({ ...f, email: '' }))
    } catch (err) {
      setMsg({ tipo: 'erro', texto: err.message })
    }
  }

  return (
    <div className="space-y-12">
      <dl className="grid gap-6 sm:grid-cols-3">
        <div className="border-l-4 border-mar pl-4">
          <dt className="text-tinta-suave">Receita mensal das assinaturas</dt>
          <dd className="font-display text-5xl font-black tabular-nums">{formatarMoeda(receitaMensal)}</dd>
        </div>
        <div className="border-l-4 border-maracuja pl-4">
          <dt className="text-tinta-suave">Assinaturas pagas</dt>
          <dd className="font-display text-5xl font-black tabular-nums">{pagantes}</dd>
        </div>
        <div className="border-l-4 border-linha pl-4">
          <dt className="text-tinta-suave">Gratuidades (baixa renda)</dt>
          <dd className="font-display text-5xl font-black tabular-nums">{gratuitas}</dd>
        </div>
      </dl>

      <section>
        <h2 className="text-3xl font-extrabold mb-4">
          Pedidos de plano {planosEmAnalise > 0 && <span className="etiqueta text-lg align-middle">{planosEmAnalise} em análise</span>}
        </h2>
        {pedidosPlano.length === 0 ? (
          <p className="text-tinta-suave">Nenhum pedido de plano ainda. Os pedidos feitos em “Planos” aparecem aqui para aprovação.</p>
        ) : (
          <ul className="space-y-3">
            {pedidosPlano.map((p) => (
              <li key={p.id} className="bg-white border-2 border-linha rounded-lg p-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="font-bold">
                    {p.nome || p.email} pediu o plano {PLANOS[p.publico][p.plano].nome}
                  </p>
                  <p className="text-sm text-tinta-suave">
                    {p.email} · {PUBLICOS[p.publico].curto} · {PLANOS[p.publico][p.plano].nivel} ·{' '}
                    {formatarMoeda(PLANOS[p.publico][p.plano].preco)}/mês · {formatarDataHora(p.criado_em)}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {p.status === 'em análise' ? (
                    <>
                      <Botao tamanho="p" onClick={() => aprovarPedidoPlano(p.id)}>
                        Aprovar plano
                      </Botao>
                      <Botao tamanho="p" variante="perigo" onClick={() => recusarPedidoPlano(p.id)}>
                        Recusar
                      </Botao>
                    </>
                  ) : (
                    <span className={`font-bold ${p.status === 'aprovado' ? 'text-ok' : 'text-alerta'}`}>
                      {p.status === 'aprovado' ? 'Aprovado' : 'Recusado'}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={conceder} className="max-w-xl space-y-4">
        <h2 className="text-3xl font-extrabold">Liberar gratuidade aprovada</h2>
        <p className="text-tinta-suave">
          Os pedidos chegam por e-mail em {EMAIL_GRATUIDADE}. Quem acessa esse e-mail confere os dados (NIS no CadÚnico e
          renda) e repassa à administração o e-mail da conta aprovada. Aqui, a administração libera o plano básico sem custo.
        </p>
        <Campo
          rotulo="E-mail da conta"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        />
        <Campo rotulo="Público">
          <Selecao
            aria-label="Público"
            value={form.publico}
            onChange={(e) => setForm((f) => ({ ...f, publico: e.target.value }))}
          >
            <option value="comprador">Comprador – plano {PLANOS.comprador.basico.nome}</option>
            <option value="vendedor">Vendedor – plano {PLANOS.vendedor.basico.nome}</option>
          </Selecao>
        </Campo>
        {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
        <Botao type="submit">Liberar gratuidade</Botao>
      </form>

      <section>
        <h2 className="text-3xl font-extrabold mb-4">Pedidos enviados por este navegador</h2>
        {pedidosGratuidade.length === 0 ? (
          <p className="text-tinta-suave">
            Nenhum pedido enviado por este navegador ainda (útil para a demonstração; o canal oficial é o e-mail).
          </p>
        ) : (
          <ul className="space-y-3">
            {pedidosGratuidade.map((p) => (
              <li key={p.id} className="bg-white border-2 border-linha rounded-lg p-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="font-bold">{p.nome}</p>
                  <p className="text-sm text-tinta-suave">
                    {p.email} · {PUBLICOS[p.publico].curto} · renda por pessoa {formatarMoeda(p.rendaPorPessoa)} · {p.beneficio} ·{' '}
                    {formatarDataHora(p.criado_em)}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {p.status === 'em análise' ? (
                    <>
                      <Botao tamanho="p" onClick={() => aprovarPedidoGratuidade(p.id)}>
                        Aprovar gratuidade
                      </Botao>
                      <Botao tamanho="p" variante="perigo" onClick={() => recusarPedidoGratuidade(p.id)}>
                        Recusar
                      </Botao>
                    </>
                  ) : (
                    <span className={`font-bold ${p.status === 'aprovado' ? 'text-ok' : 'text-alerta'}`}>
                      {p.status === 'aprovado' ? 'Aprovado' : 'Recusado'}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-tinta-suave">
          Aprove só depois que a pessoa responsável pelo e-mail confirmar os dados no CadÚnico.
        </p>
      </section>

      <section>
        <h2 className="text-3xl font-extrabold mb-4">Assinantes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead className="text-sm text-tinta-suave border-b-2 border-linha">
              <tr>
                <th className="py-2 font-normal">Pessoa</th>
                <th className="py-2 font-normal">Público</th>
                <th className="py-2 font-normal">Plano</th>
                <th className="py-2 font-normal">Desde</th>
                <th className="py-2 font-normal text-right">Mensalidade</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={`${l.email}-${l.publico}`} className="border-b border-linha">
                  <td className="py-2.5">
                    {l.nome || l.email}
                    {l.nome && <span className="block text-sm text-tinta-suave">{l.email}</span>}
                  </td>
                  <td className="py-2.5">{PUBLICOS[l.publico].curto}</td>
                  <td className="py-2.5">
                    <strong>{PLANOS[l.publico][l.plano].nome}</strong> <span className="text-sm text-tinta-suave">{l.nivel}</span>
                    {l.gratuita && <span className="ml-2 etiqueta text-sm">gratuito</span>}
                  </td>
                  <td className="py-2.5 text-sm">{formatarDataHora(l.desde)}</td>
                  <td className="py-2.5 text-right tabular-nums font-bold">{formatarMoeda(l.valorMensal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  )
}

// ---------------------------------------------------------------------------
export default function Admin() {
  const [aba, setAba] = useState('resumo')
  const [pedidos, setPedidos] = useState(null)
  const [filtro, setFiltro] = useState('')
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    try {
      setPedidos(await api.todosPedidos())
    } catch (e) {
      setErro(mensagemDeErro(e))
      setPedidos([])
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const pendentes = pedidos?.filter((p) => p.status === 'pendente').length || 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <TituloPagina titulo="Painel ISAC">Pedidos, lojas e assinaturas do ISAC Market.</TituloPagina>
      <Abas
        ativa={aba}
        aoMudar={setAba}
        abas={[
          { id: 'resumo', rotulo: 'Resumo' },
          { id: 'pedidos', rotulo: 'Pedidos', contador: pendentes || null },
          { id: 'lojas', rotulo: 'Lojas' },
          { id: 'produtos', rotulo: 'Produtos' },
          { id: 'assinaturas', rotulo: 'Assinaturas' },
        ]}
      />
      <div className="pt-8">
        {erro && <Aviso tipo="erro" className="mb-6">{erro}</Aviso>}
        {pedidos === null ? (
          <Carregando />
        ) : (
          <>
            {aba === 'resumo' && (
              <Resumo
                pedidos={pedidos}
                irParaPendentes={() => {
                  setFiltro('pendente')
                  setAba('pedidos')
                }}
              />
            )}
            {aba === 'pedidos' && <Pedidos pedidos={pedidos} filtro={filtro} setFiltro={setFiltro} aoAlterar={carregar} />}
            {aba === 'lojas' && <Lojas />}
            {aba === 'produtos' && <Produtos />}
            {aba === 'assinaturas' && <Assinaturas />}
          </>
        )}
      </div>
    </div>
  )
}
