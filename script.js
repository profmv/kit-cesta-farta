const root = document.documentElement;
const page = document.body.dataset.page;
const nav = document.querySelector('#mainNav');
const menuButton = document.querySelector('#menuButton');
const themeButton = document.querySelector('#themeButton');
const readingBar = document.querySelector('#readingBar');
const savedTheme = localStorage.getItem('cestafarta-theme');

if (savedTheme === 'dark') root.dataset.theme = 'dark';

themeButton?.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  localStorage.setItem('cestafarta-theme', dark ? 'dark' : 'light');
});

menuButton?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});

nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

window.addEventListener('scroll', () => {
  if (!readingBar) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  readingBar.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
}, { passive: true });

let toastTimer;
document.querySelectorAll('.copy-button').forEach(button => {
  button.addEventListener('click', async () => {
    const code = button.closest('.dax-card')?.querySelector('code')?.innerText || '';
    try { await navigator.clipboard.writeText(code); } catch { return; }
    const toast = document.querySelector('#toast');
    if (!toast) return;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  });
});

const glossaryEntries = [
  { aliases: ['grão', 'grãos'], slug: 'grao', label: 'Grão', tip: 'Grão: o que uma linha representa. Na V1, uma linha representa um item de venda.' },
  { aliases: ['normalizar', 'normalização'], slug: 'normalizacao', label: 'Normalização', tip: 'Normalização: separar dados repetidos em entidades próprias antes de relacionar e medir.' },
  { aliases: ['dimensão', 'dimensões'], slug: 'dimensao', label: 'Dimensão', tip: 'Dimensão: tabela descritiva que filtra a análise, como Cliente, Produto ou Loja.' },
  { aliases: ['tabela fato', 'fato'], slug: 'fato', label: 'Tabela fato', tip: 'Tabela fato: reúne eventos e valores mensuráveis, como Vendas e Itens de Venda.' },
  { aliases: ['PK'], slug: 'pk', label: 'PK', tip: 'PK significa Primary Key (chave primária): identifica um registro sem repetição.' },
  { aliases: ['FK', 'FKs'], slug: 'fk', label: 'FK', tip: 'FK significa Foreign Key (chave estrangeira): aponta para a chave de outra tabela.' },
  { aliases: ['DAX'], slug: 'dax', label: 'DAX', tip: 'DAX significa Data Analysis Expressions: linguagem de medidas analíticas.' },
  { aliases: ['KPI', 'KPIs'], slug: 'kpi', label: 'KPI', tip: 'KPI significa Key Performance Indicator: indicador-chave de desempenho.' },
  { aliases: ['ticket médio'], slug: 'ticket-medio', label: 'Ticket médio', tip: 'Ticket médio: faturamento dividido pela quantidade de vendas concluídas.' },
  { aliases: ['margem bruta'], slug: 'margem-bruta', label: 'Margem bruta', tip: 'Margem bruta: parcela que sobra da venda depois do custo dos produtos.' },
  { aliases: ['ETL'], slug: 'etl', label: 'ETL', tip: 'ETL significa Extract, Transform, Load: extrair, transformar e carregar dados.' },
  { aliases: ['duplicatas', 'duplicata'], slug: 'duplicata', label: 'Duplicata', tip: 'Duplicata: registro repetido; só remova depois de definir a chave correta.' },
  { aliases: ['chaves', 'chave'], slug: 'chave', label: 'Chave', tip: 'Chave: campo usado para identificar ou relacionar registros; espaços extras quebram relações.' },
  { aliases: ['Text.Trim'], slug: 'text-trim', label: 'Text.Trim', tip: 'Text.Trim: função que remove espaços no começo e no fim do texto.' },
  { aliases: ['localidade'], slug: 'localidade', label: 'Localidade', tip: 'Localidade: ajuda a interpretar formatos de data e número no padrão brasileiro.' },
  { aliases: ['nulos', 'nulo'], slug: 'nulo', label: 'Nulo', tip: 'Nulo: ausência de valor; no caso, pode ser uma regra de negócio, não um erro.' }
];

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function addGlossaryLinks() {
  if (page === 'glossary') return;
  const main = document.querySelector('main');
  if (!main) return;
  const aliasMap = new Map();
  glossaryEntries.forEach(entry => entry.aliases.forEach(alias => aliasMap.set(alias.toLocaleLowerCase('pt-BR'), entry)));
  const aliases = [...aliasMap.keys()].sort((a, b) => b.length - a.length).map(escapeRegex);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(${aliases.join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, { acceptNode(node) {
    if (!node.nodeValue.trim() || node.parentElement?.closest('a, code, button, input, .term-tooltip, script')) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  const linked = new Set();
  nodes.forEach(node => {
    pattern.lastIndex = 0;
    const text = node.nodeValue; let cursor = 0; let match; let changed = false;
    const fragment = document.createDocumentFragment();
    while ((match = pattern.exec(text))) {
      const entry = aliasMap.get(match[0].toLocaleLowerCase('pt-BR'));
      const section = node.parentElement?.closest('section')?.id || 'main';
      if (linked.has(`${section}:${entry.slug}`)) continue;
      fragment.append(text.slice(cursor, match.index));
      const link = document.createElement('a');
      link.className = 'term-link'; link.href = `glossario.html#${entry.slug}`;
      link.dataset.term = entry.label; link.dataset.tip = entry.tip; link.textContent = match[0];
      link.setAttribute('aria-label', `${match[0]} — ${entry.tip}`);
      fragment.append(link); cursor = match.index + match[0].length; linked.add(`${section}:${entry.slug}`); changed = true;
    }
    if (changed) { fragment.append(text.slice(cursor)); node.replaceWith(fragment); }
  });
}

function enableTooltips() {
  const links = document.querySelectorAll('.term-link'); if (!links.length) return;
  const tooltip = document.createElement('div'); tooltip.className = 'term-tooltip'; tooltip.setAttribute('role', 'tooltip'); document.body.append(tooltip);
  const show = link => { tooltip.innerHTML = `<strong>${link.dataset.term}</strong><span>${link.dataset.tip}</span>`; tooltip.classList.add('visible'); const rect = link.getBoundingClientRect(); const tipRect = tooltip.getBoundingClientRect(); const left = Math.min(innerWidth - tipRect.width - 12, Math.max(12, rect.left + rect.width / 2 - tipRect.width / 2)); const above = rect.top - tipRect.height - 10; tooltip.style.left = `${left}px`; tooltip.style.top = `${above > 8 ? above : rect.bottom + 10}px`; };
  const hide = () => tooltip.classList.remove('visible');
  links.forEach(link => { link.addEventListener('pointerenter', () => show(link)); link.addEventListener('pointerleave', hide); link.addEventListener('focus', () => show(link)); link.addEventListener('blur', hide); });
}

addGlossaryLinks();
enableTooltips();

if (page === 'glossary') {
  const search = document.querySelector('#glossarySearch');
  const cards = [...document.querySelectorAll('.glossary-card')];
  const empty = document.querySelector('#glossaryEmpty');
  search?.addEventListener('input', () => {
    const query = search.value.toLocaleLowerCase('pt-BR').trim(); let visible = 0;
    cards.forEach(card => { const matches = !query || card.textContent.toLocaleLowerCase('pt-BR').includes(query); card.hidden = !matches; if (matches) visible += 1; });
    document.querySelectorAll('.glossary-group').forEach(group => { group.hidden = ![...group.querySelectorAll('.glossary-card')].some(card => !card.hidden); });
    if (empty) empty.hidden = visible !== 0;
  });
}

const checks = [...document.querySelectorAll('#checklist input')];
const checkProgress = document.querySelector('#checkProgress');
function updateChecklist() { const done = checks.filter(check => check.checked).length; if (checkProgress) checkProgress.textContent = `${done}/${checks.length}`; }
checks.forEach((check, index) => { check.checked = localStorage.getItem(`cestafarta-check-${index}`) === 'true'; check.addEventListener('change', () => { localStorage.setItem(`cestafarta-check-${index}`, String(check.checked)); updateChecklist(); }); });
updateChecklist();
