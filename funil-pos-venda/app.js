import * as M from './motor.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = n => (n ? 'D+' + n : 'D0');
const span = e => (e.inicio === e.prazo ? D(e.prazo) : D(e.inicio) + ' a ' + D(e.prazo));
const fmsg = m => esc(m).replace(/\{([^}]+)\}/g, '<var>{$1}</var>');
const TX = { criativos: '#141414', conteudos: '#ffffff', sistemas: '#ffffff' };
const STX = { feita: 'concluída', agencia: 'com a agência', cliente: 'com o cliente', atrasada: 'atrasada (nossa)', 'cliente-atrasado': 'cliente passou do prazo', futura: 'ainda não começou' };
const CLX = { feita: 'feito', agencia: 'em andamento', cliente: 'esperando você', atrasada: 'em andamento', 'cliente-atrasado': 'esperando você', futura: 'previsto' };
const FLAG = '<svg class="flag" viewBox="0 0 30 30" aria-hidden="true"><rect x="3" y="2" width="2.5" height="27" fill="#fff"/><g transform="translate(6 3)"><rect width="22" height="15" fill="#fff"/><g fill="#131313"><rect width="5.5" height="5"/><rect x="11" width="5.5" height="5"/><rect x="5.5" y="5" width="5.5" height="5"/><rect x="16.5" y="5" width="5.5" height="5"/><rect y="10" width="5.5" height="5"/><rect x="11" y="10" width="5.5" height="5"/></g></g></svg>';
const dot = k => `<span class="d ${k}" aria-hidden="true">${k === 'atrasada' ? '<b>!</b>' : ''}</span>`;
const cor = m => `--c:${esc(m.cor)};--on:${TX[m.id] || '#fff'}`;

let F = null, CL = [], msgs = [];
const hoje = M.hojeLocal();
const role = id => (F.papeis.find(p => p.id === id) || { nome: id }).nome;
const fase = id => F.fases.find(f => f.id === id);
const copy = m => { const i = msgs.push(m) - 1; return `<button class="cp" data-copy="${i}">Copiar</button>`; };
const theme = m => {
  const r = document.documentElement.style;
  r.setProperty('--c', m ? m.cor : '#FFC20E');
  r.setProperty('--on', m ? TX[m.id] || '#fff' : '#141414');
};

function tabs(cur) {
  const t = [{ id: 'central', nome: 'Central', cor: '#ffffff', tx: '#141414' }, ...F.marcas.map(m => ({ id: m.id, nome: m.nome, cor: m.cor, tx: TX[m.id] }))];
  $('#tabs').innerHTML = t.map(x => `<a href="#${x.id}" style="--t:${esc(x.cor)};--tx:${x.tx}" aria-current="${x.id === cur}"><i></i>${esc(x.nome)}</a>`).join('');
}
const secs = l => { $('#secs').innerHTML = l.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join(''); };

function track(items, labelFn) {
  const n = items.length;
  let last = -1; items.forEach((x, i) => { if (x.k === 'feita') last = i; });
  return `<div class="tw"><ol class="track" style="--n:${n}"><div class="rail"><span style="width:${last < 0 ? 0 : (last / (n - 1)) * 100}%"></span></div>${items.map((x, i) => `<li class="st">${i === n - 1 ? FLAG : ''}${labelFn(x, i)}</li>`).join('')}</ol></div>`;
}
const mini = items => `<div class="mini">${items.map((x, i) => (i ? `<i class="${items[i - 1].k === 'feita' && x.k !== 'futura' ? 'on' : ''}"></i>` : '') + dot(x.k)).join('')}</div>`;

/* ---------------- Central ---------------- */
function central() {
  theme(null); tabs('central'); secs([]);
  const lista = M.central(F, CL, hoje);
  const by = id => lista.filter(r => r.fase === id);
  const n = id => by(id).length;
  const card = r => {
    const li = x => `<li${x.k === 'atrasada' ? ' class="lt"' : ''}>${esc(x.e.nome)} · ${x.atraso ? `${x.atraso} ${x.atraso > 1 ? 'dias' : 'dia'} além do prazo` : `até ${M.curta(x.pz)}`}</li>`;
    const pg = r.pgLate.map(p => `<li class="lt">Pagamento ${esc(p.ref)} venceu ${M.curta(p.v)}</li>`).join('');
    const titulo = r.mesProd ? `mês ${r.mesProd.k} em produção` : `D+${r.dia}`;
    return `<article class="cc${r.late ? ' late' : ''}" style="${cor(r.marca)}">
      <div class="hd"><h3>${esc(r.cli.nome)}</h3><span class="chip">${esc(r.marca.nome)}</span><span class="note">${esc(titulo)}${r.cli.exemplo ? ' · exemplo' : ''}</span></div>
      ${mini(r.itens)}
      <p class="today${r.late ? ' alert' : ''}">${esc(r.hoje)}</p>
      <div class="cols">
        <div><h4>Falta da agência</h4>${r.ag.length ? `<ul>${r.ag.map(li).join('')}</ul>` : '<p class="none">Nada. Tudo o que era nosso está feito.</p>'}</div>
        <div><h4>Falta do cliente</h4>${r.cl.length || pg ? `<ul>${r.cl.map(li).join('')}${pg}</ul>` : '<p class="none">Nada pendente.</p>'}</div>
      </div>
      ${r.msg ? `<div class="msg"><div class="mh">Mensagem de hoje · sai só com o OK do Luiz${copy(r.msg)}</div><p>${fmsg(r.msg)}</p></div>` : ''}
      <a class="go" href="#${esc(r.cli.slug)}">Cronograma do cliente</a>
    </article>`;
  };
  const pronto = by('pronto').map(r => `<div class="cr" style="${cor(r.marca)}">
      <div class="hd"><b>${esc(r.cli.nome)}</b><span class="chip">${esc(r.marca.nome)}</span></div>
      <p>${esc(r.hoje)}${r.demandas.length ? ` ${r.demandas.length} ${r.demandas.length > 1 ? 'demandas' : 'demanda'} à parte.` : ''}${r.pgLate.length ? ` <span class="lt">Pagamento vencido.</span>` : ''}</p>
      <a class="go" href="#${esc(r.cli.slug)}">Cronograma</a></div>`).join('');
  const dem = lista.flatMap(r => r.demandas.map(d => ({ r, d }))).sort((a, b) => (a.d.prazo || '9') < (b.d.prazo || '9') ? -1 : 1);
  const pgs = lista.flatMap(r => r.pagamentos.filter(p => p.k === 'atrasado' || p.k === 'aberto').map(p => ({ r, p }))).sort((a, b) => a.p.v - b.p.v);
  const grp = (id, cls = '') => n(id) ? `<div class="grp"><h2 class="${cls}">${esc(fase(id).nome)} <small>${n(id)} ${n(id) > 1 ? 'clientes' : 'cliente'} · ${esc(fase(id).regra)}</small></h2><div class="cards">${by(id).map(card).join('')}</div></div>` : '';
  const ex = CL.some(c => c.exemplo);
  $('#app').innerHTML = `
  <section class="hero band"><div class="in">
    <h1>${n('atraso') ? `${n('atraso')} ${n('atraso') > 1 ? 'clientes precisam' : 'cliente precisa'} da gente hoje` : 'Nenhum atraso nosso hoje'}</h1>
    <p class="lead">${esc(M.fmt(hoje))}. Quem tem atraso nosso fica no topo. Quem está com o mês pronto desce e só precisa de acompanhamento no grupo.</p>
    <div class="kpis">
      <div><b class="${n('atraso') ? 'lt' : ''}">${n('atraso')}</b><span>resolver hoje</span></div>
      <div><b>${n('implantacao')}</b><span>em implantação</span></div>
      <div><b>${n('producao')}</b><span>mês em produção</span></div>
      <div><b>${n('pronto')}</b><span>mês pronto</span></div>
      <div><b>${dem.length}</b><span>demandas à parte</span></div>
    </div>
    ${ex ? '<p class="note" style="margin-top:16px">Os clientes desta Central são exemplos para mostrar como funciona. Remova-os quando entrarem os clientes reais.</p>' : ''}
  </div></section>
  <section class="band"><div class="in">
    ${lista.length ? '' : '<p class="empty">Nenhum cliente ainda. Use o comando de cliente novo.</p>'}
    ${grp('atraso', 'lt')}${grp('implantacao')}${grp('producao')}
    ${n('pronto') ? `<div class="grp"><h2>${esc(fase('pronto').nome)} <small>${n('pronto')} ${n('pronto') > 1 ? 'clientes' : 'cliente'}</small></h2><div>${pronto}</div></div>` : ''}
  </div></section>
  <section class="band alt"><div class="in grid2">
    <div><h2>Demandas à parte</h2><p class="intro">Pedidos fora da grade. Têm prazo próprio e não mexem na linha do cliente.</p>
      <div class="list">${dem.length ? dem.map(({ r, d }) => `<div><span class="w">${d.prazo ? esc(M.curta(M.parse(d.prazo))) : 'sem prazo'}</span><span>${esc(d.texto)}</span><span class="s">${esc(r.cli.nome)}</span></div>`).join('') : '<p class="empty">Nenhuma demanda aberta.</p>'}</div></div>
    <div><h2>Pagamentos</h2><p class="intro">Vencidos e os que vencem nos próximos 5 dias.</p>
      <div class="list">${pgs.length ? pgs.map(({ r, p }) => `<div><span class="w">${esc(M.curta(p.v))}</span><span>${esc(r.cli.nome)} · ${esc(p.ref)}</span><span class="s${p.k === 'atrasado' ? ' lt' : ''}">${p.k === 'atrasado' ? `vencido há ${p.atraso} ${p.atraso > 1 ? 'dias' : 'dia'}` : 'vence em breve'}</span></div>`).join('') : '<p class="empty">Nada vencendo.</p>'}</div></div>
  </div></section>`;
}

/* ---------------- Página do cliente ---------------- */
function cliente(c) {
  const r = M.resumo(F, c, hoje), m = r.marca;
  theme(m); tabs(''); secs([['agora', 'Agora'], ['datas', 'Próximas datas'], ['ordem', 'Ordem de criação'], ['pagamentos', 'Pagamentos'], ['meses', 'Meses']]);
  const fim = r.rows[r.rows.length - 1];
  const quando = x => x.feito ? `feito em ${M.curta(x.feito)}` : +x.ini === +x.pz ? M.fmt(x.pz) : `${M.curta(x.ini)} a ${M.curta(x.pz)}`;
  const pronto = fim.k === 'feita';
  const ultimo = r.meses.slice().reverse().find(x => x.estado === 'pronto');
  const h1 = !pronto ? `${c.nome}: seu 1º mês fica pronto em ${M.fmt(fim.pz)}` : `${c.nome}: mês ${ultimo ? ultimo.k : 1} pronto e agendado`;
  const ag = r.ag.map(x => `<li><b>${esc(x.e.nome)}</b><span>Previsto até ${esc(M.fmt(x.pz))}</span></li>`);
  const pgAb = r.pagamentos.filter(p => p.k === 'atrasado' || p.k === 'aberto');
  const cl = [...r.cl.map(x => `<li><b>${esc(x.e.nome)}</b><span>${esc(x.e.cliente || '')} Até ${esc(M.fmt(x.pz))}.</span></li>`),
    ...pgAb.map(p => `<li><b>Pagamento ${esc(p.ref)}</b><span>${p.k === 'atrasado' ? 'Venceu' : 'Vence'} em ${esc(M.fmt(p.v))}${p.valor ? ` · R$ ${esc(p.valor.toLocaleString('pt-BR'))}` : ''} · ${esc(c.forma || '')}</span></li>`)];
  // próximas datas: etapas e passos de mês ainda não feitos + pagamentos em aberto
  const fut = [
    ...r.rows.filter(x => !x.feito).map(x => ({ d: x.pz, t: x.e.nome, s: x.e.dono === 'cliente' ? 'com você' : 'com a gente' })),
    ...r.meses.slice(1).flatMap(ms => ms.passos.filter(p => !p.feito).map(p => ({ d: p.pz, t: `Mês ${ms.k}: ${p.e.nome}`, s: p.e.dono === 'cliente' ? 'com você' : 'com a gente' }))),
    ...r.pagamentos.filter(p => !p.pago).map(p => ({ d: p.v, t: `Pagamento ${p.ref}`, s: 'com você' }))
  ].sort((a, b) => a.d - b.d).slice(0, 12);
  const estMes = x => x.estado === 'pronto' ? 'pronto e agendado' : x.estado === 'producao' ? 'em produção' : x.estado === 'implantacao' ? 'em implantação' : 'previsto';
  $('#app').innerHTML = `
  <section class="hero band"><div class="in">
    <span class="chip">${esc(m.nome)}</span>
    <h1 style="margin-top:14px">${esc(h1)}</h1>
    <p class="lead">Olá${c.contato ? `, ${esc(c.contato)}` : ''}! Este é o seu cronograma. Começamos em ${esc(M.fmt(M.parse(c.fechou)))}, e hoje é ${esc(M.fmt(hoje))}. As datas são previstas: se uma etapa atrasar, as seguintes andam junto.</p>
    ${track(r.rows.map(x => ({ ...x, k: x.k === 'atrasada' ? 'agencia' : x.k })), x => `${dot(x.k)}<strong>${esc(x.e.nome)}</strong><small>${esc(quando(x))}</small><em class="${x.k}">${CLX[x.k]}</em>`)}
    ${c.exemplo ? '<p class="note">Cliente fictício, só para mostrar a página.</p>' : ''}
  </div></section>
  <section class="band" id="agora"><div class="in">
    <h2>Agora</h2><p class="intro">${pronto && !r.mesProd ? 'O seu mês está pronto e agendado. A gente segue acompanhando o grupo, e qualquer pedido a mais é só falar.' : 'O que está acontecendo hoje e o que depende de você.'}</p>
    <div class="now">
      <div><h3>O que estamos fazendo</h3>${ag.length ? `<ul>${ag.join('')}</ul>` : '<p>Nada pendente da nossa parte hoje.</p>'}</div>
      <div class="you"><h3>O que precisamos de você</h3>${cl.length ? `<ul>${cl.join('')}</ul>` : '<p>Nada agora. Obrigado!</p>'}</div>
    </div>
  </div></section>
  <section class="band alt" id="datas"><div class="in">
    <h2>Próximas datas</h2>
    <div class="list">${fut.length ? fut.map(x => `<div><span class="w">${esc(M.fmt(x.d))}</span><span>${esc(x.t)}</span><span class="s">${esc(x.s)}</span></div>`).join('') : '<p class="empty">Nenhuma data pendente.</p>'}</div>
  </div></section>
  <section class="band" id="ordem"><div class="in">
    <h2>Ordem do que vamos criar</h2><p class="intro">Primeiro a vitrine, depois o conteúdo. Cada passo usa o que foi aprovado no anterior.</p>
    <ol class="steps">${m.ordem.map(o => `<li><b>${esc(o.nome)}</b><p>${esc(o.itens)} ${esc(o.porque)}</p></li>`).join('')}</ol>
  </div></section>
  <section class="band alt" id="pagamentos"><div class="in">
    <h2>Pagamentos</h2><p class="intro">${m.id === 'sistemas' ? 'Conforme a proposta.' : `Sempre no dia ${esc(c.diaPagamento)} de cada mês, por ${esc(c.forma || 'InfinitePay ou Pix')}.`}${m.id === 'criativos' && c.trafego ? ' A verba de anúncio é paga direto à Meta, fora do plano.' : ''}</p>
    <div class="list">${r.pagamentos.map(p => `<div><span class="w">${esc(M.curta(p.v))}</span><span>${esc(p.ref)}${p.valor ? ` · R$ ${esc(p.valor.toLocaleString('pt-BR'))}` : ''}</span><span class="s${p.k === 'atrasado' ? ' lt' : ''}">${p.pago ? `pago em ${esc(M.curta(M.parse(p.pago)))}` : p.k === 'atrasado' ? 'vencido' : p.k === 'aberto' ? 'vence em breve' : 'previsto'}</span></div>`).join('')}</div>
  </div></section>
  <section class="band" id="meses"><div class="in">
    <h2>${m.id === 'sistemas' ? 'Meses de manutenção' : 'Seus meses de conteúdo'}</h2>
    <p class="intro">${esc(m.ciclo.nota)}</p>
    <div class="months">${r.meses.map(x => `<div class="${x.estado === 'producao' || (x.estado === 'implantacao') ? 'on' : ''}"><b>Mês ${x.k}</b><p>Roda de ${esc(M.curta(x.inicio))} a ${esc(M.curta(x.fim))}</p>${x.producao ? `<p>${m.id === 'sistemas' ? 'Revisão' : 'Produção a partir de'} ${esc(M.curta(m.id === 'sistemas' ? x.passos[0].pz : x.producao))}${m.id === 'sistemas' ? '' : ` · pronto até ${esc(M.curta(x.passos[x.passos.length - 1].pz))}`}</p>` : ''}<em>${estMes(x)}</em></div>`).join('')}</div>
  </div></section>`;
}

/* ---------------- Modelo da marca ---------------- */
function modelo(m) {
  theme(m); tabs(m.id);
  secs([['pista', 'Linha de chegada'], ['decisoes', 'Decisões'], ['ordem', 'Ordem de criação'], ['etapas', 'Etapas'], ['ciclo', 'Mês pronto'], ['depois', 'Rotina'], ['travas', 'Onde travava'], ['leitura', 'Como ler'], ['papeis', 'Quem faz o quê'], ['comando', 'Cliente novo']]);
  const fim = m.etapas[m.etapas.length - 1], no = m.etapas.find(e => e.id === 'noar');
  const tl = m.etapas.map(e => {
    const ag = e.dono === 'agencia';
    return `<li><div class="when">${span(e)}</div>${dot(ag ? 'pa' : 'cliente')}
      <div class="body">
        <div class="hd"><h3>${esc(e.nome)}</h3><span class="chip${ag ? '' : ' cl'}">${ag ? 'com a agência' : 'com o cliente'}</span>${e.naoTrava ? '<span class="note">não trava as seguintes</span>' : ''}</div>
        <p class="faz">${fmsg(e.faz)}</p>
        <dl><div><dt>O cliente faz</dt><dd>${esc(e.cliente)}</dd></div><div><dt>Concluída quando</dt><dd>${esc(e.concluida)}</dd></div><div><dt>Se passar do prazo</dt><dd>${esc(e.seAtrasar)}</dd></div></dl>
        <div class="who">${e.quem.map(q => `<span class="${q === 'cliente' ? 'cli' : ''}">${esc(role(q))}</span>`).join('')}</div>
        <div class="msg"><div class="mh">Mensagem da etapa${copy(e.msg)}</div><p>${fmsg(e.msg)}</p></div>
      </div></li>`;
  }).join('');
  const cyc = m.id === 'sistemas'
    ? `<div class="cyc"><div class="g"><b>Mês 1</b><span>começa no dia em que o sistema entra no ar</span></div><div><b>Todo mês</b><span>revisão do uso no mesmo dia</span></div><div><b>5º mês</b><span>conversa sobre continuidade</span></div></div>`
    : `<div class="cyc"><div class="g"><b>${-m.ciclo.inicio} dias antes</b><span>começa a produção do mês</span></div>${m.ciclo.passos.map(p => `<div><b>${-p.dia} dias antes</b><span>${esc(p.nome)}${p.dono === 'cliente' ? ' (cliente)' : ''}</span></div>`).join('')}</div>`;
  $('#app').innerHTML = `
  <section class="hero band" id="pista"><div class="in">
    <h1>${esc(m.nome)}: no ar no ${D(no.prazo)}, ${esc(fim.nome.toLowerCase())} no ${D(fim.prazo)}</h1>
    <p class="lead"><b>${esc(m.foco)}.</b> ${esc(m.entrega)} Linha de chegada: ${esc(m.chegada.charAt(0).toLowerCase() + m.chegada.slice(1))}.</p>
    ${track(m.etapas.map(e => ({ e, k: e.dono === 'agencia' ? 'agencia' : 'cliente' })), x => `${dot(x.e.dono === 'agencia' ? 'pa' : 'cliente')}<strong>${esc(x.e.nome)}</strong><small>${span(x.e)}</small><em>${x.e.dono === 'agencia' ? 'agência' : 'cliente'}</em>`)}
    <p class="note">Ponto cheio: etapa da agência. Tracejado: etapa que espera o cliente. Em cada cliente, os D+ viram datas reais, sem domingos e feriados.</p>
  </div></section>
  <section class="dec band" id="decisoes"><div class="in">
    <h2>Três decisões para fechar o modelo</h2>
    <p>Os prazos são sugestões a partir do que vocês já fazem. Antes de virar padrão das franquias, falta decidir:</p>
    <ol>
      <li><b>Aprovação automática em 48 horas</b>Colocar no contrato que peça sem comentário em 48 horas conta como aprovada. Sem isso, o mês pronto depende só do cliente.</li>
      <li><b>Dados do contrato no aceite</b>Pedir razão social, CNPJ, endereço e quem assina no botão de aceite da proposta, para o contrato sair no mesmo dia.</li>
      <li><b>Prazos de cada marca</b>Mês 1 pronto no D+20 na Criativos e no D+24 na Conteúdos. Sistema entregue no D+40.</li>
    </ol>
  </div></section>
  <section class="band" id="ordem"><div class="in">
    <h2>Ordem de criação</h2><p class="intro">Sempre nesta sequência. Primeiro a vitrine, depois o conteúdo, e cada passo usa o que foi aprovado no anterior.</p>
    <ol class="steps">${m.ordem.map(o => `<li><b>${esc(o.nome)}</b><p>${esc(o.itens)} <i>${esc(o.porque)}</i></p></li>`).join('')}</ol>
  </div></section>
  <section class="band alt" id="etapas"><div class="in">
    <h2>As ${m.etapas.length} etapas até a linha de chegada</h2>
    <p class="intro">Prazos em dias corridos desde o fechamento. Quando uma etapa do cliente atrasa, as seguintes andam junto, menos as marcadas como "não trava".</p>
    <ol class="tl">${tl}</ol>
  </div></section>
  <section class="band" id="ciclo"><div class="in">
    <h2>${m.id === 'sistemas' ? 'Depois da entrega: manutenção' : 'Do mês 2 em diante: mês pronto antes de começar'}</h2>
    <p class="intro">${esc(m.ciclo.nota)} ${m.id === 'sistemas' ? '' : 'Com o mês pronto, o cliente desce na Central e só volta a subir quando começa a produção do mês seguinte.'}</p>
    ${cyc}
  </div></section>
  <section class="band alt" id="depois"><div class="in">
    <h2>Rotina depois da chegada</h2>
    <div class="grid2">
      <div><div class="rows">${m.depois.map(d => `<div><b>${esc(d.nome)}</b><p>${esc(d.regra)}</p></div>`).join('')}</div>
      <p class="rule">${[F.ritmo.atendimento, F.ritmo.resposta, F.ritmo.regraMensagem].map(esc).join('<br>')}</p></div>
      <div class="week">${F.ritmo.semana.map(w => `<div class="msg"><div class="mh">${esc(w.dia)}: ${esc(w.objetivo.toLowerCase())}${copy(w.msg)}</div><p>${fmsg(w.msg)}</p></div>`).join('')}</div>
    </div>
  </div></section>
  <section class="band" id="travas"><div class="in">
    <h2>Onde travava e o que muda</h2>
    <div class="tr">${F.travas.map(x => `<div><p class="a"><span class="lab">Hoje</span>${esc(x.trava)}</p><p><span class="lab">No funil</span>${esc(x.muda)}</p></div>`).join('')}</div>
  </div></section>
  <section class="band alt" id="leitura"><div class="in">
    <h2>Como ler os pontos e a fila</h2>
    <p class="intro">Só vira alerta o que está atrasado por nossa causa. O que é do cliente aparece tracejado e vira lembrete. Na Central, cada cliente fica numa destas faixas:</p>
    <div class="rows" style="margin-bottom:24px">${F.fases.map(f => `<div><b>${esc(f.nome)}</b><p>${esc(f.regra)}</p></div>`).join('')}</div>
    <div class="states">${F.estados.map(s => `<div>${dot(s.id)}<div><b>${esc(s.nome)}</b><p>${esc(s.regra)}</p></div></div>`).join('')}</div>
  </div></section>
  <section class="band" id="papeis"><div class="in">
    <h2>Quem faz o quê</h2><p class="intro">São papéis, não nomes. Em cada franquia, alguém assume cada papel.</p>
    <div class="roles">${F.papeis.map(p => `<div><b>${esc(p.nome)}</b><p>${esc(p.faz)}</p></div>`).join('')}</div>
  </div></section>
  <section class="band alt" id="comando"><div class="in grid2">
    <div><h2>Cliente novo em 3 passos</h2>
      <p class="intro" style="margin-bottom:16px">Na conversa com o Claude, diga "cliente novo" e passe:</p>
      <ol class="steps" style="grid-template-columns:minmax(0,1fr)">
        <li><b>Quem é</b><p>Nome da empresa, nome do contato e a marca (Criativos, Conteúdos ou Sistemas).</p></li>
        <li><b>O que fechou</b><p>Data do fechamento, plano, prazo do contrato (3, 6 ou 12 meses) e se tem tráfego.</p></li>
        <li><b>Pagamento</b><p>Valor, forma (InfinitePay ou Pix) e o dia, se já pagou.</p></li>
      </ol></div>
    <div><h2>O que sai pronto</h2>
      <div class="rows"><div><b>Cronograma com datas</b><p>Todas as etapas, os meses e os pagamentos, sem domingos e feriados.</p></div><div><b>Página do cliente</b><p>O link que o cliente acompanha, com o que depende dele e as próximas datas.</p></div><div><b>Grupo e boas-vindas</b><p>Nome do grupo, descrição e mensagem de boas-vindas com as datas preenchidas.</p></div><div><b>Cartão na Central</b><p>Na faixa certa, com a mensagem do dia.</p></div></div>
      <p class="rule">Depois, é só avisar o que aconteceu: "a Clínica assinou o contrato", "a Loja pagou", "pedido novo: arte de Natal". A linha anda sozinha.</p></div>
  </div></section>`;
}

/* ---------------- rotas ---------------- */
function route() {
  if (!F) return;
  const h = decodeURIComponent(location.hash.slice(1));
  const m = F.marcas.find(x => x.id === h), c = CL.find(x => x.slug === h);
  const view = m ? 'm:' + m.id : c ? 'c:' + c.slug : (h === '' || h === 'central') ? 'central' : null;
  if (!view) return; // âncora de seção dentro da tela atual
  if (view === route.cur) return;
  route.cur = view; msgs = [];
  if (m) modelo(m); else if (c) cliente(c); else central();
  window.scrollTo({ top: 0 });
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(msgs[+b.dataset.copy] || ''); b.textContent = 'Copiado'; }
  catch { b.textContent = 'Selecione e copie'; }
  setTimeout(() => { b.textContent = 'Copiar'; }, 1800);
});
addEventListener('hashchange', route);
addEventListener('claude:export', e => {
  if (!F) return;
  e.detail.setRows('main', M.central(F, CL, hoje).map(r => ({
    'Cliente': r.cli.nome, 'Marca': r.marca.nome, 'Faixa': fase(r.fase).nome, 'Hoje': r.hoje,
    'Falta da agência': r.ag.map(x => `${x.e.nome} até ${M.curta(x.pz)}`).join('; '),
    'Falta do cliente': r.cl.map(x => `${x.e.nome} até ${M.curta(x.pz)}`).join('; '),
    'Demandas à parte': r.demandas.map(d => d.texto).join('; ')
  })));
});

Promise.all([fetch('funil.json').then(r => r.json()), fetch('clientes.json').then(r => (r.ok ? r.json() : [])).catch(() => [])])
  .then(([f, c]) => {
    F = f; CL = c; M.usarFeriados(F.feriados);
    $('#foot').textContent = `Grupo Rápidos · funil pós-venda versão ${F.versao}. Datas sem domingos e feriados nacionais. ${F.ritmo.atendimento}`;
    route();
  })
  .catch(() => { $('#app').innerHTML = '<section class="hero band"><div class="in"><h1>Funil pós-venda</h1><p class="lead err">Não consegui carregar os arquivos do funil. Recarregue a página.</p></div></section>'; });
