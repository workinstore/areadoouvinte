/* SOMENTE dados públicos. Nunca coloque segredos do Worker neste arquivo.
   Firebase: Configurações do projeto → Geral → Seus apps → Configuração SDK. */
const CONFIG_OUVINTE = Object.freeze({
    siteUrl: "https://areadoouvinte.workinstore.org",
    workerUrl: "https://areadoouvinte.workinstore.org/api",
    adminEmail: "admin@admin.com",
    whatsapp: "", // Número com país e DDD, apenas dígitos; vazio oculta o botão.
    firebase: {
        apiKey: "AIzaSyCeAHlot1fv_DOl2VtlOVQyez5rjdfkymQ",
  authDomain: "area-do-ouvinte.firebaseapp.com",
  databaseURL: "https://area-do-ouvinte-default-rtdb.firebaseio.com",
  projectId: "area-do-ouvinte",
  storageBucket: "area-do-ouvinte.firebasestorage.app",
  messagingSenderId: "818320839282",
  appId: "1:818320839282:web:09041d3ae3d1b574a8a8eb"
    },

    // Dados públicos opcionais do pagamento MANUAL. Pix automático usa somente o Worker.
    pix: {
           chave: "60393806324", 
           nomeRecebedor: "Jose Diego", 
           cidade: "Juazeiro", 
           identificador: "OUVINTE",
           validadeMinutos: 30
    }
});
