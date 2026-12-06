// ==========================================================================
// PIX AUTOMÁTICO — gera BR Code (Copia e Cola) + QR Code únicos por compra
// O pagamento é confirmado pelo Cloudflare Worker (worker/pix-worker.js),
// que marca a cobrança como "pago" e libera a atualização na conta do ouvinte.
// ==========================================================================

// Endereço do Worker (mesmo domínio do site, rota /api/*)
const PIX_WORKER_URL = CONFIG_OUVINTE.workerUrl;
const PIX_VALIDADE_MINUTOS = 30;

function formatarCPFDigitado(valor) {
    const d = valor.replace(/\D/g, "").substring(0, 11);
    return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

let pixListenerAtivo = null;
let pixCardAtual = null;

function abrirModalPixAutomaticoCarrinho(compra) {
    pixCardAtual = compra;
    document.getElementById("titulo-pix-automatico").innerText = `Pix da seleção (${compra.itens.length} itens)`;
    document.getElementById("texto-valor-pix-automatico").innerText = formatarMoeda(compra.valor);
    document.getElementById("form-dados-pagador").style.display = "block";
    document.getElementById("area-pix-gerado").style.display = "none";
    document.getElementById("erro-pagador").style.display = "none";
    document.getElementById("pagador-nome").value = [dadosClienteAtual.nome, dadosClienteAtual.sobrenome].filter(Boolean).join(" ");
    document.getElementById("pagador-cpf").value = "";
    document.getElementById("btn-pix-manual-alternativo").hidden = false;
    document.getElementById("modal-pix-automatico").classList.add("active");
}

function fecharModalPixAutomatico() {
    document.getElementById("modal-pix-automatico").classList.remove("active");
    if (pixListenerAtivo) { pixListenerAtivo.off(); pixListenerAtivo = null; }
}

function mostrarErroPagador(msg) {
    const el = document.getElementById("erro-pagador");
    el.innerText = msg;
    el.style.display = "block";
}

function atualizarStatusPixNaTela(status) {
    const el = document.getElementById("status-pix-automatico");
    el.className = "status-pix " + (status || "pendente");
    if (status === "pago") el.innerText = "✅ PAGO! Atualizações liberadas na sua biblioteca.";
    else if (status === "expirado") el.innerText = "⌛ Este Pix expirou. Gere um novo.";
    else el.innerText = "⏳ Aguardando pagamento...";
}

async function gerarPixParaCompra(e) {
    e.preventDefault();
    if (!pixCardAtual || !usuarioLogadoUid) return;
    const nome = document.getElementById("pagador-nome").value.trim().replace(/\s+/g, " ");
    const cpf = document.getElementById("pagador-cpf").value.replace(/\D/g, "");
    if (nome.split(" ").length < 2) return mostrarErroPagador("Digite seu nome completo (nome e sobrenome).");
    if (!validarCPF(cpf)) return mostrarErroPagador("CPF inválido. Confira os números.");

    const btn = document.getElementById("btn-gerar-pix");
    btn.disabled = true; btn.innerText = "GERANDO...";
    try {
        const cobranca = await chamarWorker("/pix/criar", {
            ids: pixCardAtual.itens.map(i => i.id), pagador_nome: nome, pagador_cpf: cpf
        });
        const { txid, copia_cola: copiaCola } = cobranca;
        document.getElementById("texto-valor-pix-automatico").innerText = formatarMoeda(Number(cobranca.valor));
        document.getElementById("valor-final-pix").innerText = formatarMoeda(Number(cobranca.valor));
        document.getElementById("btn-pix-manual-alternativo").hidden = true;
        for (const item of pixCardAtual.itens) delete carrinhoOuvinte[item.id];
        atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte();
        document.getElementById("img-qr-pix-automatico").src = gerarImagemQrPix(copiaCola);
        document.getElementById("texto-cc-pix-automatico").value = copiaCola;
        document.getElementById("texto-txid-pix-automatico").innerText = txid;
        const btnCC = document.getElementById("btn-copiar-cc-pix-automatico");
        btnCC.onclick = () => ejecutarCopiaMusicalBlindada(copiaCola, btnCC);
        document.getElementById("form-dados-pagador").style.display = "none";
        document.getElementById("area-pix-gerado").style.display = "block";
        atualizarStatusPixNaTela("pendente");

        if (pixListenerAtivo) pixListenerAtivo.off();
        pixListenerAtivo = database.ref(`usuarios/${usuarioLogadoUid}/pix_cobrancas/${txid}/status`);
        pixListenerAtivo.on("value", snap => {
            const st = snap.val();
            atualizarStatusPixNaTela(st);
            if (st === "pago") {
                if (pixListenerAtivo) { pixListenerAtivo.off(); pixListenerAtivo = null; }
                atualizarCarrinhoOuvinte(); renderizarVitrineOuvinte();
            }
        });
    } catch (err) {
        mostrarErroPagador("Não foi possível gerar o Pix: " + err.message);
    } finally {
        btn.disabled = false; btn.innerText = "GERAR QR CODE PIX";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("form-dados-pagador");
    if (form) form.addEventListener("submit", gerarPixParaCompra);
    const btnFechar = document.getElementById("btn-fechar-pix-automatico");
    if (btnFechar) btnFechar.addEventListener("click", fecharModalPixAutomatico);
    const cpf = document.getElementById("pagador-cpf");
    if (cpf) cpf.addEventListener("input", () => { cpf.value = formatarCPFDigitado(cpf.value); });
});
