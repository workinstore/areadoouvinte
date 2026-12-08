/* ==========================================================================
   AVISOS E BALÕES ESTILIZADOS (substituem alert/confirm/prompt nativos)
   ========================================================================== */
(function () {
    function garantirContainerToast() {
        let c = document.getElementById('hub-toast-container');
        if (!c) { c = document.createElement('div'); c.id = 'hub-toast-container'; document.body.appendChild(c); }
        return c;
    }
    function tipoDaMensagem(t) {
        const s = String(t).toLowerCase();
        if (/erro|falha|inválid|invalid|negad|🚨|❌/.test(s)) return 'erro';
        if (/⚠️|atenção|preencha|incomplet|selecione|informe|nenhum/.test(s)) return 'aviso';
        if (/sucesso|✅|🎯|🚀|🔄|enviad|salv|atualizad|cread|criad|copiad|aprovad|liberad/.test(s)) return 'sucesso';
        return 'info';
    }
    const icones = { sucesso: '✔', erro: '✖', aviso: '!', info: 'i' };
    window.mostrarAvisoHub = function (mensagem, tipo) {
        const texto = mensagem == null ? '' : String(mensagem);
        tipo = tipo || tipoDaMensagem(texto);
        const c = garantirContainerToast();
        const el = document.createElement('div');
        el.className = 'hub-toast hub-toast-' + tipo;
        el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
        const ic = document.createElement('span'); ic.className = 'hub-toast-icone'; ic.textContent = icones[tipo];
        const tx = document.createElement('div'); tx.className = 'hub-toast-texto'; tx.textContent = texto;
        const fx = document.createElement('button'); fx.type = 'button'; fx.className = 'hub-toast-fechar'; fx.innerHTML = '&times;'; fx.setAttribute('aria-label', 'Fechar');
        el.append(ic, tx, fx);
        c.appendChild(el);
        requestAnimationFrame(() => el.classList.add('visivel'));
        const fechar = () => { el.classList.remove('visivel'); setTimeout(() => el.remove(), 300); };
        fx.onclick = fechar;
        setTimeout(fechar, Math.min(9000, 3500 + texto.length * 40));
    };
    window.alert = function (m) { window.mostrarAvisoHub(m); };

    function abrirDialogo({ mensagem, comCampo, valorPadrao }) {
        return new Promise(resolve => {
            const fundo = document.createElement('div');
            fundo.className = 'hub-dialogo-fundo';
            const texto = String(mensagem == null ? '' : mensagem);
            const critico = /🚨|crític|deletar|excluir|apagar|encerr|remover/i.test(texto);
            fundo.innerHTML = `
                <div class="hub-dialogo ${critico ? 'hub-dialogo-critico' : ''}" role="dialog" aria-modal="true">
                    <div class="hub-dialogo-titulo">${comCampo ? '✏️ Informação necessária' : (critico ? '⚠️ Confirmação' : '❔ Confirmação')}</div>
                    <div class="hub-dialogo-texto"></div>
                    ${comCampo ? '<textarea class="hub-dialogo-campo" rows="3"></textarea>' : ''}
                    <div class="hub-dialogo-acoes">
                        <button type="button" class="hub-btn-cancelar">Cancelar</button>
                        <button type="button" class="hub-btn-confirmar">${comCampo ? 'Enviar' : 'Confirmar'}</button>
                    </div>
                </div>`;
            fundo.querySelector('.hub-dialogo-texto').textContent = texto;
            const campo = fundo.querySelector('.hub-dialogo-campo');
            if (campo) campo.value = valorPadrao || '';
            document.body.appendChild(fundo);
            requestAnimationFrame(() => fundo.classList.add('visivel'));
            const concluir = (valor) => {
                document.removeEventListener('keydown', teclas);
                fundo.classList.remove('visivel');
                setTimeout(() => fundo.remove(), 200);
                resolve(valor);
            };
            const ok = () => concluir(comCampo ? campo.value : true);
            const cancelar = () => concluir(comCampo ? null : false);
            function teclas(e) {
                if (e.key === 'Escape') cancelar();
                else if (e.key === 'Enter' && !(comCampo && e.shiftKey)) { e.preventDefault(); ok(); }
            }
            document.addEventListener('keydown', teclas);
            fundo.querySelector('.hub-btn-confirmar').onclick = ok;
            fundo.querySelector('.hub-btn-cancelar').onclick = cancelar;
            fundo.addEventListener('click', e => { if (e.target === fundo) cancelar(); });
            (campo || fundo.querySelector('.hub-btn-confirmar')).focus();
        });
    }
    window.confirmarHub = (mensagem) => abrirDialogo({ mensagem, comCampo: false });
    window.perguntarHub = (mensagem, valorPadrao) => abrirDialogo({ mensagem, comCampo: true, valorPadrao });

    /* Balões (tooltips) estilizados para qualquer elemento com title */
    let balao = null, alvoAtual = null;
    function mostrarBalao(alvo) {
        const t = alvo.getAttribute('title');
        if (t) { alvo.dataset.hubTitle = t; alvo.removeAttribute('title'); }
        const texto = alvo.dataset.hubTitle;
        if (!texto) return;
        if (!balao) { balao = document.createElement('div'); balao.className = 'hub-balao'; document.body.appendChild(balao); }
        balao.textContent = texto;
        balao.classList.add('visivel');
        const r = alvo.getBoundingClientRect(), b = balao.getBoundingClientRect();
        let top = r.top - b.height - 8, emBaixo = false;
        if (top < 4) { top = r.bottom + 8; emBaixo = true; }
        let left = Math.max(6, Math.min(window.innerWidth - b.width - 6, r.left + r.width / 2 - b.width / 2));
        balao.style.top = (top + window.scrollY) + 'px';
        balao.style.left = (left + window.scrollX) + 'px';
        balao.classList.toggle('embaixo', emBaixo);
        alvoAtual = alvo;
    }
    function esconderBalao() { if (balao) balao.classList.remove('visivel'); alvoAtual = null; }
    document.addEventListener('mouseover', e => {
        const alvo = e.target.closest && e.target.closest('[title], [data-hub-title]');
        if (alvo && alvo !== alvoAtual) mostrarBalao(alvo);
        else if (!alvo) esconderBalao();
    });
    document.addEventListener('focusin', e => { const a = e.target.closest && e.target.closest('[title], [data-hub-title]'); if (a) mostrarBalao(a); });
    document.addEventListener('focusout', esconderBalao);
    window.addEventListener('scroll', esconderBalao, true);
})();

// ==========================================================================
// CONFIGURAÇÃO DO FIREBASE
// ==========================================================================
// >>> TROQUE pelos dados do NOVO projeto Firebase
//     (Console Firebase > Configurações do projeto > Seus apps > Configuração do SDK)
const firebaseConfig = {
  apiKey: "AIzaSyCeAHlot1fv_DOl2VtlOVQyez5rjdfkymQ",
  authDomain: "area-do-ouvinte.firebaseapp.com",
  databaseURL: "https://area-do-ouvinte-default-rtdb.firebaseio.com",
  projectId: "area-do-ouvinte",
  storageBucket: "area-do-ouvinte.firebasestorage.app",
  messagingSenderId: "818320839282",
  appId: "1:818320839282:web:09041d3ae3d1b574a8a8eb"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const database = firebase.database();

// >>> TROQUE pelo e-mail da conta administradora.
//     Importante: o UID dessa conta também precisa existir em /admins/<UID> = true
//     no Realtime Database (as regras de segurança usam esse nó).
const EMAIL_ADMIN = "admin@workinstore.org";
// >>> TROQUE pela sua chave Pix geral (usada no pagamento manual quando o item não tem chave própria)
const PIX_CHAVE_PADRAO = "60393806324";
// >>> TROQUE pelo WhatsApp de suporte (DDI + DDD + número, só dígitos)
const WHATSAPP_SUPORTE = "5588988470190";

// Elementos HTML
const viewAuth = document.getElementById('view-auth');
const viewCliente = document.getElementById('view-cliente');
const viewClienteBloqueado = document.getElementById('view-cliente-bloqueado');
const viewAdmin = document.getElementById('view-admin');
const modalFormEnvio = document.getElementById('modal-formulario-envio');
const modalDetailsContainerGamer = document.getElementById('modal-details-container-gamer');
const modalDetalhesJogo = document.getElementById('modal-detalhes-jogo');
const modalEditarPerfil = document.getElementById('modal-editar-perfil');
const modalEsqueciSenha = document.getElementById('modal-esqueci-senha');
const modalEmailInterno = document.getElementById('modal-email-interno');
const modalSugestao = document.getElementById('modal-sugestao');
const modalPainelAdmin = document.getElementById('modal-painel-admin');
const gridCardsCliente = document.getElementById('grid-cards-cliente');
const listaUsuariosAdmin = document.getElementById('lista-usuarios-admin');
const listaCardsCriados = document.getElementById('lista-cards-criados');
const inputWhatsApp = document.getElementById('cad-whatsapp');
const perfWhatsApp = document.getElementById('perf-whatsapp');
const btnRetrairVitrine = document.getElementById('btn-retrair-vitrine');
const wrapperRetratilVitrine = document.getElementById('wrapper-retratil-vitrine');

let usuarioLogadoUid = null;
let dadosClienteAtual = {};
let bibliotecaIdsAtuais = {};
let filtroAdminAtual = "pendentes";
let comprovanteBase64Global = "";
let avatarBase64Temp = null;      // null = não alterado
let qrCodeBase64Temp = "";
let cacheMensagensUsuario = {};
let cacheUsuariosDiretorio = {};
let cacheCardsAdmin = {};
let cacheUsuariosAdmin = {};
let buscaUsuariosAdmin = "";

// Referências ativas (para desligar no logout e evitar dados remanescentes)
const referenciasAtivas = [];
function escutar(caminho, evento, callback) {
    const ref = database.ref(caminho);
    ref.on(evento, callback);
    referenciasAtivas.push(ref);
    return ref;
}
function desligarTodasReferencias() {
    while (referenciasAtivas.length) {
        const ref = referenciasAtivas.pop();
        try { ref.off(); } catch (e) { /* ignore */ }
    }
}

function escapar(texto) {
    return String(texto == null ? "" : texto)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function precoParaNumero(preco) {
    if (!preco) return 0;
    const limpo = String(preco).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
    const valor = parseFloat(limpo);
    return isNaN(valor) ? 0 : valor;
}

function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(ts) {
    if (!ts) return "—";
    try { return new Date(ts).toLocaleString('pt-BR'); } catch (e) { return "—"; }
}

// Sanfona da vitrine
if (btnRetrairVitrine && wrapperRetratilVitrine) {
    btnRetrairVitrine.addEventListener('click', () => {
        wrapperRetratilVitrine.classList.toggle('escondido');
        btnRetrairVitrine.innerText = wrapperRetratilVitrine.classList.contains('escondido') ? "Exibir Vitrine" : "Ocultar Vitrine";
    });
}

// Máscaras Dinâmicas para WhatsApp
function aplicarMascaraWhats(elemento) {
    if (!elemento) return;
    let value = elemento.value.replace(/\D/g, "");
    if (value.length > 11) value = value.slice(0, 11);
    if (value.length > 6) { value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`; }
    else if (value.length > 2) { value = `(${value.slice(0, 2)}) ${value.slice(2)}`; }
    else if (value.length > 0) { value = `(${value}`; }
    elemento.value = value;
}
if (inputWhatsApp) inputWhatsApp.addEventListener('input', (e) => aplicarMascaraWhats(e.target));
if (perfWhatsApp) perfWhatsApp.addEventListener('input', (e) => aplicarMascaraWhats(e.target));

// Máscara visual da senha de login
const loginShadowPass = document.getElementById('login-shadow-pass');
const loginSenhaReal = document.getElementById('login-senha');
if (loginShadowPass && loginSenhaReal) {
    loginShadowPass.addEventListener('input', (e) => {
        const val = e.target.value;
        if (val.length < loginSenhaReal.value.length) {
            loginSenhaReal.value = loginSenhaReal.value.slice(0, val.length);
        } else if (val.length > loginSenhaReal.value.length) {
            const charAdicionado = val.slice(-1);
            if (charAdicionado !== "•") loginSenhaReal.value += charAdicionado;
        }
        loginShadowPass.value = "•".repeat(loginSenhaReal.value.length);
    });
}

function validarProvedorEmail(email) {
    const emailLimpo = email.trim().toLowerCase();
    if (emailLimpo === "teste@teste.com") return true;
    const provedoresValidos = ["gmail.com", "hotmail.com", "outlook.com", "outlook.com.br", "yahoo.com", "yahoo.com.br", "icloud.com", "live.com", "uol.com.br", "terra.com.br", "bol.com.br"];
    const dominio = emailLimpo.split('@')[1];
    return provedoresValidos.includes(dominio);
}

function irParaTela(tela) {
    [viewCliente, viewClienteBloqueado, viewAdmin].forEach(v => { if (v) v.classList.remove('active'); });
    if (tela) tela.classList.add('active');
}

// Login agora abre por cima da vitrine (a loja é pública)
let checkoutPendenteAposLogin = false;
let compraDiretaPendenteId = null; // "Comprar agora" aguardando login
function abrirLogin(motivo) {
    const txt = document.getElementById('texto-motivo-login');
    if (txt) txt.innerText = motivo || "Entre ou crie sua conta para continuar.";
    if (viewAuth) viewAuth.classList.add('active');
    fecharCarrinho();
}
function fecharLogin() {
    if (viewAuth) viewAuth.classList.remove('active');
}
const btnAbrirLogin = document.getElementById('btn-abrir-login');
if (btnAbrirLogin) btnAbrirLogin.addEventListener('click', () => abrirLogin("Entre na sua conta para ver suas atualizações e finalizar compras."));
const btnFecharAuth = document.getElementById('btn-fechar-auth');
if (btnFecharAuth) btnFecharAuth.addEventListener('click', () => { checkoutPendenteAposLogin = false; compraDiretaPendenteId = null; fecharLogin(); });

function fecharTodosModais() {
    document.querySelectorAll('.modal-form').forEach(m => m.classList.remove('active'));
    if (modalDetailsContainerGamer) modalDetailsContainerGamer.classList.remove('active');
    const lb = document.getElementById('lightbox-qrcode');
    if (lb) lb.classList.remove('active');
}

// Abas Login/Cadastro
const tabLogin = document.getElementById('tab-login');
const tabCadastro = document.getElementById('tab-cadastro');
if (tabLogin && tabCadastro) {
    tabLogin.addEventListener('click', () => {
        document.getElementById('form-login').classList.add('active');
        document.getElementById('form-cadastro-auth').classList.remove('active');
        tabLogin.classList.add('active'); tabCadastro.classList.remove('active');
    });
    tabCadastro.addEventListener('click', () => {
        document.getElementById('form-cadastro-auth').classList.add('active');
        document.getElementById('form-login').classList.remove('active');
        tabCadastro.classList.add('active'); tabLogin.classList.remove('active');
    });
}

// ==========================================================================
// RESET TOTAL DA TELA DE LOGIN (sem resquícios após logout)
// ==========================================================================
function restaurarTelaLoginDoZero() {
    desligarTodasReferencias();
    fecharTodosModais();

    usuarioLogadoUid = null;
    dadosClienteAtual = {};
    bibliotecaIdsAtuais = {};
    comprovanteBase64Global = "";
    avatarBase64Temp = null;
    qrCodeBase64Temp = "";
    cacheMensagensUsuario = {};
    cacheUsuariosDiretorio = {};
    cacheCardsAdmin = {};
    cacheUsuariosAdmin = {};
    filtroAdminAtual = "pendentes";
    buscaUsuariosAdmin = "";

    // Limpa formulários de sessão
    ['form-login', 'form-cadastro-auth', 'form-comprovante', 'form-editar-perfil-cliente',
     'form-recuperar-senha-interno', 'form-nova-mensagem', 'form-sugestao',
     'form-criar-card', 'form-msg-admin'].forEach(id => {
        const f = document.getElementById(id);
        if (f) f.reset();
    });

    if (loginSenhaReal) loginSenhaReal.value = "";
    if (loginShadowPass) { loginShadowPass.value = ""; loginShadowPass.blur(); }
    const emailLogin = document.getElementById('login-email');
    if (emailLogin) emailLogin.value = "";

    const btnLogar = document.getElementById('btn-logar');
    if (btnLogar) { btnLogar.classList.remove('carregando'); btnLogar.innerText = "ENTRAR"; btnLogar.disabled = false; }
    const btnCadastrarReset = document.getElementById('btn-cadastrar');
    if (btnCadastrarReset) { btnCadastrarReset.classList.remove('carregando'); btnCadastrarReset.innerText = "CADASTRAR E ENTRAR"; btnCadastrarReset.disabled = false; }
    const overlayAuth = document.getElementById('overlay-auth-carregando');
    if (overlayAuth) overlayAuth.classList.remove('active');

    // Volta para a aba "Entrar"
    if (tabLogin && tabCadastro) {
        document.getElementById('form-login').classList.add('active');
        document.getElementById('form-cadastro-auth').classList.remove('active');
        tabLogin.classList.add('active'); tabCadastro.classList.remove('active');
    }

    // Zera conteúdos dinâmicos que ficaram na memória do DOM
    ['grid-cards-cliente', 'grid-vitrine-vendas', 'lista-usuarios-admin',
     'lista-cards-criados', 'lista-email-entrada', 'lista-email-enviados',
     'lista-sugestoes-admin', 'lista-conferencia-pagamentos', 'grid-kpis-dashboard',
     'grid-kpis-relatorios', 'grid-kpis-pagamentos', 'tabela-vendas-patch',
     'tabela-novos-usuarios', 'construtor-menu-visual-container'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
    });

    const fileInfo = document.getElementById('file-info');
    if (fileInfo) fileInfo.innerText = "Nenhum arquivo selecionado";
    const badge = document.getElementById('badge-emails-nao-lidos');
    if (badge) badge.style.display = "none";
    const avatarHeader = document.getElementById('avatar-header-circulo');
    if (avatarHeader) avatarHeader.innerHTML = "?";

    try { sessionStorage.clear(); } catch (e) { /* ignore */ }

    // Volta para a vitrine pública (visitante)
    ouvintesClienteIniciados = false;
    document.body.classList.add('anonimo');
    document.body.classList.remove('logado');
    const alertaNov = document.getElementById('alerta-novidades-novas');
    if (alertaNov) alertaNov.style.display = "none";
    const badgeNov = document.getElementById('badge-novidades-nao-lidas');
    if (badgeNov) badgeNov.style.display = "none";
    fecharLogin();
    irParaTela(viewCliente);
    ouvirEConstruirMenuCliente();
    inicializarBotaoWhatsApp();
    renderizarVitrine();
    renderizarCarrinho();
}

// ==========================================================================
// MONITOR DE SESSÃO
// ==========================================================================
let ouvintesClienteIniciados = false;
auth.onAuthStateChanged(user => {
    if (user) {
        usuarioLogadoUid = user.uid;
        fecharLogin();
        document.body.classList.remove('anonimo');
        document.body.classList.add('logado');
        if (user.email === EMAIL_ADMIN) {
            checkoutPendenteAposLogin = false;
            database.ref(`diretorio/${user.uid}`).set({ nome: "Administração", sobrenome: "", admin: true }).catch(() => {});
            irParaTela(viewAdmin);
            iniciarAmbienteAdmin();
        } else {
            escutar('usuarios/' + user.uid, 'value', snapshot => {
                const dados = snapshot.val();
                if (!dados) { criarPerfilSeFaltar(user); return; }
                dadosClienteAtual = dados;
                database.ref(`diretorio/${user.uid}`).set({ nome: dados.nome || "", sobrenome: dados.sobrenome || "" }).catch(() => {});

                if (dados.status_cadastro === "solicitou_exclusao") {
                    irParaTela(viewClienteBloqueado);
                    return;
                }

                const displayNameElem = document.getElementById('user-display-name');
                if (displayNameElem) displayNameElem.innerText = `${dados.nome} ${dados.sobrenome}`;
                renderizarAvatarHeader(dados);

                const areaPendente = document.getElementById('area-compra-pendente');
                const caixaAnalise = document.getElementById('caixa-alerta-analise-comprovante');
                const temPedidosPendentes = dados.pedidos && Object.keys(dados.pedidos).length > 0;
                if (temPedidosPendentes) {
                    if (areaPendente) areaPendente.style.display = "block";
                    if (caixaAnalise) caixaAnalise.style.display = "block";
                } else if (caixaAnalise) {
                    caixaAnalise.style.display = "none";
                }

                const idsConta = idsLiberadosDaConta(dados);
                povoarVitrineDeVendasCliente(idsConta);
                renderizarBibliotecaCliente(idsConta);
                irParaTela(viewCliente);
                if (!ouvintesClienteIniciados) {
                    ouvintesClienteIniciados = true;
                    ouvirCardsDoCliente(user.uid);
                    ouvirEConstruirMenuCliente();
                    inicializarBotaoWhatsApp();
                    ouvirMensagensDoUsuario(user.uid);
                    ouvirNovidadesCliente(user.uid);
                }
                if (compraDiretaPendenteId) {
                    const idDireto = compraDiretaPendenteId;
                    compraDiretaPendenteId = null;
                    checkoutPendenteAposLogin = false;
                    setTimeout(() => comprarAgora(idDireto), 400);
                } else if (checkoutPendenteAposLogin) {
                    checkoutPendenteAposLogin = false;
                    setTimeout(() => { if (carrinhoIdsValidos().length) abrirCheckoutCarrinho(); }, 400);
                }
            });
        }
    } else {
        restaurarTelaLoginDoZero();
    }
});

// Contas criadas pelo admin no painel do Firebase (ou cadastro que falhou no meio) não têm
// registro em usuarios/<uid>: cria o perfil básico para o ouvinte aparecer em "Cadastrados" e nos e-mails.
let cadastroEmAndamento = false;
let perfilAutoCriado = false;
function criarPerfilSeFaltar(user) {
    if (cadastroEmAndamento || perfilAutoCriado) return;
    setTimeout(async () => {
        if (cadastroEmAndamento || perfilAutoCriado || usuarioLogadoUid !== user.uid) return;
        try {
            const atual = await database.ref(`usuarios/${user.uid}`).once('value');
            if (atual.exists()) return;
            perfilAutoCriado = true;
            const email = (user.email || "").toLowerCase();
            const partes = (user.displayName || email.split("@")[0] || "Ouvinte").trim().split(/\s+/);
            const nome = (partes.shift() || "Ouvinte").slice(0, 60);
            const sobrenome = partes.join(" ").slice(0, 80);
            await database.ref(`usuarios/${user.uid}`).set({
                nome, sobrenome, email, whatsapp: "",
                status_cadastro: "cliente_cadastrado",
                data_cadastro: Date.now(),
                avatar_base64: ""
            });
            database.ref(`diretorio/${user.uid}`).set({ nome, sobrenome }).catch(() => {});
        } catch (e) { perfilAutoCriado = false; console.warn("Não foi possível criar o perfil:", e && e.message); }
    }, 1500);
}

function renderizarAvatarHeader(dados) {
    const alvo = document.getElementById('avatar-header-circulo');
    if (!alvo) return;
    if (dados.avatar_base64) {
        alvo.innerHTML = `<img src="${dados.avatar_base64}" alt="Avatar">`;
    } else {
        const iniciais = `${(dados.nome || "?").charAt(0)}${(dados.sobrenome || "").charAt(0)}`.toUpperCase();
        alvo.innerText = iniciais;
    }
}

// ==========================================================================
// VITRINE DO CLIENTE
// ==========================================================================
// Cards públicos (qualquer visitante lê cards_disponiveis; downloads e senhas ficam em cards_conteudo)
let cacheCardsVitrine = {};
let jogosLiberadosAtuais = {};
let buscaVitrine = "";
database.ref('cards_disponiveis').on('value', snapshot => {
    cacheCardsVitrine = snapshot.val() || {};
    renderizarVitrine();
    renderizarCarrinho();
    if (usuarioLogadoUid && typeof renderizarBibliotecaCliente === "function") renderizarBibliotecaCliente(bibliotecaIdsAtuais);
}, erro => console.warn("Vitrine indisponível:", erro && erro.message));

function povoarVitrineDeVendasCliente(jogosLiberadosUsuario) {
    jogosLiberadosAtuais = jogosLiberadosUsuario || {};
    // Remove do carrinho o que já foi liberado ou está em análise
    const bloqueados = idsIndisponiveisParaCompra();
    const antes = carrinhoIds.length;
    carrinhoIds = carrinhoIds.filter(id => !bloqueados.has(id));
    if (carrinhoIds.length !== antes) salvarCarrinho();
    renderizarVitrine();
    renderizarCarrinho();
}

function idsIndisponiveisParaCompra() {
    const set = new Set();
    if (!usuarioLogadoUid) return set;
    Object.keys(jogosLiberadosAtuais || {}).forEach(id => { if (jogosLiberadosAtuais[id] === true) set.add(id); });
    const pedidos = dadosClienteAtual.pedidos || {};
    Object.keys(pedidos).forEach(pId => {
        const p = pedidos[pId] || {};
        if (p.id_card_comprado) set.add(p.id_card_comprado);
        Object.keys(p.itens || {}).forEach(id => set.add(id));
    });
    return set;
}

function valorNumericoCard(card) {
    if (!card) return 0;
    if (typeof pixValorParaNumero === 'function') {
        const v = pixValorParaNumero(card.pix_valor || card.preco);
        if (v > 0) return v;
    }
    return precoParaNumero(card.preco);
}

function renderizarVitrine() {
    const areaPendente = document.getElementById('area-compra-pendente');
    const containerVitrine = document.getElementById('grid-vitrine-vendas');
    const vazio = document.getElementById('vitrine-vazia');
    if (!containerVitrine || !areaPendente) return;
    const cardsGlobais = cacheCardsVitrine || {};
    const bloqueados = idsIndisponiveisParaCompra();
    containerVitrine.innerHTML = "";
    let total = 0;
    Object.keys(cardsGlobais).forEach(cardId => {
        const card = cardsGlobais[cardId];
        if (!card || bloqueados.has(cardId) || carrinhoIds.includes(cardId)) return;
        if (buscaVitrine && !`${card.titulo || ""} ${card.descricao || ""}`.toLowerCase().includes(buscaVitrine)) return;
        total++;
        const el = document.createElement('article');
        el.className = 'game-card card-vitrine';
        const precoExibicao = card.preco || formatarMoeda(valorNumericoCard(card));
        el.innerHTML = `
            <div class="card-capa"><img src="${escapar(card.capa_url)}" alt="${escapar(card.titulo)}" loading="lazy"><span class="card-preco">${escapar(precoExibicao)}</span></div>
            <div class="card-corpo">
                <h4>${escapar(card.titulo)}</h4>
                <div class="card-acoes-vitrine">
                    <button type="button" class="btn-comprar-agora">⚡ Comprar agora</button>
                    <button type="button" class="btn-add-carrinho">+ Carrinho</button>
                </div>
            </div>`;
        el.querySelector('.btn-add-carrinho').addEventListener('click', (e) => { e.stopPropagation(); adicionarAoCarrinho(cardId); });
        el.querySelector('.btn-comprar-agora').addEventListener('click', (e) => { e.stopPropagation(); comprarAgora(cardId); });
        el.addEventListener('click', () => abrirModalJogo(card, true, cardId));
        containerVitrine.appendChild(el);
    });
    if (vazio) {
        vazio.style.display = total ? "none" : "block";
        vazio.innerText = buscaVitrine ? "Nenhuma atualização encontrada para essa busca." : "Nenhuma atualização disponível no momento.";
    }
    const caixaAnalise = document.getElementById('caixa-alerta-analise-comprovante');
    const temPedidos = usuarioLogadoUid && dadosClienteAtual.pedidos && Object.keys(dadosClienteAtual.pedidos).length > 0;
    if (caixaAnalise) caixaAnalise.style.display = temPedidos ? "block" : "none";
}

const inputBuscaVitrine = document.getElementById('busca-vitrine');
if (inputBuscaVitrine) inputBuscaVitrine.addEventListener('input', (e) => { buscaVitrine = e.target.value.trim().toLowerCase(); renderizarVitrine(); });

// ==========================================================================
// CARRINHO (itens somem da vitrine; Pix gerado com o total somado)
// ==========================================================================
const CHAVE_CARRINHO = "ao_carrinho_v1";
let carrinhoIds = [];
try { carrinhoIds = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || "[]").filter(x => typeof x === "string"); } catch (e) { carrinhoIds = []; }
function salvarCarrinho() { try { localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinhoIds)); } catch (e) { } }

function carrinhoIdsValidos() {
    return carrinhoIds.filter(id => cacheCardsVitrine[id]);
}

function adicionarAoCarrinho(cardId) {
    if (!cacheCardsVitrine[cardId]) return;
    if (idsIndisponiveisParaCompra().has(cardId)) return alert("⚠️ Esta atualização já está na sua conta ou em análise.");
    if (!carrinhoIds.includes(cardId)) carrinhoIds.push(cardId);
    salvarCarrinho();
    renderizarVitrine();
    renderizarCarrinho();
    const badge = document.getElementById('btn-abrir-carrinho');
    if (badge) { badge.classList.remove('pulsar'); void badge.offsetWidth; badge.classList.add('pulsar'); }
    mostrarAvisoHub(`✅ "${cacheCardsVitrine[cardId].titulo}" adicionado ao carrinho.`, 'sucesso');
}

function removerDoCarrinho(cardId) {
    carrinhoIds = carrinhoIds.filter(id => id !== cardId);
    salvarCarrinho();
    renderizarVitrine();
    renderizarCarrinho();
}

function limparItensDoCarrinho(ids) {
    carrinhoIds = carrinhoIds.filter(id => !ids.includes(id));
    salvarCarrinho();
    renderizarVitrine();
    renderizarCarrinho();
}

function totalDoCarrinho(ids) {
    return Math.round(ids.reduce((s, id) => s + valorNumericoCard(cacheCardsVitrine[id]), 0) * 100) / 100;
}

function renderizarCarrinho() {
    const lista = document.getElementById('lista-carrinho');
    const totalEl = document.getElementById('total-carrinho');
    const badge = document.getElementById('badge-carrinho');
    const ids = carrinhoIdsValidos();
    if (badge) { badge.innerText = ids.length; badge.classList.toggle('vazio', !ids.length); }
    if (totalEl) totalEl.innerText = formatarMoeda(totalDoCarrinho(ids));
    const btnFin = document.getElementById('btn-finalizar-compra');
    if (btnFin) btnFin.disabled = !ids.length;
    if (!lista) return;
    if (!ids.length) { lista.innerHTML = `<p class="vazio-lista">Seu carrinho está vazio.<br>Escolha atualizações na vitrine. 🎶</p>`; return; }
    lista.innerHTML = "";
    ids.forEach(id => {
        const c = cacheCardsVitrine[id];
        const item = document.createElement('div');
        item.className = 'item-carrinho';
        item.innerHTML = `
            <img src="${escapar(c.capa_url)}" alt="">
            <div class="item-carrinho-info"><strong>${escapar(c.titulo)}</strong><span>${formatarMoeda(valorNumericoCard(c))}</span></div>
            <button type="button" class="btn-remover-item" aria-label="Remover">&times;</button>`;
        item.querySelector('.btn-remover-item').addEventListener('click', () => removerDoCarrinho(id));
        lista.appendChild(item);
    });
}

function abrirCarrinho() {
    renderizarCarrinho();
    document.getElementById('painel-carrinho').classList.add('active');
    document.getElementById('fundo-carrinho').classList.add('active');
}
function fecharCarrinho() {
    const p = document.getElementById('painel-carrinho'); if (p) p.classList.remove('active');
    const f = document.getElementById('fundo-carrinho'); if (f) f.classList.remove('active');
}
document.getElementById('btn-abrir-carrinho')?.addEventListener('click', abrirCarrinho);
document.getElementById('btn-fechar-carrinho')?.addEventListener('click', fecharCarrinho);
document.getElementById('fundo-carrinho')?.addEventListener('click', fecharCarrinho);
document.getElementById('btn-limpar-carrinho')?.addEventListener('click', async () => {
    if (!carrinhoIds.length) return;
    if (await confirmarHub("Remover todos os itens do carrinho?")) limparItensDoCarrinho([...carrinhoIds]);
});
document.getElementById('btn-finalizar-compra')?.addEventListener('click', () => {
    const ids = carrinhoIdsValidos();
    if (!ids.length) return alert("⚠️ Seu carrinho está vazio.");
    if (!usuarioLogadoUid) {
        checkoutPendenteAposLogin = true;
        abrirLogin("Para finalizar a compra, entre ou crie sua conta. Seu carrinho continua salvo.");
        return;
    }
    abrirCheckoutCarrinho();
});

// Decide entre Pix automático (total somado) e Pix manual com comprovante
// Compra rápida de um único item, sem passar pelo carrinho
function comprarAgora(cardId) {
    if (!cacheCardsVitrine[cardId]) return;
    if (idsIndisponiveisParaCompra().has(cardId)) return alert("⚠️ Você já possui ou já pediu esta atualização.");
    if (!usuarioLogadoUid) {
        compraDiretaPendenteId = cardId;
        abrirLogin("Para comprar, entre ou crie sua conta.");
        return;
    }
    abrirCheckoutCarrinho([cardId]);
}

function abrirCheckoutCarrinho(idsEscolhidos) {
    const ids = Array.isArray(idsEscolhidos) ? idsEscolhidos.filter(id => cacheCardsVitrine[id]) : carrinhoIdsValidos();
    if (!ids.length) return;
    fecharCarrinho();
    const cards = ids.map(id => cacheCardsVitrine[id]);
    const total = totalDoCarrinho(ids);
    const titulo = ids.length === 1 ? cards[0].titulo : `${ids.length} atualizações`;

    const todosAutomaticos = typeof cardTemPixAutomatico === 'function' && cards.every(c => cardTemPixAutomatico(c));
    const mesmaChave = todosAutomaticos && cards.every(c => pixNormalizarChave(c.pix_chave_qr) === pixNormalizarChave(cards[0].pix_chave_qr));
    if (todosAutomaticos && mesmaChave) {
        abrirModalPixAutomatico({
            titulo,
            pix_chave_qr: cards[0].pix_chave_qr,
            pix_nome_recebedor: cards[0].pix_nome_recebedor,
            pix_cidade: cards[0].pix_cidade,
            pix_identificador: ids.length === 1 ? cards[0].pix_identificador : "CARRINHO",
            pix_valor: total.toFixed(2)
        }, ids);
        return;
    }

    // Pagamento manual (envio de comprovante)
    const chavePix = (cards[0].pix || "").trim() || PIX_CHAVE_PADRAO;
    document.getElementById('id-card-escolhido-compra').value = ids.join(",");
    document.getElementById('titulo-envio-comprovante-dinamico').innerText = `Finalizar compra: ${titulo}`;
    document.getElementById('texto-preco-modal-checkout').innerText = formatarMoeda(total);
    document.getElementById('texto-chave-pix-checkout').innerText = chavePix;
    const listaItens = document.getElementById('lista-itens-checkout');
    if (listaItens) listaItens.innerHTML = cards.map(c => `<li><span>${escapar(c.titulo)}</span><strong>${formatarMoeda(valorNumericoCard(c))}</strong></li>`).join("");

    comprovanteBase64Global = "";
    if (fileInfoElement) fileInfoElement.innerText = "Nenhum arquivo selecionado";
    if (inputComprovanteElement) inputComprovanteElement.value = "";
    const btnCopiarCheckout = document.getElementById('btn-copiar-pix-checkout');
    if (btnCopiarCheckout) btnCopiarCheckout.onclick = () => ejecutarCopiaGamerBlindada(chavePix, btnCopiarCheckout);

    // Copia e Cola / QR fixos do card só valem quando há um único item (o valor está embutido neles)
    const unico = ids.length === 1 ? cards[0] : null;
    const copiaColaCard = unico ? (unico.pix_copia_cola || "").trim() : "";
    const qrCard = unico ? (unico.pix_qr_base64 || "") : "";
    const caixaCC = document.getElementById('caixa-copia-cola-checkout');
    const textoCC = document.getElementById('texto-copia-cola-checkout');
    const btnCC = document.getElementById('btn-copiar-copia-cola-checkout');
    if (caixaCC && textoCC) {
        if (copiaColaCard) {
            textoCC.value = copiaColaCard;
            caixaCC.style.display = "block";
            if (btnCC) btnCC.onclick = () => ejecutarCopiaGamerBlindada(copiaColaCard, btnCC);
        } else caixaCC.style.display = "none";
    }
    const caixaQR = document.getElementById('caixa-qrcode-checkout');
    const imgQR = document.getElementById('img-qrcode-checkout');
    if (caixaQR && imgQR) {
        if (qrCard) {
            imgQR.src = qrCard;
            caixaQR.style.display = "block";
            const btnSalvar = document.getElementById('btn-salvar-qr-checkout');
            const btnAmpliar = document.getElementById('btn-ampliar-qr-checkout');
            if (btnSalvar) btnSalvar.onclick = () => baixarBase64(qrCard, `qrcode-pix-${(unico.titulo || 'atualizacao').replace(/\s+/g, '-').toLowerCase()}.png`);
            if (btnAmpliar) btnAmpliar.onclick = () => abrirLightboxQr(qrCard);
        } else caixaQR.style.display = "none";
    }
    if (modalFormEnvio) modalFormEnvio.classList.add('active');
}

let aberturaCardAtual = 0;

function fecharModalJogo() {
    // Invalida uma leitura que ainda esteja em andamento para não reabrir o card depois.
    aberturaCardAtual++;
    if (modalDetailsContainerGamer) {
        modalDetailsContainerGamer.classList.remove('active');
        delete modalDetailsContainerGamer.dataset.cardId;
    }
}

// ==========================================================================
// CÓPIA COM CONFIRMAÇÃO REAL E FALLBACK PARA HTTP/NAVEGADORES ANTIGOS
// ==========================================================================
async function ejecutarCopiaGamerBlindada(textoParaCopiar, elementoBotao) {
    if (!elementoBotao) return false;
    const texto = String(textoParaCopiar == null ? "" : textoParaCopiar);
    if (!texto) {
        mostrarAvisoHub("⚠️ Não há texto disponível para copiar.", "aviso");
        return false;
    }

    const textoOriginal = elementoBotao.dataset.textoOriginal || elementoBotao.innerHTML;
    elementoBotao.dataset.textoOriginal = textoOriginal;
    clearTimeout(elementoBotao._timerCopia);
    elementoBotao.disabled = true;

    try {
        let copiado = false;
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(texto);
                copiado = true;
            } catch (e) {
                // Alguns navegadores bloqueiam a Clipboard API; tenta o método compatível.
            }
        }
        if (!copiado) copiado = executarMetodoCopiaAntigo(texto);
        if (!copiado) throw new Error("O navegador não confirmou a cópia.");

        elementoBotao.innerHTML = "✅ Copiado";
        return true;
    } catch (erro) {
        console.error("Falha ao copiar texto", erro);
        elementoBotao.innerHTML = "❌ Copie manualmente";
        mostrarAvisoHub("❌ Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.", "erro");
        return false;
    } finally {
        elementoBotao.disabled = false;
        elementoBotao._timerCopia = setTimeout(() => {
            if (elementoBotao.isConnected) elementoBotao.innerHTML = textoOriginal;
        }, 2500);
    }
}

function executarMetodoCopiaAntigo(texto) {
    const textarea = document.createElement("textarea");
    const elementoAtivo = document.activeElement;
    textarea.value = texto;
    textarea.setAttribute("readonly", "");
    textarea.setAttribute("aria-hidden", "true");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.fontSize = "16px";
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    let copiado = false;
    try {
        copiado = document.execCommand("copy") === true;
    } catch (err) {
        console.warn("Método de cópia compatível indisponível", err);
    }
    textarea.remove();
    if (elementoAtivo && typeof elementoAtivo.focus === "function") {
        elementoAtivo.focus({ preventScroll: true });
    }
    return copiado;
}

// ==========================================================================
// MODAL DE ATUALIZAÇÃO / CHECKOUT COM COPIA E COLA + QR CODE
// ==========================================================================
function abrirModalJogo(card, modoLojaVenda = false, cardId = "", carregandoConteudo = false) {
    const imgCapa = document.getElementById('modal-jogo-capa');
    if (!imgCapa) return;
    imgCapa.src = card.capa_url || "";
    imgCapa.onerror = () => { imgCapa.removeAttribute("src"); };
    document.getElementById('modal-jogo-titulo').innerText = card.titulo || "";
    document.getElementById('modal-jogo-descricao').innerText = card.descricao || "";
    imgCapa.ondragstart = (e) => e.preventDefault();
    if (modalDetailsContainerGamer) modalDetailsContainerGamer.dataset.cardId = cardId;

    const containerSenha = document.getElementById('container-senha-protegida-modal');
    const btnRevelarSenha = document.getElementById('btn-revelar-senha-modal');
    const areaTextoSenha = document.getElementById('area-texto-senha-secreta');
    const textoSenhaReal = document.getElementById('texto-senha-secreta-real');
    const btnCopiarSenha = document.getElementById('btn-copiar-senha-modal');
    const containerDownloads = document.getElementById('modal-jogo-botoes');
    const statusConteudo = document.getElementById('status-conteudo-card');
    const btnAdquirirLoja = document.getElementById('btn-adquirir-patch-vitrine');
    const blocoPixPreview = document.getElementById('bloco-pix-dinamico-preview');
    const txtPixPreviewReal = document.getElementById('texto-pix-dinamico-preview-real');
    const btnCopiarPixPreview = document.getElementById('btn-copiar-pix-preview-dinamico');

    if (btnRevelarSenha) {
        btnRevelarSenha.style.display = "block";
        btnRevelarSenha.innerText = "🔑 Exibir Senha da Atualização";
        btnRevelarSenha.setAttribute("aria-expanded", "false");
        btnRevelarSenha.onclick = null;
    }
    if (areaTextoSenha) areaTextoSenha.style.display = "none";
    if (containerSenha) containerSenha.style.display = "none";
    if (textoSenhaReal) textoSenhaReal.innerText = "---";
    if (btnCopiarSenha) {
        clearTimeout(btnCopiarSenha._timerCopia);
        btnCopiarSenha.innerHTML = "📋 Copiar senha";
        btnCopiarSenha.disabled = false;
        btnCopiarSenha.onclick = null;
        delete btnCopiarSenha.dataset.textoOriginal;
    }
    if (containerDownloads) {
        containerDownloads.style.display = "none";
        containerDownloads.innerHTML = "";
    }
    if (statusConteudo) {
        statusConteudo.style.display = "none";
        statusConteudo.classList.remove("erro");
        statusConteudo.innerText = "";
    }
    if (btnAdquirirLoja) btnAdquirirLoja.style.display = "none";
    const btnComprarAgoraModal = document.getElementById('btn-comprar-agora-vitrine');
    if (btnComprarAgoraModal) btnComprarAgoraModal.style.display = "none";
    if (blocoPixPreview) blocoPixPreview.style.display = "none";

    const precoFinalCard = card.preco || "R$ 10,00";

    if (modoLojaVenda) {
        document.getElementById('texto-preco-botao-dinamico').innerText = precoFinalCard;
        if (btnAdquirirLoja) {
            btnAdquirirLoja.style.display = "block";
            btnAdquirirLoja.onclick = () => {
                fecharModalJogo();
                adicionarAoCarrinho(cardId);
            };
        }
        if (btnComprarAgoraModal) {
            btnComprarAgoraModal.style.display = "block";
            btnComprarAgoraModal.onclick = () => { fecharModalJogo(); comprarAgora(cardId); };
        }
    } else {
        if (containerDownloads) containerDownloads.style.display = "flex";
        if (carregandoConteudo && statusConteudo) {
            statusConteudo.style.display = "block";
            statusConteudo.innerText = "⏳ Carregando seus links de download e a senha...";
        }

        const senhaPatch = card.senha_patch == null ? "" : String(card.senha_patch).trim();
        if (!carregandoConteudo && senhaPatch !== "") {
            if (textoSenhaReal) textoSenhaReal.innerText = senhaPatch;
            if (containerSenha) containerSenha.style.display = "block";
            if (btnRevelarSenha && areaTextoSenha) {
                btnRevelarSenha.onclick = () => {
                    const exibir = areaTextoSenha.style.display === "none";
                    areaTextoSenha.style.display = exibir ? "block" : "none";
                    btnRevelarSenha.innerText = exibir ? "🙈 Ocultar Senha da Atualização" : "🔑 Exibir Senha da Atualização";
                    btnRevelarSenha.setAttribute("aria-expanded", String(exibir));
                };
            }
            if (btnCopiarSenha) {
                btnCopiarSenha.onclick = () => ejecutarCopiaGamerBlindada(senhaPatch, btnCopiarSenha);
            }
        }

        if (!carregandoConteudo && containerDownloads) {
            const listaBotoes = Array.isArray(card.botoes) ? card.botoes : Object.values(card.botoes || {});
            let downloadsValidos = 0;
            listaBotoes.filter(btn => btn && btn.url).forEach(btn => {
                let url;
                try {
                    url = new URL(String(btn.url).trim(), window.location.href);
                    if (url.protocol !== "https:" && url.protocol !== "http:") return;
                } catch (e) {
                    console.warn("URL de download inválida", btn.url);
                    return;
                }

                const linkElement = document.createElement('a');
                linkElement.className = 'btn-download-dinamico';
                linkElement.innerText = btn.texto || "⬇️ Download";
                linkElement.href = url.href;
                linkElement.target = "_blank";
                linkElement.rel = "noopener noreferrer";
                linkElement.style.width = "100%";
                linkElement.addEventListener('dragstart', (e) => e.preventDefault());
                linkElement.addEventListener('click', (e) => {
                    if (cardId && bibliotecaIdsAtuais[cardId] !== true) {
                        e.preventDefault();
                        fecharModalJogo();
                        alert("⚠️ Esta atualização não está mais liberada na sua conta.");
                    }
                });
                containerDownloads.appendChild(linkElement);
                downloadsValidos++;
            });

            if (!downloadsValidos && !senhaPatch && statusConteudo) {
                statusConteudo.style.display = "block";
                statusConteudo.innerText = "⏳ O conteúdo desta atualização ainda não foi cadastrado. Avise a administração ou tente novamente mais tarde.";
            }
        }
    }
    if (modalDetailsContainerGamer) modalDetailsContainerGamer.classList.add('active');
}

function abrirLightboxQr(base64) {
    const lb = document.getElementById('lightbox-qrcode');
    const img = document.getElementById('lightbox-qr-img');
    if (!lb || !img) return;
    img.src = base64;
    lb.classList.add('active');
}
const btnFecharLightboxQr = document.getElementById('btn-fechar-lightbox-qr');
if (btnFecharLightboxQr) btnFecharLightboxQr.addEventListener('click', () => document.getElementById('lightbox-qrcode').classList.remove('active'));

function baixarBase64(base64, nomeArquivo) {
    const a = document.createElement('a');
    a.href = base64;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

// ==========================================================================
// CONVERSÃO DE IMAGENS PARA BASE64 (com redimensionamento)
// ==========================================================================
function converterImagemParaBase64(arquivo, ladoMaximo, quadrado, formato) {
    return new Promise((resolve, reject) => {
        if (!arquivo.type.startsWith('image/')) return reject(new Error("Selecione um arquivo de imagem."));
        if (arquivo.size > 6 * 1024 * 1024) return reject(new Error("Imagem muito grande (limite 6MB)."));
        const leitor = new FileReader();
        leitor.onload = () => {
            const img = new Image();
            img.onload = () => {
                let largura = img.width, altura = img.height;
                if (quadrado) {
                    const lado = Math.min(largura, altura);
                    const canvas = document.createElement('canvas');
                    canvas.width = ladoMaximo; canvas.height = ladoMaximo;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = "#ffffff";
                    ctx.fillRect(0, 0, ladoMaximo, ladoMaximo);
                    ctx.drawImage(img, (largura - lado) / 2, (altura - lado) / 2, lado, lado, 0, 0, ladoMaximo, ladoMaximo);
                    return resolve(formato === 'jpeg' ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/png'));
                }
                const escala = Math.min(1, ladoMaximo / Math.max(largura, altura));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(largura * escala);
                canvas.height = Math.round(altura * escala);
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = () => reject(new Error("Não foi possível ler a imagem."));
            img.src = leitor.result;
        };
        leitor.onerror = () => reject(new Error("Falha ao carregar o arquivo."));
        leitor.readAsDataURL(arquivo);
    });
}

// ==========================================================================
// CARDS DO CLIENTE E MENU HORIZONTAL
// ==========================================================================
function alimentarSelectComCards(selectElement, jogosJaLiberados = {}) {
    if (!selectElement) return;
    database.ref('cards_disponiveis').once('value', snapshot => {
        const cards = snapshot.val() || {};
        Object.keys(cards).forEach(cardId => {
            const opt = document.createElement('option'); opt.value = cardId;
            opt.innerText = cards[cardId].titulo + (jogosJaLiberados[cardId] ? " (Ativo)" : "");
            selectElement.appendChild(opt);
        });
    });
}

// Biblioteca do ouvinte: desenhada a partir dos dados da própria conta (usuarios/<uid>)
// e dos cards públicos já carregados na vitrine. Assim o card aparece na hora em que
// o Worker ou o admin libera, sem depender de uma segunda leitura no banco.
function ouvirCardsDoCliente(uid) {
    // Mantido por compatibilidade: a biblioteca agora é atualizada pelo ouvinte de usuarios/<uid>
    renderizarBibliotecaCliente(bibliotecaIdsAtuais);
}

// Cards que a tela já viu como pagos, mantidos até o banco confirmar em jogos_liberados
const liberacoesConfirmadasNaTela = new Set();
let reparoPixSolicitado = {};
function idsLiberadosDaConta(dados) {
    const ids = {};
    const lib = (dados && dados.jogos_liberados) || {};
    const revogados = (dados && dados.acessos_revogados) || {};
    Object.keys(lib).forEach(id => { if (lib[id]) ids[id] = true; });
    liberacoesConfirmadasNaTela.forEach(id => {
        if (lib[id] === true || revogados[id]) liberacoesConfirmadasNaTela.delete(id);
        else ids[id] = true;
    });
    // Cobranças Pix já pagas também contam (o card aparece mesmo se jogos_liberados atrasar)
    const cobr = (dados && dados.pix_cobrancas) || {};
    Object.keys(cobr).forEach(tx => {
        const c = cobr[tx] || {};
        if (c.status !== "pago") return;
        const itens = Object.keys(c.itens || {});
        if (!itens.length && c.card_id) itens.push(c.card_id);
        let faltando = false;
        itens.forEach(id => {
            if (revogados[id]) return; // o admin revogou: só volta se o admin liberar de novo
            ids[id] = true;
            if (lib[id] !== true) faltando = true;
        });
        // Pago mas ainda não gravado em jogos_liberados: pede ao Worker para gravar (libera senha e downloads)
        if (faltando && !reparoPixSolicitado[tx] && typeof PIX_WORKER_URL === "string") {
            reparoPixSolicitado[tx] = true;
            fetch(`${PIX_WORKER_URL}/pix/status/${encodeURIComponent(tx)}`).catch(() => {});
        }
    });
    return ids;
}

async function lerConteudoProtegido(cardId) {
    let ultimoErro = null;
    for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
            const snapshot = await database.ref(`cards_conteudo/${cardId}`).once('value');
            // Um nó inexistente retorna objeto vazio; uma falha de permissão é repassada
            // para a tela em vez de ser confundida com "conteúdo em liberação".
            return snapshot.exists() ? (snapshot.val() || {}) : {};
        } catch (e) {
            ultimoErro = e;
            const codigo = String((e && (e.code || e.message)) || "").toLowerCase();
            if (codigo.includes("permission_denied") || codigo.includes("permission denied")) throw e;
            console.warn('Falha temporária ao ler o conteúdo protegido', e && e.message);
            if (tentativa < 2) await new Promise(r => setTimeout(r, 700));
        }
    }
    throw ultimoErro || new Error("Não foi possível carregar o conteúdo protegido.");
}

function renderizarBibliotecaCliente(liberados) {
    bibliotecaIdsAtuais = liberados || {};
    if (!gridCardsCliente) return;
    const vaziaBib = document.getElementById('biblioteca-vazia');
    const ids = Object.keys(bibliotecaIdsAtuais);
    gridCardsCliente.innerHTML = "";
    if (vaziaBib) vaziaBib.style.display = ids.length ? "none" : "block";
    ids.forEach(cardId => {
        const base = (cacheCardsVitrine || {})[cardId];
        if (!base) return; // card ainda carregando ou removido pelo admin
        const cardElement = document.createElement('div');
        cardElement.className = 'game-card card-biblioteca';
        cardElement.innerHTML = `<div class="card-capa"><img src="${escapar(base.capa_url)}" alt="${escapar(base.titulo)}" loading="lazy"><span class="card-selo-liberado">✔ Liberada</span></div><div class="card-corpo"><h4>${escapar(base.titulo)}</h4></div>`;
        cardElement.addEventListener('contextmenu', (e) => { e.preventDefault(); return false; });
        cardElement.addEventListener('click', async () => {
            if (cardElement.dataset.abrindo === "1") return;
            if (bibliotecaIdsAtuais[cardId] !== true) {
                alert("⚠️ Esta atualização não está mais liberada na sua conta.");
                return;
            }

            cardElement.dataset.abrindo = "1";
            const idAbertura = ++aberturaCardAtual;
            // O modal fica em carregamento até a leitura protegida terminar.
            abrirModalJogo(Object.assign({}, base), false, cardId, true);

            try {
                const conteudo = await lerConteudoProtegido(cardId);
                const aindaEstaAberto = idAbertura === aberturaCardAtual &&
                    modalDetailsContainerGamer &&
                    modalDetailsContainerGamer.classList.contains('active') &&
                    modalDetailsContainerGamer.dataset.cardId === cardId;
                if (!aindaEstaAberto) return;

                if (bibliotecaIdsAtuais[cardId] !== true) {
                    fecharModalJogo();
                    alert("⚠️ Esta atualização não está mais liberada na sua conta.");
                    return;
                }

                abrirModalJogo(Object.assign({}, base, conteudo), false, cardId, false);
            } catch (e) {
                if (idAbertura !== aberturaCardAtual) return;
                console.error('Falha ao abrir card da biblioteca', e);
                const codigo = String((e && (e.code || e.message)) || "").toLowerCase();
                const semPermissao = codigo.includes("permission_denied") || codigo.includes("permission denied");
                const statusConteudo = document.getElementById('status-conteudo-card');
                if (statusConteudo) {
                    statusConteudo.style.display = "block";
                    statusConteudo.classList.add("erro");
                    statusConteudo.innerText = semPermissao
                        ? "🔒 O acesso ao conteúdo não foi reconhecido. Saia, entre novamente e confirme se o card continua liberado na sua conta."
                        : "❌ Não foi possível carregar os downloads e a senha. Verifique sua conexão e abra o card novamente.";
                }
            } finally {
                cardElement.dataset.abrindo = "";
            }
        });
        gridCardsCliente.appendChild(cardElement);
    });
}

function ouvirEConstruirMenuCliente() {
    const menuContainer = document.getElementById('area-menu-dinamico');
    const linksList = document.getElementById('container-links-menu');
    if (!linksList || !menuContainer) return;

    if (window.__menuOuvindo) return;
    window.__menuOuvindo = true;
    database.ref('configuracao_menu_json').on('value', snapshot => {
        linksList.innerHTML = "";
        const jsonString = snapshot.val() || "";
        if (!jsonString.trim()) { menuContainer.style.display = "none"; return; }
        try {
            const categorias = JSON.parse(jsonString);
            if (!Array.isArray(categorias) || categorias.length === 0) { menuContainer.style.display = "none"; return; }

            categorias.forEach(item => {
                const liCat = document.createElement('li');
                liCat.className = 'nav-dinamica-item';
                const aCat = document.createElement('a');
                aCat.className = 'nav-link-item';
                aCat.innerText = item.categoria;

                if (item.tipo === "link" && item.url_categoria) {
                    aCat.href = item.url_categoria;
                    if (item.nova_aba !== false) { aCat.target = "_blank"; aCat.rel = "noopener"; }
                } else if (item.tipo === "menu") {
                    aCat.href = "javascript:void(0);";
                    liCat.addEventListener('click', (e) => {
                        e.stopPropagation();
                        document.querySelectorAll('.nav-dinamica-item').forEach(el => { if (el !== liCat) el.classList.remove('submenu-visivel'); });
                        liCat.classList.toggle('submenu-visivel');
                    });
                }
                liCat.appendChild(aCat);

                if (item.tipo !== "link" && Array.isArray(item.subcategorias) && item.subcategorias.length > 0) {
                    const ulSub = document.createElement('ul');
                    ulSub.className = 'submenu-dinamico';
                    item.subcategorias.forEach(sub => {
                        const liSub = document.createElement('li');
                        const aSub = document.createElement('a');
                        aSub.innerText = sub.texto;
                        aSub.href = sub.url;
                        if (sub.nova_aba !== false) { aSub.target = "_blank"; aSub.rel = "noopener"; }
                        aSub.addEventListener('click', (e) => e.stopPropagation());
                        liSub.appendChild(aSub);
                        ulSub.appendChild(liSub);
                    });
                    liCat.appendChild(ulSub);
                }
                linksList.appendChild(liCat);
            });
            menuContainer.style.display = "block";
            verificarEncaixeDoMenu();
        } catch (e) { menuContainer.style.display = "none"; }
    });
}

// Hambúrguer apenas quando o menu não cabe horizontalmente
function verificarEncaixeDoMenu() {
    const menuContainer = document.getElementById('area-menu-dinamico');
    const linksList = document.getElementById('container-links-menu');
    if (!menuContainer || !linksList || menuContainer.style.display === "none") return;

    const estavaEmHamburguer = menuContainer.classList.contains('modo-hamburguer');
    menuContainer.classList.remove('modo-hamburguer', 'aberto');

    const cabe = linksList.scrollWidth <= menuContainer.clientWidth + 1;
    if (!cabe) {
        menuContainer.classList.add('modo-hamburguer');
        if (estavaEmHamburguer) menuContainer.classList.remove('aberto');
    }
}

const btnHamburguerMenu = document.getElementById('btn-hamburguer-menu');
if (btnHamburguerMenu) {
    btnHamburguerMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('area-menu-dinamico').classList.toggle('aberto');
    });
}
window.addEventListener('resize', () => {
    clearTimeout(window.__timerMenu);
    window.__timerMenu = setTimeout(verificarEncaixeDoMenu, 150);
});

document.addEventListener('click', () => {
    document.querySelectorAll('.nav-dinamica-item').forEach(el => el.classList.remove('submenu-visivel'));
});

function inicializarBotaoWhatsApp() {
    const whatsappNumero = WHATSAPP_SUPORTE;
    const btnWhats = document.getElementById('btn-whatsapp-flutuante');
    if (btnWhats) btnWhats.href = `https://api.whatsapp.com/send?phone=${whatsappNumero}&text=Ol%C3%A1,%20preciso%20de%20ajuda%20na%20%C3%81rea%20do%20Ouvinte!`;
}

// ==========================================================================
// SISTEMA DE ARRASTAR E SOLTAR (mouse + toque) PARA ORDENAÇÃO
// ==========================================================================
function tornarOrdenavel(container, seletorItem) {
    if (!container || container.dataset.ordenavel === "1") return;
    container.dataset.ordenavel = "1";
    container.dataset.seletorItem = seletorItem;

    container.addEventListener('pointerdown', (evento) => {
        const punho = evento.target.closest('.punho-arrasto');
        if (!punho || !container.contains(punho)) return;
        // Garante que o punho pertence a ESTE container (evita conflito entre
        // a lista de categorias e as listas de links dentro de cada categoria)
        if (punho.closest('[data-ordenavel="1"]') !== container) return;

        const item = punho.closest(seletorItem);
        if (!item || item.parentElement !== container) return;

        evento.preventDefault();
        evento.stopPropagation();
        try { punho.setPointerCapture(evento.pointerId); } catch (e) { /* ignora */ }
        item.classList.add('arrastando');

        const mover = (ev) => {
            const irmaos = Array.from(container.children).filter(el => el.matches(seletorItem) && el !== item);
            let referencia = null;
            for (const irmao of irmaos) {
                const r = irmao.getBoundingClientRect();
                if (ev.clientY < r.top + r.height / 2) { referencia = irmao; break; }
            }
            if (referencia) {
                if (referencia !== item.nextElementSibling) container.insertBefore(item, referencia);
            } else if (container.lastElementChild !== item) {
                container.appendChild(item);
            }
        };

        const soltar = () => {
            item.classList.remove('arrastando');
            try { punho.releasePointerCapture(evento.pointerId); } catch (e) { /* ignora */ }
            punho.removeEventListener('pointermove', mover);
            document.removeEventListener('pointermove', mover);
            punho.removeEventListener('pointerup', soltar);
            punho.removeEventListener('pointercancel', soltar);
            document.removeEventListener('pointerup', soltar);
            document.removeEventListener('pointercancel', soltar);
            renumerarOrdem(container);
        };

        punho.addEventListener('pointermove', mover);
        document.addEventListener('pointermove', mover);
        punho.addEventListener('pointerup', soltar);
        punho.addEventListener('pointercancel', soltar);
        // Segurança: se o ponteiro for solto fora do punho, finaliza mesmo assim
        document.addEventListener('pointerup', soltar);
        document.addEventListener('pointercancel', soltar);
    });

    // Ordenação por número digitado
    container.addEventListener('input', (ev) => {
        const campo = ev.target.closest('.input-ordem');
        if (!campo || campo.closest('[data-ordenavel="1"]') !== container) return;
        clearTimeout(campo.__timerOrdem);
        campo.__timerOrdem = setTimeout(() => aplicarOrdemDigitada(container, campo), 350);
    });
    container.addEventListener('change', (ev) => {
        const campo = ev.target.closest('.input-ordem');
        if (!campo || campo.closest('[data-ordenavel="1"]') !== container) return;
        clearTimeout(campo.__timerOrdem);
        aplicarOrdemDigitada(container, campo);
    });
}

// Reescreve os números 1..N na ordem visual atual
function renumerarOrdem(container) {
    if (!container) return;
    const seletorItem = container.dataset.seletorItem;
    if (!seletorItem) return;
    Array.from(container.children)
        .filter(el => el.matches(seletorItem))
        .forEach((el, indice) => {
            const campo = el.querySelector(':scope .input-ordem');
            if (campo) campo.value = indice + 1;
        });
}

// Move o item para a posição digitada pelo usuário
function aplicarOrdemDigitada(container, campo) {
    const seletorItem = container.dataset.seletorItem;
    if (!seletorItem) return;
    const item = campo.closest(seletorItem);
    if (!item || item.parentElement !== container) return;

    const itens = Array.from(container.children).filter(el => el.matches(seletorItem));
    const total = itens.length;
    let destino = parseInt(campo.value, 10);
    if (isNaN(destino)) return;
    if (destino < 1) destino = 1;
    if (destino > total) destino = total;

    const restantes = itens.filter(el => el !== item);
    const referencia = restantes[destino - 1] || null;
    if (referencia) container.insertBefore(item, referencia);
    else container.appendChild(item);

    const foco = document.activeElement === campo;
    renumerarOrdem(container);
    if (foco) { campo.value = destino; campo.focus(); campo.select(); }
    item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ==========================================================================
// CONSTRUTOR VISUAL DO MENU (ADMIN)
// ==========================================================================
function ouvirEPovoarMenuVisualAdmin() {
    const containerVisual = document.getElementById('construtor-menu-visual-container');
    if (!containerVisual) return;
    database.ref('configuracao_menu_json').once('value', snapshot => {
        containerVisual.innerHTML = "";
        const rawJson = snapshot.val() || "";
        tornarOrdenavel(containerVisual, '.bloco-categoria-visual');
        if (!rawJson.trim()) return;
        try {
            const categoriasData = JSON.parse(rawJson);
            if (Array.isArray(categoriasData)) {
                categoriasData.forEach(cat => {
                    adicionarBlocoCategoriaVisual(cat.categoria, cat.subcategorias, cat.tipo || "menu", cat.url_categoria || "", cat.nova_aba !== false);
                });
            }
        } catch (e) { /* json inválido */ }
    });
}

function adicionarBlocoCategoriaVisual(nomeCategoria = "", subcategoriasArr = [], tipoCategoria = "menu", urlCategoria = "", novaAba = true) {
    const containerVisual = document.getElementById('construtor-menu-visual-container');
    if (!containerVisual) return;
    tornarOrdenavel(containerVisual, '.bloco-categoria-visual');

    const blocoId = 'cat-' + Date.now() + Math.floor(Math.random() * 1000);
    const divBloco = document.createElement('div');
    divBloco.className = 'bloco-categoria-visual';
    divBloco.id = blocoId;
    divBloco.innerHTML = `
        <div style="display: flex; gap: 8px; margin-bottom: 5px; align-items:center;">
            <span class="punho-arrasto" title="Arraste para reordenar">⠿</span>
            <input type="number" min="1" class="input-ordem" title="Digite a posição do menu" placeholder="Nº">
            <input type="text" class="input-nome-categoria" placeholder="Título da Categoria" value="${escapar(nomeCategoria)}" style="margin-bottom:0; font-weight:bold; border-color:#00a3c4;">
            <button type="button" onclick="removerBlocoCategoriaVisual('${blocoId}')" class="btn-sair" style="margin-top:0; padding:6px 12px; height:38px;">Deletar</button>
        </div>
        <div class="radio-tipo-container">
            <label><input type="radio" name="tipo-${blocoId}" value="menu" ${tipoCategoria === "menu" ? "checked" : ""} onclick="alternarTipoCategoriaVisual('${blocoId}')"> 📁 Menu Retrátil</label>
            <label><input type="radio" name="tipo-${blocoId}" value="link" ${tipoCategoria === "link" ? "checked" : ""} onclick="alternarTipoCategoriaVisual('${blocoId}')"> 🔗 Link Direto</label>
        </div>
        <div class="container-url-categoria-direta" style="display: ${tipoCategoria === "link" ? "block" : "none"}; margin-bottom: 10px;">
            <input type="url" class="input-url-categoria" placeholder="URL de Destino" value="${escapar(urlCategoria)}" style="margin-bottom:8px; border-color:#00a3c4;">
            <label class="opcao-inline"><input type="checkbox" class="check-nova-aba-categoria" ${novaAba ? "checked" : ""}> Abrir em outra aba</label>
        </div>
        <div class="wrapper-subcategorias-area" style="display: ${tipoCategoria === "menu" ? "block" : "none"};">
            <div class="container-subcategorias-rows" style="padding-left: 15px; border-left: 2px dashed #d6dde5;"></div>
            <button type="button" onclick="adicionarLinhaSubcategoriaVisual('${blocoId}')" class="btn-link" style="color:#00a3c4; margin-top: 5px; font-size: 0.8rem; text-align: left; display:block;">+ Adicionar Link</button>
        </div>
    `;
    containerVisual.appendChild(divBloco);
    renumerarOrdem(containerVisual);

    const rows = divBloco.querySelector('.container-subcategorias-rows');
    tornarOrdenavel(rows, '.linha-subcategoria-visual');

    if (subcategoriasArr && subcategoriasArr.length > 0) {
        subcategoriasArr.forEach(sub => adicionarLinhaSubcategoriaVisual(blocoId, sub.texto, sub.url, sub.nova_aba !== false));
    }
}

function alternarTipoCategoriaVisual(blocoId) {
    const bloco = document.getElementById(blocoId);
    if (!bloco) return;
    const tipo = bloco.querySelector(`input[name="tipo-${blocoId}"]:checked`).value;
    const areaSub = bloco.querySelector('.wrapper-subcategorias-area');
    const areaUrlDireta = bloco.querySelector('.container-url-categoria-direta');
    if (tipo === 'link') {
        if (areaSub) areaSub.style.display = 'none';
        if (areaUrlDireta) areaUrlDireta.style.display = 'block';
    } else {
        if (areaSub) areaSub.style.display = 'block';
        if (areaUrlDireta) areaUrlDireta.style.display = 'none';
    }
}

function adicionarLinhaSubcategoriaVisual(blocoId, txtLink = "", urlLink = "", novaAba = true) {
    const bloco = document.getElementById(blocoId);
    if (!bloco) return;
    const containerRows = bloco.querySelector('.container-subcategorias-rows');
    if (!containerRows) return;
    tornarOrdenavel(containerRows, '.linha-subcategoria-visual');

    const rowId = 'row-' + Date.now() + Math.floor(Math.random() * 1000);
    const divRow = document.createElement('div');
    divRow.className = 'linha-subcategoria-visual';
    divRow.id = rowId;
    divRow.innerHTML = `
        <span class="punho-arrasto" title="Arraste para reordenar">⠿</span>
        <input type="number" min="1" class="input-ordem" title="Digite a posição do link" placeholder="Nº">
        <input type="text" class="sub-txt" placeholder="Texto" value="${escapar(txtLink)}" style="flex: 1;">
        <input type="url" class="sub-url" placeholder="URL" value="${escapar(urlLink)}" style="flex: 1.5;">
        <label class="opcao-inline" style="margin:0;"><input type="checkbox" class="check-nova-aba-sub" ${novaAba ? "checked" : ""}> nova aba</label>
        <button type="button" onclick="removerLinhaSubcategoriaVisual('${rowId}')" class="btn-sair" style="background:#fdecec; color:#d63a3a; margin-top:0; border:1px solid #d63a3a; height:38px; padding:0 10px;">Excluir</button>
    `;
    containerRows.appendChild(divRow);
    renumerarOrdem(containerRows);
}

const btnSalvarVisualMenu = document.getElementById('btn-salvar-visual-menu');
if (btnSalvarVisualMenu) {
    btnSalvarVisualMenu.addEventListener('click', async () => {
        const blocos = document.querySelectorAll('.bloco-categoria-visual');
        const estruturaMenuFinal = [];
        let dadosValidos = true;

        blocos.forEach(bloco => {
            const nomeCat = bloco.querySelector('.input-nome-categoria').value.trim();
            if (!nomeCat) return;
            const tipoSelecionado = bloco.querySelector(`input[name="tipo-${bloco.id}"]:checked`).value;
            const urlCategoriaDireta = bloco.querySelector('.input-url-categoria').value.trim();
            const novaAbaCategoria = bloco.querySelector('.check-nova-aba-categoria').checked;
            const subcategorias = [];

            if (tipoSelecionado === "link") {
                if (!urlCategoriaDireta) dadosValidos = false;
            } else {
                bloco.querySelectorAll('.linha-subcategoria-visual').forEach(linha => {
                    const txt = linha.querySelector('.sub-txt').value.trim();
                    const url = linha.querySelector('.sub-url').value.trim();
                    const nova = linha.querySelector('.check-nova-aba-sub').checked;
                    if (txt && url) subcategorias.push({ texto: txt, url: url, nova_aba: nova });
                    else if (txt || url) dadosValidos = false;
                });
            }

            estruturaMenuFinal.push({
                categoria: nomeCat,
                tipo: tipoSelecionado,
                url_categoria: tipoSelecionado === "link" ? urlCategoriaDireta : "",
                nova_aba: novaAbaCategoria,
                subcategorias: tipoSelecionado === "menu" ? subcategorias : []
            });
        });

        if (!dadosValidos) { alert("⚠️ Existem campos incompletos no construtor."); return; }
        try {
            await database.ref('configuracao_menu_json').set(estruturaMenuFinal.length > 0 ? JSON.stringify(estruturaMenuFinal, null, 2) : "");
            alert("🚀 Menu Horizontal atualizado com sucesso!");
        } catch (e) { alert("Erro: " + e.message); }
    });
}

function removerLinhaSubcategoriaVisual(rowId) {
    const linha = document.getElementById(rowId);
    if (!linha) return;
    const pai = linha.parentElement;
    linha.remove();
    renumerarOrdem(pai);
}

async function removerBlocoCategoriaVisual(blocoId) {
    if (await confirmarHub("⚠️ Deseja deletar toda essa categoria?")) {
        const elem = document.getElementById(blocoId);
        const pai = elem ? elem.parentElement : null;
        if (elem) elem.remove();
        renumerarOrdem(pai);
    }
}

// ==========================================================================
// FORMULÁRIO DE CARDS (COM PIX COPIA E COLA + QR CODE)
// ==========================================================================
const btnEscolherQrCard = document.getElementById('btn-escolher-qr-card');
const inputQrCard = document.getElementById('input-qr-card');
const previewQrCard = document.getElementById('preview-qr-card');
const statusQrCard = document.getElementById('status-qr-card');

if (btnEscolherQrCard && inputQrCard) {
    btnEscolherQrCard.addEventListener('click', () => inputQrCard.click());
    inputQrCard.addEventListener('change', async (e) => {
        const arquivo = e.target.files && e.target.files[0];
        if (!arquivo) return;
        try {
            statusQrCard.innerText = "Convertendo imagem...";
            qrCodeBase64Temp = await converterImagemParaBase64(arquivo, 600, true);
            previewQrCard.src = qrCodeBase64Temp;
            statusQrCard.innerText = "✅ QR Code convertido em base64 (1:1).";
        } catch (erro) {
            qrCodeBase64Temp = "";
            statusQrCard.innerText = "❌ " + erro.message;
        }
    });
}
const btnRemoverQrCard = document.getElementById('btn-remover-qr-card');
if (btnRemoverQrCard) {
    btnRemoverQrCard.addEventListener('click', () => {
        qrCodeBase64Temp = "";
        if (previewQrCard) previewQrCard.src = "";
        if (inputQrCard) inputQrCard.value = "";
        if (statusQrCard) statusQrCard.innerText = "Nenhuma imagem carregada.";
    });
}

const formCriarCard = document.getElementById('form-criar-card');
if (formCriarCard) {
    formCriarCard.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idEdicao = document.getElementById('card-id-edicao').value;
        const botoes = [];
        for (let i = 1; i <= 4; i++) {
            const txt = document.getElementById(`btn-txt-${i}`).value.trim();
            const url = document.getElementById(`btn-url-${i}`).value.trim();
            if (txt && url) botoes.push({ texto: txt, url: url });
        }

        const dadosCard = {
            titulo: document.getElementById('card-titulo').value.trim(),
            capa_url: document.getElementById('card-capa').value.trim(),
            descricao: document.getElementById('card-descricao').value.trim(),
            preco: document.getElementById('card-preco').value.trim(),
            pix: document.getElementById('card-pix').value.trim(),
            pix_copia_cola: document.getElementById('card-pix-copia-cola').value.trim(),
            pix_chave_qr: document.getElementById('card-pix-chave-qr').value.trim(),
            pix_nome_recebedor: document.getElementById('card-pix-nome-recebedor').value.trim(),
            pix_valor: document.getElementById('card-pix-valor').value.trim(),
            pix_identificador: document.getElementById('card-pix-identificador').value.trim(),
            pix_cidade: document.getElementById('card-pix-cidade').value.trim(),
            pix_qr_base64: qrCodeBase64Temp || ""
        };
        // Downloads e senha ficam em cards_conteudo (só quem comprou consegue ler)
        const conteudoProtegido = {
            senha_patch: document.getElementById('card-senha-patch').value.trim(),
            botoes: botoes
        };

        try {
            // Gravação atômica: nunca deixa o card público sem seus downloads/senha.
            const idCard = idEdicao || database.ref('cards_disponiveis').push().key;
            if (!idCard) throw new Error("Não foi possível gerar o identificador do card.");
            const lote = {};
            lote[`cards_disponiveis/${idCard}`] = dadosCard;
            lote[`cards_conteudo/${idCard}`] = conteudoProtegido;
            await database.ref().update(lote);

            if (idEdicao) {
                await registrarEventoTemporada('card_editado', { titulo: dadosCard.titulo, valor: dadosCard.preco });
                alert("🔄 Card atualizado!");
            } else {
                await registrarEventoTemporada('card_criado', { titulo: dadosCard.titulo, valor: dadosCard.preco });
                alert("🎯 Novo Card criado!");
            }
            cancelarEdicaoCard();
        } catch (error) { alert("Erro: " + error.message); }
    });
}

// ==========================================================================
// PAGINAÇÃO GENÉRICA (5 itens por página, 3 números visíveis + setas)
// ==========================================================================
const ITENS_POR_PAGINA = 5;
const paginasAtuais = {};
function paginarLista(container, paginador, chave, filtroItem) {
    if (!container || !paginador) return;
    const todos = Array.from(container.children).filter(el => el.classList.contains('user-item'));
    const visiveis = todos.filter(el => !filtroItem || filtroItem(el));
    todos.forEach(el => { el.style.display = "none"; });
    const vazioBusca = container.querySelector('.vazio-busca');
    if (vazioBusca) vazioBusca.remove();
    const total = Math.max(1, Math.ceil(visiveis.length / ITENS_POR_PAGINA));
    let pagina = Math.min(Math.max(1, paginasAtuais[chave] || 1), total);
    paginasAtuais[chave] = pagina;
    visiveis.slice((pagina - 1) * ITENS_POR_PAGINA, pagina * ITENS_POR_PAGINA).forEach(el => { el.style.display = ""; });
    if (todos.length && !visiveis.length) {
        const p = document.createElement('p');
        p.className = 'vazio-lista vazio-busca';
        p.innerText = 'Nenhum resultado para a pesquisa.';
        container.appendChild(p);
    }
    paginador.innerHTML = "";
    if (total <= 1) return;
    const irPara = (n) => { paginasAtuais[chave] = n; paginarLista(container, paginador, chave, filtroItem); };
    const criarBotao = (rotulo, destino, ativo, titulo) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-pagina' + (ativo ? ' ativa' : '');
        b.innerText = rotulo;
        if (titulo) b.title = titulo;
        b.addEventListener('click', () => irPara(destino));
        paginador.appendChild(b);
    };
    let inicio = Math.max(1, pagina - 1);
    let fim = Math.min(total, inicio + 2);
    inicio = Math.max(1, fim - 2);
    if (inicio > 1) criarBotao('‹', pagina - 1, false, 'Página anterior');
    for (let n = inicio; n <= fim; n++) criarBotao(String(n), n, n === pagina);
    if (fim < total) criarBotao('›', pagina + 1, false, 'Próxima página');
}

let buscaCardsAdmin = "";
function aplicarPaginacaoCards() {
    paginarLista(listaCardsCriados, document.getElementById('paginacao-cards'), 'cards',
        el => !buscaCardsAdmin || (el.dataset.busca || "").includes(buscaCardsAdmin));
}
const buscaCardsInput = document.getElementById('busca-cards-admin');
if (buscaCardsInput) {
    buscaCardsInput.addEventListener('input', (e) => {
        buscaCardsAdmin = e.target.value.trim().toLowerCase();
        paginasAtuais.cards = 1;
        aplicarPaginacaoCards();
    });
}

function ouvirCardsGlobaisAdmin() {
    if (!listaCardsCriados) return;
    escutar('cards_disponiveis', 'value', snapshot => {
        cacheCardsAdmin = snapshot.val() || {};
        listaCardsCriados.innerHTML = "";
        const cards = snapshot.val();
        if (!cards) { listaCardsCriados.innerHTML = `<p class="vazio-lista">Nenhum card cadastrado.</p>`; aplicarPaginacaoCards(); return; }
        Object.keys(cards).forEach(id => {
            const div = document.createElement('div');
            div.className = 'user-item';
            div.style.borderLeft = "3px solid #00a3c4";
            div.dataset.busca = `${cards[id].titulo || ""} ${cards[id].preco || ""}`.toLowerCase();
            div.innerHTML = `
                <div style="display:flex; gap:10px; align-items:center;">
                    <img src="${escapar(cards[id].capa_url)}" style="width:40px; height:50px; object-fit:cover; border-radius:4px;">
                    <div>
                        <p style="margin:0; font-weight:bold; color: #2b2f36;">${escapar(cards[id].titulo)}</p>
                        <p style="margin:2px 0 0 0; font-size:0.75rem; color:#00a3c4;">${escapar(cards[id].preco || 'R$ 10,00')}</p>
                        <p style="margin:2px 0 0 0; font-size:0.7rem; color:#5d6672;">
                            ${cards[id].pix_copia_cola ? "🧾 Copia e Cola" : "—"} · ${cards[id].pix_qr_base64 ? "📷 QR Code" : "sem QR"}
                        </p>
                    </div>
                </div>
                <div style="display:flex; gap:5px; margin-top:10px;">
                    <button class="btn-visualizar-comprovante" style="margin:0; background:#e3f6fa; border-color:#00a3c4; color:#00a3c4;" onclick="carregarCardParaEdicao('${id}')">✏️ Editar</button>
                    <button class="btn-visualizar-comprovante" style="margin:0; background:#fdecec; border-color:#d63a3a; color:#d63a3a;" onclick="deletarCardDoSistema('${id}')">🗑️ Apagar</button>
                </div>
            `;
            listaCardsCriados.appendChild(div);
        });
        aplicarPaginacaoCards();
    });
}

function carregarCardParaEdicao(id) {
    Promise.all([database.ref(`cards_disponiveis/${id}`).once('value'), database.ref(`cards_conteudo/${id}`).once('value')]).then(([snapshot, snapConteudo]) => {
        const base = snapshot.val();
        if (!base) return;
        const card = Object.assign({}, base, snapConteudo.val() || {});
        abrirAbaAdmin('cards');
        document.getElementById('card-id-edicao').value = id;
        setTimeout(() => {
            const alvo = document.getElementById('titulo-form-card') || document.getElementById('form-criar-card');
            if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const campo = document.getElementById('card-titulo');
            if (campo) campo.focus({ preventScroll: true });
        }, 50);
        document.getElementById('card-titulo').value = card.titulo;
        document.getElementById('card-capa').value = card.capa_url;
        document.getElementById('card-descricao').value = card.descricao;
        document.getElementById('card-preco').value = card.preco || "";
        document.getElementById('card-pix').value = card.pix || "";
        document.getElementById('card-pix-copia-cola').value = card.pix_copia_cola || "";
        document.getElementById('card-pix-chave-qr').value = card.pix_chave_qr || "";
        document.getElementById('card-pix-nome-recebedor').value = card.pix_nome_recebedor || "";
        document.getElementById('card-pix-valor').value = card.pix_valor || "";
        document.getElementById('card-pix-identificador').value = card.pix_identificador || "";
        document.getElementById('card-pix-cidade').value = card.pix_cidade || "";
        document.getElementById('card-senha-patch').value = card.senha_patch || "";

        qrCodeBase64Temp = card.pix_qr_base64 || "";
        if (previewQrCard) previewQrCard.src = qrCodeBase64Temp;
        if (statusQrCard) statusQrCard.innerText = qrCodeBase64Temp ? "QR Code carregado deste card." : "Nenhuma imagem carregada.";

        for (let i = 1; i <= 4; i++) {
            document.getElementById(`btn-txt-${i}`).value = "";
            document.getElementById(`btn-url-${i}`).value = "";
        }
        const botoesEdicao = Array.isArray(card.botoes) ? card.botoes : Object.values(card.botoes || {});
        botoesEdicao.forEach((btn, index) => {
            if (index > 3 || !btn) return;
            document.getElementById(`btn-txt-${index + 1}`).value = btn.texto || "";
            document.getElementById(`btn-url-${index + 1}`).value = btn.url || "";
        });
        document.getElementById('titulo-form-card').innerText = "✏️ Editando Card";
        document.getElementById('btn-cancelar-edicao').style.display = "block";
        document.getElementById('btn-salvar-card').innerText = "ATUALIZAR CARD";
    });
}

function cancelarEdicaoCard() {
    const hiddenId = document.getElementById('card-id-edicao');
    if (hiddenId) hiddenId.value = "";
    if (formCriarCard) formCriarCard.reset();
    qrCodeBase64Temp = "";
    if (previewQrCard) previewQrCard.src = "";
    if (statusQrCard) statusQrCard.innerText = "Nenhuma imagem carregada.";
    document.getElementById('titulo-form-card').innerText = "Criar Novo Card de Atualização";
    document.getElementById('btn-cancelar-edicao').style.display = "none";
    document.getElementById('btn-salvar-card').innerText = "SALVAR CARD";
}
const btnCancelarEdicao = document.getElementById('btn-cancelar-edicao');
if (btnCancelarEdicao) btnCancelarEdicao.addEventListener('click', cancelarEdicaoCard);

async function deletarCardDoSistema(id) {
    if (await confirmarHub("⚠️ Deseja apagar este card?")) {
        await database.ref(`cards_disponiveis/${id}`).remove();
        await database.ref(`cards_conteudo/${id}`).remove();
        alert("Card excluído.");
    }
}

const btnExportarCards = document.getElementById('btn-exportar-cards');
if (btnExportarCards) {
    btnExportarCards.addEventListener('click', () => {
        Promise.all([database.ref('cards_disponiveis').once('value'), database.ref('cards_conteudo').once('value')]).then(([snapshot, snapConteudo]) => {
            const base = snapshot.val();
            if (!base) return alert("Vazio.");
            const conteudo = snapConteudo.val() || {};
            const data = {};
            Object.keys(base).forEach(id => { data[id] = Object.assign({}, base[id], conteudo[id] || {}); });
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'backup-cards.json';
            a.click();
        });
    });
}

// ==========================================================================
// PAINEL ADMIN EM MODAL COM ABAS
// ==========================================================================
function abrirAbaAdmin(nomeAba) {
    if (modalPainelAdmin) modalPainelAdmin.classList.add('active');
    document.querySelectorAll('#barra-abas-admin .tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.abaAdmin === nomeAba);
    });
    document.querySelectorAll('.pane-admin').forEach(pane => pane.classList.remove('active'));
    const alvo = document.getElementById('aba-admin-' + nomeAba);
    if (alvo) alvo.classList.add('active');

    if (nomeAba === 'relatorios') renderizarRelatorios();
    if (nomeAba === 'pagamentos') renderizarConferenciaPagamentos();
    if (nomeAba === 'mensagens') popularSelectDestinatariosAdmin();
    if (nomeAba === 'temporadas') renderizarPainelTemporadas();
    if (nomeAba === 'novidades') renderizarNovidadesAdmin();
}

document.querySelectorAll('#barra-abas-admin .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => abrirAbaAdmin(btn.dataset.abaAdmin));
});
document.querySelectorAll('.btn-atalho-admin').forEach(btn => {
    btn.addEventListener('click', () => abrirAbaAdmin(btn.dataset.abrirAba));
});
const btnAbrirPainelAdmin = document.getElementById('btn-abrir-painel-admin');
if (btnAbrirPainelAdmin) btnAbrirPainelAdmin.addEventListener('click', () => abrirAbaAdmin('cards'));
const btnFecharPainelAdmin = document.getElementById('btn-fechar-painel-admin');
if (btnFecharPainelAdmin) btnFecharPainelAdmin.addEventListener('click', () => modalPainelAdmin.classList.remove('active'));

function iniciarAmbienteAdmin() {
    inicializarPainelAdmin();
    ouvirCardsGlobaisAdmin();
    ouvirEPovoarMenuVisualAdmin();
    ouvirSugestoesAdmin();
    iniciarModuloTemporadas();
    iniciarModuloNovidadesAdmin();

    escutar('usuarios', 'value', snapshot => {
        cacheUsuariosAdmin = snapshot.val() || {};
        renderizarKpisDashboard();
        renderizarConferenciaPagamentos();
        if (document.getElementById('aba-admin-relatorios').classList.contains('active')) renderizarRelatorios();
        popularSelectDestinatariosAdmin();
    });
}

// KPIs
function calcularMetricas() {
    const usuarios = cacheUsuariosAdmin || {};
    const cards = cacheCardsAdmin || {};
    let totalUsuarios = 0, totalPagos = 0, pedidosPendentes = 0, patchesVendidos = 0, faturamento = 0;
    let novos7 = 0, novos30 = 0;
    const agora = Date.now();
    const vendasPorPatch = {};

    Object.keys(usuarios).forEach(uid => {
        const u = usuarios[uid];
        if (!u || u.email === EMAIL_ADMIN) return;
        totalUsuarios++;
        if (u.status_cadastro === "pago") totalPagos++;
        if (u.pedidos) pedidosPendentes += Object.keys(u.pedidos).length;
        if (u.data_cadastro) {
            const dias = (agora - u.data_cadastro) / 86400000;
            if (dias <= 7) novos7++;
            if (dias <= 30) novos30++;
        }
        const liberadosIds = u.jogos_liberados || {};
        Object.keys(liberadosIds).forEach(cardId => {
            if (liberadosIds[cardId] !== true) return;
            patchesVendidos++;
            const card = cards[cardId];
            const valor = precoParaNumero(card && card.preco);
            faturamento += valor;
            const nome = card ? card.titulo : `Card removido (${cardId.slice(-6)})`;
            if (!vendasPorPatch[nome]) vendasPorPatch[nome] = { qtd: 0, total: 0 };
            vendasPorPatch[nome].qtd++;
            vendasPorPatch[nome].total += valor;
        });
    });

    return { totalUsuarios, totalPagos, pedidosPendentes, patchesVendidos, faturamento, novos7, novos30, vendasPorPatch, totalCards: Object.keys(cards).length };
}

function montarKpis(container, itens) {
    if (!container) return;
    container.innerHTML = itens.map(i => `
        <div class="kpi-card ${i.classe || ''}">
            <span>${escapar(i.rotulo)}</span>
            <strong>${escapar(i.valor)}</strong>
        </div>`).join("");
}

function renderizarKpisDashboard() {
    const m = calcularMetricas();
    montarKpis(document.getElementById('grid-kpis-dashboard'), [
        { rotulo: "Faturamento da temporada", valor: formatarMoeda(m.faturamento) },
        { rotulo: "Atualizações vendidas", valor: m.patchesVendidos },
        { rotulo: "Comprovantes pendentes", valor: m.pedidosPendentes, classe: m.pedidosPendentes ? "alerta" : "" },
        { rotulo: "Usuários cadastrados", valor: m.totalUsuarios },
        { rotulo: "Novos (7 dias)", valor: m.novos7 },
        { rotulo: "Cards no catálogo", valor: m.totalCards }
    ]);
}

function renderizarRelatorios() {
    const m = calcularMetricas();
    montarKpis(document.getElementById('grid-kpis-relatorios'), [
        { rotulo: "Faturamento", valor: formatarMoeda(m.faturamento) },
        { rotulo: "Atualizações vendidas", valor: m.patchesVendidos },
        { rotulo: "Ticket médio", valor: formatarMoeda(m.patchesVendidos ? m.faturamento / m.patchesVendidos : 0) },
        { rotulo: "Ouvintees pagantes", valor: m.totalPagos },
        { rotulo: "Novos em 30 dias", valor: m.novos30 },
        { rotulo: "Pendências", valor: m.pedidosPendentes, classe: m.pedidosPendentes ? "alerta" : "" }
    ]);

    const tabelaVendas = document.getElementById('tabela-vendas-patch');
    const linhas = Object.keys(m.vendasPorPatch).sort((a, b) => m.vendasPorPatch[b].qtd - m.vendasPorPatch[a].qtd);
    tabelaVendas.innerHTML = linhas.length ? `
        <table><thead><tr><th>Atualização</th><th>Qtd</th><th>Receita</th></tr></thead><tbody>
        ${linhas.map(n => `<tr><td>${escapar(n)}</td><td>${m.vendasPorPatch[n].qtd}</td><td>${formatarMoeda(m.vendasPorPatch[n].total)}</td></tr>`).join("")}
        </tbody></table>` : `<p class="vazio-lista">Nenhuma venda registrada.</p>`;

    const usuarios = cacheUsuariosAdmin || {};
    const listaUsuarios = Object.keys(usuarios)
        .filter(uid => usuarios[uid] && usuarios[uid].email !== EMAIL_ADMIN)
        .sort((a, b) => (usuarios[b].data_cadastro || 0) - (usuarios[a].data_cadastro || 0))
        .slice(0, 20);
    document.getElementById('tabela-novos-usuarios').innerHTML = listaUsuarios.length ? `
        <table><thead><tr><th>Ouvinte</th><th>E-mail</th><th>Cadastro</th><th>Atualizações</th></tr></thead><tbody>
        ${listaUsuarios.map(uid => {
            const u = usuarios[uid];
            const qtd = Object.keys(u.jogos_liberados || {}).length;
            return `<tr><td>${escapar(u.nome + " " + (u.sobrenome || ""))}</td><td>${escapar(u.email)}</td><td>${formatarData(u.data_cadastro)}</td><td>${qtd}</td></tr>`;
        }).join("")}
        </tbody></table>` : `<p class="vazio-lista">Nenhum usuário cadastrado.</p>`;
}

const btnExportarRelatorio = document.getElementById('btn-exportar-relatorio');
if (btnExportarRelatorio) {
    btnExportarRelatorio.addEventListener('click', () => {
        const usuarios = cacheUsuariosAdmin || {};
        const cards = cacheCardsAdmin || {};
        const linhas = [["Ouvinte", "Email", "WhatsApp", "Status", "Cadastro", "Atualizações", "Valor total"]];
        Object.keys(usuarios).forEach(uid => {
            const u = usuarios[uid];
            if (!u || u.email === EMAIL_ADMIN) return;
            const liberadosIds = Object.keys(u.jogos_liberados || {});
            const total = liberadosIds.reduce((soma, id) => soma + precoParaNumero(cards[id] && cards[id].preco), 0);
            const nomesJogos = liberadosIds.map(id => (cards[id] ? cards[id].titulo : id)).join(" | ");
            linhas.push([`${u.nome} ${u.sobrenome || ""}`, u.email, u.whatsapp || "", u.status_cadastro || "", formatarData(u.data_cadastro), nomesJogos, total.toFixed(2)]);
        });
        const csv = linhas.map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'relatorio-temporada.csv';
        a.click();
    });
}

// Conferência de pagamentos
function renderizarConferenciaPagamentos() {
    const lista = document.getElementById('lista-conferencia-pagamentos');
    if (!lista) return;
    const usuarios = cacheUsuariosAdmin || {};
    const cards = cacheCardsAdmin || {};
    let totalPendentes = 0, valorPendente = 0;
    let html = "";

    Object.keys(usuarios).forEach(uid => {
        const u = usuarios[uid];
        if (!u || u.email === EMAIL_ADMIN || !u.pedidos) return;
        Object.keys(u.pedidos).forEach(pedidoId => {
            const pedido = u.pedidos[pedidoId];
            const idsItens = idsDoPedido(pedido);
            const titulos = idsItens.map(id => cards[id] ? cards[id].titulo : 'Card removido').join(", ");
            const valorPedido = pedido.valor_total ? Number(pedido.valor_total) : idsItens.reduce((s, id) => s + precoParaNumero(cards[id] && cards[id].preco), 0);
            const card = { titulo: titulos, preco: formatarMoeda(valorPedido) };
            totalPendentes++;
            valorPendente += valorPedido;
            const temComprovante = pedido.comprovante_base64 && pedido.comprovante_base64.length > 10;
            html += `
                <div class="user-item" style="border-left:4px solid ${temComprovante ? '#c08a00' : '#d63a3a'};">
                    <div class="user-info">
                        <p><strong>Ouvinte:</strong> ${escapar(u.nome)} ${escapar(u.sobrenome || "")}</p>
                        <p><strong>E-mail:</strong> ${escapar(u.email)}</p>
                        <p><strong>WhatsApp:</strong> ${escapar(u.whatsapp || 'Não cadastrado')}</p>
                        <p><strong>Itens (${idsItens.length}):</strong> ${escapar(card.titulo)} — <strong>${escapar(card.preco)}</strong></p>
                        <p><strong>Enviado em:</strong> ${formatarData(pedido.timestamp)}</p>
                    </div>
                    ${temComprovante
                        ? `<button class="btn-visualizar-comprovante" onclick="abrirComprovantePedidoNovaAba('${uid}','${pedidoId}')">👁️ Conferir comprovante</button>`
                        : `<p style="color:#d63a3a; font-size:0.8rem;">Sem arquivo anexado.</p>`}
                    <button class="btn-inject" onclick="marcarPagamentoValido('${uid}','${pedidoId}','${pedido.id_card_comprado}')">✅ Marcar como VÁLIDO e liberar atualização</button>
                    <button class="btn-sair" style="width:100%; margin-top:6px; background:#fff4f4; border:1px dashed #d63a3a; color:#d64545;" onclick="marcarPagamentoInvalido('${uid}','${pedidoId}')">❌ Marcar como inválido</button>
                </div>`;
        });
    });

    montarKpis(document.getElementById('grid-kpis-pagamentos'), [
        { rotulo: "Comprovantes na fila", valor: totalPendentes, classe: totalPendentes ? "alerta" : "" },
        { rotulo: "Valor em conferência", valor: formatarMoeda(valorPendente) }
    ]);
    lista.innerHTML = html || `<p class="vazio-lista">Nenhum comprovante aguardando conferência. ✅</p>`;
}

function idsDoPedido(pedido) {
    if (!pedido) return [];
    const ids = Object.keys(pedido.itens || {});
    if (!ids.length && pedido.id_card_comprado) ids.push(pedido.id_card_comprado);
    return ids;
}

async function marcarPagamentoValido(uid, pedidoId, cardId) {
    if (!await confirmarHub("Confirmar que o comprovante é VÁLIDO e liberar as atualizações do pedido?")) return;
    try {
        const usuario = cacheUsuariosAdmin[uid] || {};
        const pedido = (usuario.pedidos || {})[pedidoId] || { id_card_comprado: cardId };
        const ids = idsDoPedido(pedido);
        const titulos = ids.map(id => cacheCardsAdmin[id] ? cacheCardsAdmin[id].titulo : id).join(", ");
        const card = { titulo: titulos, preco: pedido.valor_total ? formatarMoeda(Number(pedido.valor_total)) : "" };
        const lote = {};
        ids.forEach(id => { lote[`usuarios/${uid}/jogos_liberados/${id}`] = true; lote[`usuarios/${uid}/acessos_revogados/${id}`] = null; });
        lote[`usuarios/${uid}/status_cadastro`] = "pago";
        lote[`usuarios/${uid}/pedidos/${pedidoId}`] = null;
        await database.ref().update(lote);
        for (const id of ids) {
            const c = cacheCardsAdmin[id];
            await database.ref(`usuarios/${uid}/historico_pagamentos`).push({
                id_card: id, titulo: c ? c.titulo : id, valor: c ? (c.preco || "") : "",
                status: "valido", pedido: pedidoId, validado_em: Date.now()
            });
        }
        await registrarEventoTemporada('pagamento_valido', {
            uid: uid,
            jogador: `${usuario.nome || ""} ${usuario.sobrenome || ""}`.trim(),
            email: usuario.email || "",
            whatsapp: usuario.whatsapp || "",
            patch: card ? card.titulo : cardId,
            valor: card ? (card.preco || "") : "",
            descricao: "Comprovante conferido e atualização liberada para o ouvinte."
        });
        await enviarMensagemInterna(uid, usuario.email || "", "Pagamento aprovado ✅",
            `Olá ${usuario.nome || ""}, seu comprovante foi conferido e marcado como VÁLIDO. Já estão liberadas na sua conta: ${card.titulo}.`);
        alert("🔥 Pagamento validado e atualização liberada!");
    } catch (error) { alert("Erro ao processar: " + error.message); }
}

async function marcarPagamentoInvalido(uid, pedidoId) {
    const motivo = await perguntarHub("Descreva o motivo da recusa (será enviado ao ouvinte):", "Comprovante ilegível ou valor divergente.");
    if (motivo === null) return;
    try {
        const usuario = cacheUsuariosAdmin[uid] || {};
        await database.ref(`usuarios/${uid}/pedidos/${pedidoId}`).remove();
        await registrarEventoTemporada('pagamento_invalido', {
            uid: uid,
            jogador: `${usuario.nome || ""} ${usuario.sobrenome || ""}`.trim(),
            email: usuario.email || "",
            whatsapp: usuario.whatsapp || "",
            motivo: motivo
        });
        await enviarMensagemInterna(uid, usuario.email || "", "Comprovante recusado ❌",
            `Seu comprovante não foi validado.\nMotivo: ${motivo}\nVocê pode reenviar um novo comprovante pela vitrine.`);
        alert("Pedido recusado e ouvinte notificado.");
    } catch (error) { alert("Erro: " + error.message); }
}

// ==========================================================================
// LISTA CLÁSSICA DE USUÁRIOS/PEDIDOS (ABA 3)
// ==========================================================================
const tabSolicPendentes = document.getElementById('tab-solic-pendentes');
const tabSolicConcluidos = document.getElementById('tab-solic-concluidos');
const tabSolicCadastrados = document.getElementById('tab-solic-cadastrados');

function trocarFiltroAdmin(filtro, botaoAtivo) {
    filtroAdminAtual = filtro;
    [tabSolicPendentes, tabSolicConcluidos, tabSolicCadastrados].forEach(b => b && b.classList.remove('active'));
    if (botaoAtivo) botaoAtivo.classList.add('active');
    document.getElementById('container-reset-pre-venda').style.display = filtro === "concluidos" ? "block" : "none";
    inicializarPainelAdmin();
}
if (tabSolicPendentes) tabSolicPendentes.addEventListener('click', () => trocarFiltroAdmin("pendentes", tabSolicPendentes));
if (tabSolicConcluidos) tabSolicConcluidos.addEventListener('click', () => trocarFiltroAdmin("concluidos", tabSolicConcluidos));
if (tabSolicCadastrados) tabSolicCadastrados.addEventListener('click', () => trocarFiltroAdmin("cadastrados", tabSolicCadastrados));

const buscaUsuariosInput = document.getElementById('busca-usuarios-admin');
if (buscaUsuariosInput) {
    buscaUsuariosInput.addEventListener('input', (e) => {
        buscaUsuariosAdmin = e.target.value.trim().toLowerCase();
        paginasAtuais.usuarios = 1;
        inicializarPainelAdmin();
    });
}

function inicializarPainelAdmin() {
    if (!listaUsuariosAdmin) return;
    database.ref('cards_disponiveis').once('value', snapshotCards => {
        const cacheCardsGlobais = snapshotCards.val() || {};
        cacheCardsAdmin = cacheCardsGlobais;

        database.ref('usuarios').once('value', snapshot => {
            listaUsuariosAdmin.innerHTML = "";
            const users = snapshot.val();
            cacheUsuariosAdmin = users || {};
            if (!users) { listaUsuariosAdmin.innerHTML = `<p class="vazio-lista">Nenhum usuário.</p>`; paginarLista(listaUsuariosAdmin, document.getElementById('paginacao-usuarios'), 'usuarios'); return; }

            let contagemFiltrados = 0;

            Object.keys(users).forEach(uid => {
                if (users[uid].email === EMAIL_ADMIN) return;

                if (buscaUsuariosAdmin) {
                    const alvoBusca = `${users[uid].nome || ""} ${users[uid].sobrenome || ""} ${users[uid].email || ""} ${users[uid].whatsapp || ""}`.toLowerCase();
                    if (!alvoBusca.includes(buscaUsuariosAdmin)) return;
                }

                if (!users[uid] || typeof users[uid] !== "object") return;
                const status = users[uid].status_cadastro || 'cliente_cadastrado';
                const temPedidos = users[uid].pedidos && Object.keys(users[uid].pedidos).length > 0;

                if (filtroAdminAtual === "pendentes" && !temPedidos) return;
                if (filtroAdminAtual === "concluidos" && status !== "pago") return;
                // "Cadastrados" mostra todas as contas, inclusive as criadas pelo painel do Firebase e as que já compraram

                let listaJogosAtivosHtml = "";
                const liberadosIds = users[uid].jogos_liberados || {};
                const keysJogos = Object.keys(liberadosIds);
                if (keysJogos.length === 0) {
                    listaJogosAtivosHtml = "<li style='color:#d63a3a;'>Nenhum card ativo</li>";
                } else {
                    keysJogos.forEach(gameId => {
                        const tituloJogo = cacheCardsGlobais[gameId] ? cacheCardsGlobais[gameId].titulo : `ID: ${gameId.slice(-6)}`;
                        listaJogosAtivosHtml += `<li style="display:flex; justify-content:space-between; align-items:center; background:#f1f5f8; padding:5px; margin:3px 0; border-radius:4px; font-size:0.8rem;"><span>🎵 ${escapar(tituloJogo)}</span><button onclick="removerAcessoJogo('${uid}', '${gameId}')" style="background:none; border:none; color:#d63a3a; cursor:pointer;">[Remover]</button></li>`;
                    });
                }

                const estiloSelect = `style="width:100%; height:40px; background:#ffffff; border:1px solid #d6dde5; border-radius:4px; color: #2b2f36; padding:0 10px; margin-bottom:10px; font-size:0.85rem;"`;

                if (filtroAdminAtual === "pendentes") {
                    Object.keys(users[uid].pedidos).forEach(pedidoId => {
                        contagemFiltrados++;
                        const pedido = users[uid].pedidos[pedidoId];
                        const idCardComprado = pedido.id_card_comprado;
                        const idsItensPedido = idsDoPedido(pedido);
                        const existentes = idsItensPedido.filter(id => cacheCardsGlobais[id]);
                        const valorTotalPedido = pedido.valor_total ? Number(pedido.valor_total) : existentes.reduce((s, id) => s + precoParaNumero(cacheCardsGlobais[id].preco), 0);
                        const dadosCard = existentes.length ? { titulo: existentes.map(id => cacheCardsGlobais[id].titulo).join(", "), preco: formatarMoeda(valorTotalPedido) } : null;

                        const userBox = document.createElement('div');
                        userBox.className = 'user-item';
                        userBox.style.borderLeft = "4px solid #c08a00";

                        const tagJogo = dadosCard
                            ? `<p style="background:#e8f8fb; border:1px solid #00a3c4; color:#00a3c4; padding:6px; border-radius:4px; font-size:0.85rem; margin-bottom:10px;">🎯 <strong>Itens solicitados (${idsItensPedido.length}):</strong> ${escapar(dadosCard.titulo)} (${escapar(dadosCard.preco || 'R$ 10,00')})</p>`
                            : `<p style="background:#fdecec; border:1px solid #d63a3a; color:#d63a3a; padding:6px; border-radius:4px; font-size:0.85rem; margin-bottom:10px;">⚠️ Card da Atualização removida do sistema.</p>`;

                        const btnComp = pedido.comprovante_base64 && pedido.comprovante_base64.length > 10
                            ? `<button class="btn-visualizar-comprovante" onclick="abrirComprovantePedidoNovaAba('${uid}', '${pedidoId}')">👁️ Ver Comprovante Enviado</button>`
                            : `<p style="color:#d63a3a; font-size:0.8rem; margin:5px 0;">Erro: Sem arquivo anexado.</p>`;

                        userBox.innerHTML = `
                            <div class="user-info">
                                <p><strong>Ouvinte:</strong> ${escapar(users[uid].nome)} ${escapar(users[uid].sobrenome || "")}</p>
                                <p><strong>E-mail:</strong> ${escapar(users[uid].email)}</p>
                                <p><strong>WhatsApp:</strong> ${escapar(users[uid].whatsapp || 'Não cadastrado')}</p>
                                ${tagJogo}
                                ${btnComp}
                            </div>
                            <button class="btn-inject" onclick="marcarPagamentoValido('${uid}', '${pedidoId}', '${idCardComprado}')">✅ Confirmar Pagamento &amp; Liberar Atualização</button>
                            <button class="btn-sair" onclick="marcarPagamentoInvalido('${uid}', '${pedidoId}')" style="width:100%; font-size:0.8rem; padding:6px; margin-top:5px; background:#fff4f4; border:1px dashed #d63a3a; color:#d64545;">❌ Recusar esta solicitação</button>
                        `;
                        listaUsuariosAdmin.appendChild(userBox);
                    });
                } else {
                    contagemFiltrados++;
                    const userBox = document.createElement('div');
                    userBox.className = 'user-item';
                    if (status === "solicitou_exclusao") userBox.style.border = "2px solid #d63a3a";

                    if (filtroAdminAtual === "concluidos") {
                        userBox.innerHTML = `
                            <div class="user-info">
                                <p><strong>🏆 Ouvinte Ativo (Temporada):</strong> ${escapar(users[uid].nome)} ${escapar(users[uid].sobrenome || "")}</p>
                                <p><strong>WhatsApp:</strong> ${escapar(users[uid].whatsapp || 'Não cadastrado')}</p>
                                <p><strong>E-mail:</strong> ${escapar(users[uid].email)}</p>
                                <div style="margin: 10px 0; background:#f1f5f8; padding:8px; border-radius:4px;">
                                    <p style="margin:0 0 5px 0; font-size:0.8rem; color:#00a3c4;">Cards Ativos na Conta:</p>
                                    <ul style="margin:0; padding:0; list-style:none;">${listaJogosAtivosHtml}</ul>
                                </div>
                            </div>
                            <div style="display:flex; gap:5px; align-items:center; margin-bottom:10px;">
                                <select id="select-game-${uid}" ${estiloSelect} style="margin:0; flex:1; height:40px;"><option value="">+ Injetar Card Extra</option></select>
                                <button class="btn-gamer" onclick="injetarCardDiretoAdmin('${uid}')" style="margin:0; height:40px; width:45px; padding:0;">+</button>
                            </div>
                            <button class="btn-sair" onclick="excluirSolicitacaoEComprovante('${uid}')" style="width:100%; font-size:0.8rem; padding:6px; background:#fdecec; border:1px solid #d63a3a; color:#d63a3a;">📦 Mover para Cadastrados</button>
                        `;
                    } else {
                        let botoes = `
                            <div style="display:flex; gap:5px; align-items:center;">
                                <select id="select-game-${uid}" ${estiloSelect} style="margin:0; flex:1; height:40px;"><option value="">Injetar Novo Atualização Direto</option></select>
                                <button class="btn-gamer" onclick="injetarCardDiretoAdmin('${uid}')" style="margin:0; height:40px; width:45px; padding:0;">+</button>
                            </div>`;
                        if (status === "solicitou_exclusao") {
                            botoes = `
                                <div style="background:#fdecec; border:1px solid #d63a3a; padding:10px; border-radius:4px; text-align:center;">
                                    <p style="color:#d63a3a; font-weight:bold; font-size:0.85rem; margin-bottom:8px;">⚠️ O USUÁRIO SOLICITOU A EXCLUSÃO DA CONTA</p>
                                    <button class="btn-gamer" style="background:#d63a3a; color: #2b2f36; font-size:0.8rem; padding:8px;" onclick="deletarUsuarioDoBancoTotal('${uid}', '${escapar(users[uid].email)}')">🚨 APAGAR DADOS DO BANCO TOTAL</button>
                                </div>`;
                        }
                        userBox.innerHTML = `
                            <div class="user-info">
                                <p><strong>👥 Cliente da Base Comercial:</strong> ${escapar(users[uid].nome)} ${escapar(users[uid].sobrenome || "")}</p>
                                <p><strong>WhatsApp:</strong> ${escapar(users[uid].whatsapp || 'Não cadastrado')}</p>
                                <p><strong>E-mail:</strong> ${escapar(users[uid].email)}</p>
                                <p style="font-size:0.75rem; color:#5d6672;">Cadastro: ${formatarData(users[uid].data_cadastro)}</p>
                                <div style="margin: 10px 0; background:#f7f9fb; border:1px solid #d6dde5; padding:8px; border-radius:4px;">
                                    <p style="margin:0 0 5px 0; font-size:0.8rem; color:#5d6672;">Atualizações do Cliente:</p>
                                    <ul style="margin:0; padding:0; list-style:none;">${listaJogosAtivosHtml}</ul>
                                </div>
                            </div>
                            ${botoes}`;
                    }
                    listaUsuariosAdmin.appendChild(userBox);
                    const selectElement = document.getElementById(`select-game-${uid}`);
                    if (selectElement) alimentarSelectComCards(selectElement, users[uid].jogos_liberados);
                }
            });

            if (contagemFiltrados === 0) {
                listaUsuariosAdmin.innerHTML = `<p class="vazio-lista">Nenhum ouvinte ou pedido nesta aba.</p>`;
            }
            paginarLista(listaUsuariosAdmin, document.getElementById('paginacao-usuarios'), 'usuarios');
        });
    });
}

function abrirComprovantePedidoNovaAba(uid, pedidoId) {
    database.ref(`usuarios/${uid}/pedidos/${pedidoId}/comprovante_base64`).once('value', snapshot => {
        const base64Data = snapshot.val();
        if (!base64Data) return;
        const novaAba = window.open();
        if (!novaAba) return;
        if (base64Data.startsWith("data:application/pdf")) {
            novaAba.document.write(`<iframe src="${base64Data}" width="100%" height="100%" style="border:none;"></iframe>`);
        } else {
            novaAba.document.write(`<body style="background:#f3f6f9; margin:0; display:flex; align-items:center; justify-content:center;"><img src="${base64Data}" style="max-width:100%; max-height:100vh; border:2px solid #00a3c4; border-radius:8px;"></body>`);
        }
    });
}

async function injetarCardDiretoAdmin(uid) {
    const selectElement = document.getElementById(`select-game-${uid}`);
    if (!selectElement) return;
    const selectedCardId = selectElement.value;
    if (!selectedCardId) return alert("Selecione uma atualização válido para injetar.");
    try {
        await database.ref().update({
            [`usuarios/${uid}/status_cadastro`]: "pago",
            [`usuarios/${uid}/jogos_liberados/${selectedCardId}`]: true,
            [`usuarios/${uid}/acessos_revogados/${selectedCardId}`]: null
        });
        alert("🔥 Atualização injetada direto!");
        inicializarPainelAdmin();
    } catch (error) { alert("Erro: " + error.message); }
}

async function removerAcessoJogo(uid, gameId) {
    if (await confirmarHub("Deseja remover o acesso deste card da conta do ouvinte?")) {
        await database.ref().update({
            [`usuarios/${uid}/jogos_liberados/${gameId}`]: null,
            [`usuarios/${uid}/acessos_revogados/${gameId}`]: Date.now()
        });
        alert("Acesso removido!");
        inicializarPainelAdmin();
    }
}

async function excluirSolicitacaoEComprovante(uid) {
    if (await confirmarHub("Deseja arquivar e mover este cliente para a aba de 'Clientes Cadastrados'?")) {
        try {
            await database.ref(`usuarios/${uid}/pedidos`).remove();
            await database.ref(`usuarios/${uid}/status_cadastro`).set("cliente_cadastrado");
            alert("Movido com sucesso para a lista de cadastrados!");
            inicializarPainelAdmin();
        } catch (error) { alert("Erro: " + error.message); }
    }
}

async function deletarUsuarioDoBancoTotal(uid, email) {
    if (await confirmarHub(`🚨 ALERTA CRÍTICO:\nDeseja deletar totalmente a conta e registros de ${email}?`)) {
        try {
            await database.ref(`usuarios/${uid}`).remove();
            await database.ref(`mensagens/${uid}`).remove();
            await database.ref(`diretorio/${uid}`).remove();
            alert("Conta e registros eliminados do banco de dados!");
            inicializarPainelAdmin();
        } catch (error) { alert("Erro: " + error.message); }
    }
}

const btnResetGeral = document.getElementById('btn-reset-geral-temporada');
if (btnResetGeral) {
    btnResetGeral.addEventListener('click', async () => {
        if (!await confirmarHub("⚠️ ATENÇÃO - FIM DA PRÉ-VENDA:\n\nDeseja arquivar todos os aprovados da temporada?")) return;
        try {
            btnResetGeral.innerText = "ARQUIVANDO TEMPORADA..."; btnResetGeral.disabled = true;
            const snapshot = await database.ref('usuarios').once('value');
            const usuarios = snapshot.val();
            if (usuarios) {
                const loteMudancas = {};
                Object.keys(usuarios).forEach(uid => {
                    if (usuarios[uid].email !== EMAIL_ADMIN && usuarios[uid].status_cadastro === "pago") {
                        loteMudancas[`usuarios/${uid}/status_cadastro`] = "cliente_cadastrado";
                        loteMudancas[`usuarios/${uid}/pedidos`] = null;
                    }
                });
                await database.ref().update(loteMudancas);
                alert("🗂️ Temporada encerrada e arquivada com sucesso!");
            }
        } catch (error) { alert("Erro no reset geral: " + error.message); }
        finally {
            btnResetGeral.innerText = "📦 ARQUIVAR APROVADOS DA TEMPORADA"; btnResetGeral.disabled = false;
        }
    });
}

// ==========================================================================
// SUGESTÕES (CLIENTE -> ADMIN)
// ==========================================================================
const btnSugestaoFlutuante = document.getElementById('btn-sugestao-flutuante');
if (btnSugestaoFlutuante) btnSugestaoFlutuante.addEventListener('click', () => modalSugestao.classList.add('active'));
const btnFecharSugestao = document.getElementById('btn-fechar-sugestao');
if (btnFecharSugestao) btnFecharSugestao.addEventListener('click', () => modalSugestao.classList.remove('active'));

const formSugestao = document.getElementById('form-sugestao');
if (formSugestao) {
    formSugestao.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!usuarioLogadoUid) return;
        const assunto = document.getElementById('sugestao-assunto').value.trim();
        const texto = document.getElementById('sugestao-texto').value.trim();
        if (!assunto || !texto) return alert("Preencha assunto e mensagem.");
        try {
            await database.ref('sugestoes').push({
                uid: usuarioLogadoUid,
                nome: dadosClienteAtual.nome || "",
                sobrenome: dadosClienteAtual.sobrenome || "",
                email: dadosClienteAtual.email || "",
                whatsapp: dadosClienteAtual.whatsapp || "",
                patches: Object.keys(dadosClienteAtual.jogos_liberados || {}).length,
                assunto: assunto,
                texto: texto,
                status: "nova",
                timestamp: Date.now()
            });
            await registrarEventoTemporada('sugestao', {
                uid: usuarioLogadoUid,
                jogador: `${dadosClienteAtual.nome || ""} ${dadosClienteAtual.sobrenome || ""}`.trim(),
                email: dadosClienteAtual.email || "",
                whatsapp: dadosClienteAtual.whatsapp || "",
                titulo: assunto,
                descricao: texto
            });
            alert("💡 Sugestão enviada ao administrador. Obrigado!");
            formSugestao.reset();
            modalSugestao.classList.remove('active');
        } catch (erro) { alert("Erro ao enviar sugestão: " + erro.message); }
    });
}

function ouvirSugestoesAdmin() {
    const lista = document.getElementById('lista-sugestoes-admin');
    if (!lista) return;
    escutar('sugestoes', 'value', snapshot => {
        const dados = snapshot.val() || {};
        const ids = Object.keys(dados).sort((a, b) => (dados[b].timestamp || 0) - (dados[a].timestamp || 0));
        if (!ids.length) { lista.innerHTML = `<p class="vazio-lista">Nenhuma sugestão recebida.</p>`; return; }
        lista.innerHTML = ids.map(id => {
            const s = dados[id];
            return `
                <div class="user-item" style="border-left:4px solid ${s.status === 'lida' ? '#5d6672' : '#00a3c4'};">
                    <div class="user-info">
                        <p><strong>💡 ${escapar(s.assunto || 'Sugestão')}</strong></p>
                        <p style="font-size:0.75rem; color:#5d6672;">${formatarData(s.timestamp)}</p>
                        <p><strong>De:</strong> ${escapar(s.nome)} ${escapar(s.sobrenome || "")}</p>
                        <p><strong>E-mail:</strong> ${escapar(s.email)} · <strong>WhatsApp:</strong> ${escapar(s.whatsapp || '—')}</p>
                        <p><strong>Atualizações na conta:</strong> ${escapar(s.patches != null ? s.patches : 0)}</p>
                        <div class="corpo-email" style="margin-top:8px;">${escapar(s.texto)}</div>
                    </div>
                    <button class="btn-inject" onclick="responderSugestao('${id}','${s.uid}','${escapar(s.email)}')">↩️ Responder por mensagem interna</button>
                    <button class="btn-sair" style="width:100%; margin-top:6px;" onclick="removerSugestao('${id}')">🗑️ Excluir sugestão</button>
                </div>`;
        }).join("");
    });
}

async function responderSugestao(idSugestao, uidDestino, emailDestino) {
    const resposta = await perguntarHub("Escreva a resposta que o ouvinte receberá na caixa de mensagens:");
    if (!resposta) return;
    try {
        await enviarMensagemInterna(uidDestino, emailDestino, "Resposta à sua sugestão", resposta);
        await database.ref(`sugestoes/${idSugestao}/status`).set("lida");
        alert("Resposta enviada ao ouvinte!");
    } catch (e) { alert("Erro: " + e.message); }
}

async function removerSugestao(id) {
    if (await confirmarHub("Excluir esta sugestão?")) await database.ref(`sugestoes/${id}`).remove();
}

// ==========================================================================
// E-MAIL INTERNO (LOBBY DE MENSAGENS)
// ==========================================================================
async function enviarMensagemInterna(uidDestino, emailDestino, assunto, corpo) {
    const remetenteUid = usuarioLogadoUid || "admin";
    const remetenteNome = (auth.currentUser && auth.currentUser.email === EMAIL_ADMIN)
        ? "Administração"
        : `${dadosClienteAtual.nome || ""} ${dadosClienteAtual.sobrenome || ""}`.trim();
    const remetenteEmail = (auth.currentUser && auth.currentUser.email) || "";

    const mensagem = {
        de_uid: remetenteUid,
        de_nome: remetenteNome || remetenteEmail,
        de_email: remetenteEmail,
        para_uid: uidDestino,
        para_email: emailDestino,
        assunto: assunto,
        corpo: corpo,
        grupo: `${remetenteUid}_${Date.now()}`,
        timestamp: Date.now()
    };

    await database.ref(`mensagens/${uidDestino}`).push({ ...mensagem, pasta: "entrada", lido: false });
    if (remetenteUid !== uidDestino && remetenteUid !== "admin") {
        await database.ref(`mensagens/${remetenteUid}`).push({ ...mensagem, pasta: "enviado", lido: true });
    }
}

function ouvirMensagensDoUsuario(uid) {
    escutar(`mensagens/${uid}`, 'value', snapshot => {
        cacheMensagensUsuario = snapshot.val() || {};
        const naoLidas = Object.keys(cacheMensagensUsuario)
            .filter(id => cacheMensagensUsuario[id].pasta === "entrada" && !cacheMensagensUsuario[id].lido).length;
        const badge = document.getElementById('badge-emails-nao-lidos');
        if (badge) {
            badge.innerText = naoLidas;
            badge.style.display = naoLidas > 0 ? "inline-block" : "none";
        }
        if (modalEmailInterno && modalEmailInterno.classList.contains('active')) renderizarListasEmail();
    });
}

function renderizarListasEmail() {
    const listaEntrada = document.getElementById('lista-email-entrada');
    const listaEnviados = document.getElementById('lista-email-enviados');
    if (!listaEntrada || !listaEnviados) return;

    const ids = Object.keys(cacheMensagensUsuario).sort((a, b) =>
        (cacheMensagensUsuario[b].timestamp || 0) - (cacheMensagensUsuario[a].timestamp || 0));

    const render = (pasta) => {
        const filtrados = ids.filter(id => cacheMensagensUsuario[id].pasta === pasta);
        if (!filtrados.length) return `<p class="vazio-lista">Nenhuma mensagem aqui.</p>`;
        return filtrados.map(id => {
            const m = cacheMensagensUsuario[id];
            const pessoa = pasta === "entrada" ? m.de_nome || m.de_email : (m.para_email || "destinatário");
            return `
                <div class="item-email ${(!m.lido && pasta === 'entrada') ? 'nao-lido' : ''}">
                    <div onclick="abrirMensagemInterna('${id}')">
                        <h5>${escapar(m.assunto || '(sem assunto)')} ${m.editado ? '<span class="tag-editada">(editada)</span>' : ''}</h5>
                        <p class="meta-email">${pasta === 'entrada' ? 'De' : 'Para'}: ${escapar(pessoa)} · ${formatarData(m.timestamp)}</p>
                    </div>
                    <div class="acoes-item-email">
                        <button type="button" class="btn-mini-msg" onclick="abrirMensagemInterna('${id}')">👁️ Abrir</button>
                        ${pasta === 'entrada'
                            ? `<button type="button" class="btn-mini-msg" onclick="alternarLidoMensagem('${id}')">${m.lido ? '📩 Marcar não lida' : '✅ Marcar lida'}</button>`
                            : `<button type="button" class="btn-mini-msg" onclick="abrirEdicaoMensagem('${id}')">✏️ Editar</button>`}
                        <button type="button" class="btn-mini-msg perigo" onclick="excluirMensagemUsuario('${id}')">🗑️ Excluir</button>
                    </div>
                </div>`;
        }).join("");
    };

    listaEntrada.innerHTML = render("entrada");
    listaEnviados.innerHTML = render("enviado");
}

function trocarAbaEmail(nome) {
    document.querySelectorAll('[data-aba-email]').forEach(b => b.classList.toggle('active', b.dataset.abaEmail === nome));
    document.querySelectorAll('.pane-email').forEach(p => p.classList.remove('active'));
    const alvo = document.getElementById('aba-email-' + nome);
    if (alvo) alvo.classList.add('active');
    document.getElementById('leitor-email').style.display = "none";
}
document.querySelectorAll('[data-aba-email]').forEach(btn => {
    btn.addEventListener('click', () => trocarAbaEmail(btn.dataset.abaEmail));
});

let mensagemAbertaId = null;
function abrirMensagemInterna(id) {
    const m = cacheMensagensUsuario[id];
    if (!m) return;
    mensagemAbertaId = id;
    document.querySelectorAll('.pane-email').forEach(p => p.classList.remove('active'));
    const leitor = document.getElementById('leitor-email');
    leitor.style.display = "block";
    document.getElementById('leitor-email-assunto').innerText = m.assunto || "(sem assunto)";
    document.getElementById('leitor-email-meta').innerText =
        `${m.pasta === 'entrada' ? 'De' : 'Para'}: ${m.pasta === 'entrada' ? (m.de_nome || m.de_email) : m.para_email} · ${formatarData(m.timestamp)}`;
    document.getElementById('leitor-email-corpo').innerText = m.corpo || "";

    const formEditar = document.getElementById('form-editar-mensagem');
    if (formEditar) formEditar.style.display = "none";
    const btnEditar = document.getElementById('btn-editar-email');
    if (btnEditar) btnEditar.style.display = (m.pasta === 'enviado') ? "inline-block" : "none";
    const btnNaoLido = document.getElementById('btn-marcar-nao-lido-email');
    if (btnNaoLido) btnNaoLido.style.display = (m.pasta === 'entrada') ? "inline-block" : "none";

    if (m.pasta === "entrada" && !m.lido && usuarioLogadoUid) {
        database.ref(`mensagens/${usuarioLogadoUid}/${id}/lido`).set(true);
    }
}

// ==========================================================================
// GERENCIAMENTO DAS MENSAGENS DO PRÓPRIO USUÁRIO
// ==========================================================================
function caminhoMinhaMensagem(id) {
    return `mensagens/${usuarioLogadoUid}/${id}`;
}

async function excluirMensagemUsuario(id) {
    if (!usuarioLogadoUid || !cacheMensagensUsuario[id]) return;
    if (!await confirmarHub("Excluir esta mensagem da sua caixa? Esta ação não pode ser desfeita.")) return;
    try {
        await database.ref(caminhoMinhaMensagem(id)).remove();
        if (mensagemAbertaId === id) {
            mensagemAbertaId = null;
            trocarAbaEmail('entrada');
        }
        renderizarListasEmail();
    } catch (erro) { alert("Erro ao excluir mensagem: " + erro.message); }
}

async function alternarLidoMensagem(id) {
    const m = cacheMensagensUsuario[id];
    if (!usuarioLogadoUid || !m) return;
    try {
        await database.ref(`${caminhoMinhaMensagem(id)}/lido`).set(!m.lido);
        renderizarListasEmail();
    } catch (erro) { alert("Erro ao atualizar mensagem: " + erro.message); }
}

async function marcarTodasComoLidas() {
    if (!usuarioLogadoUid) return;
    const atualizacoes = {};
    Object.keys(cacheMensagensUsuario).forEach(id => {
        const m = cacheMensagensUsuario[id];
        if (m.pasta === 'entrada' && !m.lido) atualizacoes[`${id}/lido`] = true;
    });
    if (!Object.keys(atualizacoes).length) return alert("Nenhuma mensagem não lida.");
    try {
        await database.ref(`mensagens/${usuarioLogadoUid}`).update(atualizacoes);
        renderizarListasEmail();
    } catch (erro) { alert("Erro: " + erro.message); }
}

async function limparPastaMensagens(pasta) {
    if (!usuarioLogadoUid) return;
    const ids = Object.keys(cacheMensagensUsuario).filter(id => cacheMensagensUsuario[id].pasta === pasta);
    if (!ids.length) return alert("Nenhuma mensagem nesta pasta.");
    if (!await confirmarHub(`Excluir ${ids.length} mensagem(ns) da pasta ${pasta === 'entrada' ? 'Entrada' : 'Enviados'}?`)) return;
    const atualizacoes = {};
    ids.forEach(id => { atualizacoes[id] = null; });
    try {
        await database.ref(`mensagens/${usuarioLogadoUid}`).update(atualizacoes);
        mensagemAbertaId = null;
        trocarAbaEmail(pasta === 'entrada' ? 'entrada' : 'enviados');
        renderizarListasEmail();
    } catch (erro) { alert("Erro ao limpar pasta: " + erro.message); }
}

function abrirEdicaoMensagem(id) {
    const m = cacheMensagensUsuario[id];
    if (!m) return;
    if (m.pasta !== 'enviado') return alert("Você só pode editar mensagens que enviou.");
    abrirMensagemInterna(id);
    const form = document.getElementById('form-editar-mensagem');
    if (!form) return;
    document.getElementById('editar-msg-assunto').value = m.assunto || "";
    document.getElementById('editar-msg-corpo').value = m.corpo || "";
    form.style.display = "block";
    document.getElementById('editar-msg-assunto').focus();
}

const btnEditarEmail = document.getElementById('btn-editar-email');
if (btnEditarEmail) btnEditarEmail.addEventListener('click', () => { if (mensagemAbertaId) abrirEdicaoMensagem(mensagemAbertaId); });

const btnExcluirEmail = document.getElementById('btn-excluir-email');
if (btnExcluirEmail) btnExcluirEmail.addEventListener('click', () => { if (mensagemAbertaId) excluirMensagemUsuario(mensagemAbertaId); });

const btnMarcarNaoLido = document.getElementById('btn-marcar-nao-lido-email');
if (btnMarcarNaoLido) {
    btnMarcarNaoLido.addEventListener('click', async () => {
        if (!mensagemAbertaId || !usuarioLogadoUid) return;
        try {
            await database.ref(`${caminhoMinhaMensagem(mensagemAbertaId)}/lido`).set(false);
            mensagemAbertaId = null;
            trocarAbaEmail('entrada');
            renderizarListasEmail();
        } catch (erro) { alert("Erro: " + erro.message); }
    });
}

const btnCancelarEdicaoMsg = document.getElementById('btn-cancelar-edicao-msg');
if (btnCancelarEdicaoMsg) {
    btnCancelarEdicaoMsg.addEventListener('click', () => {
        document.getElementById('form-editar-mensagem').style.display = "none";
    });
}

const formEditarMensagem = document.getElementById('form-editar-mensagem');
if (formEditarMensagem) {
    formEditarMensagem.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!mensagemAbertaId || !usuarioLogadoUid) return;
        const assunto = document.getElementById('editar-msg-assunto').value.trim();
        const corpo = document.getElementById('editar-msg-corpo').value.trim();
        if (!assunto || !corpo) return alert("Preencha assunto e mensagem.");
        try {
            await database.ref(caminhoMinhaMensagem(mensagemAbertaId)).update({
                assunto: assunto,
                corpo: corpo,
                editado: true,
                editado_em: Date.now()
            });
            const idAtual = mensagemAbertaId;
            cacheMensagensUsuario[idAtual] = { ...cacheMensagensUsuario[idAtual], assunto, corpo, editado: true };
            formEditarMensagem.style.display = "none";
            abrirMensagemInterna(idAtual);
            renderizarListasEmail();
            alert("✅ Mensagem atualizada na sua cópia.");
        } catch (erro) { alert("Erro ao editar mensagem: " + erro.message); }
    });
}

const btnVoltarListaEmail = document.getElementById('btn-voltar-lista-email');
if (btnVoltarListaEmail) btnVoltarListaEmail.addEventListener('click', () => trocarAbaEmail('entrada'));

const btnResponderEmail = document.getElementById('btn-responder-email');
if (btnResponderEmail) {
    btnResponderEmail.addEventListener('click', () => {
        const m = cacheMensagensUsuario[mensagemAbertaId];
        if (!m) return;
        trocarAbaEmail('novo');
        const select = document.getElementById('select-destinatario-email');
        const destino = m.pasta === 'entrada' ? m.de_uid : m.para_uid;
        if (select) select.value = destino;
        document.getElementById('input-assunto-email').value = "Re: " + (m.assunto || "");
        document.getElementById('input-corpo-email').focus();
    });
}

function popularSelectDestinatarios(selectId, incluirAdmin = true) {
    const select = document.getElementById(selectId);
    if (!select) return;
    database.ref('diretorio').once('value', snapshot => {
        const usuarios = Object.assign({}, snapshot.val() || {});
        const ehAdminLogado = auth.currentUser && auth.currentUser.email === EMAIL_ADMIN;
        if (ehAdminLogado) {
            const faltantes = {};
            Object.keys(cacheUsuariosAdmin || {}).forEach(uid => {
                const u = cacheUsuariosAdmin[uid];
                if (!u || typeof u !== "object" || u.email === EMAIL_ADMIN || usuarios[uid]) return;
                const nome = (u.nome || (u.email || "Ouvinte").split("@")[0]).toString().slice(0, 80);
                usuarios[uid] = { nome, sobrenome: u.sobrenome || "" };
                faltantes[`diretorio/${uid}`] = { nome, sobrenome: (u.sobrenome || "").toString() };
            });
            if (Object.keys(faltantes).length) database.ref().update(faltantes).catch(() => {});
        }
        cacheUsuariosDiretorio = usuarios;
        const opcoes = [];
        Object.keys(usuarios).forEach(uid => {
            const u = usuarios[uid];
            if (!u || uid === usuarioLogadoUid) return;
            if (u.admin === true) {
                if (incluirAdmin) opcoes.unshift(`<option value="${uid}">🛡️ Administração</option>`);
                return;
            }
            const emailAdmin = (cacheUsuariosAdmin[uid] && cacheUsuariosAdmin[uid].email) || "";
            opcoes.push(`<option value="${uid}">${escapar(u.nome || "")} ${escapar(u.sobrenome || "")}${emailAdmin ? " — " + escapar(emailAdmin) : ""}</option>`);
        });
        select.innerHTML = `<option value="">Selecione o destinatário</option>` + opcoes.join("");
    });
}
function popularSelectDestinatariosAdmin() { popularSelectDestinatarios('select-destinatario-admin', false); }

const btnAbrirEmail = document.getElementById('btn-abrir-email');
if (btnAbrirEmail) {
    btnAbrirEmail.addEventListener('click', () => {
        modalEmailInterno.classList.add('active');
        trocarAbaEmail('entrada');
        renderizarListasEmail();
        popularSelectDestinatarios('select-destinatario-email', true);
    });
}
const btnFecharEmail = document.getElementById('btn-fechar-email');
if (btnFecharEmail) btnFecharEmail.addEventListener('click', () => modalEmailInterno.classList.remove('active'));

const formNovaMensagem = document.getElementById('form-nova-mensagem');
if (formNovaMensagem) {
    formNovaMensagem.addEventListener('submit', async (e) => {
        e.preventDefault();
        const uidDestino = document.getElementById('select-destinatario-email').value;
        const assunto = document.getElementById('input-assunto-email').value.trim();
        const corpo = document.getElementById('input-corpo-email').value.trim();
        if (!uidDestino || !assunto || !corpo) return alert("Preencha destinatário, assunto e mensagem.");
        try {
            const destinatario = cacheUsuariosDiretorio[uidDestino] || {};
            await enviarMensagemInterna(uidDestino, destinatario.email || "", assunto, corpo);
            alert("✉️ Mensagem enviada!");
            formNovaMensagem.reset();
            trocarAbaEmail('enviados');
            renderizarListasEmail();
        } catch (erro) { alert("Erro ao enviar: " + erro.message); }
    });
}

const formMsgAdmin = document.getElementById('form-msg-admin');
if (formMsgAdmin) {
    formMsgAdmin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const uidDestino = document.getElementById('select-destinatario-admin').value;
        const assunto = document.getElementById('assunto-msg-admin').value.trim();
        const corpo = document.getElementById('corpo-msg-admin').value.trim();
        if (!uidDestino || !assunto || !corpo) return alert("Preencha todos os campos.");
        try {
            const destinatario = (cacheUsuariosAdmin[uidDestino] || {});
            await enviarMensagemInterna(uidDestino, destinatario.email || "", assunto, corpo);
            alert("✉️ Mensagem enviada ao ouvinte!");
            formMsgAdmin.reset();
        } catch (erro) { alert("Erro: " + erro.message); }
    });
}

// ==========================================================================
// LOGIN / CADASTRO / PERFIL
// ==========================================================================
async function deslogar() {
    if (!await confirmarHub("Deseja realmente sair do sistema?")) return;
    try { await auth.signOut(); } catch (e) { /* ignore */ }
}

function verificarArquivo(arquivo) {
    if (!arquivo || !fileInfoElement) return;
    if (arquivo.size > 4 * 1024 * 1024) {
        alert("⚠️ Arquivo muito grande! O limite máximo permitido é de 4MB.");
        if (inputComprovanteElement) inputComprovanteElement.value = "";
        comprovanteBase64Global = "";
        fileInfoElement.innerText = "Nenhum arquivo selecionado";
        return;
    }
    fileInfoElement.innerText = `Carregando: ${arquivo.name} (${(arquivo.size / 1024).toFixed(1)} KB)...`;
    const leitor = new FileReader();
    leitor.onload = (evento) => {
        comprovanteBase64Global = evento.target.result;
        fileInfoElement.innerText = `✅ Pronto: ${arquivo.name}`;
    };
    leitor.onerror = () => {
        alert("Erro ao ler o arquivo comprovante.");
        fileInfoElement.innerText = "Erro no carregamento do arquivo";
        comprovanteBase64Global = "";
    };
    leitor.readAsDataURL(arquivo);
}


// ==========================================================================
// ANIMAÇÃO DE CARREGAMENTO (LOGIN / CADASTRO)
// ==========================================================================
function definirCarregandoBotao(botao, ativo) {
    if (!botao) return;
    if (ativo) {
        if (!botao.dataset.textoOriginal) botao.dataset.textoOriginal = botao.innerText;
        botao.classList.add('carregando');
        botao.disabled = true;
    } else {
        botao.classList.remove('carregando');
        botao.disabled = false;
        if (botao.dataset.textoOriginal) botao.innerText = botao.dataset.textoOriginal;
    }
}

function definirCarregandoAuth(ativo, mensagem) {
    const overlay = document.getElementById('overlay-auth-carregando');
    const texto = document.getElementById('texto-auth-carregando');
    if (texto && mensagem) texto.innerText = mensagem;
    if (overlay) overlay.classList.toggle('active', !!ativo);
}

const formLoginElement = document.getElementById('form-login');
if (formLoginElement) {
    formLoginElement.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const senha = document.getElementById('login-senha').value;
        const btnLogar = document.getElementById('btn-logar');
        if (!email || !senha) { alert("Preencha todos os campos."); return; }
        definirCarregandoBotao(btnLogar, true);
        definirCarregandoAuth(true, "CONECTANDO...");
        try {
            await auth.signInWithEmailAndPassword(email, senha);
        } catch (erro) {
            alert("Erro ao autenticar: " + erro.message);
        } finally {
            definirCarregandoBotao(btnLogar, false);
            definirCarregandoAuth(false);
        }
    });
}

const btnEsqueciSenha = document.getElementById('btn-esqueci-senha');
if (btnEsqueciSenha) {
    btnEsqueciSenha.addEventListener('click', function () {
        const emailLogin = document.getElementById('login-email').value.trim();
        const inputRecuperarEmail = document.getElementById('recuperar-email');
        if (inputRecuperarEmail) inputRecuperarEmail.value = emailLogin;
        if (modalEsqueciSenha) modalEsqueciSenha.classList.add('active');
    });
}
const btnFecharEsqueciSenha = document.getElementById('btn-fechar-esqueci-senha');
if (btnFecharEsqueciSenha) btnFecharEsqueciSenha.addEventListener('click', () => modalEsqueciSenha.classList.remove('active'));

const formRecuperarSenhaInterno = document.getElementById('form-recuperar-senha-interno');
if (formRecuperarSenhaInterno) {
    formRecuperarSenhaInterno.addEventListener('submit', async function (e) {
        e.preventDefault();
        const emailRedefinicao = document.getElementById('recuperar-email').value.trim();
        const btn = formRecuperarSenhaInterno.querySelector('button[type="submit"]');
        if (!emailRedefinicao) { alert("⚠️ Por favor, informe um e-mail válido."); return; }
        let textoOriginal = "";
        if (btn) { textoOriginal = btn.innerText; btn.innerText = "ENVIANDO LINK..."; btn.disabled = true; }
        try {
            await auth.sendPasswordResetEmail(emailRedefinicao);
            alert("🚀 Link de redefinição enviado com sucesso!\nVerifique a sua caixa de entrada ou a pasta de spam.");
            if (modalEsqueciSenha) modalEsqueciSenha.classList.remove('active');
            formRecuperarSenhaInterno.reset();
        } catch (erro) {
            alert("Erro ao enviar redefinição: " + erro.message);
        } finally {
            if (btn) { btn.innerText = textoOriginal; btn.disabled = false; }
        }
    });
}

const formCadastroAuth = document.getElementById('form-cadastro-auth');
if (formCadastroAuth) {
    formCadastroAuth.addEventListener('submit', async function (e) {
        e.preventDefault();
        const nome = document.getElementById('cad-nome').value.trim();
        const sobrenome = document.getElementById('cad-sobrenome').value.trim();
        const whatsapp = document.getElementById('cad-whatsapp').value.trim();
        const email = document.getElementById('cad-email').value.trim();
        const senha = document.getElementById('cad-senha').value;
        const btnCadastrar = formCadastroAuth.querySelector('button[type="submit"]');

        if (!nome || !sobrenome || !whatsapp || !email || !senha) { alert("⚠️ Preencha todos os campos do formulário."); return; }
        if (!validarProvedorEmail(email)) { alert("⚠️ Por favor, utilize um provedor de e-mail válido (Ex: Gmail, Hotmail, Outlook, Yahoo)."); return; }
        if (senha.length < 6) { alert("⚠️ A senha deve conter no mínimo 6 dígitos."); return; }

        definirCarregandoBotao(btnCadastrar, true);
        definirCarregandoAuth(true, "CRIANDO SUA CONTA...");

        cadastroEmAndamento = true;
        try {
            const credencial = await auth.createUserWithEmailAndPassword(email, senha);
            const uid = credencial.user.uid;
            await database.ref(`usuarios/${uid}`).set({
                nome, sobrenome, email: (credencial.user.email || email).toLowerCase(), whatsapp,
                status_cadastro: "cliente_cadastrado",
                data_cadastro: Date.now(),
                avatar_base64: ""
            });
            database.ref(`diretorio/${uid}`).set({ nome, sobrenome }).catch(() => {});
            await registrarEventoTemporada('cadastro', {
                uid: uid,
                jogador: `${nome} ${sobrenome}`,
                email: email,
                whatsapp: whatsapp,
                descricao: "Novo ouvinte cadastrado na temporada."
            });
            alert("🎯 Conta criada com sucesso! Seja bem-vindo à Área do Ouvinte.");
            formCadastroAuth.reset();
        } catch (erro) {
            alert("Erro ao criar conta: " + erro.message);
        } finally {
            cadastroEmAndamento = false;
            definirCarregandoBotao(btnCadastrar, false);
            definirCarregandoAuth(false);
        }
    });
}

// PERFIL COM AVATAR
const btnAbrirPerfil = document.getElementById('btn-abrir-perfil');
if (btnAbrirPerfil) {
    btnAbrirPerfil.addEventListener('click', function () {
        if (!modalEditarPerfil) return;
        document.getElementById('perf-email').value = dadosClienteAtual.email || "";
        document.getElementById('perf-nome').value = dadosClienteAtual.nome || "";
        document.getElementById('perf-sobrenome').value = dadosClienteAtual.sobrenome || "";
        document.getElementById('perf-whatsapp').value = dadosClienteAtual.whatsapp || "";
        avatarBase64Temp = null;
        const preview = document.getElementById('preview-avatar-perfil');
        if (preview) preview.src = dadosClienteAtual.avatar_base64 || "";
        modalEditarPerfil.classList.add('active');
    });
}
const btnFecharPerfil = document.getElementById('btn-fechar-perfil');
if (btnFecharPerfil) btnFecharPerfil.addEventListener('click', () => modalEditarPerfil.classList.remove('active'));

const btnEscolherAvatar = document.getElementById('btn-escolher-avatar');
const inputAvatarPerfil = document.getElementById('input-avatar-perfil');
if (btnEscolherAvatar && inputAvatarPerfil) {
    btnEscolherAvatar.addEventListener('click', () => inputAvatarPerfil.click());
    inputAvatarPerfil.addEventListener('change', async (e) => {
        const arquivo = e.target.files && e.target.files[0];
        if (!arquivo) return;
        try {
            avatarBase64Temp = await converterImagemParaBase64(arquivo, 320, true);
            document.getElementById('preview-avatar-perfil').src = avatarBase64Temp;
        } catch (erro) { alert(erro.message); }
    });
}
const btnRemoverAvatar = document.getElementById('btn-remover-avatar');
if (btnRemoverAvatar) {
    btnRemoverAvatar.addEventListener('click', () => {
        avatarBase64Temp = "";
        document.getElementById('preview-avatar-perfil').src = "";
    });
}

const formEditarPerfilCliente = document.getElementById('form-editar-perfil-cliente');
if (formEditarPerfilCliente) {
    formEditarPerfilCliente.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!usuarioLogadoUid) return;
        const atualizacao = {
            nome: document.getElementById('perf-nome').value.trim(),
            sobrenome: document.getElementById('perf-sobrenome').value.trim(),
            whatsapp: document.getElementById('perf-whatsapp').value.trim()
        };
        if (avatarBase64Temp !== null) atualizacao.avatar_base64 = avatarBase64Temp;
        try {
            await database.ref(`usuarios/${usuarioLogadoUid}`).update(atualizacao);
            alert("⚙️ Perfil atualizado com sucesso!");
            avatarBase64Temp = null;
            if (modalEditarPerfil) modalEditarPerfil.classList.remove('active');
        } catch (error) { alert("Erro ao atualizar perfil: " + error.message); }
    });
}

const btnSolicitarExclusaoConta = document.getElementById('btn-solicitar-exclusao-conta');
if (btnSolicitarExclusaoConta) {
    btnSolicitarExclusaoConta.addEventListener('click', async function () {
        if (!usuarioLogadoUid) return;
        if (await confirmarHub("🚨 ATENÇÃO CRÍTICA:\nDeseja realmente solicitar o encerramento dos seus dados? Seu acesso será suspenso imediatamente.")) {
            try {
                await database.ref(`usuarios/${usuarioLogadoUid}/status_cadastro`).set("solicitou_exclusao");
                if (modalEditarPerfil) modalEditarPerfil.classList.remove('active');
            } catch (error) { alert("Erro ao processar solicitação: " + error.message); }
        }
    });
}

// ==========================================================================
// COMPROVANTE / CHECKOUT
// ==========================================================================
const btnFecharFormElement = document.getElementById('btn-fechar-form');
if (btnFecharFormElement) btnFecharFormElement.addEventListener('click', () => modalFormEnvio.classList.remove('active'));

const inputComprovanteElement = document.getElementById('comprovante');
const dropZoneElement = document.getElementById('drop-zone');
const fileInfoElement = document.getElementById('file-info');
const formComprovanteElement = document.getElementById('form-comprovante');

if (dropZoneElement && inputComprovanteElement) {
    dropZoneElement.onclick = () => inputComprovanteElement.click();
    inputComprovanteElement.onchange = (e) => {
        if (e.target.files && e.target.files[0]) verificarArquivo(e.target.files[0]);
    };
    dropZoneElement.addEventListener('dragover', (e) => { e.preventDefault(); dropZoneElement.classList.add('hover'); });
    dropZoneElement.addEventListener('dragleave', () => dropZoneElement.classList.remove('hover'));
    dropZoneElement.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZoneElement.classList.remove('hover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) verificarArquivo(e.dataTransfer.files[0]);
    });
}

if (formComprovanteElement) {
    formComprovanteElement.addEventListener('submit', async function (e) {
        e.preventDefault();
        const idsEscolhidos = document.getElementById('id-card-escolhido-compra').value.split(",").map(x => x.trim()).filter(Boolean);
        const cardIdEscolhido = idsEscolhidos[0];
        if (!cardIdEscolhido) { alert("Erro interno: Nenhum item foi selecionado para compra."); return; }
        if (!comprovanteBase64Global || comprovanteBase64Global.length < 50) { alert("⚠️ Por favor, anexe o comprovante PIX antes de concluir."); return; }
        if (!usuarioLogadoUid) { alert("Sua sessão expirou. Logue novamente antes de enviar."); return; }

        const btnSub = document.getElementById('btn-enviar-tudo');
        if (btnSub) { btnSub.innerText = "ENVIANDO COMPROVANTE..."; btnSub.disabled = true; }

        try {
            const itens = {};
            idsEscolhidos.forEach(id => { itens[id] = true; });
            await database.ref(`usuarios/${usuarioLogadoUid}/pedidos`).push({
                id_card_comprado: cardIdEscolhido,
                itens: itens,
                valor_total: totalDoCarrinho(idsEscolhidos).toFixed(2),
                comprovante_base64: comprovanteBase64Global,
                timestamp: Date.now()
            });
            limparItensDoCarrinho(idsEscolhidos);
            await database.ref(`usuarios/${usuarioLogadoUid}/status_cadastro`).set("comprovante_enviado");
            await registrarEventoTemporada('comprovante_enviado', {
                uid: usuarioLogadoUid,
                jogador: `${dadosClienteAtual.nome || ""} ${dadosClienteAtual.sobrenome || ""}`.trim(),
                email: dadosClienteAtual.email || "",
                whatsapp: dadosClienteAtual.whatsapp || "",
                patch: idsEscolhidos.map(id => (cacheCardsVitrine[id] && cacheCardsVitrine[id].titulo) || id).join(", "),
                valor: formatarMoeda(totalDoCarrinho(idsEscolhidos)),
                descricao: "Ouvinte enviou comprovante PIX para conferência."
            });
            alert("🚀 Comprovante enviado com sucesso!\nO administrador analisará este pedido para liberação.");
            if (modalFormEnvio) modalFormEnvio.classList.remove('active');
            formComprovanteElement.reset();
            comprovanteBase64Global = "";
            if (fileInfoElement) fileInfoElement.innerText = "Nenhum arquivo selecionado";
        } catch (erro) {
            alert("Erro de comunicação com o banco: " + erro.message);
        } finally {
            if (btnSub) { btnSub.innerText = "ENVIAR COMPROVANTE"; btnSub.disabled = false; }
        }
    });
}

const btnCopiarPixPainel = document.getElementById('btn-copiar-pix-painel');
if (btnCopiarPixPainel) {
    btnCopiarPixPainel.addEventListener('click', () => {
        const valor = document.getElementById('valor-chave-pix').innerText;
        ejecutarCopiaGamerBlindada(valor, btnCopiarPixPainel);
    });
}

document.addEventListener('contextmenu', (e) => {
    const viewCli = document.getElementById('view-cliente');
    if (viewCli && viewCli.classList.contains('active')) {
        const target = e.target.closest('.game-card, .modal-content, img, #container-senha-protegida-modal');
        if (target) { e.preventDefault(); return false; }
    }
});

// ==========================================================================
// MÓDULO GERENCIAL: TEMPORADAS MENSAIS (HISTÓRICO COMPLETO)
// ==========================================================================
const MESES_TEMPORADA = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const ROTULOS_EVENTOS = {
    cadastro: "👤 Novo cadastro",
    comprovante_enviado: "📤 Comprovante enviado",
    pagamento_valido: "✅ Pagamento aprovado",
    pagamento_invalido: "❌ Pagamento recusado",
    sugestao: "💡 Sugestão",
    card_criado: "🎵 Card criado",
    card_editado: "🔄 Card editado",
    card_excluido: "🗑️ Card excluído",
    acesso_manual: "🎁 Atualização liberada manualmente",
    acesso_removido: "🚫 Atualização removida",
    novidade: "📣 Novidade publicada",
    novidade_editada: "✏️ Novidade editada",
    novidade_excluida: "🗑️ Novidade excluída",
    comentario: "💬 Comentário em novidade",
    exclusao_conta: "🚨 Solicitação de exclusão de conta",
    mensagem: "✉️ Mensagem interna",
    encerramento: "🗓️ Encerramento da temporada"
};

let cacheTemporadas = {};
let cacheEventosTemporadaAberta = {};
let filtroEventosTemporada = "todos";
let temporadaDetalheId = null;

function idTemporadaDeData(ts) {
    const d = new Date(ts || Date.now());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function nomeTemporada(id) {
    const partes = String(id || "").split('-');
    const mes = Number(partes[1]);
    return `${MESES_TEMPORADA[mes - 1] || '?'} / ${partes[0] || '?'}`;
}

function idTemporadaSeguinte(id) {
    const partes = String(id).split('-');
    let ano = Number(partes[0]);
    let mes = Number(partes[1]) + 1;
    if (mes > 12) { mes = 1; ano++; }
    return `${ano}-${String(mes).padStart(2, '0')}`;
}

// Grava qualquer acontecimento no histórico da temporada corrente
async function registrarEventoTemporada(tipo, dados) {
    try {
        const agora = Date.now();
        const idTemp = idTemporadaDeData(agora);
        const refInfo = database.ref(`temporadas/${idTemp}/info`);
        const infoAtual = (await refInfo.once('value')).val();
        if (!infoAtual) {
            await refInfo.set({ id: idTemp, nome: nomeTemporada(idTemp), status: "aberta", aberta_em: agora, atualizado_em: agora });
        } else {
            await refInfo.update({ atualizado_em: agora });
        }
        await database.ref(`temporadas/${idTemp}/eventos`).push(Object.assign({
            tipo: tipo,
            rotulo: ROTULOS_EVENTOS[tipo] || tipo,
            timestamp: agora
        }, dados || {}));
    } catch (erro) {
        console.warn("Não foi possível registrar o evento da temporada:", erro && erro.message);
    }
}

function iniciarModuloTemporadas() {
    escutar('temporadas', 'value', snapshot => {
        cacheTemporadas = snapshot.val() || {};
        const idAtual = idTemporadaDeData();
        const temp = cacheTemporadas[idAtual] || {};
        cacheEventosTemporadaAberta = temp.eventos || {};
        renderizarPainelTemporadas();
        if (temporadaDetalheId) renderizarDetalheTemporada(temporadaDetalheId);
    });
}

function linhasEventos(eventos, filtro) {
    const ids = Object.keys(eventos || {})
        .filter(id => filtro === "todos" || eventos[id].tipo === filtro)
        .sort((a, b) => (eventos[b].timestamp || 0) - (eventos[a].timestamp || 0));
    if (!ids.length) return `<p class="vazio-lista">Nenhum registro para este filtro.</p>`;
    return `<div class="lista-eventos-temporada">${ids.map(id => {
        const e = eventos[id];
        const detalhes = [];
        if (e.jogador) detalhes.push(`<strong>Ouvinte:</strong> ${escapar(e.jogador)}`);
        if (e.email) detalhes.push(`<strong>E-mail:</strong> ${escapar(e.email)}`);
        if (e.whatsapp) detalhes.push(`<strong>WhatsApp:</strong> ${escapar(e.whatsapp)}`);
        if (e.patch) detalhes.push(`<strong>Atualização:</strong> ${escapar(e.patch)}`);
        if (e.valor) detalhes.push(`<strong>Valor:</strong> ${escapar(e.valor)}`);
        if (e.titulo) detalhes.push(`<strong>Título:</strong> ${escapar(e.titulo)}`);
        if (e.motivo) detalhes.push(`<strong>Motivo:</strong> ${escapar(e.motivo)}`);
        if (e.uid) detalhes.push(`<strong>ID interno:</strong> ${escapar(e.uid)}`);
        return `
            <div class="evento-temporada">
                <div class="evento-cabecalho">
                    <span class="evento-tag">${escapar(e.rotulo || ROTULOS_EVENTOS[e.tipo] || e.tipo)}</span>
                    <span class="evento-data">${formatarData(e.timestamp)}</span>
                </div>
                ${detalhes.length ? `<p class="evento-detalhe">${detalhes.join(" · ")}</p>` : ""}
                ${e.descricao ? `<div class="corpo-email" style="margin-top:6px;">${escapar(e.descricao)}</div>` : ""}
            </div>`;
    }).join("")}</div>`;
}

function barraFiltrosEventos(eventos, filtroAtivo, funcaoJs) {
    const tipos = Array.from(new Set(Object.keys(eventos || {}).map(id => eventos[id].tipo)));
    return `<div class="tabs-scroll" style="margin:10px 0;">
        <button type="button" class="tab-btn ${filtroAtivo === 'todos' ? 'active' : ''}" onclick="${funcaoJs}('todos')">Todos (${Object.keys(eventos || {}).length})</button>
        ${tipos.map(t => `<button type="button" class="tab-btn ${filtroAtivo === t ? 'active' : ''}" onclick="${funcaoJs}('${t}')">${escapar(ROTULOS_EVENTOS[t] || t)}</button>`).join("")}
    </div>`;
}

function filtrarEventosTemporadaAberta(tipo) {
    filtroEventosTemporada = tipo;
    renderizarPainelTemporadas();
}

function renderizarPainelTemporadas() {
    const area = document.getElementById('area-temporada-aberta');
    const lista = document.getElementById('lista-temporadas-historico');
    if (!area || !lista) return;

    const idAtual = idTemporadaDeData();
    const m = calcularMetricas();
    const eventos = cacheEventosTemporadaAberta || {};

    document.getElementById('titulo-temporada-atual').innerText = `Temporada aberta: ${nomeTemporada(idAtual)}`;
    montarKpis(document.getElementById('grid-kpis-temporada-aberta'), [
        { rotulo: "Faturamento no mês", valor: formatarMoeda(m.faturamento) },
        { rotulo: "Atualizações vendidas", valor: m.patchesVendidos },
        { rotulo: "Registros no histórico", valor: Object.keys(eventos).length },
        { rotulo: "Comprovantes pendentes", valor: m.pedidosPendentes, classe: m.pedidosPendentes ? "alerta" : "" },
        { rotulo: "Ouvintees cadastrados", valor: m.totalUsuarios },
        { rotulo: "Novos no mês", valor: m.novos30 }
    ]);

    area.innerHTML = barraFiltrosEventos(eventos, filtroEventosTemporada, 'filtrarEventosTemporadaAberta') + linhasEventos(eventos, filtroEventosTemporada);

    const ids = Object.keys(cacheTemporadas).sort().reverse();
    lista.innerHTML = ids.length ? ids.map(id => {
        const t = cacheTemporadas[id] || {};
        const info = t.info || {};
        const f = t.fechamento || {};
        const qtd = Object.keys(t.eventos || {}).length;
        const encerrada = info.status === "encerrada";
        return `
            <div class="user-item" style="border-left:4px solid ${encerrada ? '#5d6672' : '#00a3c4'};">
                <div class="user-info">
                    <p><strong>🗓️ ${escapar(nomeTemporada(id))}</strong> ${encerrada ? '<span class="tag-temporada">ENCERRADA</span>' : '<span class="tag-temporada aberta">EM ANDAMENTO</span>'}</p>
                    <p><strong>Registros:</strong> ${qtd}</p>
                    ${encerrada ? `<p><strong>Faturamento apurado:</strong> ${escapar(formatarMoeda(f.faturamento || 0))} · <strong>Atualizações:</strong> ${escapar(f.patches_vendidos != null ? f.patches_vendidos : 0)}</p>
                    <p style="font-size:0.75rem; color:#5d6672;">Encerrada em ${formatarData(f.encerrada_em)}</p>` : ""}
                </div>
                <button class="btn-visualizar-comprovante" onclick="abrirDetalheTemporada('${id}')">📚 Ver histórico completo</button>
                ${encerrada ? "" : `<button class="btn-visualizar-comprovante btn-encerrar-temporada-item" onclick="encerrarTemporadaMensal('${id}')">🗓️ Encerrar temporada</button>`}
            </div>`;
    }).join("") : `<p class="vazio-lista">Nenhuma temporada registrada ainda.</p>`;
}

function abrirDetalheTemporada(id) {
    temporadaDetalheId = id;
    filtroEventosDetalhe = "todos";
    renderizarDetalheTemporada(id);
    document.getElementById('modal-temporada-detalhe').classList.add('active');
}

let filtroEventosDetalhe = "todos";
function filtrarEventosDetalhe(tipo) {
    filtroEventosDetalhe = tipo;
    renderizarDetalheTemporada(temporadaDetalheId);
}

function renderizarDetalheTemporada(id) {
    const t = cacheTemporadas[id] || {};
    const info = t.info || {};
    const f = t.fechamento || {};
    const eventos = t.eventos || {};
    document.getElementById('titulo-temporada-detalhe').innerText = `🗓️ Temporada ${nomeTemporada(id)}`;

    const kpis = info.status === "encerrada" ? [
        { rotulo: "Faturamento", valor: formatarMoeda(f.faturamento || 0) },
        { rotulo: "Atualizações vendidas", valor: f.patches_vendidos || 0 },
        { rotulo: "Ticket médio", valor: formatarMoeda(f.ticket_medio || 0) },
        { rotulo: "Ouvintees pagantes", valor: f.ouvintes_pagantes || 0 },
        { rotulo: "Cadastros no período", valor: f.novos_usuarios || 0 },
        { rotulo: "Registros", valor: Object.keys(eventos).length }
    ] : [
        { rotulo: "Status", valor: "Em andamento" },
        { rotulo: "Registros", valor: Object.keys(eventos).length },
        { rotulo: "Aberta em", valor: formatarData(info.aberta_em) }
    ];
    montarKpis(document.getElementById('grid-kpis-temporada-detalhe'), kpis);

    document.getElementById('conteudo-temporada-detalhe').innerHTML =
        barraFiltrosEventos(eventos, filtroEventosDetalhe, 'filtrarEventosDetalhe') +
        linhasEventos(eventos, filtroEventosDetalhe);
}

function exportarHistoricoTemporada() {
    const t = cacheTemporadas[temporadaDetalheId] || {};
    const eventos = t.eventos || {};
    const linhas = [["Data", "Tipo", "Ouvinte", "E-mail", "WhatsApp", "Atualização/Título", "Valor", "Detalhe"]];
    Object.keys(eventos)
        .sort((a, b) => (eventos[a].timestamp || 0) - (eventos[b].timestamp || 0))
        .forEach(id => {
            const e = eventos[id];
            linhas.push([formatarData(e.timestamp), ROTULOS_EVENTOS[e.tipo] || e.tipo, e.jogador || "", e.email || "", e.whatsapp || "", e.patch || e.titulo || "", e.valor || "", (e.descricao || e.motivo || "").replace(/\n/g, " ")]);
        });
    const csv = linhas.map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `temporada-${temporadaDetalheId}.csv`;
    a.click();
}

// Encerramento mensal: fotografa os números, arquiva os aprovados e abre o mês seguinte
async function encerrarTemporadaMensal(idEscolhido) {
    const idMesCorrente = idTemporadaDeData();
    if (typeof idEscolhido === "string" && idEscolhido && idEscolhido !== idMesCorrente) {
        return encerrarTemporadaAntiga(idEscolhido);
    }
    const idAtual = idMesCorrente;
    if (!await confirmarHub(`⚠️ ENCERRAMENTO DA TEMPORADA ${nomeTemporada(idAtual).toUpperCase()}\n\nOs números serão fotografados e ficarão salvos no histórico, os aprovados serão arquivados e a temporada seguinte será aberta.\n\nConfirmar encerramento?`)) return;
    const botao = document.getElementById('btn-encerrar-temporada');
    try {
        if (botao) { botao.disabled = true; botao.innerText = "ENCERRANDO TEMPORADA..."; }
        const m = calcularMetricas();
        const agora = Date.now();

        const fechamento = {
            faturamento: m.faturamento,
            patches_vendidos: m.patchesVendidos,
            ticket_medio: m.patchesVendidos ? m.faturamento / m.patchesVendidos : 0,
            ouvintes_pagantes: m.totalPagos,
            total_usuarios: m.totalUsuarios,
            novos_usuarios: m.novos30,
            comprovantes_pendentes: m.pedidosPendentes,
            cards_no_catalogo: m.totalCards,
            vendas_por_patch: m.vendasPorPatch,
            encerrada_em: agora
        };

        await database.ref(`temporadas/${idAtual}/fechamento`).set(fechamento);
        await database.ref(`temporadas/${idAtual}/info`).update({
            id: idAtual, nome: nomeTemporada(idAtual), status: "encerrada", encerrada_em: agora
        });

        await registrarEventoTemporada('encerramento', {
            titulo: `Encerramento da temporada ${nomeTemporada(idAtual)}`,
            valor: formatarMoeda(m.faturamento),
            descricao: `Temporada encerrada com ${m.patchesVendidos} atualização(ões) vendida(s), ${m.totalPagos} ouvinte(s) pagante(s) e faturamento de ${formatarMoeda(m.faturamento)}.`
        });

        // arquiva os aprovados do período
        const snapshot = await database.ref('usuarios').once('value');
        const usuarios = snapshot.val() || {};
        const lote = {};
        Object.keys(usuarios).forEach(uid => {
            if (usuarios[uid].email !== EMAIL_ADMIN && usuarios[uid].status_cadastro === "pago") {
                lote[`usuarios/${uid}/status_cadastro`] = "cliente_cadastrado";
                lote[`usuarios/${uid}/pedidos`] = null;
            }
        });
        if (Object.keys(lote).length) await database.ref().update(lote);

        const proxima = idTemporadaSeguinte(idAtual);
        await database.ref(`temporadas/${proxima}/info`).update({
            id: proxima, nome: nomeTemporada(proxima), status: "aberta", aberta_em: agora
        });
        await database.ref('temporada_atual').set({ id: proxima, aberta_em: agora });

        alert(`🗂️ Temporada ${nomeTemporada(idAtual)} encerrada e arquivada!\nTudo o que aconteceu continua disponível no menu Temporadas.`);
    } catch (erro) {
        alert("Erro ao encerrar a temporada: " + erro.message);
    } finally {
        if (botao) { botao.disabled = false; botao.innerText = "🗓️ ENCERRAR TEMPORADA DO MÊS"; }
    }
}

// Encerra uma temporada de mês anterior que ficou em aberto (sem mexer nos ouvintes atuais)
async function encerrarTemporadaAntiga(id) {
    if (!await confirmarHub(`⚠️ ENCERRAR A TEMPORADA ${nomeTemporada(id).toUpperCase()}?\n\nEla será marcada como encerrada e seus registros continuarão guardados no histórico. Os ouvintes e a temporada atual não serão alterados.`)) return;
    try {
        const t = cacheTemporadas[id] || {};
        const agora = Date.now();
        await database.ref(`temporadas/${id}/fechamento`).update({
            registros: Object.keys(t.eventos || {}).length,
            encerrada_em: agora,
            encerrada_manualmente: true
        });
        await database.ref(`temporadas/${id}/info`).update({
            id, nome: nomeTemporada(id), status: "encerrada", encerrada_em: agora
        });
        alert(`🗂️ Temporada ${nomeTemporada(id)} encerrada!`);
    } catch (erro) {
        alert("Erro ao encerrar a temporada: " + erro.message);
    }
}

// ==========================================================================
// MÓDULO NOVIDADES! (ADMIN PUBLICA / OUVINTE LÊ E COMENTA)
// ==========================================================================
let cacheNovidades = {};
let cacheNovidadesLidas = {};
let novidadeAbertaId = null;
let novidadeEmEdicao = "";

function ordemNovidades(dados) {
    return Object.keys(dados || {}).sort((a, b) => (dados[b].publicado_em || 0) - (dados[a].publicado_em || 0));
}

function linksDaNovidade(n) {
    return (n.links || []).filter(l => l && l.url);
}

// ---------- ADMIN ----------
function iniciarModuloNovidadesAdmin() {
    escutar('novidades', 'value', snapshot => {
        cacheNovidades = snapshot.val() || {};
        renderizarNovidadesAdmin();
    });
}

function renderizarNovidadesAdmin() {
    const lista = document.getElementById('lista-novidades-admin');
    if (!lista) return;
    const ids = ordemNovidades(cacheNovidades);
    if (!ids.length) { lista.innerHTML = `<p class="vazio-lista">Nenhuma novidade publicada ainda.</p>`; return; }
    lista.innerHTML = ids.map(id => {
        const n = cacheNovidades[id];
        const comentarios = n.comentarios || {};
        const idsCom = Object.keys(comentarios).sort((a, b) => (comentarios[a].timestamp || 0) - (comentarios[b].timestamp || 0));
        return `
            <div class="user-item" style="border-left:4px solid #00a3c4;">
                <div class="user-info">
                    <p><strong>📣 ${escapar(n.titulo || 'Sem título')}</strong></p>
                    <p style="font-size:0.75rem; color:#5d6672;">Publicada em ${formatarData(n.publicado_em)}${n.atualizado_em ? ` · editada em ${formatarData(n.atualizado_em)}` : ''}</p>
                    <div class="corpo-email" style="margin-top:8px;">${escapar(n.descricao || "")}</div>
                    ${linksDaNovidade(n).length ? `<p style="margin-top:8px;"><strong>Downloads:</strong> ${linksDaNovidade(n).map(l => escapar(l.texto || l.url)).join(" · ")}</p>` : ""}
                    <p style="margin-top:6px;"><strong>Comentários:</strong> ${n.comentarios_ativos === false ? '<span style="color:#d64545;">desativados</span>' : '<span style="color:#00a3c4;">liberados</span>'} · ${idsCom.length} recebido(s)</p>
                    ${idsCom.length ? `<div class="lista-comentarios-admin">${idsCom.map(cid => {
                        const c = comentarios[cid];
                        return `<div class="comentario-item">
                            <p class="comentario-autor">${escapar(c.nome || 'Ouvinte')} <span>${formatarData(c.timestamp)}</span></p>
                            <p class="comentario-texto">${escapar(c.texto || "")}</p>
                            <button type="button" class="btn-mini-msg perigo" onclick="excluirComentarioNovidade('${id}','${cid}')">🗑️ Excluir comentário</button>
                        </div>`;
                    }).join("")}</div>` : ""}
                </div>
                <button class="btn-inject" onclick="carregarNovidadeParaEdicao('${id}')">✏️ Editar novidade</button>
                <button class="btn-visualizar-comprovante" onclick="alternarComentariosNovidade('${id}')">${n.comentarios_ativos === false ? '💬 Liberar comentários' : '🔇 Bloquear comentários'}</button>
                <button class="btn-sair" style="width:100%; margin-top:6px;" onclick="excluirNovidade('${id}')">🗑️ Apagar novidade</button>
            </div>`;
    }).join("");
}

const formNovidade = document.getElementById('form-novidade');
if (formNovidade) {
    formNovidade.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titulo = document.getElementById('novidade-titulo').value.trim();
        const descricao = document.getElementById('novidade-descricao').value.trim();
        if (!titulo || !descricao) return alert("Preencha o título e a descrição da novidade.");

        const links = [];
        for (let i = 1; i <= 4; i++) {
            const texto = document.getElementById(`novidade-link-txt-${i}`).value.trim();
            const url = document.getElementById(`novidade-link-url-${i}`).value.trim();
            if (url) links.push({ texto: texto || `Download ${i}`, url: url });
        }

        const comentariosAtivos = document.getElementById('novidade-permitir-comentarios').checked;

        try {
            if (novidadeEmEdicao) {
                const anterior = cacheNovidades[novidadeEmEdicao] || {};
                await database.ref(`novidades/${novidadeEmEdicao}`).update({
                    titulo, descricao, links, comentarios_ativos: comentariosAtivos, atualizado_em: Date.now()
                });
                await registrarEventoTemporada('novidade_editada', { titulo, descricao });
                alert("🔄 Novidade atualizada!");
            } else {
                await database.ref('novidades').push({
                    titulo, descricao, links,
                    comentarios_ativos: comentariosAtivos,
                    publicado_em: Date.now(),
                    autor: "Administração"
                });
                await registrarEventoTemporada('novidade', { titulo, descricao });
                alert("📣 Novidade publicada! Todos os ouvintes serão avisados na tela.");
            }
            cancelarEdicaoNovidade();
        } catch (erro) { alert("Erro ao salvar novidade: " + erro.message); }
    });
}

function carregarNovidadeParaEdicao(id) {
    const n = cacheNovidades[id];
    if (!n) return;
    novidadeEmEdicao = id;
    document.getElementById('novidade-titulo').value = n.titulo || "";
    document.getElementById('novidade-descricao').value = n.descricao || "";
    document.getElementById('novidade-permitir-comentarios').checked = n.comentarios_ativos !== false;
    for (let i = 1; i <= 4; i++) {
        const l = (n.links || [])[i - 1] || {};
        document.getElementById(`novidade-link-txt-${i}`).value = l.texto || "";
        document.getElementById(`novidade-link-url-${i}`).value = l.url || "";
    }
    document.getElementById('titulo-form-novidade').innerText = "Editando novidade";
    document.getElementById('btn-cancelar-novidade').style.display = "block";
    abrirAbaAdmin('novidades');
    window.scrollTo(0, 0);
}

function cancelarEdicaoNovidade() {
    novidadeEmEdicao = "";
    if (formNovidade) formNovidade.reset();
    document.getElementById('novidade-permitir-comentarios').checked = true;
    document.getElementById('titulo-form-novidade').innerText = "Publicar nova novidade";
    document.getElementById('btn-cancelar-novidade').style.display = "none";
}

const btnCancelarNovidade = document.getElementById('btn-cancelar-novidade');
if (btnCancelarNovidade) btnCancelarNovidade.addEventListener('click', cancelarEdicaoNovidade);

async function excluirNovidade(id) {
    const n = cacheNovidades[id] || {};
    if (!await confirmarHub(`Apagar definitivamente a novidade "${n.titulo || ''}" e todos os comentários dela?`)) return;
    try {
        await database.ref(`novidades/${id}`).remove();
        await registrarEventoTemporada('novidade_excluida', { titulo: n.titulo || "" });
        if (novidadeEmEdicao === id) cancelarEdicaoNovidade();
    } catch (erro) { alert("Erro: " + erro.message); }
}

async function alternarComentariosNovidade(id) {
    const n = cacheNovidades[id] || {};
    await database.ref(`novidades/${id}/comentarios_ativos`).set(n.comentarios_ativos === false);
}

async function excluirComentarioNovidade(idNovidade, idComentario) {
    if (!await confirmarHub("Excluir este comentário?")) return;
    await database.ref(`novidades/${idNovidade}/comentarios/${idComentario}`).remove();
}

// ---------- OUVINTE ----------
function ouvirNovidadesCliente(uid) {
    escutar('novidades', 'value', snapshot => {
        cacheNovidades = snapshot.val() || {};
        renderizarNovidadesCliente();
    });
    escutar(`usuarios/${uid}/novidades_lidas`, 'value', snapshot => {
        cacheNovidadesLidas = snapshot.val() || {};
        renderizarNovidadesCliente();
    });
}

function idsNovidadesNaoLidas() {
    return ordemNovidades(cacheNovidades).filter(id => !cacheNovidadesLidas[id]);
}

function renderizarNovidadesCliente() {
    const ids = ordemNovidades(cacheNovidades);
    const naoLidas = idsNovidadesNaoLidas();

    const badge = document.getElementById('badge-novidades-nao-lidas');
    if (badge) {
        badge.innerText = naoLidas.length;
        badge.style.display = naoLidas.length ? "inline-block" : "none";
    }

    const alerta = document.getElementById('alerta-novidades-novas');
    const listaAlerta = document.getElementById('lista-alerta-novidades');
    if (alerta && listaAlerta) {
        if (naoLidas.length) {
            listaAlerta.innerHTML = naoLidas.map(id => {
                const n = cacheNovidades[id];
                return `<button type="button" class="item-alerta-novidade" onclick="abrirNovidade('${id}')">
                    <strong>📣 ${escapar(n.titulo || 'Novidade')}</strong>
                    <span>${formatarData(n.publicado_em)} · toque para ler</span>
                </button>`;
            }).join("");
            alerta.style.display = "block";
        } else {
            alerta.style.display = "none";
        }
    }

    const lista = document.getElementById('lista-novidades-cliente');
    if (lista) {
        lista.innerHTML = ids.length ? ids.map(id => {
            const n = cacheNovidades[id];
            const lida = !!cacheNovidadesLidas[id];
            return `<button type="button" class="item-novidade ${lida ? '' : 'nao-lida'}" onclick="abrirNovidade('${id}')">
                <span class="item-novidade-titulo">📣 ${escapar(n.titulo || 'Novidade')} ${lida ? '' : '<em class="tag-nova">NOVA</em>'}</span>
                <span class="item-novidade-data">${formatarData(n.publicado_em)}</span>
                <span class="item-novidade-previa">${escapar((n.descricao || "").slice(0, 120))}${(n.descricao || "").length > 120 ? '…' : ''}</span>
            </button>`;
        }).join("") : `<p class="vazio-lista">Nenhuma novidade publicada até agora.</p>`;
    }

    if (novidadeAbertaId && cacheNovidades[novidadeAbertaId]) renderizarNovidadeAberta(novidadeAbertaId);
}

async function abrirNovidade(id) {
    const n = cacheNovidades[id];
    if (!n) return;
    novidadeAbertaId = id;
    renderizarNovidadeAberta(id);
    document.getElementById('modal-novidade-detalhe').classList.add('active');
    if (usuarioLogadoUid && !cacheNovidadesLidas[id]) {
        try { await database.ref(`usuarios/${usuarioLogadoUid}/novidades_lidas/${id}`).set(Date.now()); } catch (e) { }
    }
}

function fecharNovidade() {
    novidadeAbertaId = null;
    document.getElementById('modal-novidade-detalhe').classList.remove('active');
}

function renderizarNovidadeAberta(id) {
    const n = cacheNovidades[id];
    if (!n) return;
    const ehAdmin = auth.currentUser && auth.currentUser.email === EMAIL_ADMIN;
    document.getElementById('novidade-detalhe-titulo').innerText = n.titulo || "Novidade";
    document.getElementById('novidade-detalhe-data').innerText = `Publicada em ${formatarData(n.publicado_em)}${n.atualizado_em ? ` · atualizada em ${formatarData(n.atualizado_em)}` : ''}`;
    document.getElementById('novidade-detalhe-descricao').innerHTML = escapar(n.descricao || "").replace(/\n/g, "<br>");

    const areaLinks = document.getElementById('novidade-detalhe-links');
    const links = linksDaNovidade(n);
    areaLinks.innerHTML = links.length
        ? links.map(l => `<a class="btn-download-dinamico" href="${escapar(l.url)}" target="_blank" rel="noopener">⬇️ ${escapar(l.texto || 'Download')}</a>`).join("")
        : "";

    const comentarios = n.comentarios || {};
    const idsCom = Object.keys(comentarios).sort((a, b) => (comentarios[a].timestamp || 0) - (comentarios[b].timestamp || 0));
    document.getElementById('novidade-detalhe-comentarios').innerHTML = idsCom.length
        ? idsCom.map(cid => {
            const c = comentarios[cid];
            return `<div class="comentario-item">
                <p class="comentario-autor">${escapar(c.nome || 'Ouvinte')} <span>${formatarData(c.timestamp)}</span></p>
                <p class="comentario-texto">${escapar(c.texto || "")}</p>
                ${ehAdmin ? `<button type="button" class="btn-mini-msg perigo" onclick="excluirComentarioNovidade('${id}','${cid}')">🗑️ Excluir</button>` : ""}
            </div>`;
        }).join("")
        : `<p class="vazio-lista">Nenhum comentário ainda. Seja o primeiro!</p>`;

    const form = document.getElementById('form-comentario-novidade');
    const aviso = document.getElementById('aviso-comentarios-bloqueados');
    const permitido = n.comentarios_ativos !== false;
    if (form) form.style.display = permitido && !ehAdmin ? "block" : "none";
    if (aviso) aviso.style.display = permitido ? "none" : "block";
}

const formComentarioNovidade = document.getElementById('form-comentario-novidade');
if (formComentarioNovidade) {
    formComentarioNovidade.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!novidadeAbertaId || !usuarioLogadoUid) return;
        const campo = document.getElementById('novidade-comentario-texto');
        const texto = campo.value.trim();
        if (!texto) return;
        const n = cacheNovidades[novidadeAbertaId] || {};
        try {
            await database.ref(`novidades/${novidadeAbertaId}/comentarios`).push({
                uid: usuarioLogadoUid,
                nome: `${dadosClienteAtual.nome || ""} ${dadosClienteAtual.sobrenome || ""}`.trim() || "Ouvinte",
                email: dadosClienteAtual.email || "",
                texto: texto,
                timestamp: Date.now()
            });
            await registrarEventoTemporada('comentario', {
                titulo: n.titulo || "",
                jogador: `${dadosClienteAtual.nome || ""} ${dadosClienteAtual.sobrenome || ""}`.trim(),
                email: dadosClienteAtual.email || "",
                whatsapp: dadosClienteAtual.whatsapp || "",
                uid: usuarioLogadoUid,
                descricao: texto
            });
            campo.value = "";
        } catch (erro) { alert("Erro ao comentar: " + erro.message); }
    });
}

const btnAbrirNovidades = document.getElementById('btn-abrir-novidades');
if (btnAbrirNovidades) btnAbrirNovidades.addEventListener('click', () => {
    renderizarNovidadesCliente();
    document.getElementById('modal-novidades').classList.add('active');
});
const btnFecharNovidades = document.getElementById('btn-fechar-novidades');
if (btnFecharNovidades) btnFecharNovidades.addEventListener('click', () => document.getElementById('modal-novidades').classList.remove('active'));
const btnFecharNovidadeDetalhe = document.getElementById('btn-fechar-novidade-detalhe');
if (btnFecharNovidadeDetalhe) btnFecharNovidadeDetalhe.addEventListener('click', fecharNovidade);
const btnFecharAlertaNovidades = document.getElementById('btn-fechar-alerta-novidades');
if (btnFecharAlertaNovidades) btnFecharAlertaNovidades.addEventListener('click', () => {
    document.getElementById('alerta-novidades-novas').style.display = "none";
});
const btnFecharTemporadaDetalhe = document.getElementById('btn-fechar-temporada-detalhe');
if (btnFecharTemporadaDetalhe) btnFecharTemporadaDetalhe.addEventListener('click', () => {
    temporadaDetalheId = null;
    document.getElementById('modal-temporada-detalhe').classList.remove('active');
});
const btnEncerrarTemporada = document.getElementById('btn-encerrar-temporada');
if (btnEncerrarTemporada) btnEncerrarTemporada.addEventListener('click', encerrarTemporadaMensal);
const btnExportarTemporada = document.getElementById('btn-exportar-temporada');
if (btnExportarTemporada) btnExportarTemporada.addEventListener('click', exportarHistoricoTemporada);


// ==========================================================================
// CAPA DO CARD: UPLOAD DE ARQUIVO (GIF animado preservado)
// ==========================================================================
(function () {
    const btn = document.getElementById('btn-escolher-capa-card');
    const input = document.getElementById('input-capa-card');
    const campo = document.getElementById('card-capa');
    const status = document.getElementById('status-capa-card');
    if (!btn || !input || !campo) return;
    btn.addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
        const arquivo = input.files && input.files[0];
        input.value = "";
        if (!arquivo) return;
        try {
            let base64;
            const ehGif = arquivo.type === 'image/gif' || /\.gif$/i.test(arquivo.name);
            if (ehGif) {
                if (arquivo.size > 3 * 1024 * 1024) throw new Error("GIF muito grande (limite 3MB).");
                base64 = await new Promise((res, rej) => {
                    const l = new FileReader();
                    l.onload = () => res(l.result);
                    l.onerror = () => rej(new Error("Falha ao carregar o arquivo."));
                    l.readAsDataURL(arquivo);
                });
            } else {
                base64 = await converterImagemParaBase64(arquivo, 800, true, 'jpeg'); // recorte quadrado 1:1
            }
            campo.value = base64;
            if (status) status.textContent = "✅ Capa carregada: " + arquivo.name + (ehGif ? " (GIF animado)" : "");
        } catch (e) {
            if (status) status.textContent = "⚠️ " + e.message;
        }
    });
})();

// ==========================================================================
// PROTEÇÃO DO SITE: atalhos, botão direito, cópia/seleção e links no rodapé
// Tudo liberado apenas para o administrador.
// ==========================================================================
(function () {
    let ehAdmin = false;
    const body = document.body;
    const aplicar = () => body.classList.toggle('modo-protegido', !ehAdmin);
    aplicar();
    try {
        auth.onAuthStateChanged(u => { ehAdmin = !!(u && u.email === EMAIL_ADMIN); aplicar(); });
    } catch (e) { /* ignore */ }

    const campoEditavel = el => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
    const areaPermitida = el => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"], .permitir-copia'));

    // Botão direito
    document.addEventListener('contextmenu', e => { if (!ehAdmin) e.preventDefault(); }, true);

    // Atalhos do navegador
    document.addEventListener('keydown', e => {
        if (ehAdmin) return;
        const k = (e.key || '').toLowerCase();
        const fn = /^f\d{1,2}$/.test(k);
        const mod = e.ctrlKey || e.metaKey || e.altKey;
        if (fn || k === 'contextmenu') { e.preventDefault(); e.stopPropagation(); return; }
        if (!mod) return;
        // Dentro de campos de texto, permite apenas edição básica
        if (campoEditavel(e.target) && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey &&
            ['c', 'v', 'x', 'a', 'z', 'y', 'backspace', 'delete', 'arrowleft', 'arrowright', 'home', 'end'].includes(k)) return;
        e.preventDefault(); e.stopPropagation();
    }, true);

    // Cópia, recorte e seleção
    ['copy', 'cut'].forEach(ev => document.addEventListener(ev, e => {
        if (!ehAdmin && !areaPermitida(e.target)) e.preventDefault();
    }, true));
    document.addEventListener('selectstart', e => {
        if (!ehAdmin && !areaPermitida(e.target)) e.preventDefault();
    }, true);
    document.addEventListener('dragstart', e => {
        if (!ehAdmin && !campoEditavel(e.target)) e.preventDefault();
    }, true);

    // Esconde URLs dos links (barra de status no rodapé do navegador)
    const esconderHref = a => {
        if (!a || !a.hasAttribute('href')) return;
        const href = a.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('data:') || href.startsWith('blob:')) return;
        a.dataset.hrefProtegido = href;
        a.removeAttribute('href');
        a.style.cursor = 'pointer';
        a.setAttribute('role', a.getAttribute('role') || 'link');
        if (!a.hasAttribute('tabindex')) a.setAttribute('tabindex', '0');
    };
    ['mouseover', 'focusin', 'touchstart'].forEach(ev => document.addEventListener(ev, e => {
        if (ehAdmin) return;
        const a = e.target.closest && e.target.closest('a[href]');
        if (a) esconderHref(a);
    }, true));
    const abrir = (a, e) => {
        const href = a.dataset.hrefProtegido;
        if (!href) return;
        e.preventDefault();
        if (a.hasAttribute('download')) {
            a.setAttribute('href', href); a.click(); a.removeAttribute('href'); return;
        }
        if (a.target === '_blank') window.open(href, '_blank', 'noopener');
        else window.location.href = href;
    };
    document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[data-href-protegido]');
        if (a && !a.hasAttribute('href')) abrir(a, e);
    }, true);
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const a = e.target.closest && e.target.closest('a[data-href-protegido]');
        if (a && !a.hasAttribute('href')) abrir(a, e);
    });
})();


// ==========================================================================
// TEMA: escuro (padrão) e claro (alternativo), salvo no navegador
// ==========================================================================
function aplicarTema(tema) {
    const claro = tema === 'claro';
    if (claro) document.documentElement.setAttribute('data-tema', 'claro');
    else document.documentElement.removeAttribute('data-tema');
    document.querySelectorAll('.btn-tema').forEach(b => {
        b.textContent = claro ? '🌙' : '☀️';
        b.title = claro ? 'Mudar para o tema escuro' : 'Mudar para o tema claro';
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', claro ? '#2b2f36' : '#15181c');
}
function alternarTema() {
    const novo = document.documentElement.getAttribute('data-tema') === 'claro' ? 'escuro' : 'claro';
    try { localStorage.setItem('ao_tema', novo); } catch (e) { /* ignore */ }
    aplicarTema(novo);
}
window.alternarTema = alternarTema;
aplicarTema(document.documentElement.getAttribute('data-tema') === 'claro' ? 'claro' : 'escuro');
