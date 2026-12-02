import { beforeEach, expect, test } from 'vitest'
import {
  LIMITE_RENDA_PER_CAPITA,
  aprovarPedidoPlano,
  assinar,
  assinaturaDe,
  concederGratuidade,
  cpfValido,
  listarAssinaturas,
  listarPedidosPlano,
  pedidoPlanoDe,
  recusarPedidoPlano,
  nisValido,
  rendaPerCapita,
  restaurarAssinaturas,
  solicitarPlano,
} from '../assinaturas'

beforeEach(() => restaurarAssinaturas())

test('valida CPF pelos dígitos verificadores', () => {
  expect(cpfValido('529.982.247-25')).toBe(true)
  expect(cpfValido('529.982.247-24')).toBe(false)
  expect(cpfValido('111.111.111-11')).toBe(false)
})

test('valida NIS pelo dígito verificador', () => {
  expect(nisValido('120.54582.78-8')).toBe(true)
  expect(nisValido('120.54582.78-7')).toBe(false)
  expect(nisValido('123')).toBe(false)
})

test('renda por pessoa e limite de meio salário mínimo', () => {
  expect(LIMITE_RENDA_PER_CAPITA).toBe(810.5)
  expect(rendaPerCapita(1600, 4)).toBe(400)
  expect(rendaPerCapita(1000, 0)).toBeNull()
})

test('assinatura paga entra na receita; gratuidade não', () => {
  const antes = listarAssinaturas().receitaMensal
  assinar({ email: 'Ana@Exemplo.com', publico: 'comprador', plano: 'avancado' })
  expect(assinaturaDe('ana@exemplo.com', 'comprador').nome).toBe('Vizinho+')
  expect(listarAssinaturas().receitaMensal).toBeCloseTo(antes + 9.9)
  concederGratuidade({ email: 'ze@exemplo.com', publico: 'vendedor' })
  expect(assinaturaDe('ze@exemplo.com', 'vendedor')).toMatchObject({ gratuita: true, valorMensal: 0 })
  expect(listarAssinaturas().receitaMensal).toBeCloseTo(antes + 9.9)
})

test('a lista do painel mostra o nome da pessoa, não o do plano', () => {
  const lucia = listarAssinaturas().linhas.find((l) => l.email === 'lucia@exemplo.com')
  expect(lucia.nome).toBe('Lúcia Ferreira')
})

test('pedir um plano não ativa nada até a administração aprovar', () => {
  solicitarPlano({ email: 'Ana@Exemplo.com', nome: 'Ana Souza', publico: 'comprador', plano: 'avancado' })
  expect(assinaturaDe('ana@exemplo.com', 'comprador')).toBeNull()
  expect(pedidoPlanoDe('ana@exemplo.com', 'comprador')).toMatchObject({ plano: 'avancado', status: 'em análise' })
  const [pedido] = listarPedidosPlano()
  aprovarPedidoPlano(pedido.id)
  expect(assinaturaDe('ana@exemplo.com', 'comprador')).toMatchObject({ nome: 'Vizinho+', gratuita: false })
  expect(pedidoPlanoDe('ana@exemplo.com', 'comprador')).toBeNull()
})

test('pedido recusado não cria assinatura e um novo pedido substitui o que está em análise', () => {
  solicitarPlano({ email: 'ze@exemplo.com', publico: 'vendedor', plano: 'avancado' })
  solicitarPlano({ email: 'ze@exemplo.com', publico: 'vendedor', plano: 'basico' })
  expect(listarPedidosPlano().filter((p) => p.email === 'ze@exemplo.com')).toHaveLength(1)
  recusarPedidoPlano(listarPedidosPlano()[0].id)
  expect(assinaturaDe('ze@exemplo.com', 'vendedor')).toBeNull()
  expect(pedidoPlanoDe('ze@exemplo.com', 'vendedor').status).toBe('recusado')
})
