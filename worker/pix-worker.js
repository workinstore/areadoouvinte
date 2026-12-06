/** Worker Pix — Área do Ouvinte. Segredos são configurados exclusivamente no Cloudflare.
 * Mantém webhook, status e confirmação manual; cria cobranças pelo valor real dos cards.
 */
import '../compra-core.js';
import '../pix-core.js';
const { CompraCore, PixCore } = globalThis;
export default {
  async fetch(request, env) {
    const url = new URL(request.url), cors = corsHeaders(env, request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!url.pathname.startsWith('/api/')) return fetch(request);
    try {
      if (url.pathname === '/api/saude') return json({ ok: true, servico: 'area-do-ouvinte-pix' }, 200, cors);
      if (url.pathname === '/api/eventos/registrar' && request.method === 'POST') {
        const user = await autenticar(request, env);
        const corpo = await request.json();
        const permitidos = ['cadastro','comprovante_enviado','sugestao','comentario'];
        if (!permitidos.includes(corpo.tipo)) throw new ErroPublico('Evento não permitido.');
        const agora = Date.now(), data = new Date(agora);
        const id = data.getUTCFullYear() + '-' + String(data.getUTCMonth()+1).padStart(2,'0');
        const uid = user.localId;
        const perfil = await fb(env, 'usuarios/'+uid);
        if (!perfil) throw new ErroPublico('Conta não encontrada.',403);
        const info = await fb(env, 'temporadas/'+id+'/info');
        if (!info) await fb(env, 'temporadas/'+id+'/info', 'PUT', { id, nome:data.toLocaleString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}),status:'aberta',aberta_em:agora,atualizado_em:agora });
        await fb(env, 'temporadas/'+id+'/eventos', 'POST', { tipo:corpo.tipo,rotulo:corpo.tipo,timestamp:agora,uid,ouvinte:[perfil.nome,perfil.sobrenome].filter(Boolean).join(' '),email:user.email || '',descricao:String(corpo.dados?.descricao || '').slice(0,500) });
        return json({ok:true},200,cors);
      }
      if (url.pathname === '/api/diretorio' && request.method === 'POST') {
        await autenticar(request, env);
        const usuarios = await fb(env, 'usuarios') || {};
        const diretorio = {};
        for (const [uid,u] of Object.entries(usuarios)) if (u && u.status_cadastro !== 'solicitou_exclusao') diretorio[uid] = { nome:u.nome || '',sobrenome:u.sobrenome || '',email:u.email || '' };
        return json({ usuarios:diretorio },200,cors);
      }
      if (url.pathname === '/api/catalogo/sincronizar' && request.method === 'POST') {
        const admin = await autenticar(request, env);
        if (admin.email !== env.ADMIN_EMAIL || !admin.emailVerified) return json({ mensagem: 'Apenas o administrador com e-mail verificado pode sincronizar.' }, 403, cors);
        const cards = await fb(env, 'cards_disponiveis') || {};
        const publico = {};
        for (const [id,c] of Object.entries(cards)) publico[id] = cardPublico(c);
        await fb(env, 'catalogo_publico', 'PUT', publico);
        return json({ ok: true, total: Object.keys(publico).length }, 200, cors);
      }
      if (['/api/pix/criar','/api/pix/manual'].includes(url.pathname) && request.method === 'POST') {
        const user = await autenticar(request, env);
        const tamanho = Number(request.headers.get('Content-Length') || 0);
        if (tamanho > 6 * 1024 * 1024) throw new ErroPublico('Comprovante muito grande.', 413);
        const texto = await request.text();
        if (texto.length > 6 * 1024 * 1024) throw new ErroPublico('Comprovante muito grande.', 413);
        const corpo = JSON.parse(texto);
        const cards = await fb(env, 'cards_disponiveis') || {};
        const manual = url.pathname.endsWith('/manual');
        const nome = String(corpo.pagador_nome || '').trim().replace(/\s+/g,' ');
        const cpf = String(corpo.pagador_cpf || '').replace(/\D/g,'');
        if (!manual && (nome.length > 150 || nome.split(' ').length < 2 || !PixCore.validarCPF(cpf))) throw new ErroPublico('Informe nome completo e CPF válido.');
        if (manual && (typeof corpo.comprovante_base64 !== 'string' || !/^data:(image\/(png|jpeg|jpg|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(corpo.comprovante_base64))) throw new ErroPublico('Anexe um comprovante PNG, JPG, WEBP, GIF ou PDF.');
        const pix = configPix(env);
        const txid = PixCore.gerarTxidPix(env.PIX_IDENTIFICADOR || 'OUVINTE');
        let compra, cobranca;
        for (let tentativa = 0; tentativa < 3; tentativa++) {
          const { data: perfil, etag } = await fbComEtag(env, `usuarios/${user.localId}`);
          if (!perfil || perfil.status_cadastro === 'solicitou_exclusao') throw new ErroPublico('Sua conta não pode finalizar compras.',403);
          compra = CompraCore.montarCompra(corpo.ids, cards, perfil, pix);
          const agora = Date.now();
          if (manual) {
            const pedidos = { ...(perfil.pedidos || {}) };
            for (const i of compra.itens) pedidos[txid + '_' + i.id] = { id_card_comprado: i.id, valor: i.valor.toFixed(2), lote_id: txid, total_lote: compra.valor.toFixed(2), comprovante_base64: corpo.comprovante_base64, timestamp: agora };
            perfil.pedidos = pedidos; perfil.status_cadastro = 'comprovante_enviado';
          } else {
            if (!compra.automatico) throw new ErroPublico('Use o envio manual de comprovante para esta seleção.');
            const minutos = Math.max(1, Math.min(1440, Number(env.PIX_VALIDADE_MINUTOS) || 30));
            cobranca = { txid, uid: user.localId, card_id: compra.itens[0].id, card_ids: compra.itens.map(i=>i.id), itens: compra.itens, titulo: compra.itens.map(i=>i.titulo).join(' + '), valor: compra.valor.toFixed(2), chave: PixCore.pixNormalizarChave(compra.recebedor.chave), pagador_nome: nome, pagador_cpf: cpf, status: 'pendente', criado_em: agora, expira_em: agora + minutos * 60000 };
            cobranca.copia_cola = PixCore.gerarBRCodePix({ ...compra.recebedor, valor: compra.valor, txid });
            perfil.pix_cobrancas = { ...(perfil.pix_cobrancas || {}), [txid]: { card_id: cobranca.card_id, card_ids: cobranca.card_ids, status:'pendente', criado_em:agora, expira_em:cobranca.expira_em } };
          }
          const sucesso = await fbCondicional(env, `usuarios/${user.localId}`, perfil, etag);
          if (!sucesso) { if (tentativa === 2) throw new ErroPublico('Seu carrinho mudou. Confira e tente novamente.',409); continue; }
          if (!manual) {
            try { await fb(env, `cobrancas_pix/${txid}`, 'PUT', cobranca); }
            catch (e) { await fb(env, `usuarios/${user.localId}/pix_cobrancas/${txid}`, 'DELETE'); throw e; }
          }
          return json(manual ? { ok:true, pedido_id:txid, valor:compra.valor.toFixed(2) } : { txid, valor:cobranca.valor, copia_cola:cobranca.copia_cola, expira_em:cobranca.expira_em },200,cors);
        }
      }
      const mStatus = url.pathname.match(/^\/api\/pix\/status\/([A-Za-z0-9]{1,35})$/);
      if (mStatus && request.method === 'GET') {
        const user = await autenticar(request, env);
        const c = await fb(env, `cobrancas_pix/${mStatus[1]}`);
        if (!c || c.uid !== user.localId) return json({ mensagem:'Cobrança não encontrada.' },404,cors);
        return json({ txid:c.txid, status:c.status, valor:c.valor },200,cors);
      }
      const mHook = url.pathname.match(/^\/api\/pix\/webhook(?:\/([^/]+?))?(?:\/pix)?\/?$/);
      if (mHook && request.method === 'POST') {
        let token = request.headers.get('X-Webhook-Token') || (mHook[1] && mHook[1] !== 'pix' ? decodeURIComponent(mHook[1]) : '') || url.searchParams.get('token') || '';
        token = token.replace(/\/pix\/?$/,'').trim();
        if (!env.WEBHOOK_TOKEN || !seguroIgual(token,env.WEBHOOK_TOKEN)) return json({ mensagem:'Não autorizado.' },401,cors);
        const corpo = await request.json().catch(()=>({}));
        const lista = Array.isArray(corpo.pix) ? corpo.pix : (corpo.txid || corpo.endToEndId ? [corpo] : []);
        if (lista.length > 100) return json({ mensagem:'Lote muito grande.' },413,cors);
        const resultados=[];
        for (const p of lista) resultados.push(await confirmarPagamento(env,p.txid,p.valor,p.endToEndId || p.endtoendid || '', 'webhook',p.chave));
        return json({ recebido:lista.length,resultados },200,cors);
      }
      if (url.pathname === '/api/pix/confirmar-manual' && request.method === 'POST') {
        const token=request.headers.get('X-Admin-Token') || '';
        if (!env.ADMIN_TOKEN || !seguroIgual(token,env.ADMIN_TOKEN)) return json({ mensagem:'Não autorizado.' },401,cors);
        const { txid }=await request.json().catch(()=>({}));
        if (typeof txid !== 'string' || !/^[A-Za-z0-9]{1,35}$/.test(txid)) return json({ mensagem:'Identificador inválido.' },400,cors);
        const c=await fb(env,`cobrancas_pix/${txid}`);
        if (!c) return json({ mensagem:'Cobrança não encontrada.' },404,cors);
        return json(await confirmarPagamento(env,txid,c.valor,'MANUAL','manual'),200,cors);
      }
      return json({ mensagem:'Rota não encontrada.' },404,cors);
    } catch(e) {
      return json({ mensagem:e instanceof ErroPublico ? e.message : (e.message && /Selecione|atualização|Atualização|Preço|chave|item/.test(e.message) ? e.message : 'Não foi possível processar. Confira a configuração do Worker.') },e instanceof ErroPublico ? e.status : 400,cors);
    }
  }
};
class ErroPublico extends Error { constructor(mensagem,status=400) { super(mensagem); this.status=status; } }
async function autenticar(request,env) {
  const token=(request.headers.get('Authorization') || '').match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ErroPublico('Entre na sua conta.',401);
  if (!env.FIREBASE_WEB_API_KEY) throw new ErroPublico('Configure FIREBASE_WEB_API_KEY no Worker.',503);
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY),{ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}) });
  const data=await r.json(); const user=data.users?.[0];
  if (!r.ok || !user?.localId || user.disabled) throw new ErroPublico('Sua sessão expirou. Entre novamente.',401);
  return user;
}
function configPix(env) { return { chave:env.PIX_CHAVE || '',nomeRecebedor:env.PIX_NOME_RECEBEDOR || '',cidade:env.PIX_CIDADE || 'BRASIL' }; }
function cardPublico(c) {
  const r={};
  for (const campo of ['titulo','capa_url','descricao','preco','pix','pix_valor','pix_chave_qr','pix_nome_recebedor','pix_cidade','pix_identificador','pix_qr_base64','pix_copia_cola']) if (c[campo] !== undefined) r[campo]=c[campo];
  return r;
}
export async function confirmarPagamento(env,txid,valorPago,e2e,origem,chaveRecebida) {
  txid=String(txid || '').trim();
  let c=/^[A-Za-z0-9]{1,35}$/.test(txid) ? await fb(env,`cobrancas_pix/${txid}`) : null;
  if (!c) { c=await acharCobrancaPendente(env,valorPago,chaveRecebida); if (!c || c.ambigua) return { ok:false,motivo:c?.ambigua ? 'mais_de_uma_cobranca_com_mesmo_valor':'cobranca_nao_encontrada' }; txid=c.txid; }
  const ids=c.card_ids || [c.card_id];
  if (!c.uid || !ids.length || ids.some(id=>typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id))) return {txid,ok:false,motivo:'cobranca_invalida'};
  if (c.status === 'pago') return {txid,ok:true,motivo:'ja_estava_pago'};
  if (!Number.isFinite(Number(valorPago)) || CompraCore.centavos(valorPago) !== CompraCore.centavos(c.valor)) return {txid,ok:false,motivo:'valor_divergente'};
  if (chaveRecebida && PixCore.pixNormalizarChave(chaveRecebida) !== PixCore.pixNormalizarChave(c.chave)) return {txid,ok:false,motivo:'chave_divergente'};
  const agora=Date.now();
  const lote={ [`cobrancas_pix/${txid}/status`]:'pago',[`cobrancas_pix/${txid}/pago_em`]:agora,[`cobrancas_pix/${txid}/end_to_end_id`]:e2e,[`cobrancas_pix/${txid}/confirmado_por`]:origem,[`usuarios/${c.uid}/pix_cobrancas/${txid}/status`]:'pago',[`usuarios/${c.uid}/status_cadastro`]:'pago' };
  for (const id of ids) {
    lote[`usuarios/${c.uid}/jogos_liberados/${id}`]=true;
    const item=c.itens?.find(i=>i.id===id);
    lote[`usuarios/${c.uid}/historico_pagamentos/${txid}_${id}`]={card_id:id,titulo:item?.titulo || c.titulo || '',valor:item ? item.valor.toFixed(2):c.valor,txid,metodo:'pix_automatico',data:agora};
  }
  await fb(env,'','PATCH',lote);
  return {txid,ok:true,motivo:'liberado',total_itens:ids.length};
}
async function acharCobrancaPendente(env,valorPago,chave) {
  const valor=Number(valorPago); if (!(valor>0)) return null;
  const pendentes=await fb(env,'cobrancas_pix','GET',undefined,{orderBy:'"status"',equalTo:'"pendente"'}) || {};
  const achadas=Object.values(pendentes).filter(c=>c && CompraCore.centavos(c.valor)===CompraCore.centavos(valor) && (!c.expira_em || c.expira_em+24*3600000>Date.now()) && (!chave || PixCore.pixNormalizarChave(c.chave)===PixCore.pixNormalizarChave(chave)));
  return achadas.length>1 ? {ambigua:true} : achadas[0] || null;
}
function fbUrl(env,caminho,extras={}) {
  if (!env.FIREBASE_DB_URL || !env.FIREBASE_DB_SECRET) throw new ErroPublico('Configure os dados Firebase no Worker.',503);
  return String(env.FIREBASE_DB_URL).replace(/\/$/,'')+'/'+caminho+'.json?'+new URLSearchParams({auth:env.FIREBASE_DB_SECRET,...extras});
}
async function fb(env,caminho,metodo='GET',corpo,extras) {
  const r=await fetch(fbUrl(env,caminho,extras),{method:metodo,headers:{'Content-Type':'application/json'},body:corpo===undefined ? undefined:JSON.stringify(corpo)});
  if (!r.ok) throw new ErroPublico('Não foi possível acessar o Firebase pelo Worker.',502);
  return r.json();
}
async function fbComEtag(env,caminho) {
  const r=await fetch(fbUrl(env,caminho),{headers:{'X-Firebase-ETag':'true'}});
  if (!r.ok) throw new ErroPublico('Não foi possível conferir sua conta.',502);
  return { data:await r.json(),etag:r.headers.get('etag') };
}
async function fbCondicional(env,caminho,dados,etag) {
  if (!etag) throw new ErroPublico('Firebase não retornou o controle de concorrência.',502);
  const r=await fetch(fbUrl(env,caminho),{method:'PUT',headers:{'Content-Type':'application/json','if-match':etag},body:JSON.stringify(dados)});
  if (r.status===412) return false;
  if (!r.ok) throw new ErroPublico('Não foi possível salvar o pedido.',502);
  return true;
}
function seguroIgual(a,b) { if (a.length!==b.length) return false; let d=0; for(let i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
function corsHeaders(env,request) {
  const origem=request.headers.get('Origin') || '';
  const permitidas=String(env.ALLOWED_ORIGIN || 'https://areadoouvinte.workinstore.org').split(',').map(s=>s.trim());
  return { 'Access-Control-Allow-Origin':permitidas.includes(origem)?origem:permitidas[0], 'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization,X-Admin-Token,X-Webhook-Token','Vary':'Origin','Cache-Control':'no-store' };
}
function json(obj,status,headers) { return new Response(JSON.stringify(obj),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}}); }
