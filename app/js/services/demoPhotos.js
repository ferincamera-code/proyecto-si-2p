// Demo mode only: simple original illustrations used as product photos and as a sample transfer
// receipt, so the catalog can be shown before the business uploads real photos (Inventario → Editar).

const COLOR_HEX = {
  negro: '#2b2b2e', rojo: '#b3261e', beige: '#d9c4a3', blanco: '#f3efe7', lila: '#b6a1d8', rosa: '#f0a6c1',
  champagne: '#e8d6b0', camel: '#bf9668', azul: '#3d5a99', verde: '#5f8a5a',
};

const SHAPES = {
  vestido: 'M122 52 Q150 70 178 52 L194 84 L180 130 Q196 210 244 318 L56 318 Q104 210 120 130 L106 84 Z',
  falda: 'M98 96 L202 96 L246 302 Q150 324 54 302 Z',
  blusa: 'M112 62 Q150 84 188 62 L250 104 L230 146 L202 130 L202 292 L98 292 L98 130 L70 146 L50 104 Z',
  conjunto: 'M112 58 Q150 74 188 58 L200 150 L100 150 Z M100 166 L200 166 L232 304 L68 304 Z',
  corset: 'M102 70 Q150 92 198 70 L210 160 Q204 222 198 276 L102 276 Q96 222 90 160 Z',
  pantalon: 'M96 62 L204 62 L240 322 L172 322 L150 156 L128 322 L60 322 Z',
  body: 'M112 52 Q150 72 188 52 L204 84 L200 200 Q172 258 150 270 Q128 258 100 200 L96 84 Z',
  accesorio: 'M90 150 Q150 70 210 150 L226 290 L74 290 Z',
};

function colorHex(color) {
  return COLOR_HEX[String(color || '').toLowerCase()] || '#8b3a62';
}

const toDataUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

/** Illustration of a garment of the given category and color (300 × 360). */
export function garmentPhoto(category, color) {
  const fill = colorHex(color);
  const stroke = fill === '#f3efe7' ? '#bdb3a4' : 'rgba(0,0,0,.18)';
  const path = SHAPES[category] || SHAPES.accesorio;
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#faf3f6"/><stop offset="1" stop-color="#efe2e8"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
<rect width="300" height="360" fill="url(#bg)"/><ellipse cx="150" cy="332" rx="96" ry="10" fill="#000" opacity=".07"/>
<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
<path d="${path}" fill="url(#sh)"/></svg>`);
}

/** Sample transfer receipt for the demo orders. */
export function sampleReceipt(amount) {
  return toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420">
<rect width="300" height="420" fill="#fff"/><rect x="0" y="0" width="300" height="64" fill="#2f5d8a"/>
<text x="20" y="40" font-family="sans-serif" font-size="20" fill="#fff">Comprobante (ejemplo)</text>
<text x="20" y="110" font-family="sans-serif" font-size="14" fill="#555">Transferencia exitosa</text>
<text x="20" y="160" font-family="sans-serif" font-size="30" fill="#222">$${Number(amount).toFixed(2)}</text>
<text x="20" y="210" font-family="sans-serif" font-size="13" fill="#555">Destino: Banco de ejemplo</text>
<text x="20" y="235" font-family="sans-serif" font-size="13" fill="#555">Cuenta: 0000000000</text>
<text x="20" y="260" font-family="sans-serif" font-size="13" fill="#555">Referencia: DEMO-000123</text>
<text x="20" y="390" font-family="sans-serif" font-size="11" fill="#999">Imagen ficticia del modo demostración</text></svg>`);
}
