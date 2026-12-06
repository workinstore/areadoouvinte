# Área do Ouvinte — arquivos atualizados

Este pacote é a versão atualizada do site HTML/CSS/JavaScript enviado. Foi mantida a arquitetura Firebase + Cloudflare Worker, conforme solicitado. Não é uma migração do banco nem dos usuários para outro serviço. Nenhuma credencial antiga foi mantida. Nenhuma conta, compra, capa ou registro real foi incluído.

## O que mudou

- Vitrine pública na entrada; login/cadastro somente na finalização ou para acessar a conta.
- Identidade musical com tema claro por padrão e botão para alternar para grafite e ciano.
- Textos de jogos e patches substituídos por atualização/atualizações; pessoas são ouvintes.
- Capas quadradas 1:1, inclusive recorte central no upload de imagens estáticas. GIFs mantêm a animação e são exibidos quadrados.
- Carrinho com um exemplar por atualização: ao adicionar, o item some da vitrine desse ouvinte; ao remover, volta. Não impede outros ouvintes de comprarem o mesmo conteúdo digital.
- Pix da seleção com soma em centavos; preços e disponibilidade conferidos no Worker, não confiados ao navegador.
- Pagamento confirmado libera todas as atualizações da cobrança. Pagamento de valor divergente não libera.
- Comprovante manual continua disponível. Um comprovante da seleção gera um pedido por item com o mesmo identificador de lote e total; a administração continua conferindo e aprovando cada atualização.
- Biblioteca, downloads, senhas dos arquivos, perfil/avatar, mensagens, sugestões, menu, novidades/comentários, relatórios e temporadas mantidos no código.
- Worker direcionado exclusivamente para `https://areadoouvinte.workinstore.org/api/*`.

## 1. Configure o novo Firebase

No Firebase Console do novo projeto:

1. **Configurações do projeto → Geral → Seus apps**: crie ou selecione o aplicativo Web e copie sua configuração para os campos `firebase` de `config.js`.
2. **Authentication → Sign-in method**: habilite e-mail/senha.
3. **Authentication → Settings → Authorized domains**: adicione `areadoouvinte.workinstore.org` e o domínio usado em seus testes.
4. **Realtime Database**: crie o banco e informe sua URL em `config.js` e em `worker/wrangler.toml`.
5. Crie a conta de administração, verifique seu e-mail e use o mesmo endereço em `config.js`, `worker/wrangler.toml` e no lugar de `PREENCHA_EMAIL_ADMIN` em `firebase.rules.json`.
6. **Realtime Database → Rules**: publique o conteúdo de `firebase.rules.json` depois de substituir esse campo. As regras são uma base para o novo projeto, não devem ser misturadas com permissões públicas de escrita do projeto antigo.

**Importante:** os campos `jogos_liberados`, `senha_patch` e algumas referências internas antigas foram preservados por compatibilidade com o formato original. Não são textos visíveis nem exigem renomear seus dados.

O catálogo de venda público é `catalogo_publico`. Ele não contém links de download nem senhas. Os cards completos continuam em `cards_disponiveis`, acessíveis ao administrador e, individualmente, a quem comprou o item.

## 2. Configure o recebimento e o Worker

Em `config.js`, preencha os dados **públicos** do novo projeto:

- `adminEmail`: e-mail da administração.
- `whatsapp`: número novo com país e DDD; vazio oculta o botão.
- `pix.chave`, `pix.nomeRecebedor`, `pix.cidade`: dados públicos opcionais do pagamento manual; não definem o destino do Pix automático.
- `workerUrl` e `siteUrl`: já usam o novo domínio.

Em `worker/wrangler.toml`, preencha:

- `FIREBASE_DB_URL`: URL do novo Realtime Database.
- `FIREBASE_WEB_API_KEY`: mesma chave Web pública do Firebase em `config.js`.
- `ADMIN_EMAIL`: mesma conta de administração, com e-mail verificado.
- `PIX_CHAVE`, `PIX_NOME_RECEBEDOR`, `PIX_CIDADE`: destinatário único próprio da modalidade Pix automático. Chave e nome são obrigatórios para gerar a cobrança; não há uso alternativo das chaves dos produtos.
- `PIX_IDENTIFICADOR` e `PIX_VALIDADE_MINUTOS`: prefixo e duração da cobrança.

Os três segredos abaixo ficam **somente** em **Cloudflare → Workers & Pages → seu Worker → Settings → Variables and Secrets**:

- `FIREBASE_DB_SECRET`: credencial de acesso do Worker ao seu novo Realtime Database.
- `WEBHOOK_TOKEN`: novo segredo compartilhado com seu banco/PSP.
- `ADMIN_TOKEN`: novo segredo para a confirmação manual por operador.

Nunca coloque esses segredos em `config.js`, no HTML ou neste arquivo. O Worker usa a credencial de Realtime Database do mecanismo original; se seu novo projeto não disponibilizar essa credencial, será necessário adaptar a autenticação do Worker com uma conta de serviço, sem expor uma chave privada ao navegador.

O Pix automático sempre usa a chave exclusiva configurada no Worker no momento de gerar a cobrança, mesmo quando os produtos possuem chaves diferentes. O Worker soma os itens e gera QR/Copia e Cola para esse único destinatário; não altera as chaves cadastradas nos produtos e ignora qualquer chave ou recebedor enviados pelo navegador. Não é necessário repetir essa chave no `config.js`. Se `PIX_CHAVE` ou `PIX_NOME_RECEBEDOR` estiverem vazios, a cobrança automática não é gerada.

O mecanismo manual continua separado: usa os dados públicos de `config.js` quando configurados ou os dados dos cards. Sem uma chave manual central, cards com destinatários diferentes precisam de pagamentos manuais separados. Um QR/Copia e Cola manual antigo é preservado em compras de um único item; para uma seleção maior, o código é gerado novamente com o total quando o nome e a chave do recebedor estão configurados. Não se reutiliza um QR de valor fixo de um item para vários itens.

## 3. Publique os arquivos e conecte o banco

1. Publique os arquivos da raiz na hospedagem estática do novo domínio. Não publique `worker/`, `tests/` nem arquivos de configuração de segredos como conteúdo público.
2. Publique `worker/pix-worker.js` usando a configuração `worker/wrangler.toml`. Os módulos `compra-core.js` e `pix-core.js` da raiz são dependências do Worker e precisam estar disponíveis no diretório do projeto ao empacotar. O arquivo `.dev.vars.example` é apenas um modelo local, não deve ser publicado.
3. No Cloudflare, confira se a rota do Worker é `areadoouvinte.workinstore.org/api/*` e se a origem do site está liberada em `ALLOWED_ORIGIN`.
4. Cadastre no banco/PSP o novo webhook: `https://areadoouvinte.workinstore.org/api/pix/webhook/SEU_NOVO_TOKEN`. O Worker também mantém os formatos com `/pix`, query e cabeçalho da versão original. Prefira cabeçalho se seu banco permitir e não compartilhe a URL com token.
5. Entre com a conta de administração. Ao abrir o painel, o catálogo público é sincronizado. Salvar, editar ou excluir um card também sincroniza a vitrine.
6. Confira `https://areadoouvinte.workinstore.org/api/saude`.

**Pix automático não é uma integração bancária nova.** Foi mantido o BR Code estático com identificador e o webhook original. A confirmação automática depende de o banco/PSP enviar os pagamentos recebidos para o Worker. Alguns bancos não devolvem o identificador de Pix estático: nesse caso, só uma cobrança pendente com mesmo valor/chave pode ser associada; se houver ambiguidade, não é liberada automaticamente. A API de cobrança dinâmica, certificado/mTLS ou contrato adicional exigido por um banco não veio no ZIP e não foi inventado neste pacote.

A confirmação manual existente permanece em `POST /api/pix/confirmar-manual` com `X-Admin-Token`, para uma cobrança Pix. A aprovação de comprovantes enviados pelo cliente continua no painel administrativo, por item.

## 4. Dados e usuários existentes

O ZIP original contém apenas seis arquivos de código, sem exportação de dados ou usuários. Por isso, a nova vitrine fica vazia até cadastrar/importar seus cards.

Se deseja trazer dados anteriores, exporte o Realtime Database e as contas pelo Firebase e importe no novo projeto pelos mecanismos oficiais, preservando IDs e relações. Não exponha usuários, comprovantes ou cobranças em `catalogo_publico`. Senhas/sessões não foram transferidas por este pacote. Se optar por novos cadastros, os usuários precisarão criar conta no novo Firebase.

O carrinho é mantido em memória enquanto a página fica aberta. Ele continua na mesma página durante a entrada na conta; uma atualização da página antes do pagamento limpa a seleção. As cobranças e os pedidos já criados ficam no Firebase e continuam bloqueando duplicidade conforme o status. O botão de tema é da visita atual e volta ao claro na próxima abertura.

## Verificações realizadas

- Sintaxe dos arquivos JavaScript e validade do JSON.
- 20 testes automatizados: soma, centavos, itens repetidos, já adquiridos, comprovantes pendentes, Pix pendente/expirado, chaves diferentes, chave exclusiva do Worker, bloqueio sem configuração, valor divergente, autorização, criação e liberação da seleção pelo Worker.
- Navegador em computador (1280 × 1800) e celular (390 × 844): vitrine, alternância de tema, adição/remoção, total, login na finalização, QR/Copia e Cola, confirmação simulada, biblioteca e comprovante manual.
- Os testes usam serviços simulados e dados temporários fora do pacote; não há compras reais ou conteúdo de exemplo na loja entregue.

**Ainda não verificado ao vivo:** novo Firebase e suas regras, cadastro/recuperação de senha, contas existentes, painel administrativo completo, domínio, publicação do Worker e pagamentos bancários reais. Configure o novo projeto e realize uma compra de baixo valor, confirmação do webhook, aprovação manual e teste entre duas contas antes de abrir vendas.

Para executar os testes do pacote: `node --test tests/*.test.mjs` (Node 22 ou mais recente). Não é necessário instalar dependências para os testes. Firebase e QR Code são carregados dos mesmos provedores externos do site original.

## Organização

- `index.html`, `style.css`, `script.js`: estrutura e mecanismos originais adaptados.
- `tema-ouvinte.css`: identidade visual clara/escura centralizada.
- `config.js`: campos públicos do novo projeto.
- `carrinho.js`, `compra-core.js`: seleção, restrições e cálculo.
- `pix.js`, `pix-core.js`: interface Pix e geração do código.
- `worker/`: processamento e confirmação de pagamentos.
- `firebase.rules.json`: regras de acesso para configurar no novo banco.
- `tests/`: testes de regras de compra e Worker.
