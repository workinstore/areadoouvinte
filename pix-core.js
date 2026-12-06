function cardTemPixAutomatico(card) {
    return !!(card && card.pix_chave_qr && card.pix_nome_recebedor && pixValorParaNumero(card.pix_valor || card.preco) > 0);
}

function pixValorParaNumero(texto) {
    if (!texto) return 0;
    let t = String(texto).replace(/[^\d,\.]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    const n = parseFloat(t);
    return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

function pixSemAcento(texto, max) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9 ]/g, "").trim().toUpperCase().substring(0, max);
}

function pixNormalizarChave(chave) {
    const c = String(chave || "").trim();
    if (c.includes("@")) return c.toLowerCase();                       // e-mail
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase(); // aleatória
    if (c.startsWith("+")) return "+" + c.replace(/\D/g, "");           // telefone
    const digitos = c.replace(/\D/g, "");
    if (digitos.length === 11 && validarCPF(digitos)) return digitos;   // CPF
    if (digitos.length === 14) return digitos;                          // CNPJ
    if (digitos.length === 10 || digitos.length === 11) return "+55" + digitos; // telefone sem +55
    return c;
}

function validarCPF(cpf) {
    cpf = String(cpf || "").replace(/\D/g, "");
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let soma = 0;
    for (let i = 0; i < 9; i++) soma += parseInt(cpf[i]) * (10 - i);
    let d1 = (soma * 10) % 11; if (d1 === 10) d1 = 0;
    if (d1 !== parseInt(cpf[9])) return false;
    soma = 0;
    for (let i = 0; i < 10; i++) soma += parseInt(cpf[i]) * (11 - i);
    let d2 = (soma * 10) % 11; if (d2 === 10) d2 = 0;
    return d2 === parseInt(cpf[10]);
}

function pixCampo(id, valor) {
    return id + String(valor.length).padStart(2, "0") + valor;
}

function pixCRC16(payload) {
    let crc = 0xFFFF;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
            crc &= 0xFFFF;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Monta o código "Copia e Cola" no padrão BR Code do Banco Central
function gerarBRCodePix({ chave, nome, cidade, valor, txid }) {
    const conta = pixCampo("00", "br.gov.bcb.pix") + pixCampo("01", pixNormalizarChave(chave));
    let payload =
        pixCampo("00", "01") +
        pixCampo("01", "12") +                       // 12 = uso único
        pixCampo("26", conta) +
        pixCampo("52", "0000") +
        pixCampo("53", "986") +
        pixCampo("54", valor.toFixed(2)) +
        pixCampo("58", "BR") +
        pixCampo("59", pixSemAcento(nome, 25) || "RECEBEDOR") +
        pixCampo("60", pixSemAcento(cidade, 15) || "BRASIL") +
        pixCampo("62", pixCampo("05", txid));
    payload += "6304";
    return payload + pixCRC16(payload);
}

function gerarTxidPix(identificador) {
    const prefixo = pixSemAcento(identificador, 10).replace(/ /g, "");
    const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const bytes = new Uint8Array(25);
    crypto.getRandomValues(bytes);
    let aleatorio = "";
    for (let i = 0; i < 25 - prefixo.length; i++) aleatorio += alfabeto[bytes[i] % alfabeto.length];
    return (prefixo + aleatorio).substring(0, 25);
}

function gerarImagemQrPix(texto) {
    const qr = qrcode(0, "M");
    qr.addData(texto);
    qr.make();
    return qr.createDataURL(8, 2);
}


globalThis.PixCore = { gerarBRCodePix, gerarTxidPix, validarCPF, pixNormalizarChave };
