import { expect, test } from 'vitest'
import { lerPreco } from '../format'

test('lerPreco entende o formato brasileiro', () => {
  expect(lerPreco('25')).toBe(25)
  expect(lerPreco('25,5')).toBe(25.5)
  expect(lerPreco('25.50')).toBe(25.5)
  expect(lerPreco('1.234,56')).toBe(1234.56)
  expect(lerPreco('1.234')).toBe(1234)
  expect(lerPreco(' R$ 12,00 ')).toBe(12)
})

test('lerPreco recusa o que não é número', () => {
  expect(lerPreco('')).toBeNaN()
  expect(lerPreco('abc')).toBeNaN()
  expect(lerPreco('12,3,4')).toBeNaN()
  expect(lerPreco('-5')).toBeNaN()
})
