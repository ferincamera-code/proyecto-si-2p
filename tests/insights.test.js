// HU-14 Asistente: pre-computed context and answers by rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerByRules, buildContext, MAX_CONTEXT_CHARS } from '../mobile/src/core/insights.js';
import { periodStart, salesSince, topSellers } from '../mobile/src/core/sales.js';
import { NOW, products, sales } from './fixtures.js';

const ctx = () => buildContext({ products: products(), sales: sales(), threshold: 3, now: NOW });

test('HU-14 C1: "¿Cuántas faldas short quedan en talla M?" responde 4 con el detalle por color', () => {
  const { text } = answerByRules('¿Cuántas faldas short quedan en talla M?', ctx());
  assert.match(text, /Quedan 4 unidades de Falda short en talla M/);
  assert.match(text, /Beige 4, Negro 0/);
});

test('HU-14 C2: lo más vendido esta semana coincide con el cálculo de la app', () => {
  const expected = topSellers(salesSince(sales(), periodStart('week', NOW)), products())[0];
  const { text } = answerByRules('¿Cuál fue la prenda más vendida esta semana?', ctx());
  assert.ok(text.includes(`${expected.name}: ${expected.units} unidades`), text);
  assert.deepEqual(ctx().ventas.semana.top_prendas[0], { prenda: expected.name, unidades: expected.units, total: expected.total });
});

test('HU-14 C3: lo que no está en los datos se responde sin inventar cifras', () => {
  for (const q of ['¿Cuánto vendió la competencia?', '¿Cuál es el celular de María?']) {
    const { text } = answerByRules(q, ctx());
    assert.match(text, /No tengo esa información/);
    assert.doesNotMatch(text, /\d/);
  }
});

test('HU-14 C5: el contexto nunca incluye nombres ni celulares de clientas', () => {
  const json = JSON.stringify(ctx());
  assert.ok(!json.includes('María Ejemplo'));
  assert.ok(!/09\d{8}/.test(json));
  assert.ok(!json.includes('customer'));
});

test('el contexto no supera 60 KB aunque haya muchas prendas', () => {
  const many = Array.from({ length: 900 }, (_, i) => ({
    id: 1000 + i, name: `Prenda de prueba número ${i}`, category: 'blusa', price: 20, active: true,
    variants: ['XS', 'S', 'M', 'L', 'XL'].map((size, k) => ({ id: 100000 + i * 10 + k, size, color: 'Negro', stock: 5, active: true })),
  }));
  const big = buildContext({ products: many, sales: [], threshold: 3, now: NOW });
  assert.ok(JSON.stringify(big).length <= MAX_CONTEXT_CHARS);
  assert.ok(big.nota);
});

test('HU-14 C4: el modo por reglas responde agotados y ventas de hoy', () => {
  assert.match(answerByRules('¿Qué se agotó?', ctx()).text, /Falda short M \/ Negro/);
  assert.match(answerByRules('¿Cuánto se vendió hoy?', ctx()).text, /1 venta por \$35,00/);
});
