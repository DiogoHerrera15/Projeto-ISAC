import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { formatarMoeda } from '../lib/format'
import { modoDemo } from '../services/api'
import {
  EMAIL_GRATUIDADE,
  LIMITE_RENDA_PER_CAPITA,
  PLANOS,
  SALARIO_MINIMO,
  cpfValido,
  enviarPedidoGratuidade,
  nisValido,
  registrarPedidoGratuidade,
  rendaPerCapita,
} from '../services/assinaturas'
import { Aviso, Botao, BotaoLink, Campo, Selecao, TituloPagina } from '../components/ui'

const BENEFICIOS = ['Nenhum', 'Bolsa Família', 'BPC (Benefício de Prestação Continuada)', 'Tarifa Social de Energia', 'Outro programa social']

function mascaraNumero(valor, formato) {
  const d = valor.replace(/\D/g, '').slice(0, 11)
  let i = 0
  return formato.replace(/#/g, () => d[i++] ?? '').replace(/[^\d]+$/, '')
}
const mascaraCpf = (v) => mascaraNumero(v, '###.###.###-##')
const mascaraNis = (v) => mascaraNumero(v, '###.#####.##-#')

const lerValor = (t) => Number(String(t).replace(/\./g, '').replace(',', '.'))

export default function Gratuidade() {
  const [params] = useSearchParams()
  const { usuario, perfil } = useAuth()
  const [f, setF] = useState({
    publico: params.get('para') === 'vendedor' ? 'vendedor' : 'comprador',
    nome: perfil?.nome || '',
    email: usuario?.email || '',
    telefone: perfil?.telefone || '',
    cpf: '',
    bairro: '',
    nis: '',
    beneficio: '',
    renda: '',
    pessoas: '',
    declaracao: false,
    verificacao: false,
    lgpd: false,
    _honey: '',
  })
  const [tocado, setTocado] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [falhaEmail, setFalhaEmail] = useState('')

  // A sessão e o perfil chegam depois do primeiro desenho: preenche o que estiver vazio.
  useEffect(() => {
    setF((x) => ({
      ...x,
      nome: x.nome || perfil?.nome || '',
      email: x.email || usuario?.email || '',
      telefone: x.telefone || perfil?.telefone || '',
    }))
  }, [usuario, perfil])

  const muda = (campo, transforma = (v) => v) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : transforma(e.target.value)
    setF((x) => ({ ...x, [campo]: v }))
  }
  const sai = (campo) => () => setTocado((t) => ({ ...t, [campo]: true }))

  const porPessoa = rendaPerCapita(lerValor(f.renda), Number(f.pessoas))
  const dentroDoCriterio = porPessoa !== null && porPessoa <= LIMITE_RENDA_PER_CAPITA

  const erros = {
    nome: f.nome.trim().split(/\s+/).length < 2 && 'Informe nome e sobrenome.',
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) && 'Informe um e-mail válido.',
    telefone: f.telefone.replace(/\D/g, '').length < 10 && 'Informe o telefone com DDD.',
    cpf: !cpfValido(f.cpf) && 'CPF inválido. Confira os números.',
    bairro: !f.bairro.trim() && 'Informe o bairro.',
    nis: !nisValido(f.nis) && 'NIS inválido. Ele está no cartão do Bolsa Família ou na folha resumo do CadÚnico.',
    beneficio: !f.beneficio && 'Escolha uma opção.',
    renda: !(lerValor(f.renda) >= 0) || f.renda === '' ? 'Informe a renda da família (pode ser 0).' : false,
    pessoas: !(Number.isInteger(Number(f.pessoas)) && Number(f.pessoas) >= 1) && 'Informe quantas pessoas moram na casa.',
    criterio:
      porPessoa !== null &&
      !dentroDoCriterio &&
      `A renda por pessoa (${formatarMoeda(porPessoa)}) passa do limite de ${formatarMoeda(LIMITE_RENDA_PER_CAPITA)}. A gratuidade é só para famílias de baixa renda.`,
    declaracao: !f.declaracao && 'Obrigatório.',
    verificacao: !f.verificacao && 'Obrigatório.',
    lgpd: !f.lgpd && 'Obrigatório.',
  }
  const valido = !Object.values(erros).some(Boolean)
  const erroDe = (c) => (tocado[c] || tocado._todos) && erros[c] ? erros[c] : undefined

  async function enviar(e) {
    e.preventDefault()
    setTocado({ _todos: true })
    setErroEnvio('')
    if (!valido || f._honey) return
    setEnviando(true)
    const registrar = () =>
      registrarPedidoGratuidade({
        email: f.email,
        nome: f.nome.trim(),
        publico: f.publico,
        rendaPorPessoa: porPessoa,
        beneficio: f.beneficio,
      })
    try {
      await enviarPedidoGratuidade({
        Plano: `${f.publico === 'vendedor' ? 'Vendedor' : 'Comprador'} – ${PLANOS[f.publico].basico.nome} (Básico) gratuito`,
        'Nome completo': f.nome.trim(),
        'E-mail': f.email.trim(),
        Telefone: f.telefone,
        CPF: f.cpf,
        Bairro: f.bairro.trim(),
        'NIS (CadÚnico)': f.nis,
        'Benefício social': f.beneficio,
        'Renda familiar mensal': formatarMoeda(lerValor(f.renda)),
        'Pessoas na casa': f.pessoas,
        'Renda por pessoa': formatarMoeda(porPessoa),
        'Limite (½ salário mínimo)': formatarMoeda(LIMITE_RENDA_PER_CAPITA),
        'Triagem automática': 'Dentro do critério de renda; CPF e NIS com dígitos válidos',
        Declarações: 'Declarou veracidade, autorizou conferência no CadÚnico e consentiu com o uso dos dados (LGPD)',
      })
      registrar()
      setEnviado(true)
    } catch (err) {
      if (modoDemo) {
        // Na demonstração o pedido segue para o Painel ISAC mesmo sem o e-mail (ex.: sem internet).
        registrar()
        setFalhaEmail(err.message || 'falha de conexão')
        setEnviado(true)
      } else {
        setErroEnvio(err.message || 'Não foi possível enviar agora.')
      }
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <span className="etiqueta text-2xl">Pedido enviado</span>
        <h1 className="mt-4 text-6xl font-extrabold">Recebemos seu pedido</h1>
        <p className="mt-4 text-lg">
          Seu pedido foi enviado por e-mail à equipe do ISAC, que confere os dados no CadÚnico. Se estiver tudo certo, a
          administração do site libera o plano {PLANOS[f.publico].basico.nome} sem custo na conta {f.email}.
        </p>
        {falhaEmail && (
          <Aviso tipo="atencao" className="mt-6">
            Modo demonstração: o pedido foi registrado no Painel ISAC, mas o e-mail para {EMAIL_GRATUIDADE} não saiu (
            {falhaEmail}).
          </Aviso>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <BotaoLink to="/produtos">Ver produtos</BotaoLink>
          <BotaoLink to="/planos" variante="secundario">
            Voltar aos planos
          </BotaoLink>
        </div>
      </div>
    )
  }

  const check = (campo, texto) => (
    <div>
      <label className="flex gap-3 items-start cursor-pointer">
        <input type="checkbox" className="mt-1.5 size-5 accent-mar shrink-0" checked={f[campo]} onChange={muda(campo)} />
        <span>{texto}</span>
      </label>
      {erroDe(campo) && <p className="ml-8 text-sm text-alerta font-bold">{erroDe(campo)}</p>}
    </div>
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <TituloPagina titulo="Assinatura gratuita">
        Para famílias inscritas no CadÚnico com renda de até meio salário mínimo por pessoa ({formatarMoeda(LIMITE_RENDA_PER_CAPITA)}
        , com o salário mínimo de {formatarMoeda(SALARIO_MINIMO)}). O pedido é enviado à equipe do ISAC, que confere os dados
        e pede à administração do site que libere o plano.
      </TituloPagina>

      <form onSubmit={enviar} noValidate className="bg-white rounded-lg border-2 border-linha p-6 sm:p-8 space-y-8">
        <fieldset className="space-y-4">
          <legend className="text-2xl font-extrabold mb-2">Para que é a gratuidade?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['comprador', `Comprar – plano ${PLANOS.comprador.basico.nome}`],
              ['vendedor', `Vender – plano ${PLANOS.vendedor.basico.nome}`],
            ].map(([id, rotulo]) => (
              <label
                key={id}
                className={`flex items-center gap-3 rounded-md border-2 px-4 py-3 cursor-pointer font-bold ${
                  f.publico === id ? 'border-mar bg-mar-claro' : 'border-linha'
                }`}
              >
                <input type="radio" name="publico" value={id} checked={f.publico === id} onChange={muda('publico')} className="accent-mar" />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="text-2xl font-extrabold mb-4">Seus dados</legend>
          <Campo className="sm:col-span-2" rotulo="Nome completo" autoComplete="name" value={f.nome} onChange={muda('nome')} onBlur={sai('nome')} erro={erroDe('nome')} />
          <Campo
            rotulo="E-mail"
            type="email"
            autoComplete="email"
            dica="Use o mesmo e-mail da sua conta no ISAC Market."
            value={f.email}
            onChange={muda('email')}
            onBlur={sai('email')}
            erro={erroDe('email')}
          />
          <Campo rotulo="Telefone (WhatsApp)" type="tel" autoComplete="tel" placeholder="(81) 99999-9999" value={f.telefone} onChange={muda('telefone')} onBlur={sai('telefone')} erro={erroDe('telefone')} />
          <Campo rotulo="CPF" inputMode="numeric" placeholder="000.000.000-00" value={f.cpf} onChange={muda('cpf', mascaraCpf)} onBlur={sai('cpf')} erro={erroDe('cpf')} />
          <Campo rotulo="Bairro (Cabo de Santo Agostinho)" value={f.bairro} onChange={muda('bairro')} onBlur={sai('bairro')} erro={erroDe('bairro')} />
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="text-2xl font-extrabold mb-4">CadÚnico e renda</legend>
          <Campo
            rotulo="NIS (número do CadÚnico)"
            inputMode="numeric"
            placeholder="000.00000.00-0"
            dica="Obrigatório: só famílias inscritas no CadÚnico podem pedir."
            value={f.nis}
            onChange={muda('nis', mascaraNis)}
            onBlur={sai('nis')}
            erro={erroDe('nis')}
          />
          <Campo rotulo="Recebe algum benefício social?" erro={erroDe('beneficio')}>
            <Selecao value={f.beneficio} onChange={muda('beneficio')} onBlur={sai('beneficio')} aria-label="Benefício social">
              <option value="">Escolha…</option>
              {BENEFICIOS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Selecao>
          </Campo>
          <Campo
            rotulo="Renda mensal da família (R$)"
            inputMode="decimal"
            placeholder="0,00"
            dica="Some o que todos da casa recebem por mês, incluindo bicos."
            value={f.renda}
            onChange={muda('renda', (v) => v.replace(/[^\d.,]/g, ''))}
            onBlur={sai('renda')}
            erro={erroDe('renda')}
          />
          <Campo rotulo="Pessoas que moram na casa" type="number" min="1" max="30" value={f.pessoas} onChange={muda('pessoas')} onBlur={sai('pessoas')} erro={erroDe('pessoas')} />
          {porPessoa !== null && (
            <Aviso tipo={dentroDoCriterio ? 'ok' : 'erro'} className="sm:col-span-2">
              Renda por pessoa: <strong className="tabular-nums">{formatarMoeda(porPessoa)}</strong>.{' '}
              {dentroDoCriterio
                ? `Dentro do limite de ${formatarMoeda(LIMITE_RENDA_PER_CAPITA)}.`
                : erros.criterio}
            </Aviso>
          )}
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-2xl font-extrabold mb-2">Declarações</legend>
          {check(
            'declaracao',
            'Declaro, sob as penas da lei (art. 299 do Código Penal), que as informações acima são verdadeiras.',
          )}
          {check(
            'verificacao',
            'Autorizo o ISAC a conferir meus dados no CadÚnico e sei que posso ser chamado(a) a apresentar a folha resumo do CadÚnico. Se algo não conferir, a gratuidade é cancelada.',
          )}
          {check(
            'lgpd',
            'Concordo que o ISAC use estes dados só para analisar o pedido de gratuidade, conforme a LGPD (Lei 13.709/2018).',
          )}
        </fieldset>

        {/* Campo-armadilha para robôs: pessoas não veem nem preenchem. */}
        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" value={f._honey} onChange={muda('_honey')} />

        {tocado._todos && !valido && (
          <Aviso tipo="erro">Confira os campos marcados em vermelho antes de enviar.</Aviso>
        )}
        {erroEnvio && <Aviso tipo="erro">{erroEnvio}</Aviso>}

        <div className="flex flex-wrap items-center gap-4">
          <Botao type="submit" tamanho="g" variante="destaque" carregando={enviando} disabled={tocado._todos && !valido}>
            Enviar pedido de gratuidade
          </Botao>
          <Link to="/planos" className="font-bold text-mar underline underline-offset-4">
            Voltar aos planos
          </Link>
        </div>
        <p className="text-sm text-tinta-suave">O pedido é enviado por e-mail para a equipe do ISAC ({EMAIL_GRATUIDADE}).</p>
      </form>
    </div>
  )
}
