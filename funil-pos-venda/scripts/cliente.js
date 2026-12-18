#!/usr/bin/env node
// Comando do funil pós-venda. Cria e atualiza clientes em clientes.json.
//
//   node scripts/cliente.js novo --nome "Clínica Lux" --contato "Marina" --marca criativos \
//        --fechou 2026-12-18 --meses 6 --trafego sim --dia-pagamento 18 --valor 2500
//   node scripts/cliente.js concluir <slug> <etapa> [--data AAAA-MM-DD] [--mes 2]
//   node scripts/cliente.js pago <slug> <número da parcela> [--data AAAA-MM-DD]
//   node scripts/cliente.js demanda <slug> "texto" [--prazo AAAA-MM-DD]
//   node scripts/cliente.js demanda-feita <slug> <número>
//   node scripts/cliente.js ver <slug>
//   node scripts/cliente.js status [--hoje AAAA-MM-DD]
//   node scripts/cliente.js remover <slug>

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as M from '../motor.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const FUNIL = JSON.parse(readFileSync(join(DIR, 'funil.json'), 'utf8'));
M.usarFeriados(FUNIL.feriados);
const ARQ = join(DIR, 'clientes.json');
const lerClientes = () => (existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : []);
const salvar = cs => writeFileSync(ARQ, JSON.stringify(cs, null, 2) + '\n');

const [cmd, ...rest] = process.argv.slice(2);
const pos = [], op = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) { const k = rest[i].slice(2); const v = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : 'sim'; op[k] = v; }
  else pos.push(rest[i]);
}
const hoje = op.hoje ? M.parse(op.hoje) : M.hojeLocal();
const dataOp = () => op.data || M.iso(hoje);
const sair = msg => { console.error(msg); process.exit(1); };
const achar = (cs, slug) => cs.find(c => c.slug === slug) || sair(`Cliente "${slug}" não encontrado. Use: node scripts/cliente.js status`);

function gerarPagamentos(c) {
  const f = M.parse(c.fechou), out = [];
  const primeiro = M.util(M.add(f, 2));
  const n = c.marca === 'sistemas' ? Math.max(1, c.parcelas || 1) : Math.max(1, c.meses);
  const dia = c.diaPagamento || primeiro.getDate();
  for (let k = 0; k < n; k++) {
    const v = k === 0 ? primeiro : M.addMeses(primeiro, k, dia);
    out.push({ ref: c.marca === 'sistemas' ? `Parcela ${k + 1}` : `Mês ${k + 1}`, vence: M.iso(v), valor: c.valor || null, pago: null });
  }
  return out;
}

function imprimirCronograma(c) {
  const r = M.resumo(FUNIL, c, hoje);
  const L = [];
  L.push(`\n${c.nome} · ${r.marca.nome} · fechou ${M.fmt(M.parse(c.fechou))} · hoje ${M.fmt(hoje)} (D+${r.dia})`);
  L.push(`Fase: ${FUNIL.fases.find(f => f.id === r.fase).nome}. ${r.hoje}`);
  L.push('\nLinha de chegada');
  for (const x of r.rows) {
    const quando = x.feito ? `feita ${M.curta(x.feito)}` : x.ini.getTime() === x.pz.getTime() ? M.fmt(x.pz) : `${M.fmt(x.ini)} a ${M.fmt(x.pz)}`;
    const marca = { feita: '[x]', agencia: '[>]', cliente: '[ ]', atrasada: '[!]', 'cliente-atrasado': '[~]', futura: '[ ]' }[x.k];
    L.push(`  ${marca} ${x.e.nome.padEnd(32)} ${quando}${x.atraso ? `  (${x.atraso} dia(s) além do prazo)` : ''}${x.pz > x.base && !x.feito ? '  previsão empurrada' : ''}`);
  }
  L.push('\nPróximos meses');
  for (const m of r.meses.slice(1)) L.push(`  Mês ${m.k}: produção a partir de ${M.fmt(m.producao)}, pronto até ${M.fmt(m.passos[m.passos.length - 1].pz)}, roda de ${M.curta(m.inicio)} a ${M.curta(m.fim)} · ${m.estado}`);
  L.push('\nPagamentos');
  for (const p of r.pagamentos) L.push(`  ${p.ref.padEnd(10)} ${M.fmt(p.v)}  ${p.pago ? `pago ${M.curta(M.parse(p.pago))}` : p.k}${p.valor ? `  R$ ${p.valor}` : ''}`);
  if (r.demandas.length) { L.push('\nDemandas à parte'); r.demandas.forEach(d => L.push(`  - ${d.texto}${d.prazo ? ` (até ${M.fmt(M.parse(d.prazo))})` : ''}`)); }
  if (r.msg) L.push(`\nMensagem pronta (sai só com o OK do Luiz):\n${r.msg}`);
  console.log(L.join('\n'));
}

const cs = lerClientes();

if (cmd === 'novo') {
  const marca = FUNIL.marcas.find(m => m.id === op.marca) || sair('Use --marca criativos, conteudos ou sistemas.');
  if (!op.nome) sair('Falta --nome.');
  const slug = M.slugify(`${op.nome} ${marca.id}`);
  if (cs.some(c => c.slug === slug)) sair(`Já existe o cliente ${slug}.`);
  const c = {
    slug, nome: op.nome, contato: op.contato || null, marca: marca.id,
    fechou: op.fechou || M.iso(hoje),
    meses: +(op.meses || (marca.id === 'sistemas' ? 6 : 6)),
    plano: op.plano || null, trafego: op.trafego === 'sim',
    valor: op.valor ? +op.valor : null, forma: op.forma || 'InfinitePay ou Pix',
    parcelas: op.parcelas ? +op.parcelas : null,
    diaPagamento: op['dia-pagamento'] ? +op['dia-pagamento'] : null,
    link: op.link || null, exemplo: op.exemplo === 'sim' || undefined,
    concluidas: { fechou: op.fechou || M.iso(hoje) }, ciclos: {}, demandas: []
  };
  c.pagamentos = gerarPagamentos(c);
  if (!c.diaPagamento) c.diaPagamento = M.parse(c.pagamentos[0].vence).getDate();
  cs.push(c); salvar(cs);
  const grupo = `${c.nome} x ${marca.nome}`;
  console.log(`Cliente criado: ${slug}`);
  console.log(`Grupo de WhatsApp: "${grupo}"`);
  console.log(`Descrição do grupo: Grupo oficial da ${c.nome} com a ${marca.nome}. Atendimento: ${FUNIL.ritmo.atendimento}`);
  const r = M.resumo(FUNIL, c, hoje);
  const g = marca.etapas.find(e => e.id === 'grupo');
  console.log(`\nBoas-vindas:\n${M.preencher(g.msg, c, r.ctx)}`);
  imprimirCronograma(c);
} else if (cmd === 'concluir') {
  const c = achar(cs, pos[0]); const id = pos[1] || sair('Falta a etapa.');
  if (op.mes && +op.mes > 1) {
    const marca = M.marcaDe(FUNIL, c);
    if (!marca.ciclo.passos.some(p => p.id === id)) sair(`Passos do mês: ${marca.ciclo.passos.map(p => p.id).join(', ')}`);
    c.ciclos = c.ciclos || {}; c.ciclos[op.mes] = { ...(c.ciclos[op.mes] || {}), [id]: dataOp() };
    // Mês pronto marca todos os passos do mês.
    if (id === 'pronto') marca.ciclo.passos.forEach(p => { c.ciclos[op.mes][p.id] ||= dataOp(); });
  } else {
    const marca = M.marcaDe(FUNIL, c);
    if (!marca.etapas.some(e => e.id === id)) sair(`Etapas: ${marca.etapas.map(e => e.id).join(', ')}`);
    c.concluidas[id] = dataOp();
  }
  salvar(cs); imprimirCronograma(c);
} else if (cmd === 'pago') {
  const c = achar(cs, pos[0]); const n = +pos[1] || 1;
  const p = c.pagamentos[n - 1] || sair('Parcela não existe.');
  p.pago = dataOp();
  // O dia do primeiro pagamento vira o dia fixo de todo mês.
  if (n === 1 && c.marca !== 'sistemas') {
    c.diaPagamento = M.parse(p.pago).getDate();
    c.pagamentos.forEach((q, i) => { if (i > 0 && !q.pago) q.vence = M.iso(M.addMeses(M.parse(p.pago), i, c.diaPagamento)); });
  }
  if (n === 1) c.concluidas.pagamento ||= p.pago;
  salvar(cs); imprimirCronograma(c);
} else if (cmd === 'demanda') {
  const c = achar(cs, pos[0]); if (!pos[1]) sair('Falta o texto da demanda.');
  c.demandas.push({ texto: pos[1], aberta: dataOp(), prazo: op.prazo || null, feita: null });
  salvar(cs); console.log(`Demanda à parte registrada para ${c.nome}.`);
} else if (cmd === 'demanda-feita') {
  const c = achar(cs, pos[0]); const abertas = c.demandas.filter(d => !d.feita);
  const d = abertas[(+pos[1] || 1) - 1] || sair('Demanda não encontrada.');
  d.feita = dataOp(); salvar(cs); console.log(`Demanda concluída: ${d.texto}`);
} else if (cmd === 'ver') {
  imprimirCronograma(achar(cs, pos[0]));
} else if (cmd === 'remover') {
  const c = achar(cs, pos[0]); salvar(cs.filter(x => x !== c)); console.log(`Removido: ${c.slug}`);
} else if (cmd === 'status') {
  const lista = M.central(FUNIL, cs, hoje);
  let fase = null;
  console.log(`Central · ${M.fmt(hoje)}`);
  for (const r of lista) {
    if (r.fase !== fase) { fase = r.fase; console.log(`\n${FUNIL.fases.find(f => f.id === fase).nome}`); }
    console.log(`  ${r.cli.nome} (${r.marca.nome}, D+${r.dia}) · ${r.hoje}`);
    r.ag.forEach(x => console.log(`     agência: ${x.e.nome} até ${M.curta(x.pz)}${x.atraso ? ` · ${x.atraso} dia(s) atrasada` : ''}`));
    r.cl.forEach(x => console.log(`     cliente: ${x.e.nome} até ${M.curta(x.pz)}${x.atraso ? ` · ${x.atraso} dia(s) além do prazo` : ''}`));
    r.pgLate.forEach(p => console.log(`     pagamento: ${p.ref} venceu ${M.curta(p.v)}`));
    r.demandas.forEach(d => console.log(`     demanda à parte: ${d.texto}`));
  }
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 13).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
}
