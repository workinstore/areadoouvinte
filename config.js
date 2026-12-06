/* SOMENTE dados públicos. Nunca coloque segredos do Worker neste arquivo.
   Firebase: Configurações do projeto → Geral → Seus apps → Configuração SDK. */
const CONFIG_OUVINTE = Object.freeze({
    siteUrl: "https://areadoouvinte.workinstore.org",
    workerUrl: "https://areadoouvinte.workinstore.org/api",
    adminEmail: "PREENCHA_EMAIL_ADMIN",
    whatsapp: "", // Número com país e DDD, apenas dígitos; vazio oculta o botão.
    firebase: {
        apiKey: "", authDomain: "", databaseURL: "", projectId: "",
        storageBucket: "", messagingSenderId: "", appId: ""
    },
    // Dados públicos opcionais do pagamento MANUAL. Pix automático usa somente o Worker.
    pix: {
        chave: "", nomeRecebedor: "", cidade: "", identificador: "OUVINTE",
        validadeMinutos: 30
    }
});
