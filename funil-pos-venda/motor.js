// Motor do funil: calcula datas, estados e prioridade de cada cliente.
// Usado pela página (navegador) e pelo comando scripts/cliente.js (Node).

const pad = n => String(n).padStart(2, '0');
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const diff = (a, b) => Math.round((a - b) / 864e5);
// Domingo e feriado nacional não têm atendimento: a data passa para o próximo dia.
let FERIADOS = new Set();
export const usarFeriados = lista => { FERIADOS = new Set(lista || []); };
export const util = d => { while (d.getDay() === 0 || FERIADOS.has(iso(d))) d = add(d, 1); return d; };
export const fmt = d => `${DIAS[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
export const curta = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
export const hojeLocal = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
export const addMeses = (d, k, dia = d.getDate()) => {
  const fim = new Date(d.getFullYear(), d.getMonth() + k + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + k, Math.min(dia, fim));
};

export const marcaDe = (funil, cli) => funil.marcas.find(m => m.id === cli.marca);

function estado(dono, feito, ini, pz, hoje) {
  if (feito) return 'feita';
  if (hoje < ini) return 'futura';
  if (hoje > pz) return dono === 'agencia' ? 'atrasada' : 'cliente-atrasado';
  return dono;
}

// Linha de implantação com datas reais e previsão.
// Etapa do cliente atrasada empurra as seguintes; etapa com naoTrava não empurra.
export function linha(marca, cli, hoje) {
  const f = parse(cli.fechou), feitas = cli.concluidas || {};
  const rows = [];
  marca.etapas.forEach((e, i) => {
    let sh = 0;
    rows.forEach((r, j) => { if (!r.e.naoTrava && r.e.prazo < e.prazo) sh = Math.max(sh, r.slip); });
    const ini = util(add(f, e.inicio + sh)), pz = util(add(f, e.prazo + sh)), base = util(add(f, e.prazo));
    const feito = feitas[e.id] ? parse(feitas[e.id]) : null;
    const fim = feito || (hoje > pz ? hoje : pz);
    const k = estado(e.dono, feito, ini, pz, hoje);
    rows.push({ e, i, ini, pz, base, feito, k, slip: Math.max(0, diff(fim, base)), atraso: k === 'atrasada' || k === 'cliente-atrasado' ? diff(hoje, pz) : 0 });
  });
  return rows;
}

// Meses de conteúdo (ou de manutenção, nos sistemas). O mês 1 começa no dia em que foi ao ar.
export function meses(marca, cli, rows, hoje) {
  const no = rows.find(r => r.e.id === 'noar');
  const m1 = no ? (no.feito || no.pz) : parse(cli.fechou);
  const n = Math.max(1, cli.meses || 6), out = [];
  const pronto1 = rows[rows.length - 1].k === 'feita';
  out.push({ k: 1, inicio: m1, fim: add(addMeses(m1, 1), -1), estado: pronto1 ? 'pronto' : 'implantacao', passos: [] });
  for (let k = 2; k <= n; k++) {
    const s = addMeses(m1, k - 1), prod = util(add(s, marca.ciclo.inicio));
    const feitos = (cli.ciclos || {})[k] || {};
    const passos = marca.ciclo.passos.map(p => {
      const pz = util(add(s, p.dia)), feito = feitos[p.id] ? parse(feitos[p.id]) : null;
      const k2 = estado(p.dono, feito, prod, pz, hoje);
      return { e: p, pz, ini: prod, feito, k: k2, atraso: k2 === 'atrasada' || k2 === 'cliente-atrasado' ? diff(hoje, pz) : 0 };
    });
    const tudo = passos.every(p => p.feito);
    out.push({ k, inicio: s, fim: add(addMeses(m1, k), -1), producao: prod, passos, estado: tudo ? 'pronto' : hoje < prod ? 'futuro' : 'producao' });
  }
  return out;
}

export function pagamentos(cli, hoje) {
  return (cli.pagamentos || []).map((p, i) => {
    const v = parse(p.vence);
    const k = p.pago ? 'pago' : hoje > v ? 'atrasado' : diff(v, hoje) <= 5 ? 'aberto' : 'futuro';
    return { ...p, n: i + 1, v, k, atraso: k === 'atrasado' ? diff(hoje, v) : 0 };
  });
}

// Troca as variáveis que o sistema já sabe. As outras ficam entre chaves.
export function preencher(msg, cli, ctx = {}) {
  const v = {
    nome: cli.contato || cli.nome, empresa: cli.nome, Cliente: cli.nome,
    dia_cobranca: cli.diaPagamento, link_cronograma: cli.link, ...ctx
  };
  return String(msg || '').replace(/\{([^}]+)\}/g, (all, k) => (v[k] !== undefined && v[k] !== null && v[k] !== '' ? v[k] : all));
}

export const FASES = { atraso: 0, implantacao: 1, producao: 2, pronto: 3 };

// Tudo o que a Central precisa saber de um cliente hoje.
export function resumo(funil, cli, hoje) {
  usarFeriados(funil.feriados);
  const marca = marcaDe(funil, cli);
  const rows = linha(marca, cli, hoje);
  const ms = meses(marca, cli, rows, hoje);
  const pg = pagamentos(cli, hoje);
  const implantado = rows[rows.length - 1].k === 'feita';
  const mesProd = implantado ? ms.find(m => m.estado === 'producao') : null;
  const itens = implantado ? (mesProd ? mesProd.passos : []) : rows;
  const abertas = itens.filter(r => !['feita', 'futura'].includes(r.k));
  const ag = abertas.filter(r => r.k === 'agencia' || r.k === 'atrasada');
  const cl = abertas.filter(r => r.k === 'cliente' || r.k === 'cliente-atrasado');
  const late = abertas.find(r => r.k === 'atrasada');
  const fase = late ? 'atraso' : !implantado ? 'implantacao' : mesProd ? 'producao' : 'pronto';
  const no = rows.find(r => r.e.id === 'noar');
  const prox = ms.find(m => m.k > 1 && m.estado === 'futuro');
  const ctx = {
    data_noar: no ? fmt(no.feito || no.pz) : undefined,
    data_fim_mes: fmt(ms[0].fim),
    data_proximo_mes: ms[1] ? fmt(ms[1].producao) : undefined
  };
  const pick = late || abertas.find(r => r.k === 'cliente-atrasado') || cl[0] || ag[0];
  if (pick) ctx.data_prazo = fmt(pick.pz);
  const pgLate = pg.filter(p => p.k === 'atrasado');
  let hoje_;
  if (late) hoje_ = `Resolver hoje: ${late.e.nome} passou do prazo (${fmt(late.pz)}).`;
  else if (ag.length) hoje_ = `Hoje é com a gente: ${ag.map(r => r.e.nome).join(' e ')}.`;
  else if (cl.length) hoje_ = `Esperando o cliente: ${cl[0].e.nome}. Mandar o lembrete.`;
  else if (fase === 'pronto') hoje_ = prox ? `Mês pronto. Só acompanhar o grupo. Produção do mês ${prox.k} começa em ${fmt(prox.producao)}.` : 'Mês pronto. Só acompanhar o grupo.';
  else { const nx = itens.find(r => r.k === 'futura'); hoje_ = nx ? `Próxima etapa: ${nx.e.nome}, em ${fmt(nx.ini)}.` : 'Nada para hoje.'; }
  const mes = mesProd ? mesProd.k : implantado ? (ms.slice().reverse().find(m => m.estado === 'pronto') || ms[0]).k : 1;
  return {
    cli, marca, rows, meses: ms, pagamentos: pg, fase, ordem: FASES[fase], mes, mesProd,
    dia: diff(hoje, parse(cli.fechou)), itens, ag, cl, late, hoje: hoje_,
    pgLate, proximoMes: prox, ctx,
    msg: pick ? preencher(pick.e.msg || '', cli, ctx) : '',
    prazo: abertas.length ? Math.min(...abertas.map(r => +r.pz)) : Infinity,
    demandas: (cli.demandas || []).filter(d => !d.feita)
  };
}

export function central(funil, clientes, hoje) {
  return clientes.map(c => resumo(funil, c, hoje)).sort((a, b) => a.ordem - b.ordem || a.prazo - b.prazo || a.cli.nome.localeCompare(b.cli.nome));
}

export const slugify = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
