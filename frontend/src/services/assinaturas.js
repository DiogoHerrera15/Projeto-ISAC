// Assinaturas do ISAC Market.
//
// O ISAC deixa de ganhar comissão sobre as vendas: quem vende e quem compra
// paga uma mensalidade fixa (plano Básico ou Avançado). Pessoas de baixa renda
// podem pedir a gratuidade pelo formulário em /planos/gratuidade; a equipe do
// ISAC confere os dados e concede o plano gratuito no Painel ISAC.
// Nenhum plano vale por conta própria: o cliente solicita e a administração
// aprova no Painel ISAC (aba Assinaturas).
//
// Nesta versão as assinaturas ficam salvas no navegador (localStorage), sem
// alterar o banco de dados. O pagamento é simulado: nada é cobrado.

const CHAVE = 'isac-market-assinaturas-v1'

export const PUBLICOS = {
  comprador: { rotulo: 'Para quem compra', curto: 'Comprador' },
  vendedor: { rotulo: 'Para quem vende', curto: 'Vendedor' },
}

// Valores ilustrativos: a equipe do ISAC define os preços definitivos.
export const PLANOS = {
  comprador: {
    basico: {
      nome: 'Vizinho',
      nivel: 'Básico',
      preco: 4.9,
      beneficios: [
        'Compra em todas as lojas do ISAC Market',
        'Carrinho com várias lojas num só pedido',
        'Acompanhamento dos pedidos',
      ],
    },
    avancado: {
      nome: 'Vizinho+',
      nivel: 'Avançado',
      preco: 9.9,
      beneficios: [
        'Tudo do plano Vizinho',
        'Selo de apoiador do ISAC no seu perfil',
        'Aviso de produtos novos das suas lojas favoritas',
        'Atendimento prioritário da equipe do ISAC',
      ],
    },
  },
  vendedor: {
    basico: {
      nome: 'Banca',
      nivel: 'Básico',
      preco: 19.9,
      limiteProdutos: 10,
      beneficios: [
        'Loja com página própria no ISAC Market',
        'Até 10 produtos publicados',
        'Pedidos com o contato de quem comprou',
        '100% do valor das vendas fica com você',
      ],
    },
    avancado: {
      nome: 'Loja+',
      nivel: 'Avançado',
      preco: 39.9,
      limiteProdutos: null,
      beneficios: [
        'Tudo do plano Banca',
        'Produtos ilimitados',
        'Selo “Loja destaque” nos seus produtos',
        'Relatório de vendas por período',
      ],
    },
  },
}

/** Renda familiar por pessoa aceita para a gratuidade: até meio salário mínimo (critério do CadÚnico). */
export const SALARIO_MINIMO = 1621 // 2026, Decreto 12.797/2025
export const LIMITE_RENDA_PER_CAPITA = SALARIO_MINIMO / 2

export const EMAIL_GRATUIDADE = 'nedsonfotos@gmail.com'

// Contas de exemplo já assinantes (as do modo demonstração e de `npm run db:seed -- --demo`).
function exemplos() {
  const dia = (n) => new Date(Date.now() - n * 86400000).toISOString()
  return {
    assinaturas: {
      'lucia@exemplo.com': { vendedor: { plano: 'avancado', desde: dia(40), origem: 'pagamento' } },
      'marcos@exemplo.com': { vendedor: { plano: 'basico', desde: dia(35), origem: 'pagamento' } },
      'rita@exemplo.com': { vendedor: { plano: 'basico', desde: dia(20), origem: 'gratuidade' } },
    },
    nomes: {
      'lucia@exemplo.com': 'Lúcia Ferreira',
      'marcos@exemplo.com': 'Marcos Lima',
      'rita@exemplo.com': 'Rita Barbosa',
    },
  }
}

let cache = null
const ouvintes = new Set()

function base() {
  if (!cache) {
    try {
      cache = JSON.parse(localStorage.getItem(CHAVE))
    } catch {
      cache = null
    }
    if (!cache || !cache.assinaturas) cache = exemplos()
  }
  return cache
}
function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(cache))
  } catch {
    /* sem armazenamento: vale até recarregar a página */
  }
  ouvintes.forEach((cb) => cb())
}

const chave = (email) => String(email || '').trim().toLowerCase()

export function aoMudarAssinaturas(cb) {
  ouvintes.add(cb)
  return () => ouvintes.delete(cb)
}

/** Volta as assinaturas aos exemplos (usado por "Restaurar dados de exemplo"). */
export function restaurarAssinaturas() {
  cache = exemplos()
  salvar()
}

/** Assinatura de um e-mail num público ('comprador' ou 'vendedor'), ou null. */
export function assinaturaDe(email, publico) {
  const a = base().assinaturas[chave(email)]?.[publico]
  if (!a) return null
  const plano = PLANOS[publico][a.plano]
  return { ...a, publico, ...plano, gratuita: a.origem === 'gratuidade', valorMensal: a.origem === 'gratuidade' ? 0 : plano.preco }
}

// ---------- Pedidos de plano (o cliente pede, a administração aprova) ----------

/** O cliente pede um plano; ele só vale depois que a administração aprovar no Painel ISAC. */
export function solicitarPlano({ email, nome, publico, plano }) {
  if (!PLANOS[publico]?.[plano]) throw new Error('Plano inválido.')
  const b = base()
  b.pedidosPlano ||= []
  const k = chave(email)
  // Um pedido em análise por pessoa e público: o novo substitui o anterior.
  b.pedidosPlano = b.pedidosPlano.filter((p) => !(p.email === k && p.publico === publico && p.status === 'em análise'))
  b.pedidosPlano.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email: k,
    nome: nome || b.nomes[k] || '',
    publico,
    plano,
    criado_em: new Date().toISOString(),
    status: 'em análise',
  })
  salvar()
}

export function listarPedidosPlano() {
  return [...(base().pedidosPlano || [])]
}

/** Último pedido da pessoa num público que ainda interessa a ela (em análise ou recusado). */
export function pedidoPlanoDe(email, publico) {
  const k = chave(email)
  const ultimo = (base().pedidosPlano || []).find((p) => p.email === k && p.publico === publico)
  return ultimo && ultimo.status !== 'aprovado' ? ultimo : null
}

/** A administração aprova: o plano pedido passa a valer (pagamento simulado). */
export function aprovarPedidoPlano(id) {
  const p = base().pedidosPlano?.find((x) => x.id === id)
  if (!p || p.status !== 'em análise') return
  assinar({ email: p.email, nome: p.nome, publico: p.publico, plano: p.plano })
  p.status = 'aprovado'
  p.decidido_em = new Date().toISOString()
  salvar()
}

export function recusarPedidoPlano(id) {
  const p = base().pedidosPlano?.find((x) => x.id === id)
  if (!p || p.status !== 'em análise') return
  p.status = 'recusado'
  p.decidido_em = new Date().toISOString()
  salvar()
}

/** Assina (ou troca de plano) direto. Uso interno da aprovação; pagamento simulado. */
export function assinar({ email, nome, publico, plano }) {
  if (!PLANOS[publico]?.[plano]) throw new Error('Plano inválido.')
  const b = base()
  const k = chave(email)
  const atual = b.assinaturas[k]?.[publico]
  b.assinaturas[k] = {
    ...b.assinaturas[k],
    // Quem tem gratuidade e escolhe outro plano passa a pagar por ele.
    [publico]: { plano, desde: atual?.plano === plano ? atual.desde : new Date().toISOString(), origem: 'pagamento' },
  }
  if (nome) b.nomes[k] = nome
  salvar()
}

export function cancelarAssinatura(email, publico) {
  const b = base()
  const k = chave(email)
  if (b.assinaturas[k]) delete b.assinaturas[k][publico]
  salvar()
}

/** Concedida pela equipe do ISAC depois de conferir o pedido de gratuidade. */
export function concederGratuidade({ email, nome, publico, plano = 'basico' }) {
  const k = chave(email)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)) throw new Error('Informe um e-mail válido.')
  if (!PLANOS[publico]?.[plano]) throw new Error('Plano inválido.')
  const b = base()
  b.assinaturas[k] = { ...b.assinaturas[k], [publico]: { plano, desde: new Date().toISOString(), origem: 'gratuidade' } }
  if (nome) b.nomes[k] = nome
  salvar()
}

// ---------- Pedidos de gratuidade (cópia local para o Painel ISAC) ----------

export function registrarPedidoGratuidade({ email, nome, publico, rendaPorPessoa, beneficio }) {
  const b = base()
  b.pedidosGratuidade ||= []
  b.pedidosGratuidade.unshift({
    id: String(Date.now()),
    email: chave(email),
    nome,
    publico,
    rendaPorPessoa,
    beneficio,
    criado_em: new Date().toISOString(),
    status: 'em análise',
  })
  salvar()
}

export function listarPedidosGratuidade() {
  return [...(base().pedidosGratuidade || [])]
}

/** Aprova um pedido: concede o plano básico gratuito ao e-mail informado. */
export function aprovarPedidoGratuidade(id) {
  const p = base().pedidosGratuidade?.find((x) => x.id === id)
  if (!p) return
  concederGratuidade({ email: p.email, nome: p.nome, publico: p.publico })
  p.status = 'aprovado'
  salvar()
}

export function recusarPedidoGratuidade(id) {
  const p = base().pedidosGratuidade?.find((x) => x.id === id)
  if (!p) return
  p.status = 'recusado'
  salvar()
}

/** Lista para o Painel ISAC, com a receita mensal recorrente. */
export function listarAssinaturas() {
  const b = base()
  const linhas = []
  for (const [email, porPublico] of Object.entries(b.assinaturas)) {
    for (const publico of Object.keys(PUBLICOS)) {
      // nome da pessoa depois do spread: assinaturaDe() também traz o nome do plano.
      if (porPublico?.[publico]) linhas.push({ email, ...assinaturaDe(email, publico), nome: b.nomes[email] || '' })
    }
  }
  linhas.sort((a, b2) => b2.desde.localeCompare(a.desde))
  const receitaMensal = Math.round(linhas.reduce((s, l) => s + l.valorMensal, 0) * 100) / 100
  return {
    linhas,
    receitaMensal,
    pagantes: linhas.filter((l) => !l.gratuita).length,
    gratuitas: linhas.filter((l) => l.gratuita).length,
  }
}

// ---------- Validações do formulário de gratuidade ----------

const digitos = (s) => String(s || '').replace(/\D/g, '')

/** CPF com dígitos verificadores corretos. */
export function cpfValido(valor) {
  const c = digitos(valor)
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false
  for (const t of [9, 10]) {
    let soma = 0
    for (let i = 0; i < t; i++) soma += Number(c[i]) * (t + 1 - i)
    const dv = ((soma * 10) % 11) % 10
    if (dv !== Number(c[t])) return false
  }
  return true
}

/** NIS/PIS/NIT (número do CadÚnico) com dígito verificador correto. */
export function nisValido(valor) {
  const n = digitos(valor)
  if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false
  const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const soma = pesos.reduce((s, p, i) => s + p * Number(n[i]), 0)
  const resto = 11 - (soma % 11)
  const dv = resto >= 10 ? 0 : resto
  return dv === Number(n[10])
}

export function rendaPerCapita(rendaFamiliar, pessoas) {
  const r = Number(rendaFamiliar)
  const p = Number(pessoas)
  if (!Number.isFinite(r) || r < 0 || !Number.isInteger(p) || p < 1) return null
  return Math.round((r / p) * 100) / 100
}

/** Envia o pedido de gratuidade por e-mail (FormSubmit, sem servidor próprio). */
export async function enviarPedidoGratuidade(dados) {
  const resposta = await fetch(`https://formsubmit.co/ajax/${EMAIL_GRATUIDADE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      _subject: `ISAC Market – pedido de gratuidade: ${dados['Nome completo']}`,
      _template: 'table',
      _captcha: 'false',
      _replyto: dados['E-mail'],
      ...dados,
    }),
  })
  const corpo = await resposta.json().catch(() => ({}))
  if (!resposta.ok || String(corpo.success) === 'false') {
    throw new Error(corpo.message || 'Não foi possível enviar agora. Tente de novo em alguns minutos.')
  }
  return corpo
}
