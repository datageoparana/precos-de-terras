// Injeta no index.html, no build, um bloco estático com a mediana estadual do
// preço de terras do ano mais recente (public/data/detailed.json) e troca
// __ANO_DERAL__ nas meta tags. Buscas como "deral preço de terras" mostravam o
// painel sem cliques: o Google via só o casco do React. O data-pipeline
// dispara o deploy quando entra o ano novo, então o bloco acompanha.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DETAILED = fileURLToPath(new URL('./public/data/detailed.json', import.meta.url));
const LABELS = {
  'A-I': 'Lavoura, aptidão boa (classe I)',
  'A-II': 'Lavoura, aptidão boa (classe II)',
  'A-III': 'Lavoura, aptidão regular (classe III)',
  'A-IV': 'Lavoura, aptidão restrita (classe IV)',
  'B-V': 'Pastagem plantada (classe V)',
  'B-VI': 'Pastagem plantada (classe VI)',
  'B-VII': 'Silvicultura e pastagem natural (classe VII)',
  'C-VIII': 'Preservação da flora (classe VIII)',
};
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function summarize(records) {
  const rows = records.filter((r) => r.nivel === 'Municipio' && r.preco > 0);
  const ano = Math.max(...rows.map((r) => r.ano));
  const bySub = new Map();
  for (const r of rows) {
    if (r.ano !== ano) continue;
    if (!bySub.has(r.subcategoria)) bySub.set(r.subcategoria, []);
    bySub.get(r.subcategoria).push(r.preco);
  }
  const classes = Object.keys(LABELS)
    .filter((k) => bySub.has(k))
    .map((k) => ({ k, label: LABELS[k], mediana: median(bySub.get(k)), n: bySub.get(k).length }));
  return { ano, anoMin: Math.min(...rows.map((r) => r.ano)), classes };
}

export function renderSnapshot({ ano, anoMin, classes }) {
  const items = classes
    .map((c) => `<li style="white-space:nowrap">${c.label}: <strong>${brl.format(c.mediana)}/ha</strong> <span style="opacity:.65">(${c.n} municípios)</span></li>`)
    .join('');
  return `<section id="preco-terras-ano" aria-labelledby="preco-terras-ano-h" style="max-width:80rem;margin:0 auto;padding:12px 16px 4px;color:#14110c;font:13px/1.5 'IBM Plex Sans',system-ui,sans-serif">
<h2 id="preco-terras-ano-h" style="font-size:15px;font-weight:600;margin:0 0 4px">Preço de terras DERAL ${ano} no Paraná: mediana estadual do hectare por classe de uso</h2>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:2px 18px">${items}</ul>
<p style="margin:4px 0 0;font-size:12px;opacity:.7">Fonte: levantamento anual de preços de terras do DERAL/SEAB. Mediana entre os municípios com preço informado; valores por município, região e a série desde ${anoMin} no painel abaixo.</p>
</section>`;
}

export default function seoSnapshot() {
  return {
    name: 'seo-snapshot',
    transformIndexHtml(html) {
      const summary = summarize(JSON.parse(readFileSync(DETAILED, 'utf8')));
      if (!summary.classes.length) throw new Error('seo-snapshot: detailed.json sem preços do ano mais recente');
      if (!html.includes('<div id="root"></div>')) throw new Error('seo-snapshot: <div id="root"></div> não encontrado');
      return html
        .replaceAll('__ANO_DERAL__', String(summary.ano))
        .replace('<div id="root"></div>', `${renderSnapshot(summary)}\n    <div id="root"></div>`);
    },
  };
}
