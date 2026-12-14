/* =====================================================================
   CADASTRADOR DE VOTOS — Eleição do Conselho Tutelar 2027 · Curuçá/PA
   Controle interno da campanha. RCMsistemas.
   ===================================================================== */
(function () {
  'use strict';

  const VERSAO = '1.7.1';
  const C = window.CONFIG || {};
  const CENTRO_CURUCA = [-0.7339, -47.855];

  // ---------- utilidades ----------
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digitos = (s) => String(s || '').replace(/\D/g, '');
  function normCel(s) { let d = digitos(s); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); return d; }
  function fmtCel(s) {
    const d = normCel(s);
    if (!d) return 'sem celular';
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }
  const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  function novoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
  }
  function dataHora(iso) {
    if (!iso) return '';
    const d = new Date(iso), hoje = new Date();
    const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === hoje.toDateString()) return `hoje, ${h}`;
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    if (d.toDateString() === ontem.toDateString()) return `ontem, ${h}`;
    return `${d.toLocaleDateString('pt-BR')} ${h}`;
  }
  const telLink = (t) => 'tel:+55' + normCel(t);
  const zapLink = (t) => 'https://wa.me/55' + normCel(t);
  const mapsPonto = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const ICONES = {
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    casa: '<path d="M3 11l9-7 9 7v9H5v-9"/><path d="M10 20v-5h4v5"/>',
    mais: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    mapa: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
    equipe: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 6"/>',
    pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    carro: '<path d="M3 13l2-6h14l2 6v5H3zM3 13h18"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>',
    livro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16"/>',
    baixar: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    pino: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    fone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    sair: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    local: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>',
    ok: '<path d="M5 12.5l4 4 10-10"/>',
    sinc: '<path d="M20 11a8 8 0 0 0-14-5l-2 2M4 13a8 8 0 0 0 14 5l2-2M4 4v4h4M20 20v-4h-4"/>'
  };
  const icone = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ''}</svg>`;

  // ---------- estado ----------
  const S = {
    sb: null, perfil: null, admin: false,
    eleitores: [], perfis: [], localidades: [], bairros: [], candidato: null,
    veiculos: [], presenca: [], ocorrencias: [], fila: [], placar: null, resultado: null,
    online: navigator.onLine, sincronizando: false,
    rota: null, params: null, hist: [], canal: null, pulso: null, mapa: null, ecaCarregado: false
  };

  const CHAVES = ['eleitores', 'perfis', 'localidades', 'bairros', 'candidato', 'veiculos', 'presenca', 'ocorrencias', 'fila', 'perfil', 'placar', 'resultado'];
  async function carregarLocal() {
    for (const k of CHAVES) {
      const v = await Local.ler(k, null);
      if (v !== null) S[k] = v;
    }
    S.admin = !!(S.perfil && S.perfil.papel === 'admin');
    ordenarLocalidades();
  }
  const salvar = (k) => Local.gravar(k, S[k]).catch((e) => console.warn('gravar', k, e));
  // Sede (zona urbana) primeiro, depois as localidades em ordem alfabética.
  function ordenarLocalidades() {
    S.localidades.sort((a, b) => (a.zona === 'urbana' ? 0 : 1) - (b.zona === 'urbana' ? 0 : 1) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  // ---------- avisos e modais ----------
  let avisoTimer = null;
  function aviso(msg, ms) {
    const el = $('#aviso'); el.textContent = msg; el.hidden = false;
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => { el.hidden = true; }, ms || 3500);
  }
  function abrirModal(html, classe) {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-caixa ${classe || ''}" role="dialog" aria-modal="true">${html}</div>`;
    m.hidden = false;
    m.onclick = (e) => { if (e.target === m) fecharModal(); };
    $$('[data-fechar]', m).forEach((b) => b.addEventListener('click', fecharModal));
    return m;
  }
  function fecharModal() {
    if (S.mapaModal) { S.mapaModal.remove(); S.mapaModal = null; }
    const m = $('#modal'); m.hidden = true; m.innerHTML = '';
  }
  function confirmar(titulo, texto, rotuloSim, perigo) {
    return new Promise((ok) => {
      const m = abrirModal(`<h2>${esc(titulo)}</h2><p class="mudo">${esc(texto)}</p>
        <div class="linha-btns"><button class="btn btn-sec" data-n>Cancelar</button>
        <button class="btn ${perigo ? 'btn-perigo' : 'btn-pri'}" data-s>${esc(rotuloSim || 'Confirmar')}</button></div>`);
      $('[data-n]', m).onclick = () => { fecharModal(); ok(false); };
      $('[data-s]', m).onclick = () => { fecharModal(); ok(true); };
    });
  }
  const telefoneAdmin = () => (S.candidato && S.candidato.telefone) || C.TELEFONE_ADMIN || '';

  function modalBloqueado(acao, eleitor) {
    const tel = telefoneAdmin();
    abrirModal(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1B3A6B" stroke-width="2" aria-hidden="true">${ICONES.cadeado}</svg>
        <h2 style="margin:0">Alteração bloqueada</h2></div>
      <p class="mudo" style="font-size:15px">${eleitor && S.perfil && eleitor.cadastrado_por === S.perfil.id && /alterar/.test(acao)
        ? 'O prazo de 24 horas para corrigir este cadastro já passou. Agora só o administrador pode alterar. Fale com ele:'
        : `Você não tem permissão para ${esc(acao)}. Para qualquer mudança, entre em contato com o administrador:`}</p>
      <a class="btn btn-ok btn-bloco" href="${telLink(tel)}" style="font-size:19px;margin:6px 0 10px">${icone('fone')} ${esc(tel)}</a>
      <a class="btn btn-sec btn-bloco" href="${zapLink(tel)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>
      <p class="mudo pequeno" style="margin-top:12px">A tentativa fica registrada para o administrador.</p>
      <button class="btn btn-sec btn-bloco" data-fechar style="margin-top:6px">Fechar</button>`, 'alerta-topo');
    registrarOcorrencia(acao, eleitor ? eleitor.id : null, eleitor ? eleitor.nome : '');
  }

  // ---------- conexão e sincronização ----------
  function ehErroDeRede(err) {
    if (!navigator.onLine) return true;
    const m = String((err && (err.message || err)) || '');
    return /fetch|network|load failed|timeout|offline|ECONN/i.test(m);
  }

  function status() {
    const meus = S.fila.filter((f) => S.perfil && f.usuario === S.perfil.id).length;
    const chip = $('#topo-status');
    if (chip) {
      chip.classList.toggle('off', !S.online);
      chip.textContent = !S.online ? 'SEM INTERNET' : S.sincronizando ? 'Atualizando…' : 'ON-LINE';
    }
    const barra = $('#barra-sinc');
    if (barra) {
      barra.hidden = !S.perfil || meus === 0;
      barra.textContent = meus === 1 ? '1 cadastro aguardando internet para subir'
        : `${meus} cadastros aguardando internet para subir`;
    }
  }

  async function todos(tabela, ordem) {
    const lote = 1000; let de = 0; const saida = [];
    for (;;) {
      let q = S.sb.from(tabela).select('*').range(de, de + lote - 1);
      if (ordem) q = q.order(ordem, { ascending: true });
      const { data, error } = await q;
      if (error) throw error;
      saida.push(...data);
      if (data.length < lote) break;
      de += lote;
    }
    return saida;
  }

  async function enviarFila() {
    if (!S.perfil) return;
    const restantes = [];
    let parar = false;
    for (const item of S.fila) {
      if (parar || item.usuario !== S.perfil.id) { restantes.push(item); continue; }
      let error = null;
      try {
        if (item.op === 'inserir') {
          const linha = Object.assign({}, item.dados); delete linha._pendente;
          ({ error } = await S.sb.from('eleitores').insert(linha));
          if (error && error.code === '23505') error = null; // já tinha subido antes
          const rep = repetidoDoErro(error);
          if (rep) { // outra pessoa já tinha cadastrado esse celular: este fica de fora
            S.eleitores = S.eleitores.filter((x) => x.id !== item.id); await salvar('eleitores');
            S.fila.filter((f) => f.op === 'alterar' && f.id === item.id).forEach((f) => { f.descartar = true; });
            modalRepetidoRemoto(Object.assign({ eleitor: linha.nome }, rep), true);
            continue;
          }
        } else if (item.op === 'alterar') {
          if (item.descartar) continue;
          const r = await S.sb.from('eleitores').update(item.dados).eq('id', item.id).select('id');
          error = r.error;
          const rep = repetidoDoErro(error);
          if (rep) { modalRepetidoRemoto(rep, false); continue; }
          if (!error && (!r.data || !r.data.length)) {
            aviso('Uma correção não foi aceita: o prazo de 24 horas já tinha passado. Fale com o administrador.', 8000);
            continue;
          }
        } else if (item.op === 'msg') {
          ({ error } = await S.sb.rpc('marcar_mensagem', { p_id: item.id, p_tipo: item.tipo }));
        } else if (item.op === 'votou') {
          ({ error } = await S.sb.rpc('marcar_votou', { p_id: item.id, p_valor: item.valor }));
        } else if (item.op === 'ocorrencia') {
          ({ error } = await S.sb.from('ocorrencias').insert(item.dados));
        }
      } catch (e) { error = e; }
      if (error) {
        if (ehErroDeRede(error)) { parar = true; restantes.push(item); }
        else {
          console.warn('Falha ao enviar', item, error);
          item.tentativas = (item.tentativas || 0) + 1; item.erro = error.message || String(error);
          if (item.tentativas < 5) restantes.push(item);
          else aviso('Um envio foi recusado pelo servidor: ' + item.erro, 6000);
        }
      }
    }
    S.fila = restantes; await salvar('fila');
  }

  async function baixarTudo() {
    const [ele, per, loc, bai, cand, plac, pres] = await Promise.all([
      todos('eleitores', 'cadastrado_em'), todos('perfis', 'nome'), todos('localidades', 'ordem'), todos('bairros', 'nome'),
      S.sb.from('candidato').select('*').eq('id', 1).maybeSingle(),
      S.sb.from('placar').select('*').eq('id', 1).maybeSingle(), todos('presenca', null)
    ]);
    if (plac.data) S.placar = plac.data;
    S.presenca = pres;
    const pendentes = S.eleitores.filter((e) => e._pendente && !ele.some((x) => x.id === e.id) &&
      S.fila.some((f) => f.op === 'inserir' && f.id === e.id));
    // correções ainda na fila: mantém o que a pessoa já mudou no aparelho
    S.fila.filter((f) => f.op === 'alterar' && !f.descartar).forEach((f) => { const x = ele.find((e) => e.id === f.id); if (x) Object.assign(x, f.dados); });
    S.fila.filter((f) => f.op === 'msg').forEach((f) => { const x = ele.find((e) => e.id === f.id); if (x) x.msg_enviadas = Object.assign({}, x.msg_enviadas, { [f.tipo]: f.em }); });
    S.eleitores = ele.concat(pendentes);
    S.perfis = per; S.localidades = loc; S.bairros = bai; ordenarLocalidades();
    if (cand.data) S.candidato = cand.data;
    const eu = per.find((p) => p.id === S.perfil.id);
    if (eu) { S.perfil = eu; S.admin = eu.papel === 'admin'; }
    if (S.admin) {
      const [vei, oco, res] = await Promise.all([
        todos('veiculos', 'id'),
        S.sb.from('ocorrencias').select('*').order('em', { ascending: false }).limit(200),
        S.sb.from('resultado').select('*').eq('id', 1).maybeSingle()
      ]);
      S.veiculos = vei; S.ocorrencias = oco.data || [];
      if (res.data) S.resultado = res.data;
    }
    for (const k of CHAVES) await salvar(k);
  }

  async function sincronizar(silencioso) {
    if (!S.sb || !S.perfil || !navigator.onLine || S.sincronizando) return;
    S.sincronizando = true; status();
    try {
      await enviarFila();
      await baixarTudo();
      if (S.perfil && S.perfil.ativo === false) return bloqueadoPeloAdmin();
      if (!silencioso) redesenharSeLeitura();
    } catch (e) {
      console.warn('sincronizar', e);
      if (!ehErroDeRede(e) && String(e.message || '').match(/JWT|token|auth/i)) {
        aviso('Sua sessão expirou. Entre de novo para enviar os cadastros.', 6000);
      }
    } finally {
      S.sincronizando = false; status();
      // sobrou algo na fila? tenta de novo daqui a pouco (a internet pode ter voltado aos poucos)
      if (S.perfil && navigator.onLine && S.fila.some((f) => f.usuario === S.perfil.id)) {
        clearTimeout(S.retentar); S.retentar = setTimeout(() => sincronizar(true).then(redesenharSeLeitura), 15000);
      }
    }
  }

  function ligarTempoReal() {
    if (!S.sb || S.canal) return;
    const tabelas = ['eleitores', 'perfis', 'localidades', 'bairros', 'candidato', 'placar', 'presenca'];
    if (S.admin) tabelas.push('ocorrencias', 'veiculos');
    let canal = S.sb.channel('mudancas-' + S.perfil.id);
    tabelas.forEach((t) => {
      canal = canal.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => aplicarMudanca(t, p));
    });
    S.canal = canal.subscribe();
  }
  function desligarTempoReal() { if (S.canal) { S.sb.removeChannel(S.canal); S.canal = null; } }

  function aplicarMudanca(tabela, p) {
    const chave = tabela === 'presenca' ? 'usuario_id' : 'id';
    if (tabela === 'candidato') { if (p.new && p.new.id) S.candidato = p.new; salvar('candidato'); redesenharSeLeitura(); return; }
    if (tabela === 'placar') { if (p.new && p.new.id) S.placar = p.new; salvar('placar'); atualizarFaixas(); return; }
    const lista = S[tabela] || [];
    if (p.eventType === 'DELETE') {
      const id = p.old && p.old[chave];
      S[tabela] = lista.filter((x) => x[chave] !== id);
    } else {
      const novo = p.new; const i = lista.findIndex((x) => x[chave] === novo[chave]);
      if (i >= 0) lista[i] = novo; else (tabela === 'ocorrencias' ? lista.unshift(novo) : lista.push(novo));
      S[tabela] = lista;
      if (tabela === 'perfis' && novo.id === S.perfil.id) {
        S.perfil = novo; S.admin = novo.papel === 'admin'; salvar('perfil');
        if (!novo.ativo) return bloqueadoPeloAdmin();
      }
    }
    if (tabela === 'localidades') ordenarLocalidades();
    salvar(tabela);
    if (tabela === 'presenca' && S.rota !== 'equipe') return atualizarFaixas(); // só a faixa "em campo", sem redesenhar a tela
    redesenharSeLeitura();
  }

  // Redesenha só telas de consulta (nunca um formulário sendo preenchido).
  const TELAS_LEITURA = ['inicio', 'painel', 'lista', 'eleitor', 'equipe', 'candidato', 'localidades', 'veiculos'];
  let redesenhoTimer = null;
  function redesenharSeLeitura() {
    if (!TELAS_LEITURA.includes(S.rota) || !$('#modal').hidden) return;
    clearTimeout(redesenhoTimer);
    redesenhoTimer = setTimeout(() => {
      const y = window.scrollY; desenhar(S.rota, S.params); window.scrollTo(0, y);
    }, 250);
  }

  function nomeDispositivo() {
    const ua = navigator.userAgent;
    const tipo = /android/i.test(ua) ? 'Celular Android' : /iphone|ipad/i.test(ua) ? 'iPhone' :
      /windows/i.test(ua) ? 'Computador Windows' : /mac os/i.test(ua) ? 'Computador Mac' : /linux/i.test(ua) ? 'Computador Linux' : 'Aparelho';
    const nav = /edg\//i.test(ua) ? 'Edge' : /chrome/i.test(ua) ? 'Chrome' : /firefox/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : '';
    return nav ? `${tipo} · ${nav}` : tipo;
  }
  async function pulso() {
    if (!S.sb || !S.perfil || !navigator.onLine) return;
    const pend = S.fila.filter((f) => f.usuario === S.perfil.id).length;
    await S.sb.from('presenca').upsert({ usuario_id: S.perfil.id, dispositivo: nomeDispositivo(), pendentes: pend, visto_em: new Date().toISOString() });
  }

  function registrarOcorrencia(acao, eleitorId, detalhe) {
    if (!S.perfil) return;
    S.fila.push({ op: 'ocorrencia', usuario: S.perfil.id, dados: { usuario_id: S.perfil.id, acao: 'Tentou ' + acao, eleitor_id: eleitorId, detalhe: detalhe || null, em: new Date().toISOString() } });
    salvar('fila'); sincronizar(true);
  }

  // ---------- entrada ----------
  const emailDe = (usuario) => `${normTxt(usuario).replace(/[^a-z0-9._-]/g, '')}@${C.EMAIL_DOMINIO}`;
  // Senha de 4 letras/números. O servidor exige no mínimo 6, então o app completa por dentro
  // (o mesmo complemento está na função redefinir_senha do banco). Senhas antigas de 6 continuam valendo.
  const COMPLEMENTO = '#CV27rcm';
  const senhaValida = (s) => /^[A-Za-z0-9]{4}$/.test(s);
  const senhaReal = (s) => (s.length === 4 ? s + COMPLEMENTO : s);

  async function buscarPerfil(id) {
    const { data, error } = await S.sb.from('perfis').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async function iniciar() {
    window.addEventListener('online', () => { S.online = true; status(); sincronizar(); pulso().catch(() => {}); });
    window.addEventListener('offline', () => { S.online = false; status(); });
    $('#btn-voltar').addEventListener('click', voltar);
    $('#btn-sair').addEventListener('click', () => { if (S.perfil) sair(); });
    registrarSW();

    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return telaSemConfig();
    S.sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cv-sessao' }
    });
    await carregarLocal();

    let sessao = null;
    try { sessao = (await S.sb.auth.getSession()).data.session; } catch (e) { /* sem internet */ }

    if (!sessao && !(S.perfil && !navigator.onLine)) { S.perfil = null; return telaLogin(); }
    if (navigator.onLine && sessao) {
      try {
        const p = await buscarPerfil(sessao.user.id);
        if (!p) return telaSemAcesso();
        S.perfil = p; S.admin = p.papel === 'admin'; await salvar('perfil');
        if (!p.ativo) return bloqueadoPeloAdmin();
      } catch (e) { if (!S.perfil) return telaLogin(); }
    }
    if (!S.perfil) return telaLogin();
    entrarNoApp();
  }

  function entrarNoApp() {
    $('#topo').hidden = false;
    montarMenu();
    ir(S.admin ? 'painel' : 'inicio', null, true);
    status();
    sincronizar();
    ligarTempoReal();
    pulso().catch(() => {});
    clearInterval(S.pulso);
    S.pulso = setInterval(() => { pulso().catch(() => {}); if (S.fila.length) sincronizar(true); }, 60000);
    clearInterval(S.faixas); S.faixas = setInterval(atualizarFaixas, 30000);
  }
  // App fechado ou em segundo plano: tira a pessoa do "em campo" (quando der); ao voltar, aparece de novo.
  document.addEventListener('visibilitychange', () => {
    if (!S.sb || !S.perfil || !navigator.onLine) return;
    if (document.visibilityState === 'hidden') {
      S.sb.from('presenca').update({ visto_em: new Date(Date.now() - 600000).toISOString() }).eq('usuario_id', S.perfil.id).then(() => {}, () => {});
    } else { pulso().catch(() => {}); sincronizar(true); }
  });

  async function sair() {
    const pend = S.fila.filter((f) => f.usuario === S.perfil.id).length;
    if (pend && !(await confirmar('Ainda tem cadastros sem enviar',
      `${pend} cadastro(s) ainda não subiram. Se sair agora, eles ficam guardados neste aparelho e sobem quando você entrar de novo com internet.`, 'Sair mesmo assim', true))) return;
    if (!pend && !(await confirmar('Sair do aplicativo?', 'Para entrar de novo você vai precisar do usuário, da senha e de internet.', 'Sair'))) return;
    desligarTempoReal(); clearInterval(S.pulso); clearInterval(S.faixas);
    try { await S.sb.from('presenca').update({ visto_em: new Date(Date.now() - 600000).toISOString() }).eq('usuario_id', S.perfil.id); } catch (e) { /* ok */ }
    try { await S.sb.auth.signOut(); } catch (e) { /* ok */ }
    S.perfil = null; S.admin = false; await salvar('perfil');
    $('#topo').hidden = true; $('#menu').hidden = true; S.hist = [];
    telaLogin();
  }

  async function bloqueadoPeloAdmin() {
    desligarTempoReal(); clearInterval(S.pulso);
    try { await S.sb.auth.signOut(); } catch (e) { /* ok */ }
    S.perfil = null; await salvar('perfil');
    $('#topo').hidden = true; $('#menu').hidden = true;
    const tel = telefoneAdmin();
    $('#tela').innerHTML = `<div class="cartao alerta-topo" style="margin-top:40px">
      <div class="alerta-rotulo">ACESSO BLOQUEADO</div>
      <p class="grande">Seu acesso foi bloqueado pelo administrador.</p>
      <p class="mudo">Fale com ele para saber mais:</p>
      <a class="btn btn-ok btn-bloco" href="${telLink(tel)}">${icone('fone')} ${esc(tel)}</a>
      <button class="btn btn-sec btn-bloco" style="margin-top:10px" id="vl">Voltar ao login</button></div>`;
    $('#vl').onclick = telaLogin;
  }

  // ---------- navegação ----------
  function montarMenu() {
    const itens = S.admin
      ? [['painel', 'casa', 'Painel'], ['cadastro', 'mais', 'Cadastrar'], ['lista', 'lista', 'Eleitores'], ['localidades', 'mapa', 'Mapa'], ['equipe', 'equipe', 'Equipe']]
      : [['inicio', 'casa', 'Início'], ['cadastro', 'mais', 'Cadastrar'], ['lista', 'lista', 'Meus'], ['candidato', 'pessoa', 'Candidato']];
    const nav = $('#menu');
    nav.innerHTML = itens.map(([r, i, t]) => `<button data-rota="${r}">${icone(i)}<span>${t}</span></button>`).join('');
    nav.hidden = false;
    $$('button', nav).forEach((b) => b.addEventListener('click', () => { S.hist = []; ir(b.dataset.rota, null, true); }));
  }
  const RAIZES = ['painel', 'inicio', 'lista', 'localidades', 'equipe', 'candidato', 'lembretes'];
  function ir(rota, params, raiz) {
    if (!raiz && S.rota) S.hist.push([S.rota, S.params]);
    if (raiz) S.hist = [];
    S.rota = rota; S.params = params || null;
    desenhar(rota, params);
    window.scrollTo(0, 0);
  }
  function voltar() {
    const ant = S.hist.pop();
    if (ant) { S.rota = ant[0]; S.params = ant[1]; desenhar(ant[0], ant[1]); }
    else ir(S.admin ? 'painel' : 'inicio', null, true);
  }
  const TITULOS = {
    lembretes: 'Mensagens no WhatsApp', resultado: 'Resultado das eleições',
    painel: 'Painel da campanha', inicio: 'Cadastrador de Votos', cadastro: 'Novo cadastro', lista: 'Eleitores',
    eleitor: 'Cadastro', candidato: 'Quem é o candidato', candidatoEditar: 'Editar candidato', localidades: 'Localidades e rotas',
    localidadesEditar: 'Editar localidades', veiculos: 'Veículos', equipe: 'Equipe e aparelhos', eca: 'Consultar o ECA'
  };
  const SO_ADMIN = ['resultado', 'painel', 'localidades', 'localidadesEditar', 'veiculos', 'equipe', 'eca', 'candidatoEditar'];
  function desenhar(rota, params) {
    if (SO_ADMIN.includes(rota) && !S.admin) rota = 'inicio';
    if (S.mapa && rota !== 'localidades') { S.mapa.remove(); S.mapa = null; }
    $('#topo-titulo').textContent = (rota === 'cadastro' && params && params.editar) ? 'Editar cadastro' : (TITULOS[rota] || 'Cadastrador de Votos');
    $('#btn-voltar').hidden = RAIZES.includes(rota) && S.hist.length === 0;
    $$('#menu button').forEach((b) => b.classList.toggle('ativo', b.dataset.rota === rota));
    const telas = { painel: telaPainel, inicio: telaInicio, cadastro: telaCadastro, lista: telaLista, eleitor: telaEleitor,
      candidato: telaCandidato, candidatoEditar: telaCandidatoEditar, localidades: telaLocalidades, localidadesEditar: telaLocalidadesEditar,
      veiculos: telaVeiculos, equipe: telaEquipe, eca: telaECA, lembretes: telaLembretes, resultado: telaResultado };
    (telas[rota] || telaInicio)(params || {});
    status();
  }

  // ---------- telas: configuração, login ----------
  function capaHTML() {
    const c = S.candidato || {};
    return `<div class="capa">
      <div class="sobre">CAMPANHA · CONTROLE INTERNO</div>
      <h1>ELEIÇÃO DO CONSELHO TUTELAR 2027</h1>
      <div class="cid">Curuçá · Pará</div>
      <div class="data">Domingo, 3 de outubro de 2027</div>
      <div class="cand">${c.numero ? `<span class="num-urna">Nº ${esc(c.numero)}</span>` : ''}<b>${esc(c.nome || 'Ricardo Monteiro')}</b></div>
    </div>`;
  }

  function telaSemConfig() {
    $('#tela').innerHTML = `<div style="margin:-14px -14px 0">${capaHTML()}</div>
      <div class="cartao" style="margin-top:16px"><h2>Falta ligar o servidor</h2>
      <p class="mudo">Abra o arquivo <b>js/config.js</b> e preencha o endereço (Project URL) e a chave <b>anon public</b> do projeto no Supabase. O passo a passo está no arquivo LEIA-ME.</p></div>`;
  }

  function telaLogin(msg) {
    $('#topo').hidden = true; $('#menu').hidden = true; $('#barra-sinc').hidden = true;
    S.rota = 'login';
    $('#tela').innerHTML = `<div style="margin:-14px -14px 0">${capaHTML()}</div>
      <div class="login-caixa"><form class="cartao" id="f-login" autocomplete="on">
        <h2>Entrar</h2>
        ${msg ? `<p class="mudo" style="color:#9A3412">${esc(msg)}</p>` : ''}
        <label class="campo">Usuário<input name="usuario" autocomplete="username" autocapitalize="none" required></label>
        <label class="campo">Senha (4 caracteres, letras e números)<input name="senha" type="password" autocomplete="current-password" maxlength="6" required></label>
        <button class="btn btn-pri btn-bloco" type="submit">Entrar</button>
        <p class="mudo pequeno" style="text-align:center;margin:12px 0 0">Esqueceu a senha? Fale com o administrador: ${esc(telefoneAdmin())}</p>
      </form>
      <div class="cartao" style="display:flex;gap:10px;align-items:center;background:var(--verde-claro);color:#1E5B37;font-size:13px">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${ICONES.ok}</svg>
        Depois do primeiro login, funciona sem internet. Os cadastros sobem sozinhos quando o sinal voltar.</div>
      <p style="text-align:center"><button class="btn btn-sec" id="b-primeiro" style="font-size:13px;min-height:40px">Primeiro acesso do administrador</button></p>
      <div class="rodape">Desenvolvido por RCMsistemas · versão ${VERSAO}</div></div>`;
    $('#b-primeiro').onclick = telaPrimeiroAcesso;
    $('#f-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, usuario = f.usuario.value.trim(), senha = f.senha.value;
      if (!navigator.onLine) return aviso('O primeiro login precisa de internet.');
      const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Entrando…';
      try {
        const { data, error } = await S.sb.auth.signInWithPassword({ email: emailDe(usuario), password: senhaReal(senha) });
        if (error) throw new Error('Usuário ou senha incorretos.');
        const p = await buscarPerfil(data.user.id);
        if (!p) { await S.sb.auth.signOut(); return telaLogin('Este usuário ainda não foi liberado pelo administrador.'); }
        if (!p.ativo) return bloqueadoPeloAdmin();
        if (S.perfil === null) { /* outro usuário pode ter usado o aparelho: mantém a fila dele guardada */ }
        S.perfil = p; S.admin = p.papel === 'admin'; await salvar('perfil');
        entrarNoApp();
      } catch (err) {
        b.disabled = false; b.textContent = 'Entrar';
        aviso(err.message || 'Não foi possível entrar.');
      }
    });
  }

  function telaPrimeiroAcesso() {
    $('#tela').innerHTML = `<div style="margin:-14px -14px 0">${capaHTML()}</div>
      <div class="login-caixa"><form class="cartao" id="f-pa">
        <h2>Primeiro acesso do administrador</h2>
        <p class="mudo">Só funciona uma vez: quem fizer isto primeiro vira o administrador total. Faça logo depois de ligar o servidor.</p>
        <label class="campo">Seu nome<input name="nome" required value="Ricardo Monteiro"></label>
        <label class="campo">Usuário (sem espaço)<input name="usuario" required autocapitalize="none" value="ricardo"></label>
        <label class="campo">Senha (4 caracteres, letras e números)<input name="senha" type="password" maxlength="4" required></label>
        <button class="btn btn-pri btn-bloco" type="submit">Criar meu acesso de administrador</button>
        <button class="btn btn-sec btn-bloco" type="button" id="b-vlt" style="margin-top:8px">Voltar</button>
      </form></div>`;
    $('#b-vlt').onclick = () => telaLogin();
    $('#f-pa').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, nome = f.nome.value.trim(), usuario = normTxt(f.usuario.value).replace(/[^a-z0-9._-]/g, ''), senha = f.senha.value;
      if (!senhaValida(senha)) return aviso('A senha precisa ter exatamente 4 letras ou números.');
      if (!navigator.onLine) return aviso('Precisa de internet.');
      try {
        let { data, error } = await S.sb.auth.signUp({ email: emailDe(usuario), password: senhaReal(senha) });
        if (error && /registered|exists/i.test(error.message)) {
          ({ data, error } = await S.sb.auth.signInWithPassword({ email: emailDe(usuario), password: senhaReal(senha) }));
        }
        if (error) throw error;
        if (!data.session) throw new Error('No Supabase, desligue "Confirm email" (Authentication > Sign In / Providers > Email) e tente de novo.');
        const r = await S.sb.rpc('tornar_primeiro_admin', { p_nome: nome, p_usuario: usuario });
        if (r.error) throw r.error;
        const p = await buscarPerfil(data.user.id);
        S.perfil = p; S.admin = true; await salvar('perfil');
        aviso('Pronto! Você é o administrador.');
        entrarNoApp();
      } catch (err) { aviso(err.message || String(err), 7000); }
    });
  }

  function telaSemAcesso() {
    $('#tela').innerHTML = `<div class="cartao" style="margin-top:40px"><h2>Acesso não liberado</h2>
      <p class="mudo">Este usuário existe, mas ainda não foi liberado. Fale com o administrador: ${esc(telefoneAdmin())}</p>
      <button class="btn btn-sec btn-bloco" id="vl">Voltar</button></div>`;
    $('#vl').onclick = async () => { await S.sb.auth.signOut(); telaLogin(); };
  }

  // ---------- cálculos ----------
  const nomePerfil = (id) => { const p = S.perfis.find((x) => x.id === id); return p ? p.nome : (S.perfil && S.perfil.id === id ? S.perfil.nome : 'alguém da equipe'); };
  const nomeLocal = (id) => { const l = S.localidades.find((x) => x.id === id); return l ? l.nome : ''; };
  const nomeCurto = (id) => nomeLocal(id).replace(' (zona urbana)', '');
  const bairrosDe = (locId) => S.bairros.filter((b) => b.localidade_id === locId).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const nomeBairro = (e) => { const b = e.bairro_id && S.bairros.find((x) => x.id === e.bairro_id); return b ? b.nome : (e.bairro || ''); };
  const lugarDe = (e) => [nomeCurto(e.localidade_id), nomeBairro(e)].filter(Boolean).join(' · ');
  const locsComBairros = () => S.localidades.filter((l) => S.bairros.some((b) => b.localidade_id === l.id));
  // Votos da casa (contando a pessoa) e quantos desses vão votar no candidato — é o "vão votar" que conta.
  const votosCasaDe = (e) => (e.votos_casa != null ? Number(e.votos_casa) : 1 + (Number(e.votantes_casa) || 0));
  const vaoVotarDe = (e) => (e.vao_votar != null ? Number(e.vao_votar) : (e.intencao === 'sim' ? votosCasaDe(e) : 0));
  // Rascunhos ("incompletos") não entram em nenhuma contagem até serem finalizados.
  function contas(listaToda) {
    const lista = listaToda.filter((e) => !e.incompleto);
    const sim = lista.filter((e) => e.intencao === 'sim');
    const vao = lista.reduce((s, e) => s + vaoVotarDe(e), 0);
    return {
      total: lista.length, sim: sim.length, vao, estimado: vao, nasCasas: lista.reduce((s, e) => s + votosCasaDe(e), 0),
      talvez: lista.filter((e) => e.intencao === 'talvez').length,
      nao: lista.filter((e) => e.intencao === 'nao').length,
      votaram: lista.filter((e) => e.ja_votou).length,
      simVotaram: sim.filter((e) => e.ja_votou).length,
      incompletos: listaToda.length - lista.length
    };
  }
  // ---------- correção pela equipe: só o que ela fez, rascunho sempre, finalizado até 24h ----------
  const PRAZO_CORRECAO = 24 * 3600 * 1000;
  function podeCorrigir(e) {
    if (!e) return false;
    if (S.admin) return true;
    if (e.cadastrado_por !== S.perfil.id) return false;
    if (e.incompleto || e._pendente) return true;
    const fim = new Date(e.finalizado_em || e.cadastrado_em).getTime();
    return Date.now() - fim < PRAZO_CORRECAO;
  }
  function prazoRestante(e) {
    if (S.admin || e.incompleto || e.cadastrado_por !== S.perfil.id) return '';
    const resta = PRAZO_CORRECAO - (Date.now() - new Date(e.finalizado_em || e.cadastrado_em).getTime());
    if (resta <= 0) return '';
    const h = Math.floor(resta / 3600000), m = Math.max(1, Math.floor((resta % 3600000) / 60000));
    return h ? `Você ainda pode corrigir por ${h} h e ${m} min.` : `Você ainda pode corrigir por ${m} min.`;
  }
  // o que falta para finalizar um rascunho
  const SEM_NOME = 'Sem nome';
  // na lista aparece como a pessoa é conhecida; sem apelido, o nome completo
  const nomeVisivel = (e) => (e.apelido && e.apelido.trim()) || e.nome || SEM_NOME;
  function faltaNoCadastro(e) {
    const f = [];
    if (!e.nome || e.nome === SEM_NOME || e.nome.length < 3) f.push('nome');
    if (!e.celular || e.celular.length < 10 || e.celular.length > 11) f.push('celular');
    if (!e.localidade_id) f.push('bairro / interior');
    else if (bairrosDe(e.localidade_id).length && !e.bairro_id) f.push('bairro');
    if (e.intencao !== 'sim' && e.intencao !== 'nao') f.push('vai votar (NÃO ou SIM)');
    return f;
  }
  // ---------- celular repetido (o servidor confere; a equipe não enxerga os cadastros dos outros) ----------
  function repetidoDoErro(error) {
    const m = error && String(error.message || '').match(/CELULAR_REPETIDO\|([^|]*)\|(.*)/);
    return m ? { cadastrado_por: m[1], eleitor: m[2] } : null;
  }
  async function conferirCelular(cel, ignorarId) {
    const local = S.eleitores.find((x) => x.celular === cel && x.id !== ignorarId);
    if (local) return { local };
    if (!navigator.onLine) return null;
    try {
      const { data, error } = await S.sb.rpc('conferir_celular', { p_celular: cel, p_ignorar: ignorarId || null });
      if (error || !data || !data.length) return null;
      return { remoto: data[0] };
    } catch (e) { return null; }
  }
  function modalRepetidoRemoto(r, depois) {
    abrirModal(`<div class="alerta-rotulo">ESTE CELULAR JÁ ESTÁ CADASTRADO</div>
      <p class="grande">ELEITOR CADASTRADO POR ${esc(String(r.cadastrado_por).toUpperCase())}</p>
      <p class="mudo" style="font-size:14px">${esc(r.eleitor || '')}${r.cadastrado_em ? ' · cadastrado ' + esc(dataHora(r.cadastrado_em)) : ''}</p>
      ${depois ? '<p class="mudo" style="font-size:14px">Este cadastro foi feito sem internet e, ao subir, o servidor encontrou o mesmo celular. Ele não foi salvo de novo.</p>' : ''}
      <div class="linha-btns"><button class="btn btn-sec" data-fechar>Fechar</button></div>`, 'alerta-topo');
  }

  // ---------- faixas do topo: quem está em campo e a meta (para todos) ----------
  const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0];
  function faixaCampoHTML() {
    const on = S.perfis.filter((p) => p.ativo && estaOnline(p.id) && p.id !== S.perfil.id);
    const nomes = on.map((p) => `<span class="chip-campo">${esc(primeiroNome(p.nome))}</span>`).join('');
    return `<span class="rot">Em campo agora:</span>${nomes || '<span class="mudo pequeno">só você está on-line</span>'}`;
  }
  function conquistadosEquipe() {
    // número do servidor + o que este aparelho ainda não conseguiu enviar
    const base = S.placar ? Number(S.placar.conquistados) || 0 : contas(S.eleitores).vao;
    const pend = S.eleitores.filter((e) => e._pendente && !e.incompleto).reduce((t, e) => t + vaoVotarDe(e), 0);
    return S.admin && !S.placar ? base : base + pend;
  }
  function faixaMetaHTML() {
    const m = meta(), equipe = conquistadosEquipe(), faltam = Math.max(0, m - equipe);
    const meus = contas(S.eleitores.filter((e) => e.cadastrado_por === S.perfil.id)).vao;
    return `<div class="meta-cel"><span class="n">${m}</span><span class="r">meta de votos</span></div>
      <div class="meta-cel"><span class="n">${meus}</span><span class="r">você conquistou</span></div>
      <div class="meta-cel faltam"><span class="n">${faltam}</span><span class="r">${faltam ? 'faltam conquistar' : 'meta batida!'}</span></div>`;
  }
  function atualizarFaixas() {
    const fc = $('#faixa-campo'); if (fc) fc.innerHTML = faixaCampoHTML();
    const fm = $('#faixa-meta'); if (fm) fm.innerHTML = faixaMetaHTML();
  }
  const faixasHTML = () => `<div class="faixa-campo" id="faixa-campo">${faixaCampoHTML()}</div><div class="faixa-meta" id="faixa-meta">${faixaMetaHTML()}</div>`;
  const meta = () => Number((S.candidato && S.candidato.meta) || 800);
  function linhaEleitor(e) {
    const sel = e.incompleto ? '<span class="selo incompleto">INCOMPLETO</span>' : e.ja_votou ? '<span class="selo votou">VOTOU</span>' : `<span class="selo ${e.intencao}">${e.intencao === 'sim' ? 'SIM' : e.intencao === 'talvez' ? 'TALVEZ' : 'NÃO'}</span>`;
    const lugar = e.localidade_id ? lugarDe(e) : 'sem bairro / interior';
    const fim = e.incompleto ? `falta: ${faltaNoCadastro(e).join(', ')}` : `${vaoVotarDe(e)} de ${votosCasaDe(e)} vão votar`;
    return `<button class="item" data-eleitor="${esc(e.id)}"><div class="corpo"><div class="t">${esc(nomeVisivel(e))}</div>
      <div class="s">${esc(fmtCel(e.celular))} · ${esc(lugar)} · ${esc(fim)}${e._pendente ? ' · aguardando envio' : ''}</div></div>${sel}</button>`;
  }
  function ligarItens(raiz) { $$('[data-eleitor]', raiz).forEach((b) => b.addEventListener('click', () => ir('eleitor', { id: b.dataset.eleitor }))); }

  // ---------- WhatsApp: boas-vindas e lembretes (um por um, pelo celular de quem cadastrou) ----------
  const MSG_PADRAO = {
    boas: 'Olá, {nome}! Obrigado pela conversa e por participar do Processo de Escolha do Conselho Tutelar de Curuçá, junto com {candidato}. Anote na sua agenda: A votação será no {data}, das 8h às 17h. Um abraço!',
    lembrete: 'Oi, {nome}! Passando para lembrar: {data} tem eleição do Conselho Tutelar, das 8h às 17h. Leve seu documento com foto. Conto com você, {candidato}.',
    dia: 'Bom dia, {nome}! Hoje é o dia da eleição do Conselho Tutelar, até as 17h. Não esqueça!'
  };
  const TIPOS_ZAP = [['boas', 'Boas-vindas', 0], ['l1', 'Lembrete', -2], ['l2', 'Lembrete', -1], ['dia', 'Dia da eleição', 0]];
  const DIAS_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  function dataEleicao() {
    const s = (S.candidato && S.candidato.data_eleicao) || '2027-10-03';
    const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d);
  }
  const ddmm = (dt) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
  const diaDoTipo = (tipo) => { const d = dataEleicao(); const t = TIPOS_ZAP.find((x) => x[0] === tipo); d.setDate(d.getDate() + (t ? t[2] : 0)); return d; };
  const mesmoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  function tipoDeHoje() {
    const hoje = new Date();
    return ['l1', 'l2', 'dia'].find((t) => mesmoDia(diaDoTipo(t), hoje)) || null;
  }
  const celValido = (c) => !!c && c.length >= 10 && c.length <= 11;
  const podeZap = (e) => !!e && !e.incompleto && e.aceita_whatsapp && celValido(e.celular);
  function textoZap(tipo, e) {
    const c = S.candidato || {};
    const modelo = (tipo === 'boas' ? c.msg_boasvindas : tipo === 'dia' ? c.msg_dia : c.msg_lembrete) || MSG_PADRAO[tipo === 'boas' ? 'boas' : tipo === 'dia' ? 'dia' : 'lembrete'];
    const d = dataEleicao();
    const candidato = (c.nome || 'Ricardo Monteiro') + (c.numero ? `, nº ${c.numero}` : '');
    const nome = (e.apelido && e.apelido.trim()) || (e.nome && e.nome !== SEM_NOME ? primeiroNome(e.nome) : '');
    return modelo.replace(/\{nome\}/g, nome).replace(/\{candidato\}/g, candidato)
      .replace(/\{data\}/g, `${DIAS_SEMANA[d.getDay()]}, ${ddmm(d)}/${d.getFullYear()}`)
      .replace(/\{numero\}/g, c.numero || '').replace(/ ,/g, ',').replace(/Olá, !/g, 'Olá!').replace(/Oi, !/g, 'Oi!').replace(/Bom dia, !/g, 'Bom dia!');
  }
  // libera o tipo para a equipe só no dia certo; o administrador pode enviar (e testar) a qualquer momento
  const tipoLiberado = (tipo) => tipo === 'boas' || S.admin || mesmoDia(diaDoTipo(tipo), new Date());
  async function enviarZap(e, tipo) {
    if (!podeZap(e)) return aviso('Este cadastro não autorizou mensagens ou está sem celular certo.');
    const link = `https://wa.me/55${e.celular}?text=${encodeURIComponent(textoZap(tipo, e))}`;
    window.open(link, '_blank', 'noopener');
    const em = new Date().toISOString();
    e.msg_enviadas = Object.assign({}, e.msg_enviadas, { [tipo]: em });
    S.fila.push({ op: 'msg', id: e.id, tipo, em, usuario: S.perfil.id });
    await salvar('eleitores'); await salvar('fila');
    sincronizar(true);
  }
  function oferecerBoasVindas(e) {
    const m = abrirModal(`<h2>Cadastro salvo!</h2>
      <p class="mudo" style="font-size:15px">Envie agora a mensagem de boas-vindas para <b>${esc(nomeVisivel(e))}</b> pelo seu WhatsApp. Ele abre com o texto pronto; é só tocar em enviar.</p>
      <div class="zap-previa">${esc(textoZap('boas', e))}</div>
      <button class="btn btn-zap btn-bloco" id="b-zap-ok">${icone('fone')} Enviar boas-vindas no WhatsApp</button>
      <button class="btn btn-sec btn-bloco" data-fechar style="margin-top:8px">Agora não</button>`);
    $('#b-zap-ok', m).onclick = () => { enviarZap(e, 'boas'); fecharModal(); };
  }
  const meusZap = () => S.eleitores.filter((e) => e.cadastrado_por === S.perfil.id && podeZap(e));
  const pendentesZap = () => meusZap().filter((e) => !(e.msg_enviadas || {}).boas || (tipoDeHoje() && !(e.msg_enviadas || {})[tipoDeHoje()]));
  function bannerZapHTML() {
    const t = tipoDeHoje(); if (!t) return '';
    const falta = meusZap().filter((e) => !(e.msg_enviadas || {})[t]).length;
    return `<button class="aviso-incompletos" style="margin-top:10px;background:#E3F4EA;border-color:#9FD6B4;color:#1E5B37" onclick="this.nextElementSibling && this.nextElementSibling.click()">Hoje é dia de ${t === 'dia' ? 'lembrete do dia da eleição' : 'lembrete'}: ${falta} ${falta === 1 ? 'pessoa' : 'pessoas'} para lembrar.</button>`;
  }
  let abaZap = null, zapTodos = false;
  function telaLembretes() {
    if (!abaZap) abaZap = tipoDeHoje() || 'boas';
    const base = S.admin && zapTodos ? S.eleitores.filter(podeZap) : meusZap();
    const semAut = (S.admin && zapTodos ? S.eleitores : S.eleitores.filter((e) => e.cadastrado_por === S.perfil.id)).filter((e) => !e.incompleto && !podeZap(e)).length;
    const abas = TIPOS_ZAP.map(([t, rot]) => {
      const lib = tipoLiberado(t);
      const sub = t === 'boas' ? 'ao cadastrar' : ddmm(diaDoTipo(t));
      return `<button data-aba="${t}" class="${t === abaZap ? 'sel' : ''}${lib ? '' : ' bloq'}">${rot}<small>${sub}</small></button>`;
    }).join('');
    const lista = base.slice().sort((a, b) => (!!(a.msg_enviadas || {})[abaZap]) - (!!(b.msg_enviadas || {})[abaZap]) || nomeVisivel(a).localeCompare(nomeVisivel(b), 'pt-BR'));
    const lib = tipoLiberado(abaZap);
    const enviados = lista.filter((e) => (e.msg_enviadas || {})[abaZap]).length;
    const exemplo = lista[0] || { nome: 'Maria' };
    $('#tela').innerHTML = `
      <div class="abas abas-zap">${abas}</div>
      ${S.admin ? `<label class="check" style="margin:4px 0 10px"><input type="checkbox" id="c-todos" ${zapTodos ? 'checked' : ''}>Mostrar os cadastros de toda a equipe (enviando pelo seu WhatsApp)</label>` : ''}
      ${!lib ? `<div class="gps-alerta">Esta mensagem é liberada no dia ${ddmm(diaDoTipo(abaZap))}.</div>` : ''}
      ${S.admin && abaZap !== 'boas' && !mesmoDia(diaDoTipo(abaZap), new Date()) ? `<div class="gps-alerta" style="background:#EAF0FA;border-color:#B5D4F4;color:#0C447C">Você é o administrador: pode enviar agora para testar. A equipe só consegue no dia ${ddmm(diaDoTipo(abaZap))}.</div>` : ''}
      ${abaZap === 'dia' ? '<p class="mudo pequeno">Confira no edital da eleição se é permitido mandar mensagem no dia da votação.</p>' : ''}
      <div class="rotulo">Como a mensagem chega</div>
      <div class="zap-previa">${esc(textoZap(abaZap, exemplo))}</div>
      <div class="mudo pequeno" style="margin:8px 2px">${enviados} de ${lista.length} já receberam${semAut ? ` · ${semAut} cadastro(s) completo(s) sem autorização ou sem celular certo` : ''}</div>
      <div class="lista">${lista.map((e) => {
        const quando = (e.msg_enviadas || {})[abaZap];
        return `<div class="item" style="cursor:default"><div class="corpo"><div class="t">${esc(nomeVisivel(e))}</div><div class="s">${esc(fmtCel(e.celular))}${quando ? ' · enviada ' + esc(dataHora(quando)) : ''}</div></div>
          <button class="btn ${quando ? 'btn-sec' : 'btn-zap'}" style="min-height:40px;font-size:13px;flex:none" data-zap="${esc(e.id)}" ${lib ? '' : 'disabled'}>${quando ? 'Enviar de novo' : 'Enviar'}</button></div>`;
      }).join('') || '<div class="vazio">Ninguém para enviar ainda. Só aparecem cadastros completos que autorizaram receber mensagens no WhatsApp.</div>'}</div>
      ${S.admin ? '<p class="mudo pequeno" style="margin-top:12px">Os textos, o número e a data da eleição você muda em "Editar candidato".</p>' : ''}`;
    $$('[data-aba]').forEach((b) => b.onclick = () => { abaZap = b.dataset.aba; desenhar('lembretes'); });
    if ($('#c-todos')) $('#c-todos').onchange = (ev) => { zapTodos = ev.target.checked; desenhar('lembretes'); };
    $$('[data-zap]').forEach((b) => b.onclick = async () => {
      const e = S.eleitores.find((x) => x.id === b.dataset.zap);
      await enviarZap(e, abaZap); desenhar('lembretes');
    });
  }

  // ---------- tela: resultado das eleições (só o administrador) ----------
  function telaResultado() {
    const r = S.resultado || { votos_2023: 611, votos_2027: null };
    const v23 = Number(r.votos_2023) || 611, v27 = r.votos_2027;
    const dif = v27 != null ? v27 - v23 : null;
    $('#tela').innerHTML = `
      <div class="res-grade">
        <div class="res-cel"><span class="r">Eleição 2023</span><span class="n">${v23}</span><span class="r">votos obtidos</span></div>
        <div class="res-cel atual"><span class="r">Eleição 2027</span>${v27 != null
          ? `<span class="n">${v27}</span><span class="r">votos · ${dif >= 0 ? '+' : ''}${dif} em relação a 2023</span>`
          : '<span class="aberto">em aberto</span><span class="r">aguardando resultado</span>'}</div>
      </div>
      <form class="cartao" id="f-res" novalidate>
        <label class="campo">Votos que obtive em 2027<input name="v27" type="number" inputmode="numeric" min="0" step="1" value="${v27 != null ? esc(v27) : ''}" placeholder="preencha quando sair o resultado"></label>
        <button class="btn btn-pri btn-bloco" type="submit">Salvar resultado</button>
        ${v27 != null ? '<button class="btn btn-sec btn-bloco" type="button" id="b-limpar" style="margin-top:8px">Deixar 2027 em aberto de novo</button>' : ''}
      </form>
      <p class="mudo pequeno">Só você vê esta tela. O número de 2023 é fixo.</p>`;
    const gravar = async (valor) => {
      if (!navigator.onLine) return aviso('Precisa de internet para salvar.');
      const { data, error } = await S.sb.from('resultado').update({ votos_2027: valor, atualizado_em: new Date().toISOString() }).eq('id', 1).select().single();
      if (error) return aviso('Não foi possível salvar: ' + error.message);
      S.resultado = data; await salvar('resultado'); aviso(valor == null ? 'Eleição 2027 de volta para "em aberto".' : 'Resultado salvo.'); desenhar('resultado');
    };
    $('#f-res').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const t = $('#f-res').v27.value.trim();
      if (t === '') return aviso('Digite a quantidade de votos.');
      const n = Number(t);
      if (!Number.isInteger(n) || n < 0) return aviso('Digite só números inteiros.');
      gravar(n);
    });
    if ($('#b-limpar')) $('#b-limpar').onclick = async () => {
      if (await confirmar('Deixar 2027 em aberto?', 'O número salvo de 2027 será apagado.', 'Deixar em aberto')) gravar(null);
    };
  }

  // ---------- tela: início (equipe) ----------
  function telaInicio() {
    const meus = S.eleitores.filter((e) => e.cadastrado_por === S.perfil.id);
    const c = contas(meus);
    const rascunhos = meus.filter((e) => e.incompleto);
    const ultimos = meus.filter((e) => !e.incompleto).sort((a, b) => String(b.cadastrado_em).localeCompare(String(a.cadastrado_em))).slice(0, 8);
    $('#tela').innerHTML = `${faixasHTML()}
      <div class="cartao"><div class="mudo">Olá,</div><h2 style="font-size:22px">${esc(S.perfil.nome)}</h2>
        <div class="grade3" style="margin-top:12px">
          <div class="mini" style="background:var(--fundo)"><b>${c.total}</b><span>meus cadastros</span></div>
          <div class="mini" style="background:var(--fundo)"><b>${c.sim}</b><span>disseram sim</span></div>
          <div class="mini" style="background:var(--fundo)"><b>${c.vao}</b><span>vão votar</span></div>
        </div></div>
      <button class="btn btn-pri btn-bloco" id="b-novo" style="min-height:58px;font-size:18px">${icone('mais')} Novo cadastro</button>
      ${bannerZapHTML()}
      <button class="btn btn-sec btn-bloco" id="b-zap" style="margin-top:10px">${icone('fone')} Mensagens no WhatsApp${pendentesZap().length ? ` (${pendentesZap().length} para enviar)` : ''}</button>
      <button class="btn btn-sec btn-bloco" id="b-cand" style="margin-top:10px">${icone('pessoa')} Quem é o candidato?</button>
      ${rascunhos.length ? `<div class="rotulo">Rascunhos para terminar (${rascunhos.length})</div><div class="lista">${rascunhos.map(linhaEleitor).join('')}</div>` : ''}
      <div class="rotulo">Meus últimos cadastros</div>
      <div class="lista">${ultimos.length ? ultimos.map(linhaEleitor).join('') : '<div class="vazio">Você ainda não fez cadastros.</div>'}</div>
      <button class="btn btn-sec btn-bloco" id="b-sair">${icone('sair')} Sair</button>`;
    $('#b-novo').onclick = () => ir('cadastro');
    $('#b-cand').onclick = () => ir('candidato');
    $('#b-zap').onclick = () => ir('lembretes');
    $('#b-sair').onclick = sair;
    ligarItens($('#tela'));
  }

  // ---------- tela: painel (administrador) ----------
  function telaPainel() {
    const c = contas(S.eleitores), m = meta();
    const pctBarra = Math.min(100, (c.estimado / m) * 100);
    const pct = Math.round((c.estimado / m) * 100);
    const online = S.perfis.filter((p) => p.ativo && estaOnline(p.id)).length;
    const pendEquipe = S.presenca.reduce((s, p) => s + (p.pendentes || 0), 0);
    $('#tela').innerHTML = `${faixasHTML()}
      ${c.incompletos ? `<button class="aviso-incompletos" id="b-incompletos">${c.incompletos} ${c.incompletos === 1 ? 'cadastro incompleto' : 'cadastros incompletos'} (rascunho) · ver</button>` : ''}
      <div class="cartao">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
          <b style="font-size:14px;color:var(--tinta2)">Rumo à meta de ${m} votos</b><span class="mudo pequeno">${online} da equipe on-line</span></div>
        <div style="display:flex;align-items:baseline;gap:10px;margin-top:8px;flex-wrap:wrap">
          <span class="meta-num">${c.estimado}</span><span style="font-size:15px;color:var(--tinta2)">vão votar · ${pct}% da meta</span></div>
        <div class="barra"><span style="width:${pctBarra}%;background:var(--azul)"></span></div>
        <div class="legenda"><span><i style="background:var(--azul)"></i>${c.vao} vão votar</span><span>${c.sim} disseram Sim</span><span>${c.nasCasas} votos nas casas cadastradas</span></div>
        <p class="mudo pequeno" style="margin:10px 0 0">Conta só quem a casa disse que <b>vai votar</b> no candidato, não o total de votos da casa.</p>
        ${pendEquipe ? `<p class="mudo pequeno" style="margin:6px 0 0;color:#9A3412">${pendEquipe} cadastro(s) da equipe ainda sem internet para subir.</p>` : ''}
      </div>
      <div class="cartao" id="cartao-rosca"></div>
      <button class="btn btn-pri btn-cadastrar" id="b-cad-grande">${icone('mais')} Cadastrar eleitor</button>
      <div class="atalhos">
        <button class="atalho" data-ir="localidades">${icone('mapa')}Localidades e rotas</button>
        <button class="atalho" data-ir="veiculos">${icone('carro')}Veículos</button>
        <button class="atalho" data-ir="equipe">${icone('equipe')}Equipe e aparelhos</button>
        <button class="atalho" data-ir="eca">${icone('livro')}Consultar o ECA</button>
        <button class="atalho" data-ir="candidato">${icone('pessoa')}Quem é o candidato</button>
        <button class="atalho" data-ir="lembretes">${icone('fone')}Mensagens no WhatsApp</button>
        <button class="atalho" id="b-exp">${icone('baixar')}Exportar planilha</button>
        <button class="atalho" data-ir="localidadesEditar">${icone('local')}Editar localidades</button>
        <button class="atalho" data-ir="resultado">${icone('grafico')}Resultado das eleições</button>
        <button class="atalho" id="b-sair">${icone('sair')}Sair</button>
      </div>
      <p class="rodape">RCMsistemas · versão ${VERSAO}</p>`;
    $$('[data-ir]').forEach((b) => b.addEventListener('click', () => ir(b.dataset.ir)));
    $('#b-cad-grande').onclick = () => ir('cadastro');
    if ($('#b-incompletos')) $('#b-incompletos').onclick = () => { Object.assign(filtro, { busca: '', loc: '', bai: '', por: '', so: 'incompletos' }); ir('lista'); };
    desenharRosca();
    $('#b-exp').onclick = exportarCSV;
    $('#b-sair').onclick = sair;
  }

  // ---------- gráfico de rosca do painel (atualiza sozinho a cada cadastro) ----------
  const CORES_ROSCA = ['#1B3A6B', '#378ADD', '#1D9E75', '#EF9F27', '#D85A30', '#7F77DD', '#D4537E', '#639922', '#0F6E56', '#BA7517', '#993C1D', '#534AB7'];
  let visaoRosca = 'tudo';
  function fatiasRosca() {
    const est = (lista) => contas(lista).estimado;
    const sede = S.localidades.find((l) => l.zona === 'urbana' && bairrosDe(l.id).length) || S.localidades.find((l) => l.zona === 'urbana');
    const vilas = S.localidades.filter((l) => l.zona === 'rural' && bairrosDe(l.id).length);
    const interiores = S.localidades.filter((l) => l.zona === 'rural' && !bairrosDe(l.id).length);
    const porBairro = (l) => {
      const daLoc = S.eleitores.filter((e) => e.localidade_id === l.id);
      const f = bairrosDe(l.id).map((b) => ({ nome: b.nome, valor: est(daLoc.filter((e) => e.bairro_id === b.id)), loc: l.id, bai: b.id }));
      const sem = est(daLoc.filter((e) => !e.bairro_id));
      if (sem) f.push({ nome: 'Sem bairro', valor: sem, loc: l.id });
      return f;
    };
    let fatias = [];
    if (visaoRosca === 'cidade' && sede) fatias = porBairro(sede);
    else if (visaoRosca.startsWith('vila:')) { const l = vilas.find((x) => 'vila:' + x.id === visaoRosca); if (l) fatias = porBairro(l); }
    else if (visaoRosca === 'interiores') fatias = interiores.map((l) => ({ nome: l.nome, valor: est(S.eleitores.filter((e) => e.localidade_id === l.id)), loc: l.id }));
    else {
      if (sede) fatias.push({ nome: 'Cidade (Sede)', valor: est(S.eleitores.filter((e) => e.localidade_id === sede.id)), loc: sede.id });
      vilas.forEach((l) => fatias.push({ nome: nomeCurto(l.id), valor: est(S.eleitores.filter((e) => e.localidade_id === l.id)), loc: l.id }));
      fatias.push({ nome: 'Interiores', valor: est(S.eleitores.filter((e) => interiores.some((l) => l.id === e.localidade_id))), visao: 'interiores' });
    }
    fatias = fatias.filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor);
    if (fatias.length > 10) {
      const resto = fatias.slice(9);
      fatias = fatias.slice(0, 9).concat([{ nome: `Outros (${resto.length})`, valor: resto.reduce((t, x) => t + x.valor, 0), outros: true }]);
    }
    fatias.forEach((x, i) => { x.cor = x.outros ? '#878787' : CORES_ROSCA[i % CORES_ROSCA.length]; });
    return fatias;
  }
  function desenharRosca() {
    const caixa = $('#cartao-rosca'); if (!caixa) return;
    const c = contas(S.eleitores), m = meta(), fatias = fatiasRosca();
    const totalVisao = fatias.reduce((t, x) => t + x.valor, 0);
    const base = Math.max(m, c.estimado);           // a rosca inteira = meta (ou o total, se passar da meta)
    const R = 15.915, C = 2 * Math.PI * R;         // circunferência = 100
    let acum = 0;
    const arcos = fatias.map((x) => {
      const tam = (x.valor / base) * 100; const arco = `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${x.cor}" stroke-width="6" stroke-dasharray="${tam} ${100 - tam}" stroke-dashoffset="${25 - acum}"><title>${esc(x.nome)}: ${x.valor}</title></circle>`;
      acum += tam; return arco;
    }).join('');
    const vilas = S.localidades.filter((l) => l.zona === 'rural' && bairrosDe(l.id).length);
    const abas = [['tudo', 'Tudo'], ['cidade', 'Cidade']].concat(vilas.map((l) => ['vila:' + l.id, nomeCurto(l.id).replace('São João do ', '')]), [['interiores', 'Interiores']]);
    const pctMeta = Math.round((c.estimado / m) * 100);
    caixa.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-size:14px;color:var(--tinta2)">De onde vêm os votos</b><span class="mudo pequeno">vão votar</span></div>
      <div class="rosca-caixa">
        <svg width="170" height="170" viewBox="0 0 42 42" role="img" aria-label="Gráfico de rosca dos votos estimados">
          <circle cx="21" cy="21" r="${R}" fill="none" stroke="#E3E8F1" stroke-width="6"></circle>${arcos}
          <text x="21" y="21.5" text-anchor="middle" style="font-family:'Bebas Neue',sans-serif;font-size:10px;fill:#14213D">${c.estimado}</text>
          <text x="21" y="27" text-anchor="middle" style="font-size:3.2px;fill:#4A5672;font-weight:700">${pctMeta}% de ${m}</text>
        </svg>
        <div class="rosca-leg">${fatias.length ? fatias.map((x, i) => `<button data-f="${i}"><i style="background:${x.cor}"></i><span>${esc(x.nome)}</span><span class="v">${x.valor} · ${totalVisao ? Math.round((x.valor / totalVisao) * 100) : 0}%</span></button>`).join('')
          : '<p class="mudo" style="margin:0">Ainda não há votos estimados aqui. Eles aparecem conforme os cadastros forem feitos.</p>'}</div>
      </div>
      <div class="abas">${abas.map(([v, t]) => `<button data-visao="${v}" class="${v === visaoRosca ? 'sel' : ''}">${esc(t)}</button>`).join('')}</div>
      <p class="mudo pequeno" style="margin:10px 0 0">${c.total} cadastros · ${c.sim} sim · ${c.nao} não · ${c.votaram} já votaram</p>`;
    $$('[data-visao]', caixa).forEach((b) => b.onclick = () => { visaoRosca = b.dataset.visao; desenharRosca(); });
    $$('[data-f]', caixa).forEach((b) => b.onclick = () => {
      const x = fatias[Number(b.dataset.f)];
      if (x.visao) { visaoRosca = x.visao; return desenharRosca(); }
      if (x.outros || !x.loc) return;
      Object.assign(filtro, { busca: '', so: '', por: '', loc: String(x.loc), bai: x.bai ? String(x.bai) : '' });
      S.hist = []; ir('lista', null, true);
    });
  }

  // ---------- mapas: botão Mapa / Satélite ----------
  function camadasBase(mapa, forcarSatelite) {
    const ruas = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagens de satélite © Esri' });
    let pref = 'mapa'; try { pref = localStorage.getItem('cv-base') || 'mapa'; } catch (e) { /* ok */ }
    (pref === 'satelite' || forcarSatelite ? sat : ruas).addTo(mapa);
    L.control.layers({ 'Mapa': ruas, 'Satélite': sat }, null, { collapsed: false, position: 'topright' }).addTo(mapa);
    mapa.on('baselayerchange', (ev) => { try { localStorage.setItem('cv-base', ev.name === 'Satélite' ? 'satelite' : 'mapa'); } catch (e) { /* ok */ } });
  }

  // ---------- limites dos bairros no mapa (uma cor para cada bairro) ----------
  const CORES_BAIRRO = ['#E24B4A', '#378ADD', '#1D9E75', '#EF9F27', '#7F77DD', '#D4537E', '#639922', '#D85A30', '#0F6E56', '#BA7517', '#534AB7', '#993556', '#185FA5', '#3B6D11', '#A32D2D', '#854F0B'];
  const temLimite = (b) => Array.isArray(b.limite) && b.limite.length >= 3;
  const corBairro = (b) => b.cor || CORES_BAIRRO[S.bairros.slice().sort((x, y) => x.id - y.id).findIndex((x) => x.id === b.id) % CORES_BAIRRO.length];
  function desenharBairros(mapa, exceto) {
    const grupo = L.layerGroup();
    S.bairros.filter((b) => temLimite(b) && b.id !== exceto).forEach((b) => {
      const cor = corBairro(b);
      L.polygon(b.limite, { color: cor, weight: 3, opacity: 0.95, fillColor: cor, fillOpacity: 0.10, interactive: false })
        .bindTooltip(esc(b.nome), { permanent: true, direction: 'center', className: 'rotulo-bairro' }).addTo(grupo);
    });
    grupo.addTo(mapa);
    return grupo;
  }
  function dentro(lat, lng, poli) {
    let d = false;
    for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      const [yi, xi] = poli[i], [yj, xj] = poli[j];
      if (((yi > lat) !== (yj > lat)) && (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)) d = !d;
    }
    return d;
  }
  const bairroDoPonto = (lat, lng) => S.bairros.find((b) => temLimite(b) && dentro(lat, lng, b.limite)) || null;

  // Ferramenta do administrador: desenhar o limite de um bairro tocando ponto a ponto no satélite
  function desenharLimite(b, l) {
    if (!navigator.onLine) return aviso('Precisa de internet para salvar o limite.');
    let pontos = temLimite(b) ? b.limite.map((p) => p.slice()) : [];
    let cor = corBairro(b);
    const m = abrirModal(`<h2>Limite do bairro ${esc(b.nome)}</h2>
      <p class="mudo pequeno" style="margin:0">Toque em volta do bairro, ponto por ponto, seguindo as ruas e os igarapés do limite. O contorno fecha sozinho.</p>
      <div id="mapa-limite" class="mapa-modal" style="height:380px"></div>
      <div class="cores-limite">${CORES_BAIRRO.slice(0, 12).map((c) => `<button type="button" data-cor="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>
      <p class="mudo pequeno" id="limite-info" style="margin:6px 0 8px"></p>
      <div class="linha-btns"><button class="btn btn-sec" id="b-desfazer">Desfazer ponto</button><button class="btn btn-perigo" id="b-limpar">Limpar</button></div>
      <div class="linha-btns" style="margin-top:8px"><button class="btn btn-sec" id="b-cancelar-limite">Cancelar</button><button class="btn btn-pri" id="b-salvar-limite">Salvar limite</button></div>`);
    m.onclick = null;
    const mapa = L.map('mapa-limite');
    camadasBase(mapa, true);
    desenharBairros(mapa, b.id);
    S.mapaModal = mapa;
    const camada = L.layerGroup().addTo(mapa);
    const pintar = () => {
      camada.clearLayers();
      if (pontos.length >= 2) L.polygon(pontos, { color: cor, weight: 3, fillColor: cor, fillOpacity: 0.15 }).addTo(camada);
      pontos.forEach((p) => L.circleMarker(p, { radius: 5, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 }).addTo(camada));
      $('#limite-info', m).textContent = pontos.length < 3 ? `${pontos.length} ponto(s). Precisa de pelo menos 3.` : `${pontos.length} pontos marcados.`;
      $$('[data-cor]', m).forEach((x) => x.classList.toggle('sel', x.dataset.cor === cor));
    };
    if (pontos.length) mapa.fitBounds(pontos, { padding: [30, 30] });
    else {
      const ref = S.eleitores.filter((e) => e.localidade_id === l.id && e.lat);
      const c = l.lat ? [l.lat, l.lng] : ref.length ? [ref[0].lat, ref[0].lng] : CENTRO_CURUCA;
      mapa.setView(c, 16);
    }
    mapa.on('click', (e) => { pontos.push([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); pintar(); });
    $$('[data-cor]', m).forEach((x) => x.onclick = () => { cor = x.dataset.cor; pintar(); });
    $('#b-desfazer', m).onclick = () => { pontos.pop(); pintar(); };
    $('#b-limpar', m).onclick = () => { pontos = []; pintar(); };
    $('#b-cancelar-limite', m).onclick = () => modalBairros(l);
    $('#b-salvar-limite', m).onclick = async () => {
      if (pontos.length && pontos.length < 3) return aviso('Marque pelo menos 3 pontos, ou toque em Limpar para tirar o limite.');
      const dados = { limite: pontos.length ? pontos : null, cor };
      const { error } = await S.sb.from('bairros').update(dados).eq('id', b.id);
      if (error) return aviso('Erro: ' + error.message);
      Object.assign(b, dados); await salvar('bairros');
      aviso(pontos.length ? `Limite de ${b.nome} salvo.` : `Limite de ${b.nome} retirado.`);
      modalBairros(l);
    };
    pintar();
    setTimeout(() => mapa.invalidateSize(), 250);
  }

  // ---------- localização (GPS e mapa) ----------
  const ehComputador = () => !/android|iphone|ipad|mobile/i.test(navigator.userAgent);
  function mensagemGPS(err) {
    if (err && err.code === 'semgps') return 'Este aparelho não oferece localização.';
    if (err && err.code === 'inseguro') return 'A localização só funciona pelo link oficial do app (https).';
    if (err && err.code === 1) return 'A localização está bloqueada para este app. Libere em: cadeado ao lado do endereço → Localização → Permitir (no celular, ligue também a Localização do aparelho).';
    if (err && err.code === 2) return ehComputador() ? 'O computador não conseguiu descobrir onde está (ele não tem GPS).' : 'Localização do aparelho desligada ou sem sinal de GPS. Ligue a Localização nas configurações do celular.';
    return ehComputador() ? 'O computador demorou para responder (ele não tem GPS).' : 'O GPS demorou demais. Vá para fora de casa, longe de telhado, e tente de novo.';
  }
  // Tenta GPS de alta precisão por até 20 s guardando a melhor leitura; se falhar, usa a localização comum.
  function obterPosicao(aoMelhorar) {
    return new Promise((ok, falha) => {
      if (!window.isSecureContext) return falha({ code: 'inseguro' });
      if (!navigator.geolocation) return falha({ code: 'semgps' });
      let melhor = null, acabou = false, tentouComum = false, idWatch = null;
      const terminar = (err) => {
        if (acabou) return; acabou = true;
        if (idWatch !== null) navigator.geolocation.clearWatch(idWatch);
        clearTimeout(limite);
        melhor ? ok(melhor) : falha(err || { code: 3 });
      };
      const comum = (errAntes) => {
        if (tentouComum) return; tentouComum = true;
        navigator.geolocation.getCurrentPosition((p) => { if (!melhor || p.coords.accuracy < melhor.coords.accuracy) melhor = p; terminar(); },
          (e) => terminar(melhor ? null : (e.code === 1 ? e : errAntes || e)), { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 });
      };
      idWatch = navigator.geolocation.watchPosition((p) => {
        if (!melhor || p.coords.accuracy < melhor.coords.accuracy) { melhor = p; if (aoMelhorar) aoMelhorar(p); }
        if (p.coords.accuracy <= 15) terminar();
      }, (e) => {
        if (e.code === 1) return terminar(e);
        if (!melhor) comum(e);
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
      const limite = setTimeout(() => { if (melhor) terminar(); else comum({ code: 3 }); }, 20000);
    });
  }
  // Janela com mapa: a pessoa toca (ou arrasta o marcador) no lugar certo.
  function escolherNoMapa(inicio, aoEscolher) {
    if (!window.L) return aviso('O mapa não carregou neste aparelho.');
    const m = abrirModal(`<h2>Marcar no mapa</h2>
      <p class="mudo pequeno" style="margin:0">Toque no lugar da casa. Dá para arrastar o marcador e aproximar com os dedos.</p>
      <div id="mapa-escolha" class="mapa-modal"></div>
      <p class="mudo pequeno" id="mapa-info" style="margin:0 0 10px">${navigator.onLine ? 'Nenhum ponto marcado ainda.' : 'Sem internet, o mapa só mostra as áreas já abertas antes neste aparelho.'}</p>
      <div class="linha-btns"><button class="btn btn-sec" id="b-onde">${icone('pino')} Onde estou</button><button class="btn btn-sec" data-fechar>Cancelar</button></div>
      <button class="btn btn-pri btn-bloco" id="b-usar-ponto" style="margin-top:8px" disabled>Usar este ponto</button>`);
    m.onclick = null;
    const centro = inicio || (() => {
      const pts = S.eleitores.filter((e) => e.lat);
      return pts.length ? [pts[pts.length - 1].lat, pts[pts.length - 1].lng] : CENTRO_CURUCA;
    })();
    const mapa = L.map('mapa-escolha').setView(centro, inicio ? 17 : 14);
    camadasBase(mapa);
    desenharBairros(mapa);
    S.mapaModal = mapa;
    let marcador = null, ponto = null;
    const por = (latlng) => {
      ponto = latlng;
      if (!marcador) {
        marcador = L.marker(latlng, { draggable: true }).addTo(mapa);
        marcador.on('dragend', () => por(marcador.getLatLng()));
      } else marcador.setLatLng(latlng);
      const bp = bairroDoPonto(latlng.lat, latlng.lng);
      $('#mapa-info', m).textContent = bp ? `Ponto no bairro ${bp.nome} (${nomeCurto(bp.localidade_id)})` : `Ponto: ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;
      $('#b-usar-ponto', m).disabled = false;
    };
    if (inicio) por(L.latLng(inicio[0], inicio[1]));
    mapa.on('click', (e) => por(e.latlng));
    $('#b-onde', m).onclick = async () => {
      const b = $('#b-onde', m); b.disabled = true; b.lastChild.textContent = ' Procurando…';
      try {
        const p = await obterPosicao();
        const ll = L.latLng(p.coords.latitude, p.coords.longitude);
        mapa.setView(ll, 17); por(ll);
        $('#mapa-info', m).textContent += ` · precisão ${Math.round(p.coords.accuracy)} m (arraste se precisar)`;
      } catch (err) { aviso(mensagemGPS(err), 7000); }
      b.disabled = false; b.lastChild.textContent = ' Onde estou';
    };
    $('#b-usar-ponto', m).onclick = () => { if (!ponto) return; fecharModal(); aoEscolher(ponto.lat, ponto.lng); };
    setTimeout(() => mapa.invalidateSize(), 250);
  }

  // ---------- tela: cadastro ----------
  function telaCadastro(params) {
    const ed = params.editar ? S.eleitores.find((e) => e.id === params.editar) : null;
    if (params.editar && !podeCorrigir(ed)) { voltar(); return modalBloqueado('alterar um cadastro', ed); }
    const f = ed ? Object.assign({}, ed) : { zona: null, votos_casa: 1, vao_votar: 0, intencao: null, consentimento: false, localidade_id: null, bairro_id: null };
    const enderecoInicial = ed ? [ed.endereco, ed.numero].filter(Boolean).join(', ') : '';
    const rotuloInicial = ed ? (ed.bairro_id ? nomeBairro(ed) : nomeCurto(ed.localidade_id)) : '';

    $('#tela').innerHTML = `<form id="f-cad" novalidate>
      <div class="cartao">
        <label class="campo">Nome completo<input name="nome" value="${esc(f.nome && f.nome !== SEM_NOME ? f.nome : '')}" autocomplete="off"></label>
        <label class="campo">Como é conhecido(a) <span class="mudo" style="font-weight:400">(apelido, opcional)</span><input name="apelido" value="${esc(f.apelido || '')}" placeholder="Ex.: Zé, Dona Maria, Tonico" autocomplete="off"></label>
        <label class="campo">Celular (é ele que diferencia uma pessoa da outra)<input name="celular" type="tel" inputmode="tel" value="${esc(f.celular ? fmtCel(f.celular) : '')}" placeholder="(91) 9 0000-0000"></label>
        <label class="campo">Endereço<input name="endereco" value="${esc(enderecoInicial)}" placeholder="Rua Lauro Sodré, 80" autocomplete="off"></label>
        <div class="campo ac" style="position:relative">
          <label for="ac-local">Bairro / interior</label>
          <input id="ac-local" value="${esc(rotuloInicial)}" placeholder="Digite as primeiras letras" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-lista">
          <div id="ac-escolha" class="ac-escolha" hidden></div>
          <div id="ac-lista" class="ac-lista" role="listbox" hidden></div>
        </div>
        <div id="bloco-bairro"></div>
        <label class="campo">Ponto de referência<input name="referencia" value="${esc(f.referencia || '')}"></label>
        <div style="font-size:13px;font-weight:600;margin-bottom:6px">Localização da casa</div>
        <div class="linha-btns">
          <button type="button" class="btn btn-tracejado" id="b-gps">${icone('pino')}<span>Pelo GPS</span></button>
          <button type="button" class="btn btn-sec" id="b-mapa">${icone('mapa')}<span>No mapa</span></button>
        </div>
        <p class="mudo pequeno" id="gps-info" style="margin:6px 0 0">${f.lat ? `Localização salva (${Number(f.lat).toFixed(5)}, ${Number(f.lng).toFixed(5)})` : 'No celular, use o GPS na porta da casa (funciona sem internet). No computador, use o mapa.'}</p>
      </div>
      <div class="cartao">
        <div style="font-size:13px;font-weight:600;margin-bottom:6px">Vai votar no candidato?</div>
        <div class="opcoes2"><button type="button" data-int="nao">NÃO</button><button type="button" data-int="sim">SIM</button></div>
        <div class="contador" style="margin-top:12px"><div class="txt">Na sua casa, contando com o seu voto, quantas pessoas votam?</div>
          <div class="ctrl"><button type="button" id="b-menos" aria-label="Diminuir votos da casa">−</button><span class="num" id="n-casa">${votosCasaDe(f)}</span><button type="button" id="b-mais" aria-label="Aumentar votos da casa">+</button></div></div>
        <div class="contador destaque"><div class="txt">Desses, quantos <u>vão votar</u> no candidato?<span class="mudo pequeno" style="display:block;font-weight:400">É este número que entra na contagem.</span></div>
          <div class="ctrl"><button type="button" id="v-menos" aria-label="Diminuir quantos vão votar">−</button><span class="num" id="n-vao">${ed ? vaoVotarDe(f) : 0}</span><button type="button" id="v-mais" aria-label="Aumentar quantos vão votar">+</button></div></div>
        <p class="mudo pequeno" id="resumo-casa" style="margin:-4px 0 0"></p>
        <label class="check"><input type="checkbox" name="consentimento" ${f.consentimento ? 'checked' : ''}>A pessoa autorizou guardar estes dados só para a campanha, e sabe que pode pedir para apagar.</label>
        <label class="check"><input type="checkbox" name="aceita_whatsapp" ${f.aceita_whatsapp ? 'checked' : ''}>Aceita receber no WhatsApp a mensagem de boas-vindas e o lembrete do dia da eleição.</label>
        ${ed && prazoRestante(ed) ? `<p class="mudo pequeno" style="margin:0 0 8px">${esc(prazoRestante(ed))}</p>` : ''}
        <button class="btn btn-pri btn-bloco" type="submit" style="min-height:54px">${!ed ? 'Salvar cadastro' : ed.incompleto ? 'Finalizar cadastro' : 'Salvar alterações'}</button>
        ${!ed || ed.incompleto ? `<button class="btn btn-sec btn-bloco" type="button" id="b-rasc" style="margin-top:10px">${ed ? 'Salvar rascunho e terminar depois' : 'Salvar como rascunho (incompleto)'}</button>
        <p class="mudo pequeno" style="margin:6px 0 0">O cadastro nunca se perde: se faltar algum dado, ele é salvo como INCOMPLETO e você termina depois. Só não entra na contagem até ser finalizado.</p>` : ''}
      </div></form>`;

    const form = $('#f-cad');
    // ----- Bairro / interior: um campo só que sugere ao digitar -----
    const opcoesLugar = () => {
      const lista = [];
      S.bairros.forEach((b) => {
        const l = S.localidades.find((x) => x.id === b.localidade_id); if (!l) return;
        lista.push({ chave: 'b' + b.id, nome: b.nome, etiqueta: l.zona === 'urbana' ? 'bairro · cidade' : 'bairro · ' + nomeCurto(l.id).replace('São João do ', ''), classe: l.zona === 'urbana' ? 'tag-cidade' : 'tag-vila', loc: l, bairro_id: b.id });
      });
      S.localidades.forEach((l) => lista.push({ chave: 'l' + l.id, nome: nomeCurto(l.id), etiqueta: l.zona === 'urbana' ? 'cidade' : 'interior', classe: l.zona === 'urbana' ? 'tag-cidade' : 'tag-interior', loc: l, bairro_id: null }));
      return lista;
    };
    const inp = $('#ac-local'), listaEl = $('#ac-lista'), escolhaEl = $('#ac-escolha');
    let sugestoes = [], marcada = -1;
    const negrito = (nome, q) => {
      const i = normTxt(nome).indexOf(q);
      return i < 0 || !q ? esc(nome) : esc(nome.slice(0, i)) + '<b>' + esc(nome.slice(i, i + q.length)) + '</b>' + esc(nome.slice(i + q.length));
    };
    function fecharLista() { listaEl.hidden = true; inp.setAttribute('aria-expanded', 'false'); marcada = -1; }
    function mostrarEscolha() {
      if (!f.localidade_id) { escolhaEl.hidden = true; return; }
      const l = S.localidades.find((x) => x.id === f.localidade_id);
      const b = f.bairro_id && S.bairros.find((x) => x.id === f.bairro_id);
      escolhaEl.hidden = false;
      escolhaEl.textContent = b ? `${b.nome} · ${l.zona === 'urbana' ? 'bairro da cidade' : 'bairro de ' + nomeCurto(l.id)}` : `${nomeCurto(l.id)} · ${l.zona === 'urbana' ? 'cidade' : 'interior'}`;
    }
    function sugerir() {
      const q = normTxt(inp.value);
      if (!q) { fecharLista(); return; }
      const todos = opcoesLugar();
      const comeca = todos.filter((o) => normTxt(o.nome).startsWith(q) || normTxt(o.nome).split(/[\s—-]+/).some((p) => p.startsWith(q)));
      const contem = todos.filter((o) => !comeca.includes(o) && normTxt(o.nome).includes(q));
      sugestoes = comeca.concat(contem).slice(0, 8);
      marcada = sugestoes.length ? 0 : -1;
      listaEl.innerHTML = sugestoes.length ? sugestoes.map((o, i) => `<button type="button" class="ac-item${i === marcada ? ' marcada' : ''}" role="option" data-i="${i}"><span>${negrito(o.nome, q)}</span><span class="ac-tag ${o.classe}">${esc(o.etiqueta)}</span></button>`).join('')
        : '<div class="ac-vazio">Nada encontrado. Confira o nome ou peça ao administrador para cadastrar.</div>';
      listaEl.hidden = false; inp.setAttribute('aria-expanded', 'true');
      $$('.ac-item', listaEl).forEach((b) => b.addEventListener('mousedown', (ev) => { ev.preventDefault(); escolher(sugestoes[Number(b.dataset.i)]); }));
    }
    function escolher(o) {
      if (!o) return;
      f.localidade_id = o.loc.id; f.zona = o.loc.zona; f.bairro_id = o.bairro_id;
      inp.value = o.nome; fecharLista(); mostrarEscolha(); mostrarBairros();
    }
    inp.addEventListener('input', () => { f.localidade_id = null; f.bairro_id = null; f.zona = null; mostrarEscolha(); mostrarBairros(); sugerir(); });
    inp.addEventListener('focus', () => { if (!f.localidade_id && inp.value) sugerir(); });
    inp.addEventListener('click', () => { if (!f.localidade_id && inp.value && listaEl.hidden) sugerir(); });
    inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp) fecharLista(); }, 150));
    inp.addEventListener('keydown', (ev) => {
      if (listaEl.hidden || !sugestoes.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault(); marcada = (marcada + (ev.key === 'ArrowDown' ? 1 : -1) + sugestoes.length) % sugestoes.length;
        $$('.ac-item', listaEl).forEach((b, i) => b.classList.toggle('marcada', i === marcada));
      } else if (ev.key === 'Enter') { ev.preventDefault(); escolher(sugestoes[marcada]); }
      else if (ev.key === 'Escape') fecharLista();
    });
    // Interior com bairros (ex.: São João do Abade) escolhido sem bairro: aparece a lista dos bairros dele
    function mostrarBairros() {
      const caixa = $('#bloco-bairro'), lista = bairrosDe(f.localidade_id);
      if (!f.localidade_id || !lista.length || f.bairro_id) { caixa.innerHTML = ''; return; }
      caixa.innerHTML = `<label class="campo">Bairro de ${esc(nomeCurto(f.localidade_id))}<select name="bairro_id"><option value="">Escolha o bairro…</option>${lista.map((b) => `<option value="${b.id}">${esc(b.nome)}</option>`).join('')}</select></label>`;
      $('select[name=bairro_id]', caixa).onchange = (ev) => { f.bairro_id = Number(ev.target.value) || null; mostrarEscolha(); };
    }
    mostrarEscolha();
    const marcarInt = () => $$('[data-int]').forEach((b) => { b.className = b.dataset.int === f.intencao ? 'sel-' + f.intencao : ''; });
    $$('[data-int]').forEach((b) => b.addEventListener('click', () => { f.intencao = b.dataset.int; marcarInt(); }));
    marcarInt();
    const n = $('#n-casa');
    // votos da casa (total) x quantos vão votar (o que conta)
    f.votos_casa = votosCasaDe(f); f.vao_votar = ed ? vaoVotarDe(f) : 0;
    const limitesVao = () => {
      const max = f.intencao === 'nao' ? f.votos_casa - 1 : f.votos_casa;
      const min = f.intencao === 'sim' ? 1 : 0;
      f.vao_votar = Math.max(min, Math.min(max, f.vao_votar));
      n.textContent = f.votos_casa; $('#n-vao').textContent = f.vao_votar;
      $('#resumo-casa').textContent = `Casa com ${f.votos_casa} ${f.votos_casa === 1 ? 'voto' : 'votos'} · ${f.vao_votar === 0 ? 'ninguém vai' : f.vao_votar === 1 ? '1 vai' : f.vao_votar + ' vão'} votar no candidato.`;
    };
    $('#b-menos').onclick = () => { f.votos_casa = Math.max(1, f.votos_casa - 1); limitesVao(); };
    $('#b-mais').onclick = () => { f.votos_casa = Math.min(40, f.votos_casa + 1); limitesVao(); };
    $('#v-menos').onclick = () => { f.vao_votar -= 1; limitesVao(); };
    $('#v-mais').onclick = () => {
      if (f.vao_votar >= f.votos_casa) aviso('Aumente primeiro o total de votos da casa.');
      f.vao_votar += 1; limitesVao();
    };
    $$('[data-int]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.int === 'sim' && f.vao_votar === 0) f.vao_votar = 1;
      setTimeout(limitesVao, 0);
    }));
    limitesVao();
    const marcarPonto = (lat, lng, texto) => {
      f.lat = lat; f.lng = lng;
      const b = $('#b-gps'); b.disabled = false; b.classList.add('feito'); $('#b-gps span').textContent = 'Marcada ✓';
      $('#gps-info').innerHTML = esc(texto) + ` · <a href="${mapsPonto(lat, lng)}" target="_blank" rel="noopener">conferir no mapa</a>`;
      const bp = bairroDoPonto(lat, lng);
      if (!bp) return;
      if (!f.localidade_id) {
        f.localidade_id = bp.localidade_id; f.bairro_id = bp.id; f.zona = (S.localidades.find((x) => x.id === bp.localidade_id) || {}).zona || 'urbana';
        $('#ac-local').value = bp.nome; mostrarEscolha(); mostrarBairros();
        aviso(`A casa fica no bairro ${bp.nome}. Preenchi "Bairro / interior".`, 5000);
      } else if (f.bairro_id !== bp.id) {
        aviso(`Atenção: pelo mapa, a casa fica no bairro ${bp.nome}, mas o cadastro está em "${$('#ac-local').value}". Confira.`, 7000);
      }
    };
    if (f.lat) { $('#b-gps').classList.add('feito'); $('#b-gps span').textContent = 'Marcada ✓'; }
    $('#b-mapa').onclick = () => escolherNoMapa(f.lat ? [f.lat, f.lng] : null, (lat, lng) => marcarPonto(lat, lng, 'Ponto marcado no mapa'));
    $('#b-gps').onclick = async () => {
      const b = $('#b-gps'); b.disabled = true; b.classList.remove('feito');
      $('#b-gps span').textContent = 'Procurando…';
      $('#gps-info').textContent = 'Fique parado perto da porta da casa, de preferência do lado de fora.';
      try {
        const pos = await obterPosicao((p) => { $('#b-gps span').textContent = `Sinal: ${Math.round(p.coords.accuracy)} m…`; });
        const prec = Math.round(pos.coords.accuracy);
        marcarPonto(pos.coords.latitude, pos.coords.longitude, `Marcado pelo GPS · precisão de ${prec} m`);
        if (prec > 100) {
          $('#gps-info').insertAdjacentHTML('afterend', `<div class="gps-alerta" id="gps-alerta">A precisão ficou baixa (${prec} m)${ehComputador() ? ', o que é normal no computador, que não tem GPS' : ''}. Toque em "No mapa" para acertar o ponto da casa.</div>`);
        }
      } catch (err) {
        b.disabled = false; $('#b-gps span').textContent = 'Pelo GPS';
        $('#gps-info').textContent = '';
        const msg = mensagemGPS(err);
        const alerta = $('#gps-alerta'); if (alerta) alerta.remove();
        $('#gps-info').insertAdjacentHTML('afterend', `<div class="gps-alerta" id="gps-alerta">${esc(msg)} Toque em "No mapa" e escolha o ponto da casa.</div>`);
      }
    };
    form.celular.addEventListener('blur', () => { if (normCel(form.celular.value).length >= 10) form.celular.value = fmtCel(form.celular.value); });

    const salvarForm = async (rascunho) => {
      // Regra: o que for digitado nunca se perde. Faltou algo? Salva como INCOMPLETO e avisa o que falta.
      const nomeDigitado = form.nome.value.trim().replace(/\s+/g, ' ');
      const celDigitado = normCel(form.celular.value);
      if (!nomeDigitado && !celDigitado) return aviso('Escreva pelo menos o nome ou o celular da pessoa.');
      if (!form.consentimento.checked) return aviso('Marque que a pessoa autorizou guardar os dados. Sem a autorização não dá para salvar (lei de proteção de dados).', 6000);
      const nome = nomeDigitado || SEM_NOME;
      const celOk = celDigitado.length >= 10 && celDigitado.length <= 11;
      const cel = celDigitado || null;
      const localidade_id = f.localidade_id || null;
      const temBairros = localidade_id ? bairrosDe(localidade_id).length > 0 : false;
      const bairro_id = temBairros ? (f.bairro_id || null) : null;
      const temIntencao = f.intencao === 'sim' || f.intencao === 'nao';
      const faltas = faltaNoCadastro({ nome, celular: cel, localidade_id, bairro_id, intencao: f.intencao });
      const incompleto = !!rascunho || faltas.length > 0;
      if (ed && !ed.incompleto && faltas.length) {
        // cadastro já finalizado não volta a ser rascunho: o que já está salvo continua salvo
        return aviso(`Para salvar a correção, preencha: ${faltas.join(', ')}. O cadastro anterior continua salvo.`, 7000);
      }

      // celular repetido = mesma pessoa (o servidor confere também os cadastros dos outros)
      const rep = celOk ? await conferirCelular(cel, ed && ed.id) : null;
      if (rep && rep.local) return modalRepetido(rep.local);
      if (rep && rep.remoto) return modalRepetidoRemoto({ cadastrado_por: rep.remoto.cadastrado_por, eleitor: rep.remoto.eleitor, cadastrado_em: rep.remoto.cadastrado_em });
      // mesmo nome, celular diferente: pode ser homônimo
      if (!ed) {
        const homonimo = nomeDigitado && S.eleitores.find((x) => normTxt(x.nome) === normTxt(nome));
        if (homonimo) {
          const outra = await confirmar('Já existe alguém com este nome',
            `${homonimo.nome} · ${fmtCel(homonimo.celular)} · ${homonimo.localidade_id ? nomeLocal(homonimo.localidade_id) : 'sem local'} — cadastrado por ${nomePerfil(homonimo.cadastrado_por)}. O celular é diferente. É outra pessoa?`, 'É outra pessoa, salvar');
          if (!outra) return;
        }
      }
      const dados = {
        nome, celular: cel, zona: localidade_id ? f.zona : null, localidade_id,
        endereco: form.endereco.value.trim().replace(/\s+/g, ' ') || null, numero: null,
        bairro_id, bairro: bairro_id ? (S.bairros.find((b) => b.id === bairro_id) || {}).nome || null : null, referencia: form.referencia.value.trim() || null,
        lat: f.lat || null, lng: f.lng || null, votos_casa: f.votos_casa, vao_votar: temIntencao ? f.vao_votar : 0, votantes_casa: f.votos_casa - 1,
        intencao: temIntencao ? f.intencao : null, consentimento: true, incompleto,
        aceita_whatsapp: form.aceita_whatsapp.checked,
        apelido: form.apelido.value.trim().replace(/\s+/g, ' ') || null
      };
      if (ed) return salvarEdicao(ed, dados);
      const agora = new Date().toISOString();
      const novo = Object.assign({ id: novoId(), cadastrado_por: S.perfil.id, cadastrado_em: agora, ja_votou: false, _pendente: true }, dados);
      S.eleitores.push(novo);
      const envio = Object.assign({}, novo); // finalizado_em é o servidor que marca
      S.fila.push({ op: 'inserir', id: novo.id, usuario: S.perfil.id, dados: envio });
      if (!incompleto) novo.finalizado_em = agora;
      await salvar('eleitores'); await salvar('fila');
      aviso(incompleto ? `Salvo como INCOMPLETO${faltas.length ? '. Falta: ' + faltas.join(', ') : ''}. Ele fica em "Rascunhos para terminar".`
        : navigator.onLine ? 'Cadastro salvo!' : 'Cadastro salvo no aparelho. Sobe quando tiver internet.', incompleto ? 7000 : undefined);
      sincronizar(true).then(() => redesenharSeLeitura());
      ir('cadastro', null, false); S.hist.pop();
      if (podeZap(novo)) oferecerBoasVindas(novo);
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); salvarForm(false); });
    if ($('#b-rasc')) $('#b-rasc').onclick = () => salvarForm(true);
  }

  // Alteração: vale também sem internet (vai para a fila e sobe depois).
  async function salvarEdicao(ed, dados) {
    if (!podeCorrigir(ed)) return modalBloqueado('alterar um cadastro', ed);
    const finalizando = ed.incompleto && !dados.incompleto;
    if (!ed.incompleto && dados.incompleto) dados.incompleto = false; // finalizado não volta a ser rascunho
    Object.assign(ed, dados);
    if (finalizando) ed.finalizado_em = new Date().toISOString();
    const naFila = ed._pendente && S.fila.find((x) => x.op === 'inserir' && x.id === ed.id);
    if (naFila) Object.assign(naFila.dados, dados);
    else S.fila.push({ op: 'alterar', id: ed.id, usuario: S.perfil.id, dados });
    await salvar('eleitores'); await salvar('fila');
    aviso(finalizando ? 'Cadastro finalizado!' : dados.incompleto ? `Salvo como INCOMPLETO. Falta: ${faltaNoCadastro(ed).join(', ') || 'finalizar'}.` : 'Alterações salvas.', dados.incompleto ? 6000 : undefined);
    sincronizar(true).then(() => redesenharSeLeitura());
    voltar();
    if (finalizando && podeZap(ed) && !(ed.msg_enviadas || {}).boas) oferecerBoasVindas(ed);
  }

  function modalRepetido(e) {
    const m = abrirModal(`<div class="alerta-rotulo">ESTE CELULAR JÁ ESTÁ CADASTRADO</div>
      <p class="grande">ELEITOR CADASTRADO POR ${esc(nomePerfil(e.cadastrado_por).toUpperCase())}</p>
      <p class="mudo" style="font-size:14px">${esc(e.nome)} · ${esc(fmtCel(e.celular))}<br>${esc([e.endereco, e.numero].filter(Boolean).join(', '))} ${esc(e.bairro || nomeLocal(e.localidade_id))}<br>Cadastrado ${esc(dataHora(e.cadastrado_em))}</p>
      <div class="linha-btns"><button class="btn btn-pri" id="b-ver">Ver cadastro</button><button class="btn btn-sec" data-fechar>Fechar</button></div>`, 'alerta-topo');
    $('#b-ver', m).onclick = () => { fecharModal(); ir('eleitor', { id: e.id }); };
  }

  // ---------- tela: detalhe do eleitor ----------
  function telaEleitor(params) {
    const e = S.eleitores.find((x) => x.id === params.id);
    if (!e) { $('#tela').innerHTML = '<div class="vazio">Cadastro não encontrado (pode ter sido apagado).</div>'; return; }
    const lugar = lugarDe(e);
    $('#tela').innerHTML = `<div class="cartao">
        <h2 style="font-size:22px">${esc(nomeVisivel(e))}</h2>${e.apelido ? `<div class="mudo" style="margin-top:2px">${esc(e.nome)}</div>` : ''}
        <div style="margin:6px 0 12px">${e.incompleto ? '<span class="selo incompleto">INCOMPLETO</span>' : ''}${e.ja_votou ? '<span class="selo votou">JÁ VOTOU</span>' : ''} ${e.intencao ? `<span class="selo ${e.intencao}">${e.intencao === 'sim' ? 'VAI VOTAR: SIM' : e.intencao === 'talvez' ? 'TALVEZ' : 'NÃO'}</span>` : ''}${e._pendente ? ' <span class="selo offline">AGUARDANDO ENVIO</span>' : ''}</div>
        ${e.incompleto ? `<div class="gps-alerta" style="margin:0 0 12px">Rascunho. Falta preencher: <b>${esc(faltaNoCadastro(e).join(', '))}</b>. Não entra na contagem até ser finalizado.</div>` : ''}
        <dl class="dados">
          <dt>Celular</dt><dd>${esc(fmtCel(e.celular))}</dd>
          <dt>Zona</dt><dd>${!e.zona ? '—' : e.zona === 'rural' ? 'Rural' : 'Urbana'}</dd>
          <dt>Local</dt><dd>${esc(e.localidade_id ? lugar : '—')}</dd>
          <dt>Endereço</dt><dd>${esc([e.endereco, e.numero].filter(Boolean).join(', ') || '—')}</dd>
          <dt>Referência</dt><dd>${esc(e.referencia || '—')}</dd>
          <dt>Votos na casa</dt><dd>${votosCasaDe(e)} · <b>${vaoVotarDe(e)} vão votar</b> no candidato</dd>
          <dt>Cadastrado por</dt><dd>${esc(nomePerfil(e.cadastrado_por))}, ${esc(dataHora(e.cadastrado_em))}</dd>
          ${e.ja_votou ? `<dt>Votou</dt><dd>${esc(dataHora(e.votou_em))}${e.votou_marcado_por ? ' · marcado por ' + esc(nomePerfil(e.votou_marcado_por)) : ''}</dd>` : ''}
        </dl></div>
      <div class="linha-btns" style="margin-bottom:10px">
        ${e.celular && e.celular.length >= 10 ? `<a class="btn btn-ok" href="${telLink(e.celular)}">${icone('fone')} Ligar</a>
        <a class="btn btn-sec" href="${zapLink(e.celular)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
      </div>
      ${e.lat ? `<a class="btn btn-pri btn-bloco" href="${mapsPonto(e.lat, e.lng)}" target="_blank" rel="noopener" style="margin-bottom:10px">${icone('pino')} Abrir a casa no mapa</a>` : '<p class="mudo pequeno">Sem localização marcada.</p>'}
      ${!e.incompleto ? `<div class="cartao"><div style="font-size:13px;font-weight:600;margin-bottom:6px">Mensagens no WhatsApp</div>
        ${podeZap(e) ? TIPOS_ZAP.map(([t, rot]) => { const q = (e.msg_enviadas || {})[t]; const lib = tipoLiberado(t);
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--linha)"><span>${rot}${t === 'boas' ? '' : ' · ' + ddmm(diaDoTipo(t))}<br><small class="mudo">${q ? 'enviada ' + esc(dataHora(q)) : lib ? 'ainda não enviada' : 'libera no dia ' + ddmm(diaDoTipo(t))}</small></span>
          <button class="btn ${q ? 'btn-sec' : 'btn-zap'}" style="min-height:38px;font-size:13px;flex:none" data-zap1="${t}" ${lib ? '' : 'disabled'}>${q ? 'De novo' : 'Enviar'}</button></div>`; }).join('')
        : `<p class="mudo pequeno" style="margin:0">${!e.aceita_whatsapp ? 'Esta pessoa não autorizou receber mensagens no WhatsApp. Para mudar, edite o cadastro e marque a autorização.' : 'Sem celular certo para enviar.'}</p>`}</div>` : ''}
      ${S.admin && !e.incompleto ? `<button class="btn ${e.ja_votou ? 'btn-sec' : 'btn-tracejado'} btn-bloco" id="b-votou" style="margin-bottom:16px">${icone('ok')} ${e.ja_votou ? 'Desmarcar "já votou"' : 'Marcar que já votou'}</button>` : ''}
      ${!S.admin && prazoRestante(e) ? `<p class="mudo pequeno">${esc(prazoRestante(e))}</p>` : ''}
      <div class="linha-btns">${e.incompleto && podeCorrigir(e) ? `<button class="btn btn-pri" id="b-edit">Terminar cadastro</button>` : `<button class="btn btn-sec" id="b-edit">${S.admin || podeCorrigir(e) ? 'Editar' : 'Pedir alteração'}</button>`}${S.admin ? '<button class="btn btn-perigo" id="b-apagar">Apagar</button>' : ''}</div>`;

    $$('[data-zap1]').forEach((b) => b.onclick = async () => { await enviarZap(e, b.dataset.zap1); desenhar('eleitor', params); });
    if ($('#b-votou')) $('#b-votou').onclick = async () => {
      if (e._pendente) return aviso('Espere este cadastro subir para o servidor.');
      const valor = !e.ja_votou;
      e.ja_votou = valor; e.votou_em = valor ? new Date().toISOString() : null; e.votou_marcado_por = valor ? S.perfil.id : null;
      S.fila.push({ op: 'votou', id: e.id, valor, usuario: S.perfil.id });
      await salvar('eleitores'); await salvar('fila');
      desenhar('eleitor', params); sincronizar(true);
    };
    $('#b-edit').onclick = () => (podeCorrigir(e) ? ir('cadastro', { editar: e.id }) : modalBloqueado('alterar um cadastro', e));
    if ($('#b-apagar')) $('#b-apagar').onclick = async () => {
      if (!S.admin) return modalBloqueado('apagar um cadastro', e);
      if (!navigator.onLine) return aviso('Para apagar é preciso internet.');
      if (!(await confirmar('Apagar este cadastro?', `${e.nome} · ${fmtCel(e.celular)}. Não dá para desfazer.`, 'Apagar', true))) return;
      const { error } = await S.sb.from('eleitores').delete().eq('id', e.id);
      if (error) return aviso('Não foi possível apagar: ' + error.message);
      S.eleitores = S.eleitores.filter((x) => x.id !== e.id); await salvar('eleitores');
      aviso('Cadastro apagado.'); voltar();
    };
  }

  // ---------- tela: lista ----------
  const filtro = { busca: '', loc: '', bai: '', por: '', so: '' };
  // Uma lista só: bairros da cidade "(cidade)", bairros do Abade "(Abade)" e os interiores.
  function opcoesLocalBairro() {
    const valor = filtro.bai ? 'b:' + filtro.bai : filtro.loc ? 'l:' + filtro.loc : '';
    const op = (v, t) => `<option value="${v}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`;
    const comB = S.localidades.filter((l) => bairrosDe(l.id).length);
    const grupos = comB.map((l) => {
      const cidade = l.zona === 'urbana';
      const etq = cidade ? 'cidade' : nomeCurto(l.id).replace('São João do ', '');
      const titulo = cidade ? 'Cidade (Sede)' : nomeCurto(l.id);
      const bs = bairrosDe(l.id).slice().sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
      return `<optgroup label="${esc(titulo)}">${op('l:' + l.id, cidade ? 'Sede (cidade inteira)' : nomeCurto(l.id) + ' (vila inteira)')}${bs.map((b) => op('b:' + b.id, `${b.nome} (${etq})`)).join('')}</optgroup>`;
    }).join('');
    const interiores = S.localidades.filter((l) => !bairrosDe(l.id).length).slice().sort((x, y) => nomeCurto(x.id).localeCompare(nomeCurto(y.id), 'pt-BR'));
    return `<option value="">Todas as localidades</option>${grupos}<optgroup label="Interiores">${interiores.map((l) => op('l:' + l.id, nomeCurto(l.id))).join('')}</optgroup>`;
  }
  function telaLista() {
    const base = S.admin ? S.eleitores : S.eleitores.filter((e) => e.cadastrado_por === S.perfil.id);
    $('#tela').innerHTML = `
      <div class="busca"><input id="i-busca" type="search" placeholder="Buscar nome, celular ou endereço" value="${esc(filtro.busca)}"></div>
      <div class="filtros">
        <select id="s-loc" aria-label="Localidade ou bairro">${opcoesLocalBairro()}</select>
        ${S.admin ? `<select id="s-por" aria-label="Pessoa da equipe"><option value="">Toda a equipe</option>${S.perfis.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((p) => `<option value="${p.id}">${esc(p.nome)}${p.papel === 'admin' ? ' (você)' : ''}</option>`).join('')}</select>` : ''}
      </div>
      ${filtro.so === 'incompletos' ? '<button class="chip-filtro" id="b-so">Só os incompletos ✕</button>' : ''}
      <div id="resumo" class="mudo pequeno" style="margin:0 2px 8px"></div>
      <div class="lista" id="res"></div>`;
    if ($('#s-por')) $('#s-por').value = filtro.por;
    const aplicar = () => {
      const q = normTxt(filtro.busca), qd = digitos(filtro.busca);
      let r = base.filter((e) => {
        if (filtro.loc && String(e.localidade_id) !== filtro.loc) return false;
        if (filtro.bai && String(e.bairro_id) !== filtro.bai) return false;
        if (filtro.por && e.cadastrado_por !== filtro.por) return false;
        if (filtro.so === 'incompletos' && !e.incompleto) return false;
        if (q) {
          const alvo = normTxt([e.nome, e.apelido, e.endereco, nomeBairro(e), e.referencia, e.localidade_id ? nomeLocal(e.localidade_id) : ''].join(' '));
          if (!alvo.includes(q) && !(qd.length >= 3 && String(e.celular || '').includes(qd))) return false;
        }
        return true;
      });
      // rascunhos primeiro, depois por nome
      r = r.sort((a, b) => (b.incompleto ? 1 : 0) - (a.incompleto ? 1 : 0) || nomeVisivel(a).localeCompare(nomeVisivel(b), 'pt-BR'));
      const c = contas(r);
      $('#resumo').textContent = `${c.total} cadastro(s) · ${c.vao} vão votar${c.incompletos ? ` · ${c.incompletos} incompleto(s)` : ''}`;
      const mostrar = r.slice(0, 300);
      $('#res').innerHTML = mostrar.length ? mostrar.map(linhaEleitor).join('') + (r.length > 300 ? `<div class="vazio">Mostrando 300 de ${r.length}. Use a busca ou os filtros.</div>` : '') : '<div class="vazio">Nenhum cadastro encontrado.</div>';
      ligarItens($('#res'));
    };
    $('#i-busca').addEventListener('input', (ev) => { filtro.busca = ev.target.value; aplicar(); });
    $('#s-loc').onchange = (ev) => {
      const [t, id] = ev.target.value.split(':');
      if (t === 'b') { const b = S.bairros.find((x) => String(x.id) === id); filtro.bai = id; filtro.loc = b ? String(b.localidade_id) : ''; }
      else { filtro.bai = ''; filtro.loc = id || ''; }
      aplicar();
    };
    if ($('#s-por')) $('#s-por').onchange = (ev) => { filtro.por = ev.target.value; aplicar(); };
    if ($('#b-so')) $('#b-so').onclick = () => { filtro.so = ''; desenhar('lista'); };
    aplicar();
  }

  // ---------- tela: candidato ----------
  const TEXTOS_ECA = [
    'O Conselho Tutelar é órgão permanente e autônomo, não jurisdicional, encarregado pela sociedade de zelar pelo cumprimento dos direitos da criança e do adolescente (ECA, art. 131).',
    'Entre as atribuições do Conselho Tutelar estão: atender crianças e adolescentes e aplicar medidas de proteção; atender e aconselhar pais ou responsáveis; requisitar serviços públicos de saúde, educação, assistência social, previdência, trabalho e segurança; e levar ao Ministério Público os casos de infração contra os direitos da criança e do adolescente (ECA, art. 136).',
    'É dever da família, da comunidade, da sociedade em geral e do poder público assegurar, com absoluta prioridade, a efetivação dos direitos referentes à vida, à saúde, à alimentação, à educação, ao esporte, ao lazer, à profissionalização, à cultura, à dignidade, ao respeito, à liberdade, à natureza e à convivência familiar e comunitária (ECA, art. 4º).',
    'Conselheiro tutelar não faz promessa de campanha. O papel dele é zelar pelo cumprimento dos direitos da criança e do adolescente garantidos no ECA e na Constituição Federal (art. 227).',
    'O voto para o Conselho Tutelar é facultativo e secreto. Todo eleitor de Curuçá pode votar e ajudar a escolher quem vai zelar pelos direitos das nossas crianças e adolescentes.'
  ];
  function telaCandidato() {
    const c = S.candidato || { nome: 'Ricardo Monteiro', numero: '', telefone: telefoneAdmin(), bio: '', sobre_ct: '' };
    $('#tela').innerHTML = `<div class="cand-topo"></div>
      <div class="cartao cand-cartao">
        ${c.foto ? `<img class="cand-foto" src="${esc(c.foto)}" alt="Foto de ${esc(c.nome)}">` : '<div class="cand-foto">Foto</div>'}
        <h2 style="font-size:24px;margin:12px 0 6px">${esc(c.nome)}</h2>
        <div style="display:flex;flex-direction:column;gap:8px;align-items:center">${c.numero ? `<span class="num-urna grande">Nº ${esc(c.numero)}</span>` : ''}<span class="mudo">Conselho Tutelar · Curuçá</span></div>
      </div>
      ${c.bio ? `<div class="rotulo">Sobre mim</div><div class="cartao texto">${esc(c.bio)}</div>` : ''}
      <div class="rotulo">O que faz o Conselho Tutelar</div>
      <div class="cartao texto">${esc(c.sobre_ct || TEXTOS_ECA[0])}</div>
      <a class="btn btn-ok btn-bloco" href="${telLink(c.telefone)}">${icone('fone')} Falar com ${esc(String(c.nome).split(' ')[0])} · ${esc(c.telefone)}</a>
      ${S.admin ? '<button class="btn btn-pri btn-bloco" id="b-ed" style="margin-top:10px">Editar esta página</button>' : '<p class="mudo pequeno" style="text-align:center;margin-top:10px">Só o administrador altera esta página.</p>'}`;
    if ($('#b-ed')) $('#b-ed').onclick = () => ir('candidatoEditar');
  }

  // Editor de foto: arrastar, aproximar e centralizar dentro do círculo.
  function editorFoto(src, aoUsar) {
    const m = abrirModal(`<h2>Ajustar foto</h2>
      <p class="mudo pequeno">Arraste a foto com o dedo (ou o mouse) para colocar o rosto no círculo. Use a barra para aproximar.</p>
      <div style="display:flex;justify-content:center;margin:10px 0"><canvas id="cv-foto" width="600" height="600" aria-label="Pré-visualização da foto" style="width:260px;height:260px;border-radius:50%;touch-action:none;cursor:grab;background:#DCE4F2;box-shadow:0 0 0 4px var(--amarelo)"></canvas></div>
      <label class="campo">Aproximar<input type="range" id="zoom" min="1" max="4" step="0.01" value="1" style="height:32px;padding:0"></label>
      <div class="linha-btns"><button class="btn btn-sec" id="b-centro">Centralizar</button><button class="btn btn-sec" data-fechar>Cancelar</button></div>
      <button class="btn btn-pri btn-bloco" id="b-usar" style="margin-top:8px">Usar esta foto</button>`);
    m.onclick = null; // arrastar não fecha a janela
    const cv = $('#cv-foto', m), ctx = cv.getContext('2d'), img = new Image();
    const st = { z: 1, x: 0, y: 0 }; let base = 1, pronto = false;
    const limitar = () => {
      const w = img.width * base * st.z, h = img.height * base * st.z;
      const mx = Math.max(0, (w - cv.width) / 2), my = Math.max(0, (h - cv.height) / 2);
      st.x = Math.min(mx, Math.max(-mx, st.x)); st.y = Math.min(my, Math.max(-my, st.y));
    };
    const pintar = () => {
      if (!pronto) return; limitar();
      ctx.fillStyle = '#DCE4F2'; ctx.fillRect(0, 0, cv.width, cv.height);
      const w = img.width * base * st.z, h = img.height * base * st.z;
      ctx.drawImage(img, cv.width / 2 - w / 2 + st.x, cv.height / 2 - h / 2 + st.y, w, h);
    };
    img.onload = () => { base = Math.max(cv.width / img.width, cv.height / img.height); pronto = true; pintar(); };
    img.src = src;
    let arr = null;
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; arr = { x: e.clientX, y: e.clientY, sx: st.x, sy: st.y }; });
    cv.addEventListener('pointermove', (e) => {
      if (!arr) return; const k = cv.width / cv.clientWidth;
      st.x = arr.sx + (e.clientX - arr.x) * k; st.y = arr.sy + (e.clientY - arr.y) * k; pintar();
    });
    const soltar = () => { arr = null; cv.style.cursor = 'grab'; };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); st.z = Math.min(4, Math.max(1, st.z - e.deltaY * 0.002)); $('#zoom', m).value = st.z; pintar(); }, { passive: false });
    $('#zoom', m).addEventListener('input', (e) => { st.z = Number(e.target.value); pintar(); });
    $('#b-centro', m).onclick = () => { st.x = 0; st.y = 0; pintar(); };
    $('#b-usar', m).onclick = () => {
      if (!pronto) return;
      const out = document.createElement('canvas'); out.width = out.height = 480;
      out.getContext('2d').drawImage(cv, 0, 0, 480, 480);
      aoUsar(out.toDataURL('image/jpeg', 0.85)); fecharModal();
    };
  }

  function telaCandidatoEditar() {
    const c = Object.assign({ nome: '', numero: '', telefone: telefoneAdmin(), meta: 800, bio: '', sobre_ct: '' }, S.candidato || {});
    let foto = c.foto || null;
    $('#tela').innerHTML = `<form id="f-cand">
      <div class="cartao" style="text-align:center">
        <div id="prev"></div>
        <div class="linha-btns" style="margin-top:12px;justify-content:center">
          <label class="btn btn-pri" style="flex:none">Escolher foto<input type="file" accept="image/*" id="i-foto" hidden></label>
          <button type="button" class="btn btn-sec" id="b-ajustar" style="flex:none">Ajustar / centralizar</button>
          <button type="button" class="btn btn-perigo" id="b-excluir-foto" style="flex:none">Excluir foto</button>
        </div>
        <p class="mudo pequeno" style="margin:8px 0 0">A foto só muda para a equipe depois de tocar em "Salvar".</p>
      </div>
      <div class="cartao">
        <label class="campo">Nome de urna<input name="nome" value="${esc(c.nome)}" required></label>
        <div class="grade2"><label class="campo">Número (deixe em branco até ser liberado)<input name="numero" inputmode="numeric" value="${esc(c.numero || '')}"></label>
        <label class="campo">Meta de votos<input name="meta" type="number" min="1" value="${esc(c.meta)}"></label></div>
        <label class="campo">Telefone de contato (aparece nos bloqueios)<input name="telefone" type="tel" value="${esc(c.telefone)}"></label>
        <label class="campo">Sobre mim (biografia)<textarea name="bio" placeholder="Sua trajetória, formação e trabalho na comunidade">${esc(c.bio || '')}</textarea></label>
        <label class="campo">O que faz o Conselho Tutelar<textarea name="sobre_ct">${esc(c.sobre_ct || '')}</textarea></label>
      </div>
      <div class="cartao">
        <div style="font-size:15px;font-weight:700;margin-bottom:4px">Mensagens no WhatsApp</div>
        <p class="mudo pequeno" style="margin:0 0 10px">Palavras que o app troca sozinho: <b>{nome}</b> (primeiro nome da pessoa), <b>{candidato}</b> (seu nome e, quando preenchido, o número) e <b>{data}</b> (dia da eleição).</p>
        <label class="campo">Dia da eleição<input name="data_eleicao" type="date" value="${esc(c.data_eleicao || '2027-10-03')}"></label>
        <label class="campo">Boas-vindas (enviada ao finalizar o cadastro)<textarea name="msg_boasvindas" rows="4">${esc(c.msg_boasvindas || MSG_PADRAO.boas)}</textarea></label>
        <label class="campo">Lembrete (2 dias antes e 1 dia antes)<textarea name="msg_lembrete" rows="4">${esc(c.msg_lembrete || MSG_PADRAO.lembrete)}</textarea></label>
        <label class="campo">Dia da eleição<textarea name="msg_dia" rows="3">${esc(c.msg_dia || MSG_PADRAO.dia)}</textarea></label>
        <button type="button" class="btn btn-sec" id="b-msg-padrao" style="min-height:40px;font-size:13px">Voltar aos textos sugeridos</button>
        <div class="mudo pequeno" style="margin-bottom:6px">Textos prontos (com base no ECA) — toque para usar:</div>
        <div id="prontos" style="display:flex;flex-direction:column;gap:6px">${TEXTOS_ECA.map((t, i) => `<button type="button" class="btn btn-sec" data-t="${i}" style="text-align:left;font-weight:500;font-size:13px;padding:10px 12px;line-height:1.35;justify-content:flex-start">${esc(t)}</button>`).join('')}</div>
      </div>
      <button class="btn btn-pri btn-bloco" type="submit">Salvar e atualizar para toda a equipe</button></form>`;
    const f = $('#f-cand');
    $('#b-msg-padrao').onclick = () => { f.msg_boasvindas.value = MSG_PADRAO.boas; f.msg_lembrete.value = MSG_PADRAO.lembrete; f.msg_dia.value = MSG_PADRAO.dia; aviso('Textos sugeridos de volta. Toque em "Salvar" para confirmar.'); };
    $$('[data-t]').forEach((b) => b.addEventListener('click', () => {
      const t = TEXTOS_ECA[Number(b.dataset.t)];
      f.sobre_ct.value = f.sobre_ct.value.trim() ? f.sobre_ct.value.trim() + '\n\n' + t : t;
      aviso('Texto adicionado. Você pode editar à vontade.');
    }));
    let original = foto; // imagem usada no ajuste
    const mostrarFoto = () => {
      $('#prev').innerHTML = foto ? `<img class="cand-foto" src="${esc(foto)}" alt="Foto do candidato">` : '<div class="cand-foto">Sem foto</div>';
      $('#b-ajustar').hidden = !foto; $('#b-excluir-foto').hidden = !foto;
    };
    mostrarFoto();
    $('#i-foto').addEventListener('change', (ev) => {
      const arq = ev.target.files[0]; ev.target.value = '';
      if (!arq) return;
      if (!/^image\//.test(arq.type)) return aviso('Escolha um arquivo de imagem (foto).');
      const leitor = new FileReader();
      leitor.onload = () => {
        const img = new Image();
        img.onload = () => {
          // reduz fotos muito grandes do celular para não pesar
          const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          original = cv.toDataURL('image/jpeg', 0.9);
          editorFoto(original, (nova) => { foto = nova; mostrarFoto(); });
        };
        img.onerror = () => aviso('Não consegui abrir essa imagem. Tente outra foto (JPG ou PNG).', 5000);
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arq);
    });
    $('#b-ajustar').onclick = () => editorFoto(original || foto, (nova) => { foto = nova; mostrarFoto(); });
    $('#b-excluir-foto').onclick = async () => {
      if (!(await confirmar('Excluir a foto?', 'A página "Quem é o candidato" fica sem foto depois de salvar.', 'Excluir', true))) return;
      foto = null; original = null; mostrarFoto(); aviso('Foto retirada. Toque em "Salvar" para confirmar.');
    };
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!navigator.onLine) return aviso('Precisa de internet para salvar.');
      const dados = { nome: f.nome.value.trim(), numero: f.numero.value.trim(), meta: Number(f.meta.value) || 800,
        telefone: f.telefone.value.trim(), bio: f.bio.value.trim(), sobre_ct: f.sobre_ct.value.trim(), foto,
        data_eleicao: f.data_eleicao.value || '2027-10-03',
        msg_boasvindas: f.msg_boasvindas.value.trim() || null, msg_lembrete: f.msg_lembrete.value.trim() || null, msg_dia: f.msg_dia.value.trim() || null };
      const { data, error } = await S.sb.from('candidato').update(dados).eq('id', 1).select().single();
      if (error) return aviso('Não foi possível salvar: ' + error.message);
      S.candidato = data; await salvar('candidato');
      aviso('Salvo! Já aparece para toda a equipe.'); voltar();
    });
  }

  // ---------- tela: localidades, mapa e rotas ----------
  const rotaEstado = { loc: '', bai: '', so: 'sim-nao-votou', pontos: [], veiculo: '' };
  function centroLocalidade(l) {
    if (l.lat && l.lng) return [l.lat, l.lng];
    const pts = S.eleitores.filter((e) => e.localidade_id === l.id && e.lat);
    if (!pts.length) return null;
    return [pts.reduce((s, e) => s + e.lat, 0) / pts.length, pts.reduce((s, e) => s + e.lng, 0) / pts.length];
  }
  function telaLocalidades() {
    const linhas = S.localidades.map((l) => {
      const c = contas(S.eleitores.filter((e) => e.localidade_id === l.id));
      const sub = bairrosDe(l.id).map((b) => {
        const cb = contas(S.eleitores.filter((e) => e.localidade_id === l.id && e.bairro_id === b.id));
        return `<tr style="font-size:13px;color:var(--tinta2)"><td style="padding:6px 10px 6px 26px">↳ ${esc(b.nome)}</td><td style="text-align:right;padding:6px">${cb.total}</td><td style="text-align:right;padding:6px">${cb.estimado}</td><td></td></tr>`;
      }).join('');
      return `<tr style="border-top:1px solid var(--linha)"><td style="padding:9px 10px;font-weight:${sub ? 700 : 400}">${esc(l.nome)}</td><td style="text-align:right;padding:9px 6px">${c.total}</td><td style="text-align:right;padding:9px 6px">${c.estimado}</td><td style="text-align:right;padding:9px 10px">${l.eleitores_tse != null ? l.eleitores_tse : '—'}</td></tr>${sub}`;
    }).join('');
    $('#tela').innerHTML = `
      <div id="mapa" class="mapa" role="region" aria-label="Mapa dos cadastros"></div>
      <div class="legenda" style="margin:-4px 2px 12px"><span><i style="background:#1E7A46"></i>Sim</span><span><i style="background:#6B7280"></i>Não</span><span><i style="background:#1B3A6B"></i>Já votou</span></div>
      <div class="cartao"><h2>Organizar rota de visitas</h2>
        <label class="campo">Localidade<select id="r-loc"><option value="">Todas</option>${S.localidades.map((l) => `<option value="${l.id}">${esc(l.nome)}</option>`).join('')}</select></label>
        <label class="campo" id="r-bai-c" hidden>Bairro<select id="r-bai"></select></label>
        <label class="campo">Quem visitar<select id="r-so">
          <option value="sim-nao-votou">Disseram Sim e ainda não votaram</option><option value="nao">Disseram Não (para conversar de novo)</option><option value="todos">Todos com localização</option></select></label>
        <label class="campo">Veículo (opcional)<select id="r-vei"><option value="">—</option>${S.veiculos.map((v) => `<option value="${v.id}">${esc(rotuloVeiculo(v))}</option>`).join('')}</select></label>
        <button class="btn btn-pri btn-bloco" id="b-rota">${icone('pino')} Organizar a partir de onde estou</button>
        <div id="rota-res"></div>
      </div>
      <div class="rotulo">Por localidade</div>
      <div class="lista" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px">
        <thead><tr style="background:var(--fundo);font-size:11px;color:var(--cinza)"><th style="text-align:left;padding:8px 10px">LOCALIDADE</th><th style="text-align:right;padding:8px 6px">CADASTROS</th><th style="text-align:right;padding:8px 6px">ESTIMADOS</th><th style="text-align:right;padding:8px 10px">ELEITORES (TSE)</th></tr></thead>
        <tbody>${linhas || '<tr><td colspan="4" class="vazio">Nenhuma localidade.</td></tr>'}</tbody></table></div>
      <p class="mudo pequeno">O número de eleitores do TSE é preenchido em "Editar localidades" (dados abertos do TSE, por local de votação). Sem internet, o mapa mostra só as áreas já abertas antes neste aparelho.</p>
      <button class="btn btn-sec btn-bloco" id="b-edloc">${icone('local')} Editar localidades</button>`;
    $('#r-loc').value = rotaEstado.loc; $('#r-so').value = rotaEstado.so; $('#r-vei').value = rotaEstado.veiculo;
    $('#b-edloc').onclick = () => ir('localidadesEditar');
    desenharMapa();
    const montarBai = () => {
      const lista = rotaEstado.loc ? bairrosDe(Number(rotaEstado.loc)) : [];
      if (!lista.some((b) => String(b.id) === rotaEstado.bai)) rotaEstado.bai = '';
      $('#r-bai-c').hidden = !lista.length;
      $('#r-bai').innerHTML = `<option value="">Todos os bairros</option>${lista.map((b) => `<option value="${b.id}" ${String(b.id) === rotaEstado.bai ? 'selected' : ''}>${esc(b.nome)}</option>`).join('')}`;
    };
    montarBai();
    $('#r-loc').onchange = (e) => { rotaEstado.loc = e.target.value; rotaEstado.bai = ''; montarBai(); desenharMapa(); };
    $('#r-bai').onchange = (e) => { rotaEstado.bai = e.target.value; desenharMapa(); };
    $('#r-so').onchange = (e) => { rotaEstado.so = e.target.value; };
    $('#r-vei').onchange = (e) => { rotaEstado.veiculo = e.target.value; };
    $('#b-rota').onclick = organizarRota;
    if (rotaEstado.pontos.length) mostrarRota();
  }

  const noFiltroRota = (e) => e.lat && (!rotaEstado.loc || String(e.localidade_id) === rotaEstado.loc) && (!rotaEstado.bai || String(e.bairro_id) === rotaEstado.bai);
  const corDe = (e) => (e.ja_votou ? '#1B3A6B' : e.intencao === 'sim' ? '#1E7A46' : e.intencao === 'talvez' ? '#F2B705' : '#6B7280');
  function desenharMapa() {
    if (!window.L) return;
    if (S.mapa) { S.mapa.remove(); S.mapa = null; }
    const m = L.map('mapa', { zoomControl: true }).setView(CENTRO_CURUCA, 12);
    camadasBase(m);
    desenharBairros(m);
    const pts = S.eleitores.filter(noFiltroRota);
    const limites = [];
    pts.forEach((e) => {
      L.circleMarker([e.lat, e.lng], { radius: 7, color: '#14213D', weight: 1, fillColor: corDe(e), fillOpacity: 0.9 })
        .addTo(m).bindPopup(`<b>${esc(nomeVisivel(e))}</b>${e.apelido ? `<br><small>${esc(e.nome)}</small>` : ''}<br>${esc(fmtCel(e.celular))}<br>${esc(lugarDe(e))}<br><a href="#" data-pop="${esc(e.id)}">Abrir cadastro</a>`);
      limites.push([e.lat, e.lng]);
    });
    S.localidades.forEach((l) => {
      const c = centroLocalidade(l);
      if (c && (!rotaEstado.loc || String(l.id) === rotaEstado.loc)) {
        L.marker(c).addTo(m).bindTooltip(`${l.nome} · ${S.eleitores.filter((e) => e.localidade_id === l.id).length}`, { direction: 'top' });
      }
    });
    if (rotaEstado.pontos.length) {
      L.polyline(rotaEstado.pontos.map((p) => [p.lat, p.lng]), { color: '#1B3A6B', weight: 3, dashArray: '6 5' }).addTo(m);
    }
    if (limites.length) m.fitBounds(limites, { padding: [30, 30], maxZoom: 16 });
    m.on('popupopen', (ev) => {
      const a = ev.popup.getElement().querySelector('[data-pop]');
      if (a) a.addEventListener('click', (x) => { x.preventDefault(); ir('eleitor', { id: a.dataset.pop }); });
    });
    S.mapa = m;
    setTimeout(() => m.invalidateSize(), 200);
  }

  function distKm(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function organizarRota() {
    let alvo = S.eleitores.filter(noFiltroRota);
    if (rotaEstado.so === 'sim-nao-votou') alvo = alvo.filter((e) => e.intencao === 'sim' && !e.ja_votou);
    if (rotaEstado.so === 'nao') alvo = alvo.filter((e) => e.intencao === 'nao');
    if (!alvo.length) return aviso('Ninguém com localização marcada nesse filtro.');
    const b = $('#b-rota'); b.disabled = true;
    const montar = (inicio) => {
      const restantes = alvo.slice(), ordem = [];
      let atual = inicio || restantes[0];
      if (!inicio) ordem.push(restantes.shift());
      while (restantes.length) {
        let mi = 0, md = Infinity;
        restantes.forEach((p, i) => { const d = distKm(atual, p); if (d < md) { md = d; mi = i; } });
        atual = restantes.splice(mi, 1)[0]; ordem.push(atual);
      }
      rotaEstado.pontos = ordem; rotaEstado.inicio = inicio || null;
      b.disabled = false; mostrarRota(); desenharMapa();
    };
    b.lastChild.textContent = ' Procurando onde você está…';
    obterPosicao().then(
      (p) => { b.lastChild.textContent = ' Organizar a partir de onde estou'; montar({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      (err) => { b.lastChild.textContent = ' Organizar a partir de onde estou'; aviso(mensagemGPS(err) + ' Comecei pela primeira casa da lista.', 7000); montar(null); });
  }
  function mostrarRota() {
    const p = rotaEstado.pontos, ini = rotaEstado.inicio, trechos = [];
    for (let i = 0; i < p.length; i += 9) trechos.push(p.slice(i, i + 9));
    const links = trechos.map((t, i) => {
      const origem = i === 0 ? (ini ? `${ini.lat},${ini.lng}` : '') : `${trechos[i - 1][trechos[i - 1].length - 1].lat},${trechos[i - 1][trechos[i - 1].length - 1].lng}`;
      const destino = t[t.length - 1], meio = t.slice(0, -1).map((x) => `${x.lat},${x.lng}`).join('|');
      const url = `https://www.google.com/maps/dir/?api=1${origem ? '&origin=' + origem : ''}&destination=${destino.lat},${destino.lng}${meio ? '&waypoints=' + encodeURIComponent(meio) : ''}&travelmode=driving`;
      return `<a class="btn btn-pri btn-bloco" style="margin-top:8px" href="${url}" target="_blank" rel="noopener">Abrir ${trechos.length > 1 ? `trecho ${i + 1} de ${trechos.length}` : 'rota'} no Google Maps</a>`;
    }).join('');
    const vei = S.veiculos.find((v) => String(v.id) === rotaEstado.veiculo);
    const total = p.reduce((s, x, i) => s + (i ? distKm(p[i - 1], x) : (ini ? distKm(ini, x) : 0)), 0);
    $('#rota-res').innerHTML = `<p class="mudo" style="margin:12px 0 6px">${p.length} parada(s) · cerca de ${total.toFixed(1)} km em linha reta${vei ? ' · ' + esc(rotuloVeiculo(vei)) : ''}</p>
      <ol style="margin:0;padding-left:22px;font-size:14px;line-height:1.6">${p.map((x) => `<li>${esc(x.nome)} <span class="mudo">${esc(x.referencia || x.bairro || '')}</span></li>`).join('')}</ol>${links}
      <p class="mudo pequeno">O Google Maps precisa de internet para traçar o caminho.</p>`;
  }

  function telaLocalidadesEditar() {
    $('#tela').innerHTML = `<p class="mudo">Confira os nomes, acrescente as que faltam, cuide dos bairros e preencha quantos eleitores o TSE registra em cada uma.</p>
      <div class="busca"><input id="busca-loc" type="search" placeholder="Buscar localidade (${S.localidades.length})"></div>
      <div id="locs">${S.localidades.map((l) => `<div class="cartao" data-loc="${l.id}" data-nome="${esc(normTxt(l.nome))}">
        <label class="campo">Nome<input name="nome" value="${esc(l.nome)}"></label>
        <div class="grade2"><label class="campo">Zona<select name="zona"><option value="urbana" ${l.zona === 'urbana' ? 'selected' : ''}>Urbana</option><option value="rural" ${l.zona === 'rural' ? 'selected' : ''}>Rural</option></select></label>
        <label class="campo">Eleitores (TSE)<input name="tse" type="number" min="0" value="${l.eleitores_tse != null ? l.eleitores_tse : ''}"></label></div>
        <div class="linha-btns"><button class="btn btn-tracejado" data-gps>${icone('pino')} ${l.lat ? 'Centro marcado ✓' : 'Marcar no mapa'}</button><button class="btn btn-pri" data-salvar>Salvar</button><button class="btn btn-perigo" data-apagar>Apagar</button></div>
        <button class="btn btn-sec btn-bloco" data-bairros style="margin-top:8px">Bairros (${bairrosDe(l.id).length})</button>
      </div>`).join('')}</div>
      <div class="cartao"><h2>Nova localidade</h2>
        <label class="campo">Nome<input id="n-nome" placeholder="Ex.: Vila de ..."></label>
        <label class="campo">Zona<select id="n-zona"><option value="rural">Rural</option><option value="urbana">Urbana</option></select></label>
        <button class="btn btn-pri btn-bloco" id="b-nova">Adicionar</button></div>`;
    const precisaNet = () => { if (!navigator.onLine) { aviso('Precisa de internet.'); return true; } return false; };
    $('#busca-loc').addEventListener('input', (ev) => {
      const q = normTxt(ev.target.value);
      $$('[data-loc]').forEach((cx) => { cx.hidden = q && !cx.dataset.nome.includes(q); });
    });
    $$('[data-loc]').forEach((cx) => {
      const id = Number(cx.dataset.loc), l = S.localidades.find((x) => x.id === id);
      $('[data-bairros]', cx).onclick = () => modalBairros(l);
      $('[data-salvar]', cx).onclick = async () => {
        if (precisaNet()) return;
        const tse = $('[name=tse]', cx).value;
        const { error } = await S.sb.from('localidades').update({ nome: $('[name=nome]', cx).value.trim(), zona: $('[name=zona]', cx).value, eleitores_tse: tse === '' ? null : Number(tse) }).eq('id', id);
        aviso(error ? 'Erro: ' + error.message : 'Localidade salva.');
        if (!error) sincronizar(true);
      };
      $('[data-gps]', cx).onclick = () => {
        if (precisaNet()) return;
        escolherNoMapa(l.lat ? [l.lat, l.lng] : centroLocalidade(l), async (lat, lng) => {
          const { error } = await S.sb.from('localidades').update({ lat, lng }).eq('id', id);
          aviso(error ? 'Erro: ' + error.message : `Centro de ${l.nome} marcado.`);
          if (!error) { l.lat = lat; l.lng = lng; await salvar('localidades'); $('[data-gps]', cx).lastChild.textContent = ' Centro marcado ✓'; }
        });
      };
      $('[data-apagar]', cx).onclick = async () => {
        if (precisaNet()) return;
        if (S.eleitores.some((e) => e.localidade_id === id)) return aviso('Tem cadastros nesta localidade. Mude-os antes de apagar.', 5000);
        if (!(await confirmar('Apagar localidade?', l.nome, 'Apagar', true))) return;
        const { error } = await S.sb.from('localidades').delete().eq('id', id);
        if (error) return aviso('Erro: ' + error.message);
        S.localidades = S.localidades.filter((x) => x.id !== id); await salvar('localidades'); desenhar('localidadesEditar');
      };
    });
    $('#b-nova').onclick = async () => {
      if (precisaNet()) return;
      const nome = $('#n-nome').value.trim(); if (!nome) return aviso('Escreva o nome.');
      const { data, error } = await S.sb.from('localidades').insert({ nome, zona: $('#n-zona').value, ordem: 500 }).select().single();
      if (error) return aviso('Erro: ' + error.message);
      if (!S.localidades.some((x) => x.id === data.id)) S.localidades.push(data);
      ordenarLocalidades();
      await salvar('localidades'); desenhar('localidadesEditar');
    };
  }

  // Janela para cuidar dos bairros de uma localidade (acrescentar, renomear, apagar)
  function modalBairros(l) {
    const pintar = () => {
      const lista = bairrosDe(l.id);
      const m = abrirModal(`<h2>Bairros · ${esc(nomeCurto(l.id))}</h2>
        <p class="mudo pequeno" style="margin-top:0">Os bairros aparecem no cadastro quando a pessoa escolhe ${esc(nomeCurto(l.id))}.</p>
        <div id="lista-bai">${lista.map((b) => `<div style="display:flex;gap:8px;margin-bottom:8px" data-bai="${b.id}">
          <input value="${esc(b.nome)}" aria-label="Nome do bairro" style="flex:1;min-width:0;height:44px;border:1px solid var(--borda);border-radius:10px;padding:0 10px;font-size:15px">
          <button class="vei-acao" data-ok aria-label="Salvar nome"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES.ok}</svg></button>
          <button class="vei-acao" data-limite aria-label="Desenhar limite no mapa" title="Limite no mapa" style="border-color:${corBairro(b)}"><svg viewBox="0 0 24 24" aria-hidden="true" style="stroke:${corBairro(b)}">${ICONES.mapa}</svg></button>
          <button class="vei-acao perigo" data-del aria-label="Apagar bairro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>`).join('') || '<p class="mudo">Nenhum bairro ainda.</p>'}</div>
        <div style="display:flex;gap:8px;margin:12px 0"><input id="novo-bai" placeholder="Novo bairro" style="flex:1;min-width:0;height:46px;border:1px solid var(--borda);border-radius:10px;padding:0 10px;font-size:15px"><button class="btn btn-pri" id="b-add-bai">Acrescentar</button></div>
        <button class="btn btn-sec btn-bloco" data-fechar>Fechar</button>`);
      const net = () => { if (!navigator.onLine) { aviso('Precisa de internet.'); return false; } return true; };
      $$('[data-fechar]', m).forEach((b) => b.addEventListener('click', () => { if (S.rota === 'localidadesEditar') desenhar('localidadesEditar'); }));
      $('#b-add-bai', m).onclick = async () => {
        const nome = $('#novo-bai', m).value.trim().replace(/\s+/g, ' ');
        if (!nome) return aviso('Escreva o nome do bairro.');
        if (lista.some((b) => normTxt(b.nome) === normTxt(nome))) return aviso('Esse bairro já existe.');
        if (!net()) return;
        const { data, error } = await S.sb.from('bairros').insert({ localidade_id: l.id, nome }).select().single();
        if (error) return aviso('Erro: ' + error.message);
        if (!S.bairros.some((b) => b.id === data.id)) S.bairros.push(data);
        await salvar('bairros'); aviso('Bairro acrescentado.'); pintar();
      };
      $$('[data-bai]', m).forEach((linha) => {
        const id = Number(linha.dataset.bai), b = S.bairros.find((x) => x.id === id);
        $('[data-limite]', linha).onclick = () => desenharLimite(b, l);
        $('[data-ok]', linha).onclick = async () => {
          const nome = $('input', linha).value.trim().replace(/\s+/g, ' ');
          if (!nome || nome === b.nome) return;
          if (!net()) return;
          const { error } = await S.sb.from('bairros').update({ nome }).eq('id', id);
          if (error) return aviso('Erro: ' + error.message);
          b.nome = nome; await salvar('bairros'); aviso('Nome do bairro salvo.');
        };
        $('[data-del]', linha).onclick = async () => {
          const usados = S.eleitores.filter((e) => e.bairro_id === id).length;
          if (!net()) return;
          if (!(await confirmar(`Apagar o bairro ${b.nome}?`, usados ? `${usados} cadastro(s) estão nesse bairro e vão ficar sem bairro marcado.` : 'Nenhum cadastro usa esse bairro.', 'Apagar', true))) return modalBairros(l);
          const { error } = await S.sb.from('bairros').delete().eq('id', id);
          if (error) return aviso('Erro: ' + error.message);
          S.bairros = S.bairros.filter((x) => x.id !== id);
          S.eleitores.forEach((e) => { if (e.bairro_id === id) e.bairro_id = null; });
          await salvar('bairros'); await salvar('eleitores'); aviso('Bairro apagado.'); modalBairros(l);
        };
      });
    };
    pintar();
  }

  // ---------- tela: veículos ----------
  const TIPOS = { passeio: 'Carro de passeio', van: 'Van', microonibus: 'Micro-ônibus', onibus: 'Ônibus' };
  const TIPOS_CURTO = { passeio: 'Passeio', van: 'Van', microonibus: 'Micro', onibus: 'Ônibus' };
  const ICONE_VEI = {
    passeio: '<path d="M3 15l2-5.5A2 2 0 0 1 6.9 8h10.2a2 2 0 0 1 1.9 1.5L21 15v3H3z"/><path d="M3 15h18"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    van: '<path d="M2 17V8a2 2 0 0 1 2-2h11l5 5v6H2z"/><path d="M15 6v5h5M6 6v5h9"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    microonibus: '<rect x="2" y="5" width="20" height="12" rx="2"/><path d="M2 11h20M7 5v6M12 5v6M17 5v6"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    onibus: '<rect x="3" y="3" width="18" height="15" rx="2"/><path d="M3 10h18M8 3v7M16 3v7"/><circle cx="7.5" cy="18.5" r="1.8"/><circle cx="16.5" cy="18.5" r="1.8"/><path d="M5 14h2M17 14h2"/>'
  };
  const iconeVei = (t) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONE_VEI[t] || ICONE_VEI.passeio}</svg>`;
  const rotuloVeiculo = (v) => `${TIPOS[v.tipo] || v.tipo}${v.modelo ? ' · ' + v.modelo : ''}${v.motorista ? ' · ' + v.motorista : ''}`;
  let filtroVei = '';
  function telaVeiculos() {
    if (!S.admin) return telaInicio();
    const cont = (t) => S.veiculos.filter((v) => v.tipo === t).length;
    const lista = S.veiculos.filter((v) => !filtroVei || v.tipo === filtroVei)
      .sort((a, b) => Object.keys(TIPOS).indexOf(a.tipo) - Object.keys(TIPOS).indexOf(b.tipo) || String(a.modelo || '').localeCompare(String(b.modelo || '')));
    $('#tela').innerHTML = `
      <div class="chips" role="group" aria-label="Filtrar por tipo">
        <button class="chip ${filtroVei === '' ? 'sel' : ''}" data-f="">Todos <b>${S.veiculos.length}</b></button>
        ${Object.keys(TIPOS).map((t) => `<button class="chip ${filtroVei === t ? 'sel' : ''}" data-f="${t}">${TIPOS_CURTO[t]} <b>${cont(t)}</b></button>`).join('')}
      </div>
      <button class="btn btn-pri btn-bloco" id="b-add-vei" style="margin-bottom:12px;min-height:54px">${icone('mais')} Adicionar veículo</button>
      ${lista.map((v) => `<div class="vei">
        <div class="vei-topo"><div class="vei-ico">${iconeVei(v.tipo)}</div>
          <div style="flex:1;min-width:0"><div style="font-weight:800;font-size:16px">${esc(v.modelo || TIPOS[v.tipo])}</div>
            <div class="mudo">${esc(TIPOS[v.tipo] || v.tipo)}${v.placa ? ' · Placa ' + esc(v.placa) : ''}</div></div>
          <button class="vei-acao" data-ed="${v.id}" aria-label="Editar veículo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg></button>
          <button class="vei-acao perigo" data-del="${v.id}" aria-label="Apagar veículo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>
        <div style="font-size:14px"><span class="mudo">Motorista:</span> <b>${esc(v.motorista || '—')}</b>${v.contato ? ` · ${esc(fmtCel(v.contato))}` : ''}</div>
        ${v.observacao ? `<div class="mudo">${esc(v.observacao)}</div>` : ''}
        ${v.contato ? `<div class="linha-btns"><a class="btn btn-ok" href="${telLink(v.contato)}">${icone('fone')} Ligar</a><a class="btn btn-sec" href="${zapLink(v.contato)}" target="_blank" rel="noopener">WhatsApp</a></div>` : '<div class="mudo pequeno">Sem contato do motorista.</div>'}
        </div>`).join('') || `<div class="cartao vazio">${filtroVei ? 'Nenhum veículo deste tipo.' : 'Nenhum veículo cadastrado ainda.'}</div>`}`;
    $$('[data-f]').forEach((b) => b.onclick = () => { filtroVei = b.dataset.f; desenhar('veiculos'); });
    $('#b-add-vei').onclick = () => modalVeiculo(null);
    $$('[data-ed]').forEach((b) => b.onclick = () => modalVeiculo(S.veiculos.find((x) => String(x.id) === b.dataset.ed)));
    $$('[data-del]').forEach((b) => b.onclick = async () => {
      if (!navigator.onLine) return aviso('Precisa de internet.');
      const v = S.veiculos.find((x) => String(x.id) === b.dataset.del);
      if (!(await confirmar('Apagar veículo?', rotuloVeiculo(v), 'Apagar', true))) return;
      const { error } = await S.sb.from('veiculos').delete().eq('id', v.id);
      if (error) return aviso('Erro: ' + error.message);
      S.veiculos = S.veiculos.filter((x) => x.id !== v.id); await salvar('veiculos'); desenhar('veiculos');
    });
  }

  function modalVeiculo(v) {
    let tipo = (v && v.tipo) || filtroVei || 'passeio';
    const m = abrirModal(`<h2>${v ? 'Editar veículo' : 'Adicionar veículo'}</h2>
      <div class="tipos4">${Object.keys(TIPOS).map((t) => `<button type="button" class="tipo" data-tipo="${t}">${iconeVei(t)}<span>${TIPOS_CURTO[t]}</span></button>`).join('')}</div>
      <form id="f-vei">
        <div class="grade2">
          <label class="campo">Modelo<input name="modelo" placeholder="Ex.: Sprinter branca" value="${esc((v && v.modelo) || '')}"></label>
          <label class="campo">Placa<input name="placa" autocapitalize="characters" value="${esc((v && v.placa) || '')}"></label>
          <label class="campo">Motorista<input name="motorista" value="${esc((v && v.motorista) || '')}"></label>
          <label class="campo">Contato do motorista<input name="contato" type="tel" inputmode="tel" value="${esc(v && v.contato ? fmtCel(v.contato) : '')}"></label>
        </div>
        <label class="campo">Observação<input name="observacao" placeholder="Ex.: disponível nos fins de semana" value="${esc((v && v.observacao) || '')}"></label>
        <div class="linha-btns"><button type="button" class="btn btn-sec" data-fechar>Cancelar</button><button class="btn btn-pri" type="submit">Salvar veículo</button></div>
      </form>`);
    const marcar = () => $$('[data-tipo]', m).forEach((b) => b.classList.toggle('sel', b.dataset.tipo === tipo));
    $$('[data-tipo]', m).forEach((b) => b.onclick = () => { tipo = b.dataset.tipo; marcar(); });
    marcar();
    $('#f-vei', m).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!navigator.onLine) return aviso('Precisa de internet.');
      const f = ev.target, d = { tipo };
      ['modelo', 'placa', 'motorista', 'contato', 'observacao'].forEach((k) => { d[k] = f[k].value.trim() || null; });
      if (d.contato) d.contato = normCel(d.contato);
      if (d.placa) d.placa = d.placa.toUpperCase();
      const q = v ? S.sb.from('veiculos').update(d).eq('id', v.id) : S.sb.from('veiculos').insert(d);
      const { data, error } = await q.select().single();
      if (error) return aviso(/check constraint/i.test(error.message) ? 'O servidor ainda não aceita esse tipo. Fale com o suporte.' : 'Erro: ' + error.message, 6000);
      const i = S.veiculos.findIndex((x) => x.id === data.id); if (i >= 0) S.veiculos[i] = data; else S.veiculos.push(data);
      await salvar('veiculos'); fecharModal(); aviso('Veículo salvo.'); desenhar('veiculos');
    });
  }

  // ---------- tela: equipe ----------
  function estaOnline(id) {
    const p = S.presenca.find((x) => x.usuario_id === id);
    return !!(p && Date.now() - new Date(p.visto_em).getTime() < 150000);
  }
  function telaEquipe() {
    const grupos = {};
    S.eleitores.forEach((e) => { if (e.celular && e.celular.length >= 10) (grupos[e.celular] = grupos[e.celular] || []).push(e); });
    const repetidos = Object.values(grupos).filter((g) => g.length > 1);
    const cards = S.perfis.slice().sort((a, b) => (b.papel === 'admin') - (a.papel === 'admin') || a.nome.localeCompare(b.nome)).map((p) => {
      const pres = S.presenca.find((x) => x.usuario_id === p.id);
      const meus = S.eleitores.filter((e) => e.cadastrado_por === p.id);
      const ult = meus.slice().sort((a, b) => String(b.cadastrado_em).localeCompare(String(a.cadastrado_em)))[0];
      const on = estaOnline(p.id);
      const selo = !p.ativo ? '<span class="selo bloq">BLOQUEADO</span>' : on ? '<span class="selo online">ON-LINE AGORA</span>' : '<span class="selo offline">DESCONECTADO</span>';
      return `<div class="cartao">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:16px">${esc(p.nome)}${p.papel === 'admin' ? ' (administrador)' : ''}</b>${selo}</div>
        <div class="mudo" style="margin-top:4px">Usuário: ${esc(p.usuario)} · ${contas(meus).total} cadastros · <b>${contas(meus).vao} votos conquistados</b>${contas(meus).incompletos ? ` · ${contas(meus).incompletos} rascunho(s)` : ''}</div>
        <div class="mudo">${pres ? `${esc(pres.dispositivo || 'Aparelho')} · visto ${esc(dataHora(pres.visto_em))}${pres.pendentes ? ` · ${pres.pendentes} sem enviar` : ''}` : 'Ainda não entrou no app'}</div>
        ${ult ? `<div class="mudo">Último cadastro: ${esc(dataHora(ult.cadastrado_em))} · ${esc(ult.zona === 'rural' ? nomeLocal(ult.localidade_id) : (ult.bairro || nomeLocal(ult.localidade_id)))}</div>` : ''}
        ${p.id !== S.perfil.id ? `<div class="linha-btns" style="margin-top:10px">
          <button class="btn btn-sec" data-ver="${p.id}">Ver cadastros</button>
          <button class="btn btn-sec" data-senha="${p.id}">Nova senha</button>
          <button class="btn ${p.ativo ? 'btn-perigo' : 'btn-ok'}" data-bloq="${p.id}">${p.ativo ? 'Bloquear' : 'Desbloquear'}</button></div>`
          : `<div class="linha-btns" style="margin-top:10px"><button class="btn btn-sec" data-senha="${p.id}">Trocar minha senha</button></div>`}
      </div>`;
    }).join('');
    $('#tela').innerHTML = `
      <button class="btn btn-pri btn-bloco" id="b-novo-acesso" style="margin-bottom:12px">${icone('mais')} Criar acesso para a equipe</button>
      ${cards}
      <div class="rotulo">Correções da equipe e tentativas bloqueadas</div>
      <div class="lista">${S.ocorrencias.slice(0, 30).map((o) => `<div class="item" style="cursor:default"><div class="corpo"><div class="t" style="white-space:normal">${esc(nomePerfil(o.usuario_id))} · ${esc(o.acao)}</div><div class="s">${esc(o.detalhe || '')} · ${esc(dataHora(o.em))}</div></div></div>`).join('') || '<div class="vazio">Nada registrado ainda.</div>'}</div>
      <div class="rotulo">Repetidos (mesmo celular) para você decidir</div>
      <div class="lista">${repetidos.map((g) => g.map((e) => `<div class="item" style="cursor:default"><div class="corpo"><div class="t">${esc(e.nome)}</div><div class="s">${esc(fmtCel(e.celular))} · por ${esc(nomePerfil(e.cadastrado_por))} · ${esc(dataHora(e.cadastrado_em))}</div></div><button class="btn btn-perigo" style="min-height:40px;font-size:13px" data-rep="${esc(e.id)}">Apagar este</button></div>`).join('')).join('') || '<div class="vazio">Nenhum repetido.</div>'}</div>`;

    $('#b-novo-acesso').onclick = modalNovoAcesso;
    $$('[data-ver]').forEach((b) => b.onclick = () => { Object.assign(filtro, { busca: '', loc: '', bai: '', so: '', por: b.dataset.ver }); ir('lista'); });
    $$('[data-bloq]').forEach((b) => b.onclick = async () => {
      if (!navigator.onLine) return aviso('Precisa de internet.');
      const p = S.perfis.find((x) => x.id === b.dataset.bloq);
      if (p.ativo && !(await confirmar(`Bloquear ${p.nome}?`, 'A pessoa sai do app na hora e não consegue mais entrar. Os cadastros dela continuam.', 'Bloquear', true))) return;
      const { error } = await S.sb.from('perfis').update({ ativo: !p.ativo }).eq('id', p.id);
      if (error) return aviso('Erro: ' + error.message);
      p.ativo = !p.ativo; await salvar('perfis'); desenhar('equipe');
    });
    $$('[data-senha]').forEach((b) => b.onclick = () => {
      const p = S.perfis.find((x) => x.id === b.dataset.senha);
      const eu = p.id === S.perfil.id;
      const m = abrirModal(`<h2>${eu ? 'Trocar a minha senha' : 'Nova senha para ' + esc(p.nome)}</h2>
        <label class="campo">Senha (4 letras ou números)<input id="ns" maxlength="4" autocapitalize="none"></label>
        <div class="linha-btns"><button class="btn btn-sec" data-fechar>Cancelar</button><button class="btn btn-pri" id="ok">Trocar senha</button></div>`);
      $('#ok', m).onclick = async () => {
        const s = $('#ns', m).value;
        if (!senhaValida(s)) return aviso('A senha precisa ter exatamente 4 letras ou números.');
        const { error } = await S.sb.rpc('redefinir_senha', { p_usuario_id: p.id, p_senha: s });
        if (error) return aviso('Erro: ' + error.message);
        fecharModal(); aviso(eu ? 'Senha trocada. Use a nova senha de 4 caracteres no próximo login.' : `Senha trocada. Passe para ${p.nome}: ${s}`, 8000);
      };
    });
    $$('[data-rep]').forEach((b) => b.onclick = async () => {
      if (!navigator.onLine) return aviso('Precisa de internet.');
      if (!(await confirmar('Apagar este cadastro repetido?', 'O outro continua.', 'Apagar', true))) return;
      const { error } = await S.sb.from('eleitores').delete().eq('id', b.dataset.rep);
      if (error) return aviso('Erro: ' + error.message);
      S.eleitores = S.eleitores.filter((x) => x.id !== b.dataset.rep); await salvar('eleitores'); desenhar('equipe');
    });
  }

  function modalNovoAcesso() {
    const m = abrirModal(`<h2>Criar acesso para a equipe</h2>
      <label class="campo">Nome da pessoa<input id="na-nome"></label>
      <label class="campo">Usuário (sem espaço, ex.: maria.souza)<input id="na-user" autocapitalize="none"></label>
      <label class="campo">Senha (4 letras ou números)<input id="na-senha" maxlength="4" autocapitalize="none"></label>
      <div class="linha-btns"><button class="btn btn-sec" data-fechar>Cancelar</button><button class="btn btn-pri" id="na-ok">Criar acesso</button></div>`);
    $('#na-ok', m).onclick = async () => {
      const nome = $('#na-nome', m).value.trim();
      const usuario = normTxt($('#na-user', m).value).replace(/[^a-z0-9._-]/g, '');
      const senha = $('#na-senha', m).value;
      if (nome.length < 2 || usuario.length < 3) return aviso('Preencha nome e usuário (mínimo 3 letras).');
      if (!senhaValida(senha)) return aviso('A senha precisa ter exatamente 4 letras ou números.');
      if (S.perfis.some((p) => p.usuario === usuario)) return aviso('Esse usuário já existe.');
      if (!navigator.onLine) return aviso('Precisa de internet.');
      const b = $('#na-ok', m); b.disabled = true; b.textContent = 'Criando…';
      try {
        // cliente separado: cria a conta sem tirar o administrador do app
        const tmp = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'cv-tmp' } });
        const { data, error } = await tmp.auth.signUp({ email: emailDe(usuario), password: senhaReal(senha) });
        if (error) throw error;
        if (!data.user || (data.user.identities && data.user.identities.length === 0)) throw new Error('Esse usuário já existe.');
        const r = await S.sb.from('perfis').insert({ id: data.user.id, nome, usuario, papel: 'equipe' }).select().single();
        if (r.error) throw r.error;
        if (!S.perfis.some((p) => p.id === r.data.id)) S.perfis.push(r.data);
        await salvar('perfis'); fecharModal();
        abrirModal(`<h2>Acesso criado</h2><p class="mudo">Passe estes dados para ${esc(nome)}:</p>
          <div class="cartao" style="background:var(--fundo);font-size:18px">Usuário: <b>${esc(usuario)}</b><br>Senha: <b>${esc(senha)}</b></div>
          <p class="mudo pequeno">Link do app: ${esc(location.origin + location.pathname)}</p>
          <button class="btn btn-pri btn-bloco" data-fechar>Pronto</button>`);
        desenhar('equipe');
      } catch (err) { b.disabled = false; b.textContent = 'Criar acesso'; aviso(err.message || String(err), 6000); }
    };
  }

  // ---------- tela: ECA ----------
  function carregarECA() {
    if (S.ecaCarregado) return Promise.resolve();
    return new Promise((ok, erro) => {
      const s = document.createElement('script'); s.src = 'js/eca.js';
      s.onload = () => {
        const art = []; let atual = '';
        window.ECA_TEXTO.forEach((p, i) => { const mm = p.match(/^Art\.\s*([\dº°]+(?:-[A-Z])?)/); if (mm) atual = 'Art. ' + mm[1]; art[i] = atual; });
        window.ECA_ART = art; window.ECA_NORM = window.ECA_TEXTO.map(normTxt);
        S.ecaCarregado = true; ok();
      };
      s.onerror = () => erro(new Error('Não consegui abrir o ECA.'));
      document.head.appendChild(s);
    });
  }
  function telaECA() {
    $('#tela').innerHTML = `<div class="busca"><input id="eca-q" type="search" placeholder="Buscar no ECA (ex.: conselho tutelar, art. 136)"></div>
      <div class="filtros">${[['131', 'Conselho Tutelar'], ['136', 'Atribuições'], ['4º', 'Dever de todos'], ['98', 'Medidas de proteção'], ['101', 'Quais medidas'], ['139', 'Eleição do CT']].map(([a, t]) => `<button class="btn btn-sec" style="min-height:40px;font-size:13px;white-space:nowrap" data-art="${a}">Art. ${a} · ${t}</button>`).join('')}</div>
      <div id="eca-res"><div class="vazio">Carregando o ECA…</div></div>`;
    carregarECA().then(() => {
      $('#eca-res').innerHTML = `<div class="vazio">Lei nº 8.069/1990, texto consolidado do Planalto (cópia de ${esc(window.ECA_CAPTURA)}). Funciona sem internet.</div>`;
      $('#eca-q').addEventListener('input', (e) => buscarECA(e.target.value));
      $$('[data-art]').forEach((b) => b.onclick = () => mostrarArtigo('Art. ' + b.dataset.art));
    }).catch((e) => { $('#eca-res').innerHTML = `<div class="vazio">${esc(e.message)}</div>`; });
  }
  function realcar(txt, q) {
    if (!q) return esc(txt);
    const n = normTxt(txt), i = n.indexOf(q);
    if (i < 0) return esc(txt);
    return esc(txt.slice(0, i)) + '<mark>' + esc(txt.slice(i, i + q.length)) + '</mark>' + esc(txt.slice(i + q.length));
  }
  function buscarECA(qBruto) {
    const q = normTxt(qBruto); const caixa = $('#eca-res');
    const art = q.match(/^art\.?\s*(\d+[º°]?(?:-[a-z])?)$/);
    if (art) return mostrarArtigo('Art. ' + art[1].toUpperCase().replace('°', 'º'));
    if (q.length < 3) { caixa.innerHTML = '<div class="vazio">Digite pelo menos 3 letras.</div>'; return; }
    const res = [];
    window.ECA_NORM.forEach((t, i) => { if (res.length < 60 && t.includes(q)) res.push(i); });
    caixa.innerHTML = res.length ? res.map((i) => `<button class="eca-res" style="display:block;width:100%;text-align:left;border:0;cursor:pointer" data-ver="${esc(window.ECA_ART[i])}"><div class="art">${esc(window.ECA_ART[i] || 'Disposições')}</div>${realcar(window.ECA_TEXTO[i], q)}</button>`).join('')
      : '<div class="vazio">Nada encontrado.</div>';
    $$('[data-ver]', caixa).forEach((b) => b.onclick = () => mostrarArtigo(b.dataset.ver));
  }
  function mostrarArtigo(rotulo) {
    const alvo = rotulo.replace(/\s+/g, ' ');
    const semGrau = (s) => s.replace(/[º°]/g, '');
    const ini = window.ECA_ART.findIndex((a) => semGrau(a) === semGrau(alvo));
    const caixa = $('#eca-res');
    if (ini < 0) { caixa.innerHTML = '<div class="vazio">Artigo não encontrado (pode ter sido revogado).</div>'; return; }
    let fim = ini; while (fim + 1 < window.ECA_TEXTO.length && window.ECA_ART[fim + 1] === window.ECA_ART[ini]) fim++;
    caixa.innerHTML = `<div class="eca-res"><div class="art">${esc(window.ECA_ART[ini])}</div>${window.ECA_TEXTO.slice(ini, fim + 1).map((p) => `<p style="margin:0 0 8px">${esc(p)}</p>`).join('')}</div>
      <div class="linha-btns"><button class="btn btn-sec" id="ant">← Artigo anterior</button><button class="btn btn-sec" id="prox">Próximo artigo →</button></div>`;
    $('#ant').onclick = () => { let i = ini - 1; while (i > 0 && window.ECA_ART[i] === window.ECA_ART[ini]) i--; if (i >= 0 && window.ECA_ART[i]) mostrarArtigo(window.ECA_ART[i]); };
    $('#prox').onclick = () => { if (window.ECA_ART[fim + 1]) mostrarArtigo(window.ECA_ART[fim + 1]); };
    window.scrollTo(0, 0);
  }

  // ---------- exportar ----------
  function exportarCSV() {
    const cab = ['Nome', 'Conhecido(a) como', 'Situação', 'Celular', 'Zona', 'Localidade', 'Endereço', 'Número', 'Bairro', 'Referência', 'Latitude', 'Longitude', 'Votos na casa', 'Vão votar', 'Intenção', 'Já votou', 'Cadastrado por', 'Cadastrado em'];
    const cel = (v) => { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const linhas = S.eleitores.map((e) => [e.nome, e.apelido || '', e.incompleto ? 'incompleto' : 'completo', fmtCel(e.celular), e.zona, nomeLocal(e.localidade_id), e.endereco, e.numero, nomeBairro(e), e.referencia, e.lat, e.lng, votosCasaDe(e), vaoVotarDe(e), e.intencao, e.ja_votou ? 'sim' : 'não', nomePerfil(e.cadastrado_por), new Date(e.cadastrado_em).toLocaleString('pt-BR')].map(cel).join(';'));
    const blob = new Blob(['﻿' + [cab.join(';')].concat(linhas).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `cadastros-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    aviso('Planilha baixada (abre no Excel).');
  }

  // ---------- instalação e atualizações ----------
  function registrarSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const novo = reg.installing;
        novo && novo.addEventListener('statechange', () => {
          if (novo.state === 'installed' && navigator.serviceWorker.controller) {
            const m = abrirModal(`<h2>Nova versão do app</h2><p class="mudo">Tem uma atualização pronta.</p>
              <button class="btn btn-pri btn-bloco" id="atu">Atualizar agora</button>`);
            $('#atu', m).onclick = () => { novo.postMessage('ativar'); };
          }
        });
      });
    }).catch((e) => console.warn('SW', e));
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recarregou) { recarregou = true; location.reload(); } });
  }

  window.addEventListener('DOMContentLoaded', () => { iniciar().catch((e) => { console.error(e); aviso('Erro ao iniciar: ' + e.message, 8000); }); });
  window.__CV = S; // para teste
})();
