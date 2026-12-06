/* Carrinho em memória da aba; nenhum item é reservado globalmente para outros ouvintes. */
let catalogoOuvinte = {};
let carrinhoOuvinte = {};
let sessaoClienteIniciada = false;
let continuarCheckoutAposLogin = false;
let checkoutManualAtual = null;
let refCatalogoPublico = null;
let temaEscuroOuvinte = false;

function atualizarCabecalhoOuvinte() {
    const conectado = !!usuarioLogadoUid;
    document.querySelectorAll('[data-sessao]').forEach(el => el.hidden = !conectado);
    document.getElementById('btn-entrar-vitrine').hidden = conectado;
    document.getElementById('saudacao-ouvinte').hidden = !conectado;
    document.getElementById('btn-sugestao-flutuante').hidden = !conectado;
    document.getElementById('valor-chave-pix').textContent = CONFIG_OUVINTE.pix.chave || 'Configure o Pix';
    document.getElementById('caixa-pix-geral-backup').hidden = true;
}
function iniciarVitrinePublica() {
    atualizarCabecalhoOuvinte();
    inicializarBotaoWhatsApp();
    if (refCatalogoPublico) refCatalogoPublico.off();
    if (!database) {
        const aviso = document.getElementById('aviso-configuracao');
        aviso.hidden = false;
        aviso.textContent = 'Sua nova loja está preparada. Configure o Firebase em config.js para carregar seu catálogo e habilitar as contas.';
        renderizarVitrineOuvinte();
        return;
    }
    refCatalogoPublico = database.ref('catalogo_publico');
    refCatalogoPublico.on('value', snap => {
        const aviso = document.getElementById('aviso-configuracao');
        if (aviso) aviso.hidden = true;
        catalogoOuvinte = snap.val() || {};
        renderizarVitrineOuvinte(); atualizarCarrinhoOuvinte();
    }, () => {
        const aviso = document.getElementById('aviso-configuracao');
        aviso.hidden = false;
        aviso.textContent = 'Não foi possível carregar a vitrine. Confira as regras do Firebase e sincronize o catálogo pelo Worker.';
    });
}
function renderizarVitrineOuvinte() {
    const grid = document.getElementById('grid-vitrine-vendas');
    const bloqueados = CompraCore.idsBloqueados(dadosClienteAtual);
    grid.replaceChildren();
    const ids = Object.keys(catalogoOuvinte).filter(id => !bloqueados.has(id) && !carrinhoOuvinte[id]);
    for (const id of ids) {
        const card = catalogoOuvinte[id];
        const el = document.createElement('article'); el.className = 'music-card';
        el.innerHTML = `<button type="button" class="card-cover" aria-label="Ver detalhes de ${escapar(card.titulo)}"><img src="${escapar(card.capa_url)}" alt="Capa de ${escapar(card.titulo)}" width="600" height="600" loading="lazy"></button><div class="card-description"><span class="eyebrow">ATUALIZAÇÃO DIGITAL</span><h4>${escapar(card.titulo)}</h4><p>${escapar(card.descricao || '')}</p><div class="card-bottom"><strong>${formatarMoeda(CompraCore.valorItem(card))}</strong><button type="button" class="btn-add" aria-label="Adicionar ${escapar(card.titulo)} ao carrinho">+</button></div></div>`;
        el.querySelector('.card-cover').onclick = () => abrirModalJogo(card, true, id);
        el.querySelector('.btn-add').onclick = () => adicionarAoCarrinho(id);
        grid.appendChild(el);
    }
    if (!ids.length) { const p = document.createElement('p'); p.className = 'empty-store'; p.textContent = Object.keys(catalogoOuvinte).length ? 'Sua seleção está no carrinho ou na biblioteca. Nenhuma atualização disponível no momento.' : 'As próximas atualizações aparecerão aqui. Fique de ouvido atento.'; grid.appendChild(p); }
    document.getElementById('area-compra-pendente').style.display = 'block';
    const contagem = document.getElementById('texto-alerta-desc');
    contagem.textContent = `${ids.length} ${ids.length === 1 ? 'atualização disponível' : 'atualizações disponíveis'} · Adicione ao carrinho e pague tudo com um único Pix.`;
}
function adicionarAoCarrinho(id) {
    if (carrinhoOuvinte[id] || CompraCore.idsBloqueados(dadosClienteAtual).has(id)) return;
    if (!catalogoOuvinte[id]) return;
    carrinhoOuvinte[id] = true;
    atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte();
    alert('Atualização adicionada ao carrinho.');
}
function removerDoCarrinho(id) { delete carrinhoOuvinte[id]; atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte(); }
function atualizarCarrinhoOuvinte() {
    for (const id of Object.keys(carrinhoOuvinte)) if (!catalogoOuvinte[id] || CompraCore.idsBloqueados(dadosClienteAtual).has(id)) delete carrinhoOuvinte[id];
    const ids = Object.keys(carrinhoOuvinte);
    document.getElementById('contador-carrinho').textContent = ids.length;
    const lista = document.getElementById('lista-carrinho'); lista.replaceChildren();
    let cents = 0;
    for (const id of ids) {
        const c = catalogoOuvinte[id]; cents += Math.round(CompraCore.valorItem(c) * 100);
        const el = document.createElement('div'); el.className = 'cart-row';
        el.innerHTML = `<img src="${escapar(c.capa_url)}" alt="Capa de ${escapar(c.titulo)}" width="64" height="64"><div><strong>${escapar(c.titulo)}</strong><small>${formatarMoeda(CompraCore.valorItem(c))}</small></div><button type="button" class="btn-link" aria-label="Remover ${escapar(c.titulo)} do carrinho">Remover</button>`;
        el.querySelector('button').onclick = () => removerDoCarrinho(id); lista.appendChild(el);
    }
    if (!ids.length) lista.textContent = 'Seu carrinho está vazio. Explore a vitrine para começar.';
    document.getElementById('total-carrinho').textContent = formatarMoeda(cents / 100);
    document.getElementById('btn-finalizar-carrinho').disabled = !ids.length;
    document.getElementById('aviso-carrinho').textContent = usuarioLogadoUid ? 'O valor e a disponibilidade serão conferidos antes de gerar o Pix.' : 'Você pode escolher sem entrar. Sua conta será necessária apenas na finalização.';
}
function abrirCarrinhoOuvinte() { atualizarCarrinhoOuvinte(); document.getElementById('modal-carrinho').classList.add('active'); }
function fecharCarrinhoOuvinte() { document.getElementById('modal-carrinho').classList.remove('active'); }
function abrirLoginOuvinte() { fecharTodosModais(); irParaTela(viewAuth); document.getElementById('login-email').focus(); }
function sincronizarCarrinhoComUsuario() {
    atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte();
    if (continuarCheckoutAposLogin && usuarioLogadoUid) {
        continuarCheckoutAposLogin = false;
        finalizarCarrinhoOuvinte();
    }
}
async function chamarWorker(caminho, dados) {
    if (!auth.currentUser) throw new Error('Entre na sua conta para finalizar a compra.');
    const token = await auth.currentUser.getIdToken();
    const resposta = await fetch(CONFIG_OUVINTE.workerUrl.replace(/\/$/, '') + caminho, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify(dados)
    });
    const resultado = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new Error(resultado.mensagem || 'Não foi possível concluir. Confira a configuração do Worker.');
    return resultado;
}
function finalizarCarrinhoOuvinte() {
    if (!Object.keys(carrinhoOuvinte).length) return;
    if (!usuarioLogadoUid) { continuarCheckoutAposLogin = true; abrirLoginOuvinte(); return; }
    if (dadosClienteAtual.status_cadastro === 'solicitou_exclusao') { alert('Sua conta está suspensa.'); return; }
    try {
        const compra = CompraCore.montarCompra(Object.keys(carrinhoOuvinte), catalogoOuvinte, dadosClienteAtual, { somenteSelecao: true });
        fecharCarrinhoOuvinte();
        if (compra.automatico) abrirModalPixAutomaticoCarrinho(compra);
        else abrirCheckoutManualOuvinte(compra);
    } catch (e) { alert(e.message); atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte(); }
}
function abrirCheckoutManualOuvinte(compra) {
    // A substituição do destinatário no Worker é exclusiva do Pix automático.
    try { compra = CompraCore.montarCompra(compra.itens.map(i => i.id), catalogoOuvinte, dadosClienteAtual, CONFIG_OUVINTE.pix); }
    catch (e) { alert(e.message); return; }
    checkoutManualAtual = compra;
    document.getElementById('modal-pix-automatico').classList.remove('active');
    document.getElementById('id-card-escolhido-compra').value = compra.itens[0].id;
    document.getElementById('titulo-envio-comprovante-dinamico').textContent = `Pagamento da seleção (${compra.itens.length} itens)`;
    document.getElementById('texto-preco-modal-checkout').textContent = formatarMoeda(compra.valor);
    document.getElementById('texto-chave-pix-checkout').textContent = compra.recebedor.chave;
    const original = compra.itens.length === 1 ? catalogoOuvinte[compra.itens[0].id] : {};
    const copia = compra.recebedor.nome ? gerarBRCodePix({ chave: compra.recebedor.chave, nome: compra.recebedor.nome, cidade: compra.recebedor.cidade, valor: compra.valor, txid: gerarTxidPix('OUVINTE') }) : (original.pix_copia_cola || '');
    document.getElementById('caixa-copia-cola-checkout').style.display = copia ? 'block' : 'none';
    const qr = copia ? gerarImagemQrPix(copia) : (original.pix_qr_base64 || '');
    document.getElementById('caixa-qrcode-checkout').style.display = qr ? 'block' : 'none';
    if (copia) {
        document.getElementById('texto-copia-cola-checkout').value = copia;
        document.getElementById('btn-copiar-copia-cola-checkout').onclick = () => ejecutarCopiaMusicalBlindada(copia, document.getElementById('btn-copiar-copia-cola-checkout'));
    }
    if (qr) {
        document.getElementById('img-qrcode-checkout').src = qr;
        document.getElementById('btn-salvar-qr-checkout').onclick = () => baixarBase64(qr, 'pix-selecao.png');
        document.getElementById('btn-ampliar-qr-checkout').onclick = () => abrirLightboxQr(qr);
    }
    document.getElementById('btn-copiar-pix-checkout').onclick = () => ejecutarCopiaMusicalBlindada(compra.recebedor.chave, document.getElementById('btn-copiar-pix-checkout'));
    comprovanteBase64Global = ''; document.getElementById('comprovante').value = ''; document.getElementById('file-info').textContent = 'Nenhum arquivo selecionado';
    modalFormEnvio.classList.add('active');
}
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-abrir-carrinho').onclick = abrirCarrinhoOuvinte;
    document.getElementById('btn-tema').onclick = () => {
        temaEscuroOuvinte = !temaEscuroOuvinte; document.documentElement.classList.toggle('tema-escuro', temaEscuroOuvinte);
        document.getElementById('btn-tema').textContent = temaEscuroOuvinte ? '☀ Tema claro' : '☾ Tema escuro';
    };
    atualizarCarrinhoOuvinte();
});

async function sincronizarCatalogoOuvinte() {
    if (!database || !auth || !auth.currentUser) {
        throw new Error('Entre com a conta de administração para atualizar a vitrine.');
    }
    try {
        const snap = await database.ref('cards_disponiveis').once('value');
        const cards = snap.val() || {};
        const publico = {};
        for (const [id, card] of Object.entries(cards)) {
            if (card && typeof card === 'object') publico[id] = CompraCore.cardPublico(card);
        }
        await database.ref('catalogo_publico').set(Object.keys(publico).length ? publico : null);
        return { ok: true, total: Object.keys(publico).length, origem: 'firebase' };
    } catch (erroFirebase) {
        try {
            return await chamarWorker("/catalogo/sincronizar", {});
        } catch (erroWorker) {
            throw new Error(erroFirebase && erroFirebase.message ? 'Não foi possível atualizar a vitrine no Firebase: ' + erroFirebase.message : erroWorker.message);
        }
    }
}
