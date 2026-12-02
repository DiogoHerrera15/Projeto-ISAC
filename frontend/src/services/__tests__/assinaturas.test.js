import { beforeEach, expect, test } from 'vitest'
import {
  LIMITE_RENDA_PER_CAPITA,
  assinar,
  assinaturaDe,
  concederGratuidade,
  cpfValido,
  listarAssinaturas,
  nisValido,
  rendaPerCapita,
  restaurarAssinaturas,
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
