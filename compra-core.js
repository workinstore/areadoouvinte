/* Regras compartilhadas entre vitrine, carrinho e Worker. Valores em centavos. */
(function (root) {
    function centavos(valor) {
        if (typeof valor === "number") return Math.round(valor * 100);
        let texto = String(valor || "").replace(/[^\d,.-]/g, "");
        if (texto.includes(",")) texto = texto.replace(/\./g, "").replace(",", ".");
        const n = Number(texto);
        return Number.isFinite(n) ? Math.round(n * 100) : 0;
    }
    function valorItem(card) { return centavos(card.pix_valor || card.preco) / 100; }
    function idsBloqueados(usuario, agora = Date.now()) {
        const ids = new Set(Object.keys(usuario.jogos_liberados || {}).filter(id => usuario.jogos_liberados[id] === true));
        Object.values(usuario.pedidos || {}).forEach(p => { if (p.id_card_comprado) ids.add(p.id_card_comprado); });
        Object.values(usuario.pix_cobrancas || {}).forEach(c => {
            if (c.status === "pendente" && c.expira_em > agora) (c.card_ids || [c.card_id]).filter(Boolean).forEach(id => ids.add(id));
        });
        return ids;
    }
    function montarCompra(ids, catalogo, usuario = {}, pix = {}) {
        if (!Array.isArray(ids) || !ids.length || ids.length > 100) throw new Error("Selecione entre 1 e 100 itens.");
        if (new Set(ids).size !== ids.length) throw new Error("Uma atualização não pode aparecer duas vezes no carrinho.");
        const bloqueados = idsBloqueados(usuario);
        const itens = ids.map(id => {
            if (typeof id !== "string" || !/^[\w-]{1,128}$/.test(id) || !Object.prototype.hasOwnProperty.call(catalogo,id)) throw new Error("Atualização não encontrada.");
            if (bloqueados.has(id)) throw new Error("Um item já foi adquirido ou aguarda confirmação. Atualize o carrinho.");
            const card = catalogo[id];
            const valor = centavos(card.pix_valor || card.preco);
            if (!(valor > 0) || valor > 99999999) throw new Error("Preço não configurado para: " + card.titulo);
            return { id, titulo: String(card.titulo || "Atualização"), valor: valor / 100 };
        });
        const valorTotal = itens.reduce((n, i) => n + Math.round(i.valor * 100), 0) / 100;
        // O navegador confere seleção/total, mas não escolhe o destino do Pix automático.
        if (pix.somenteSelecao) return { itens, valor: valorTotal, automatico: true };
        if (pix.exclusivoWorker) {
            const chave = String(pix.chave || "").trim();
            const nome = String(pix.nomeRecebedor || "").trim();
            if (!chave || !nome) throw new Error("Configure PIX_CHAVE e PIX_NOME_RECEBEDOR no Worker para gerar o Pix automático.");
            return { itens, valor: valorTotal, recebedor: { chave, nome, cidade: pix.cidade || "BRASIL" }, automatico: true };
        }
        const recebedores = ids.map(id => {
            const c = catalogo[id];
            return { chave: String(pix.chave || c.pix_chave_qr || c.pix || "").trim(), nome: pix.nomeRecebedor || c.pix_nome_recebedor || "", cidade: pix.cidade || c.pix_cidade || "BRASIL" };
        });
        const recebedor = recebedores[0];
        if (!recebedor.chave) throw new Error("A chave Pix ainda não foi configurada.");
        if (recebedores.some(r => r.chave.toLowerCase() !== recebedor.chave.toLowerCase())) throw new Error("Os itens usam chaves Pix diferentes. Finalize separadamente ou configure uma chave geral.");
        return { itens, valor: itens.reduce((n, i) => n + Math.round(i.valor * 100), 0) / 100, recebedor, automatico: !!recebedor.nome && recebedores.every(r => !!r.nome) };
    }
    const CAMPOS_PUBLICOS_CARD = ["titulo", "capa_url", "descricao", "preco", "pix", "pix_valor", "pix_chave_qr", "pix_nome_recebedor", "pix_cidade", "pix_identificador", "pix_qr_base64", "pix_copia_cola"];
    function cardPublico(card) {
        const out = {};
        if (!card || typeof card !== "object") return out;
        for (const campo of CAMPOS_PUBLICOS_CARD) {
            if (card[campo] !== undefined) out[campo] = card[campo];
        }
        return out;
    }
    root.CompraCore = Object.freeze({ centavos, valorItem, idsBloqueados, montarCompra, cardPublico });
})(globalThis);
