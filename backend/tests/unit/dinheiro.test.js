import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDinheiro, formatarDinheiro, calcularItem } from '../../src/shared/dinheiro.js'

test('subtotal do item fica todo com a loja (sem comissão)', () => {
  const item = calcularItem(parseDinheiro('0.10'), 3)
  assert.deepEqual(Object.keys(item), ['subtotal'])
  assert.equal(formatarDinheiro(item.subtotal), '0.30')
})

test('limites e formatos inválidos', () => {
  assert.equal(formatarDinheiro(parseDinheiro('9999999999.99')), '9999999999.99')
  for (const input of ['NaN', 'Infinity', '1e3', '1.001', '-1.00', '10000000000.00']) {
    assert.throws(() => parseDinheiro(input))
  }
  assert.throws(() => calcularItem(100n, 1000))
  assert.throws(() => calcularItem(0n, 1))
})
