# 🧠 CONTEXTO DO PROJETO — Prumo ERP

> Este arquivo é o "cérebro compartilhado" entre os PCs. Ao começar a trabalhar em qualquer
> computador, abra o Claude Code na pasta do projeto e diga: **"leia o CONTEXTO-DO-PROJETO.md"**.
> Mantenha-o atualizado (peça ao Claude pra atualizar quando algo mudar de verdade).

## O que é
Prumo ERP — sistema de vendas (distribuidora de carnes). Um mesmo código React roda em 4 lugares:
- **Site** (GitHub Pages): https://tkadachii.github.io/prumo-erp/ — repo: https://github.com/TKadachii/prumo-erp.git
- **PWA** (site instalável, offline via service worker)
- **Programa de PC** (Electron) — pasta local `friganso-desktop`
- **App Android** (Capacitor) — pasta local `friganso-mobile` → gera `PrumoERP.apk`

Tudo num único `index.html` (React 18 via CDN + Babel no navegador + Tailwind + Firebase Firestore).
Trechos só-PC são protegidos por `if (isElectron)`, e só-app por `if (isCapacitor)`.

## ⚠️ Regra de trabalho (IMPORTANTE)
A cada mudança, **publicar SÓ o site** (commit + push do `friganso-app`). **NÃO** recompilar o
programa de PC nem gerar o APK a cada mudança. Quando o usuário pedir **"atualizar"**, aí sim:
rodar `precompile.js` (PC), gerar o APK, e entregar o "dossiê" (APK novo + reabrir o programa + resumo).

## 🔄 Atualização OBRIGATÓRIA do site/PWA/PC (desde 2026-07-04) — MAIS UM NÚMERO PRA BUMPAR
`APP_BUILD_VERSION` (const no topo do `index.html`, perto de `isCapacitor`) PRECISA bater com o
`version` do `web-version.json` a cada publicação — se esquecer de bumpar o `APP_BUILD_VERSION` pro
MESMO número, o app vai ficar preso num loop de "atualização disponível" pra sempre (porque depois de
atualizar, a versão embutida na página continua menor que a do `web-version.json`). O app checa a cada
3 min (+ toda vez que a aba volta a ficar visível) e, se a remota for maior, trava a tela com
`SiteUpdateModal` (sem botão de fechar) até clicar em "Atualizar agora" (que desregistra o Service
Worker, limpa o Cache Storage e recarrega — equivalente a um Ctrl+Shift+R). NÃO roda no app Android
(Capacitor), que já tem seu próprio OTA silencioso via `WebUpdater` nativo.

## 🔄 Changelog (aba "Atualizações", desde 2026-07-04) — ATUALIZAR SEMPRE
Toda entrega (site/extensão/app/PC) precisa ganhar uma entrada nova no array `CHANGELOG` do
`index.html` (perto de `CreditsScreen`). Versionamento estilo Steam, vX.Y.Z:
- **Z** (patch): correções/microajustes — soma 1 a cada fix.
- **Y** (minor): feature nova — soma 1 e ZERA o Z. Se Z chegasse a 100, também soma 1 no Y (e zera Z).
- **X** (major): só sobe quando o Y passaria de 9 — soma 1 no X e ZERA o Y.
- Exemplo do usuário: v1.12.124 (bruto, sem carry) vira v2.3.24 depois do carry (Z 124→24 carrega +1
  pro Y; Y 12+1=13→3 carrega +1 pro X; X 1+1=2).
- Cada entrada tem `{ versao, data, areas: ['site'|'app'|'extensao'|'pc'], itens: [...] }` — mais
  recente primeiro (topo do array). `v1.0.0` é a "linha de base" pra tudo que existia antes desse
  histórico começar a ser registrado.

## Estrutura (pastas locais — NÃO estão todas no git)
- `friganso-app/` → **está no GitHub** (é o site). Arquivos: `index.html` (tudo), `sw.js` (cache, versão `friganso-vNN`), `manifest.json`, `icon.svg`.
- `friganso-desktop/` → Electron (local). `main.js`, `preload.js`, `content.js` (automação SPAmov), `precompile.js` (gera `index-compiled.html`), `icon.ico`.
- `friganso-mobile/` → Capacitor/Android (local). `android/`, `www/`, `content.js`, scripts de teste de PDF.
- ⚠️ Só o `friganso-app` está versionado no GitHub. Pra trabalhar no PC/app no outro computador,
  precisaria levar essas pastas também (ver "Continuidade" abaixo).

## Como publicar o site (fluxo padrão)
```
cd friganso-app
# editar index.html (e bump do sw.js: friganso-vNN -> NN+1)
# ⚠️ TAMBÉM bumpar web-version.json pro MESMO número (ver "Auto-atualização do APK" abaixo,
#    senão o app do celular nunca fica sabendo que tem conteúdo novo pra baixar sozinho)
# ⚠️ Se mexeu no content.js (automação SPAmov), TAMBÉM copiar pra RAIZ do site:
#    cp friganso-desktop/content.js friganso-app/content.js
#    (o WebUpdater do app baixa de https://tkadachii.github.io/prumo-erp/content.js —
#    NÃO de /extensao/content.js. Esquecer isso faz o app nunca receber correções de
#    automação via auto-atualização, só o index.html. Descoberto em 2026-07-03.)
node ferramentas/gerar-web-version.js   # <- monta as novidades que a tela de atualização mostra
git add index.html sw.js web-version.json content.js
git commit -m "..."
git push origin main
```

### ⚠️ Mexeu no `content.js`? REGENERE O ZIP DA EXTENSÃO (descoberto em 2026-08-03)
O `content.js` mora em **3 lugares** no repo, e o zip é o único que NÃO se atualiza sozinho:
1. `content.js` (raiz) — o que o `WebUpdater` do app baixa;
2. `extensao/content.js` — a pasta-fonte da extensão;
3. **`prumo-extensao.zip`** — ⚠️ **artefato gerado À MÃO**, é o que o botão de download do site entrega.

O zip ficou **parado em 25/06 até 03/08**: o `content.js` de dentro dele era o de 56 KB enquanto o de
verdade já estava em 111 KB. Quem baixava a extensão pelo site recebia uma versão de mais de um mês
atrás, sem `precoCartao`/`precosPrazo`/`extrairCondicaoPagamento` nem a leitura da Lista de Preços —
por isso a extensão "parou de pegar os preços do produto direto do site". O `friganso.user.js`
(Tampermonkey) é gerado por `extensao/gerar-userscript.js` e estava OK; só o zip ficou pra trás.

**Desde 04/08/2026 isso virou um comando só** (da raiz do repo), que faz tudo e ainda confere:
```powershell
powershell -ExecutionPolicy Bypass -File extensao\gerar-extensao.ps1
```
Ele grava a versão no `manifest.json`, gera o `friganso.user.js`, copia o `content.js` pra raiz, monta
o `prumo-extensao.zip` e **falha** se o `content.js` de dentro do zip não bater com o da raiz.
⚠️ Rode DEPOIS de bumpar o `web-version.json` e de escrever a entrada nova no `CHANGELOG` — o script
lê os dois pra montar a versão da extensão.

**Versão da extensão (desde 04/08/2026):** ficava fixa em `2.0.0`, então não dava pra saber pelo
`chrome://extensions` se a extensão instalada era a nova. Agora o manifest sai com
`"version": "<maj>.<min>.<build>"` e `"version_name": "<versão do CHANGELOG> - build <build>"`
(ex.: `2.10.1 - build 166`), com o build vindo do `web-version.json`. Pra conferir se o usuário está
com a extensão certa: o build do `chrome://extensions` tem que bater com o da aba Atualizações.

E avisar o usuário — **extensão instalada por pasta não se atualiza sozinha**: precisa baixar de novo,
trocar os arquivos e clicar em 🔄 "Atualizar" em `chrome://extensions`.
Ver no navegador: Ctrl+Shift+R. O HTML é network-first no SW, então chega rápido.

## 📲 Auto-atualização do conteúdo do APP (desde a v6/2.4 — 2026-07-03, estilo Discord)
O app checa sozinho ao abrir (tela "🦢 Atualizando...") se `web-version.json` no site tem um
número maior que o já salvo no aparelho; se tiver, baixa `index.html` + `content.js` do site pra
uma pasta gravável do app (`WebUpdater.java`) e troca o que a WebView carrega via
`Bridge.setServerBasePath()` do Capacitor — **sem passar pelo navegador, sem instalar nada**.
`SpamovActivity` também passou a ler o `content.js` baixado (se existir) em vez do fixo no APK,
então correções de automação também se beneficiam.

**Isso cobre a MAIORIA do que a gente muda (index.html/content.js).** Só publicar o site (fluxo
acima, lembrando de bumpar `web-version.json`) já é suficiente — o app se atualiza sozinho na
próxima vez que abrir, sem precisar de "atualizar"/gerar APK.

**Quando ainda precisa de APK novo (raro):** só quando a mudança é em código NATIVO Java
(`MainActivity.java`, `SpamovActivity.java`, `SpamovAuto.java`, `ZapBolha.java`, `AndroidManifest.xml`,
`build.gradle` — novo plugin, nova permissão, etc.). Isso é uma trava de segurança do próprio
Android: nenhum app fora da Play Store consegue trocar código nativo sem o usuário confirmar a
instalação. Nesses casos, segue o fluxo de "atualizar" normal abaixo E também bump o `versionCode`/
`versionName` do `build.gradle` + `apk-version.json` (esse é o mecanismo ANTIGO, que mostra o modal
"🚀 Atualização disponível" pedindo pra baixar/instalar — mantido só pra esses casos raros).

## Como gerar PC + APK (só quando o usuário pedir "atualizar")
Toolchain: **JDK 21** (`C:\Program Files\Microsoft\jdk-21.0.11.10-hotspot`), **Android SDK 36**
(`%LOCALAPPDATA%\Android\Sdk`).
```
Copy index.html -> friganso-desktop\index.html
cd friganso-desktop && node precompile.js              (gera index-compiled.html p/ Electron)
Copy index-compiled.html -> friganso-mobile\www\index.html
cd friganso-mobile && npx cap copy android
cd android && .\gradlew.bat assembleDebug --no-daemon  (gera o APK)
APK -> friganso-mobile\android\app\build\outputs\apk\debug\app-debug.apk  (cópia em Downloads\PrumoERP.apk)
```
Programa de PC: lê `index-compiled.html`; basta reabrir pelo atalho.

## ⚠️ Lição aprendida: NÃO mexer manualmente em insets/status bar no MainActivity
O **Capacitor 8** (`@capacitor/android`) já registra sozinho um plugin nativo chamado
**`SystemBars`** (`Bridge.registerAllPlugins()` faz isso automaticamente, sem precisar
configurar nada) que cuida da área segura (status bar/notch/nav bar) — ele escuta os insets
no **pai** da WebView e aplica padding ou expõe `env(safe-area-inset-*)` via CSS (o
`index.html` já tem `viewport-fit=cover` no `<meta viewport>`, então o modo CSS moderno já
funciona quando o WebView suporta). **Em 2026-07-03 um ajuste manual foi adicionado no
`MainActivity` (listener de insets na própria WebView) achando que resolveria um problema de
layout — na verdade CRIOU um conflito** (dois listeners competindo pelos mesmos insets) que
piorou o bug (app "invadindo" as duas barras do sistema). Foi revertido — `MainActivity`
**não deve** ter nenhum código de insets/`WindowInsetsCompat`/`setStatusBarColor` etc. Se
aparecer um bug parecido de novo, a causa provavelmente é outra (ex: o WebView da versão do
Android do aparelho ser mais antigo que o `WEBVIEW_VERSION_WITH_SAFE_AREA_FIX`/140 usado pelo
Capacitor internamente) — investigar `node_modules/@capacitor/android/.../SystemBars.java`
antes de tentar mexer nisso de novo.

## 📲 Auto-atualização do APK (desde a v2 — 2026-07-01)
O app checa atualização sozinho ao abrir (estilo Discord): chama `SpamovAuto.versao()` (versionCode
nativo) e compara com `https://tkadachii.github.io/prumo-erp/apk-version.json`. Se o remoto for
maior → modal "🚀 Atualização disponível" → `SpamovAuto.abrirLink(url)` abre o navegador que baixa
`https://tkadachii.github.io/prumo-erp/PrumoERP.apk` → instala por cima (⚠️ mesma assinatura
debug DESTE PC; não buildar noutro PC senão não instala por cima).

**Publicar APK novo (nunca mais mandar pro WhatsApp):**
1. Bump `versionCode`/`versionName` no `friganso-mobile/android/app/build.gradle`.
2. Fluxo de build acima (precompile → www → cap copy → assembleDebug).
3. Copiar o APK pra `Downloads\PrumoERP.apk`, `G:\Meu Drive\Prumo APK\` **e `friganso-app/PrumoERP.apk`**.
4. Atualizar `friganso-app/apk-version.json` (mesmo versionCode + novidades) e commitar/pushar
   junto com o APK — todos os celulares avisam sozinhos na próxima abertura do app.

Extras da v2: botões nativos **📋 ERP** e **🚀** na barra de cima do SpamovActivity (os botões da
página ficam fora da tela no celular por causa da largura de PC); `content.js` expõe
`window.__frigEnviarSePuder` por frame pro botão nativo funcionar.

## ⚠️ Bug crítico corrigido (v3/2.1 — 2026-07-01): `precompile.js` corrompia PC/APK
`precompile.js` injetava o código compilado no HTML com `html.replace(regex, \`<script>${result.code}</script>\`)`
— **string** como substituto. `String.replace()` interpreta padrões especiais dentro da string de
substituto: `$&`, `` $` ``, `$'`, `$$`, `$<nome>`. O código-fonte tinha a string `'R$'` (label do
gráfico de faturamento) — o app termina exatamente em `` $' `` (dólar + aspas), que o `replace()` leu
como "insira aqui o resto do arquivo depois do match" → duplicou/corrompeu o HTML, o `<script>`
principal nunca terminava de rodar, e o app abria mostrando só texto puro (código JS visível na tela).
**Isso NUNCA afeta o site** (o site usa Babel ao vivo no navegador, sem passar por `precompile.js`) —
só afeta **PC (Electron)** e **APK**, e só aparece quando o código tem uma string terminando em `$'`,
`` $` `` etc. (fácil de acontecer com preços em R$). Fix definitivo: usar **função** como substituto
— `.replace(regex, () => \`<script>${result.code}</script>\`)` — funções não sofrem interpretação de
`$`-patterns. Já corrigido em `friganso-desktop/precompile.js`. **Antes de qualquer "atualizar"**,
depois de rodar `precompile.js`, verificar `(Select-String index-compiled.html -Pattern '</body>').Count`
deve ser **1** (se vier 2+, o arquivo está corrompido de novo).

## Recursos já feitos (resumo)

> **Preferência visual permanente:** evitar branco puro e cartões claros ofuscantes. Em telas novas,
> usar superfícies cósmicas escuras; quando uma área precisar ser clara, preferir cinza suave com
> contraste de texto suficiente. Botões secundários também não devem virar blocos brancos.
- Login por código+senha (Google bloqueia OAuth em webview → no app/PC escondido; conta sem senha
  é obrigada a criar uma). Botão "Alterar senha" no perfil.
- Tabela de Preços lê PDF (pdf.js) por POSIÇÃO X das colunas (código x~33, nome x~70, tipo x~311,
  peso x~333, peças x~382, kg/un x~465, preço x~545). Junta a janela y±6 (nome/colunas "transbordam").
- Comparação de preço entre tabelas (persistente) + botões "Comparar com anterior" / "Comparar com a nuvem".
- Disparos WhatsApp: categorias (Por produto, 📉 Abaixou de preço, etc.). No PC envia pela busca interna
  do WhatsApp embutido (sem recarregar). No app Android: balão flutuante (overlay) que abre cada cliente.
- Automação SPAmov: PC (Electron webview) e App (plugin nativo SpamovAuto, user-agent de PC, injeta content.js).
- Aba 🎨 Temas: Auto/Claro/Escuro/Sakura/Oceano/Esmeralda (window.aplicarTema + localStorage friganso_tema).
  Sakura ativa sozinho em 21 e 27 de junho no modo "auto".

## 💳 Regra de preço por forma de pagamento (2026-07-04 — só REGISTRADA, ainda não aplicada no Resumo)
Quando fecha com o cliente, ele escolhe uma de 4 formas de pagamento, cada uma com uma regra de
desconto diferente:
- **À Vista** (dinheiro/PIX): pode vender o preço à vista da tabela com **até 3% de desconto** (regra
  de sempre, `checkDiscountRules`).
- **Cartão**: tem que cobrar o **preço de cartão** (`precoCartao`, vindo da Lista de Preços) — **sem
  desconto**, fixo.
- **A Prazo** (prazo único — cliente escolhe pagar tudo em 7/14/21/28/30/35/45 dias): mesma regra do
  à vista — pode vender o preço à vista com até 3% de desconto (o preço de prazo da tabela do SPAmov,
  `precosPrazo[dias]`, é só referência/catálogo, não é obrigatório cobrar ele).
- **A Prazo Parcelado** (divide a compra em pedacinhos pagos em prazos diferentes, ex.: uma parte em
  7 dias, outra em 14, outra em 21...): o máximo que dá pra vender é o **preço à vista, sem desconto**.

Já implementado: filtro "Forma de pagamento" na Tabela (tela PdfScreen), com 3 colunas de preço —
"Tabela (modo)" (puro, sem regra, muda com o filtro), "À Vista" (fixo, sempre o preço à vista bruto) e
"À Vista c/ desc." (até 3%, só pra À Vista/A Prazo — vazio pra Cartão/Parcelado). Funções
`precoTabelaModo`/`precoComDesconto` no index.html.

**Também implementado (2026-07-04): captura + histórico + aviso no Resumo.** `extrairCondicaoPagamento()`
no content.js acha o `<select>` de "Condição de Pagamento" na tela do pedido do SPAmov (perto do rótulo,
por posição Y) e devolve o TEXTO da opção selecionada (ex.: "21 Dias"), não só o value cru ("4", sem
significado fora do SPAmov). Isso vai junto no `montarPedidoLeitura()` (botão "📋 Enviar pro Prumo
ERP", extensão/PC) e no `window.__frigDadosFrame()` + `enviarResumoTopo()` (app mobile, `SpamovActivity.
java` — MEXEU EM JAVA, precisa de um novo APK pra valer no celular). No site: `registrarCompra` salva
`condicaoPagamento` em cada compra; `normalizarCondicaoPagamento()` reduz o texto cru pra uma de 4
categorias (avista/cartao/prazo/outro — "parcelado" não existe como opção no SPAmov, é um arranjo manual
do vendedor, nunca detectado sozinho); `condicaoDominanteCliente()` conta o histórico de um cliente e
acha a condição mais frequente. No ResumoScreen: mostra um badge com a condição do pedido atual + o
histórico do cliente, e no clique de "Copiar Resumo" (se o cliente já tem 3+ compras registradas e a
condição atual destoa da dominante) pergunta com `window.confirm` antes de salvar/copiar.

## ⚠️ Lição aprendida (2026-07-04): extração dos 9 preços da Lista de Preços — usar ORDEM, não distância
Tentei 3 vezes consertar o preço "à vista" saindo trocado pelo do "Cartão" usando o método de sempre
(achar o cabeçalho da coluna com `colXHeader` e pegar o texto mais PRÓXIMO em X) — tolerância errada,
depois tag faltando no seletor, depois mais tags ainda. Nenhuma bateu com o que o usuário via na tela,
mesmo com o diagnóstico (que grava a tag de cada célula) provando que tanto o preço à vista quanto o de
cartão são `<td>` normais, sem nada de especial. A causa real nunca foi confirmada, mas o método de
"distância até o cabeçalho" se provou frágil demais pra essa tela (9 colunas de preço bem coladas).
**Solução que funcionou**: abandonar a distância e usar a ORDEM DOS NÚMEROS na linha. As 9 colunas de
preço sempre aparecem na mesma ordem da esquerda pra direita (À Vista, Cartão, 07d, 14d, 21d, 28d, 30d,
35d, 45d) — então basta pegar todo texto da linha que tem CARA de preço (regex `^\d{1,4}[.,]\d{2}$`,
que não bate com "1 Kg"/"3 Un"/"12941.8 Kg/253 Un") e usar a posição (1º = à vista, 2º = cartão, resto
= prazos, nessa ordem), sem precisar achar cabeçalho nenhum pra essas colunas. Validado contra 3
diagnósticos reais completos (737-741 produtos) antes de publicar. Lição: quando um método baseado em
"achar a coisa mais próxima de X" falha repetidas vezes sem explicação clara, e a ORDEM dos elementos é
previsível, prefira extrair por ORDEM em vez de por DISTÂNCIA.

## 📋 Fila de Pedidos (2026-08-04, v2.12.x)
O vendedor lança MUITOS pedidos seguidos. Antes cada leitura pulava direto pro app, então ele ficava
indo e voltando site→app→site o dia todo. Agora o botão vermelho **soma o pedido numa fila** (contador
no próprio botão) e ele segue no SPAmov; **"✅ Finalizar e abrir o app"** entrega tudo de uma vez.
SHIFT+clique mantém o jeito antigo (pedido avulso direto pro Resumo).

- Fila no `chrome.storage` (`friganso_fila_pedidos`), com queda pro `localStorage` no Tampermonkey.
- **Reler a mesma tela ATUALIZA** o pedido em vez de duplicar. ⚠️ O registro é `{ pedido, ts }` — o
  SPAmov está em `x.pedido.spamov`, NÃO em `x.spamov` (esse foi um bug pego no teste antes de subir).
- Na `FilaScreen`, "Conferir" carrega o pedido no **Resumo normal** (`friganso_pedido_json` +
  rota `resumo`). É de propósito: só o Resumo sabe aplicar preço da Tabela do Dia, desconto de 3% e
  condição de pagamento. Ao tocar em "Copiar Resumo", o texto pronto volta pra fila (`FILA_ATIVA`),
  o item é marcado como feito e a tela volta pra fila. **Nunca recalcular preço em dois lugares.**
- 🎈 "Abrir balão" reusa o **mesmo plugin nativo `ZapBolha`** dos Disparos, passando **uma entrada por
  pedido** (mesmo telefone, mensagens diferentes) — então funciona no APK que já está instalado, sem
  precisar de app novo (o projeto Android e a debug.keystore se perderam na formatação).

⚠️ **Lição de entrega (2026-08-04):** a fila chegava vazia no app. A entrega via
`chrome.storage` + `postMessage` depende do `content.js` estar VIVO na aba do app — e ele morre quando
a extensão é recarregada ("Extension context invalidated"); como o `window.open` reaproveita a aba pelo
nome, caía numa aba órfã e sumia sem erro. Além disso havia corrida de tempo: a tela montava, lia o
`sessionStorage` vazio e desistia antes da mensagem chegar. **Conserto:** a tela **PEDE** a fila
(`PEDIR_FILA` → o `content.js` responde com a entrega pendente ou com a fila de trabalho parada) e
**continua ouvindo** depois de montada; sobra ainda um botão manual "Buscar fila que ficou no site".
Considerei trocar a entrega pra URL (`?filaJson=`), mas medindo com pedido real (6 itens, nomes longos)
só cabem ~6 pedidos em 6 KB — não resolve quem faz muitos pedidos, então **ficou no chrome.storage**.

## 👥 Cadastro de clientes lido do SPAmov (2026-08-04, v2.10.0)
Botão **"👥 Atualizar Clientes do Site"** na tela **Procura de Pessoas** (`system.spadim`), mesmo
padrão da Lista de Preços: `extrairClientes()` → `chrome.storage` → `APP_URL + "?clientes=pendente"`
→ ponte posta `CLIENTES_PENDENTE` → `sessionStorage.friganso_clientes_json` → rota `clients`.

Traz nome, CNPJ/CPF, endereço completo, telefone, status e **limite/saldo de crédito**.

- **Mapeamento por X EXATO** (folga de 2px) contra o X da coluna do cabeçalho — nessa tela o
  alinhamento é perfeito (conferido: 788 células, 60 clientes, zero desalinhamento), então NÃO usa
  "achar o mais próximo". O cabeçalho é achado por CONTEÚDO ("Nome / Razão Social" + "CNPF / CNPJ"),
  então sobrevive a reordenar/trocar as colunas do relatório.
- O ID vem como `[j] 48016` (`j` = jurídica, `f` = física) — o mesmo formato que a importação por
  planilha do site já entendia.
- No site cai no **mesmo preview** da planilha (`importPreview` na `ClientsScreen`), com
  `importOrigem: 'spamov'`. Quem já existe é **completado**, não ignorado: preenche só o que está
  VAZIO (cnpj/phone/address) e atualiza limite/saldo/status, que são do SPAmov por natureza. Nunca
  sobrescreve o que foi editado à mão. A importação por planilha segue com o comportamento antigo.
- ⚠️ O preview **espera o `onSnapshot` do Firestore responder** (`clientesCarregados`) antes de
  montar — senão todo mundo apareceria como "novo" e criaria cliente duplicado.
- ⚠️ A tela **não informa o total** de pessoas, só "De: 1 à N". O usuário tem **~60 clientes e o
  campo "Pessoas por Página" vem com 60** — ou seja, um aviso simples de paginação dispararia toda
  vez, e quando o cadastro passasse de 60 ele perderia gente sem perceber (o número sobe e desce
  sempre). Por isso, quando o tanto lido bate exatamente com o limite da página, o botão se oferece
  pra **pôr 1000 no campo e clicar em "Procurar" sozinho** — aí é só clicar no botão de novo. O campo
  e o botão são achados pelo **rótulo** ("Pessoas por Página") e pelo **value** ("Procurar"), nunca
  por X fixo; se algum dos dois não for encontrado, cai num alerta explicando o passo manual.
- Dado sujo conhecido: o município vem escrito de formas diferentes no SPAmov ("Armação dos Búzios",
  "Armacao dos Buzios", "Armação dos Buzios"; "São Pedro da Aldeia" vs "sao Pedro da Aldeia").
  Guardado **como veio** — se um dia for agrupar/filtrar por cidade, normalizar na hora de exibir.

## ⚠️ Lição aprendida (2026-08-03): posição X FIXA quebra a leitura — ancore numa coluna vizinha
Continuação direta da lição de 04/07. `extrairListaPrecos()` achava o nome do produto com
`c.x >= 100` — número fixo herdado de um layout antigo. Na tela real de Lista de Preços o **código
fica em x=6 e o nome em x=75**, então nenhum nome passava no filtro; como linha sem nome é
descartada, **767 linhas de produto viravam 0** e o botão só dizia "Não consegui ler a tabela de
preços nesta tela" — enquanto o código e os 9 preços já eram lidos perfeitamente. Sintoma enganoso:
parecia que a leitura de preço tinha quebrado, mas o que falhava era o NOME.

Conserto: o limite esquerdo do nome passou a ser o **X da própria célula do código**
(`c.x > celCodigo.x`), que se ajusta sozinho a qualquer largura de tela. Regra geral pro `content.js`:
**nunca ancore em pixel absoluto** — ancore no código/cabeçalho vizinho, ou use a ORDEM das colunas.
O `limiteNome` já fazia certo (`colUn - 60`, derivado do cabeçalho "UN.").

Como diagnosticar isso rápido: botão **🔍 Ler Página** → 💾 Baixar .txt → o JSON traz `textos[]` com
`{x, y, t}` de cada célula de todos os frames. Dá pra reproduzir o filtro em cima desse arquivo e ver
exatamente qual etapa zera. Foi assim que caiu de "não lê" pra causa exata em minutos.

⚠️ Detalhe conhecido: o cabeçalho **"Peças" não é encontrado** por `colXHeader` nessa tela, então
`pcsItem` sai vazio. Não impede a leitura (o campo é só informativo) — mas se um dia precisar do
número de peças, é aí que está o problema.

## ↩️ Devolução no relatório de vendas (2026-09-09, v2.24.0) — TERCEIRA vez do mesmo bug de pixel
`extrairRelatorioVendas()` marcava devolução procurando o "E"/"D" numa **faixa fixa de tela**
(`x > 600 && x < 900`). Mesmo vício das lições de 04/07 e 03/08, agora na terceira função. Na tela de
faturamento de 09/09 as células estavam em **x=554 e x=576** — fora da faixa: das **10 devoluções do
mês, ZERO eram detectadas**, e todas somavam como venda.

| | valor |
|---|---|
| 182 vendas | R$ 287.223,52 |
| 10 devoluções | R$ 10.824,05 |
| o que o app contava | **R$ 298.047,57** |
| o que era de verdade | **R$ 276.399,47** |
| erro | **R$ 21.648,10 (+7,8%)** |

Dois bugs de pixel na mesma função, os dois mudos:
- `x > 600 && x < 900` (devolução) — nenhuma devolução detectada;
- `c.x > 2000` (total faturado do pedido) — o valor fica em **x=1643**, então `faturadoTotal` vinha
  `null` em **todo** pedido. De quebra isso desligava a conferência "soma dos itens x total do
  pedido" lá no app, que só roda quando `faturadoTotal != null`. Uma checagem de segurança morta sem
  nenhum aviso.

**Conserto** — leitura por COLUNA, via `mapaColunasRelatorio()` + `lerLinhaPedido()`:
- acha o índice das colunas pelo **cabeçalho** (`E/S`, `DEV`, `CFOP`) e lê a célula do `<tr>`;
- devolução = `DEV="D"`, ou `E/S="E"`, ou **CFOP `1.xxx`** (entrada; venda normal é `5.xxx`);
- reforço pelo `bgcolor` que o SPAmov já usa (`ffffcc` entrada, `ffcccc` devolução);
- plano B **sem pixel nenhum**: varre as células da própria linha atrás de um "E"/"D" solto;
- faturado = **última célula da linha** (a única em negrito). Se vier **vazia**, o pedido não faturou
  e o valor é `null` — antes o risco era pegar a coluna "PEDIDO" ao lado, que é só estimativa.

**Devolução deixou de ser descartada.** Jogar fora deixava a venda original contada cheia: o dinheiro
nunca voltava do total. Agora ela entra **negativa** — o sinal é aplicado uma vez só, na hora de
gravar a compra (`sinal = p.devolucao ? -1 : 1`), então **toda soma que já existe no app** (dashboard,
ranking de cliente, fechamento do mês) fica certa sozinha, sem ter que ensinar devolução pra cada uma.
Os itens continuam com peso **positivo** de propósito: o app filtra item com `peso <= 0`, e sem isso a
devolução seria descartada de novo, agora silenciosamente.

Detalhe que custa caro se esquecer: nas linhas de devolução o SPAmov manda **quantidade e peso
negativos** (`-2`, `-44,8000`) mas o **faturado positivo** na mesma linha. Por isso as regexes ganharam
`-?` e os valores são guardados em módulo.

Teste de regressão: `ferramentas/teste-devolucao-relatorio.js` — cobre venda, devolução, devolução sem
nota, cabeçalho irreconhecível, e **falha de propósito se algum número mágico de pixel voltar**.

⚠️ Armadilha de leitura visual: no print da tela o `#` do item cola no código do produto — "22701" é
na verdade `#`=2 + código `2701`. Ler o `<td>` pelo DOM resolve; ler pela imagem engana.

## 🎯 Positivação do mês (2026-09-10, v2.25.0)
A meta do vendedor não é só faturar: é **positivar** — vender pelo menos uma vez, dentro do mês, pra
cada cliente da carteira. Dá pra bater a meta de dinheiro com metade da carteira parada, e nenhum
gráfico de faturamento mostra isso.

`positivacaoNoMes(clients, purchases, agora)` e o componente `PainelPositivacao` ficam em **nível de
módulo**, não dentro de uma tela, por dois motivos: o painel aparece no **Dashboard** (compacto) e no
**Radar** (completo) — uma implementação só, não duas que divergem — e componente declarado dentro de
componente é recriado a cada render (foi o bug da digitação ao contrário nos Lembretes).

**⚠️ O corte é pelo campo `dia`, NUNCA pelo `ts`.** O `ts` é o carimbo de quando o pedido foi
*importado*, não de quando a venda aconteceu: importar em setembro uma venda de julho grava `ts` de
setembro. Se o corte olhasse o `ts`, o cliente apareceria positivado num mês em que não comprou nada —
e a mentira estaria justamente no número que o usuário usa pra decidir quem ligar. O Radar usa `ts`
pro "última compra" dele; isso é uma imprecisão conhecida, herdada, e não foi mexida aqui.

**⚠️ Devolução não positiva.** Um mês em que a única movimentação do cliente foi devolver mercadoria é
o oposto de uma venda. Se contasse, o placar diria que ele está resolvido.

A ordem da lista é a decisão de produto mais importante da tela: **quem valia mais no mês passado vem
primeiro**. Ordenar por nome ou por dias parados enterra o cliente de R$ 8 mil no meio da lista. E
cada linha carrega o que ele levou (produto + kg), porque é isso que vira o argumento: "você levou
45 kg de dianteiro em agosto" vende, "faz tempo que você não compra" não.

Coberto por `ferramentas/teste-positivacao.js` (18 checagens), com destaque pro caso do `ts`.

## 📅 Data do pedido trocada no relatório (2026-09-09, v2.24.1) — QUARTA vez, no mesmo dia da terceira
Achado ao importar o histórico inteiro: pedidos entravam com o dia do **pedido anterior**, mesmo com
todas as datas certas na tela. Em importação de um dia só quase não aparece; em histórico grande
embaralha tudo, inclusive atravessando mês.

A escolha da data era:

```js
const vizinhos = [clusters[ci - 1], cluster, clusters[ci + 1]] // 3 LINHAS juntas
const candidatosData = vizinhos.filter(c => reData.test(c.t));
candidatosData.sort((a, b) => a.x - b.x);                      // desempate por posição
atual.dia = candidatosData[0];
```

O erro fino: a coluna DATA fica **no mesmo x em todas as linhas**, então ordenar por `x` não desempata
nada — é um empate. E `Array.prototype.sort` é **estável**, então o vencedor do empate é quem entrou
primeiro no array: `clusters[ci - 1]`, a linha **de cima**. Ou seja, o código pegava sistematicamente
a data do pedido anterior. Não é aleatório, é determinístico — por isso "todas as datas certinhas" e
mesmo assim tudo errado.

**Conserto** — a data sai da **própria `<tr>`**, dentro do `lerLinhaPedido()`: coluna `DATA` do
cabeçalho, e se o cabeçalho não for reconhecido, a **primeira** célula da linha com cara de data. Uma
linha só não tem de quem herdar. O plano B do chamador também foi estreitado pro cluster do próprio
pedido — nunca mais os vizinhos.

⚠️ A linha tem **duas** datas: `DATA` (do pedido) e `PREV` (previsão de entrega). Vale a **primeira em
ordem de coluna**. Pegar a segunda joga pedido do fim da noite pro dia seguinte.

**A lição nº1 do projeto de novo, e agora dá pra enunciar melhor:** *desempate por coordenada só
funciona quando a coordenada de fato distingue.* Entre COLUNAS o `x` distingue; entre LINHAS, não —
ali o `x` é constante e o desempate vira "o primeiro do array", que é o vizinho de cima. Antes de
ordenar por `x` ou `y`, pergunte: **os candidatos diferem nessa coordenada?**

⚠️ Reimportar é necessário: o conserto arruma a leitura daqui pra frente, não o que já foi gravado.

Coberto por `ferramentas/teste-devolucao-relatorio.js` (a data da linha, DATA × PREV, o plano B sem
cabeçalho, e uma regressão que falha se a data voltar a ser pescada nas linhas vizinhas).

## 🎯 Prospecção em Massa / Leads (2026-08-13, v2.14.0)
Tela `LeadsScreen` (rota `leads`) pra **aumentar a carteira** abordando muito estabelecimento pelo
WhatsApp. Importa uma planilha de empresas, filtra, e dispara.

**De onde vêm os dados — a descoberta que definiu a arquitetura:** o CNPJ.biz e o Casa dos Dados
**não têm base própria**, os dois revendem o arquivo público da Receita Federal
(`dadosabertos.rfb.gov.br`). O telefone e o email que eles mostram são os campos `telefone_1` e
`correio_eletronico` da tabela ESTABELECIMENTOS. Ou seja: dá pra ter os mesmos dados de graça, e em
massa, em vez de um CNPJ por vez.

**Por que NÃO é API ao vivo** (decidido, não esquecer): o site é estático no GitHub Pages, então
qualquer chave de API ficaria visível no `index.html`, e o proxy pra escondê-la exigiria **Firebase
Blaze (pago)**. A importação única resolve sem custo recorrente, sem CORS, e ainda funciona offline
no app e no PC. A exceção é a **BrasilAPI** (`buscarCnpjNaReceita`, já usada na Consulta CNPJ): não
tem chave, então pode ser chamada direto do navegador — serve pra ENRIQUECER 1 CNPJ, não pra
descobrir leads.

- **Firestore `leads`**, com o **CNPJ como id do documento** (chave natural). O import usa `merge`,
  então **reimportar a mesma lista ATUALIZA em vez de duplicar** e nunca apaga o status de quem já
  foi abordado. Lotes de 400 (o limite do Firestore é 500).
- **Colunas achadas pelo NOME do cabeçalho**, nunca por posição fixa — mesma lição da Lista de Preços
  e do cadastro do SPAmov. Testado contra 4 formatos reais (Casa dos Dados, base da Receita,
  CNPJ.biz e planilha mínima); todos leem. Se a fonte mudar a ordem das colunas, continua lendo.
- ⚠️ **Filtro "só com celular" é o coração da tela.** Celular = 9 dígitos começando com 9 (fixo tem 8).
  Em empresa pequena — restaurante, mercadinho, açougue — o telefone do cadastro da Receita costuma
  ser o **celular do próprio dono**, então esse filtro é o que separa contato útil de telefone de
  recado. Confirmado com caso real (restaurante em Búzios: celular + Gmail pessoal da dona).
- Email **de contador** (`contab|escritorio|assessoria|fiscal`) é só SINALIZADO em âmbar, não
  descartado — nesse segmento o email costuma ser pessoal mesmo.
- **Cruza com a carteira** por CNPJ (exato) e por nome normalizado, pra esconder quem já é cliente.
- 🎈 O disparo reusa o **MESMO plugin nativo `ZapBolha`** dos Disparos e da Fila — funciona no APK que
  já está instalado, **sem precisar de app novo**. No PC usa o WhatsApp embutido (`window.__frigZap`)
  com **respiro regulável** entre envios: disparo rápido pra número desconhecido derruba a linha, e
  perder o número derruba junto os Disparos da carteira.
- Botão **"📋 Pro cadastro"** joga o lead pros `cadastros_processo` (funil que já existia) sem
  redigitar nada. **"🔍 Atualizar"** consulta a BrasilAPI e traz situação cadastral/contato frescos.
- Lista **🚫 Não perturbe** (`naoPerturbe: true`): some da prospecção pra sempre. Prospecção B2B se
  apoia no legítimo interesse da LGPD (art. 7º, IX), mas o opt-out precisa existir e ser respeitado.
### 🛠️ `ferramentas/gerar-leads.js` — o gerador da lista (2026-08-13)
Script Node (roda no PC, não no site) que baixa a base aberta da Receita e cospe o CSV pronto pra
importar na tela. **De graça e repetível** — o export do Casa dos Dados custa ~R$0,01/CNPJ *toda vez*
que você quiser atualizar; o script custa só o download. Ver `ferramentas/README.md`.

`node ferramentas\gerar-leads.js` → `leads-friganso.csv`. Flags: `--so-celular`, `--com-inativas`,
`--razao`, `--pasta AAAA-MM`, `--saida`, `--manter-zips`. Cidades/CNAEs/UF se configuram em
maiúsculas no topo do arquivo.

⚠️ **As pegadinhas do formato da Receita** (é o que quebra quem tenta na mão — já resolvidas):
1. Os CSVs **não têm cabeçalho**: colunas POSICIONAIS (aqui a ORDEM é o contrato, ao contrário da
   planilha do usuário, que é lida pelo NOME).
2. Encoding **ISO-8859-1**, não UTF-8 — ler como UTF-8 estraga todo acento.
3. Separador `;`, campos entre aspas, aspas internas dobradas.
4. **Município e CNAE vêm como CÓDIGO** — precisa das tabelas `Municipios.zip` e `Cnaes.zip`.
5. **DDD numa coluna separada** do número (`ddd_1` + `telefone_1`).
6. Situação ATIVA é o código `02`.
7. ⚠️ **Razão Social NÃO está em ESTABELECIMENTOS** — mora em EMPRESAS, ligada por `cnpj_basico`.
   Por isso `--razao` é opcional: dobra o download. Sem ela vem só o Nome Fantasia.

O download é de ~2,5 GB em 10 partes, mas o script **apaga cada parte depois de filtrar**, então
basta ~2 GB livres. Se cair a internet, rodar de novo reaproveita o que já baixou.

- ✅ Testado: `node ferramentas\teste-gerar-leads.js` roda a regra de negócio inteira com dados
  falsos no formato exato da Receita, **sem baixar nada**. O teste lê os detectores de coluna
  direto do `index.html`, então quebra de propósito se alguém mexer neles e perder a
  compatibilidade entre o script e a tela.
- ⚠️ **Falta a planilha**: a tela está pronta e vazia até rodar o gerador (ou importar um export
  do Casa dos Dados — a tela aceita os dois).
- ⚠️ **A URL da Receita muda de lugar**: o script descobre sozinho a pasta `AAAA-MM` mais nova
  listando o diretório. Se a Receita mudar a estrutura do site, cai no `--pasta AAAA-MM` manual.

## 🤖 Envio automático pelo SITE, via extensão (2026-08-13, v2.15.0)
O "🤖 Enviar todos sozinho" existia só no programa de PC, que tem o WhatsApp embutido numa
`<webview>` e consegue controlá-la. **No site um script NÃO pode clicar dentro do web.whatsapp.com**
(origens diferentes) — mas a EXTENSÃO pode, porque roda dentro da página.

Fluxo: o site entrega a lista pronta (`postMessage` `ZAP_CAMPANHA` → `chrome.storage`), abre o
`web.whatsapp.com`, e o `content.js` que roda lá dentro dispara um por um. Vale nos Disparos e na
Prospecção em Massa.

- ✅ Desde a v2.34.7, navega pela própria interface do WhatsApp Web: abre **Nova conversa**, pesquisa
  o número, entra no resultado, preenche e envia. A aba não recarrega entre clientes. A fila continua
  no `chrome.storage`, permitindo pausar e retomar sem perder o progresso.
- O site **espera o ACK** (`ZAP_CAMPANHA_OK`) antes de abrir a aba: sem isso, quem não tem a
  extensão veria o WhatsApp abrir e nada acontecer, sem pista do motivo.
- O painel **não começa sozinho** — mostra "Iniciar envio" e espera o clique.
- ⚠️ **Trava de top-frame**: o manifesto usa `all_frames`, e sem ela cada iframe do WhatsApp montaria
  um painel e todos disputariam o mesmo envio.
- Número inválido é detectado pelo texto da página e marcado como falhou, em vez de segurar a fila
  os 18s do timeout.
- ✅ `ferramentas/teste-zap-automatico.js` roda num Chromium de verdade (Playwright) contra um
  servidor que finge ser o WhatsApp Web. Pula sozinho se o playwright não estiver instalado.

## 🏆 Disparos: oferta os produtos que o cliente MAIS compra (2026-08-13, v2.16.0)
Escolhendo 2/3/4/5 produtos, o app rodiziava (janela que anda por hash da data). Agora ranqueia pelo
histórico real: **1º em quantos PEDIDOS o produto apareceu, 2º o total de kg, 3º o mais recente.**

⚠️ **O `client.history` NÃO serve pra isso**: ele é desduplicado (`[...new Set(...)]`), então guarda
QUAIS produtos o cliente compra mas perde QUANTAS VEZES. A frequência real só existe na coleção
`purchases`, um documento por pedido. Quem usar o `history` acha que funcionou e entrega errado.

Frequência ganha do volume **de propósito**: item comprado em 4 pedidos vale mais que outro de 200 kg
comprado em 2 — numa oferta o que interessa é o hábito. O rodízio segue no botão "🔁 Variar a cada
dia", e cliente sem compra registrada cai nele sozinho.
Funções puras `montarRankCompras` / `ordenarPelosMaisComprados`. ✅ `ferramentas/teste-ranking-ofertas.js`.

## 🔒 PDF de mudanças de preço: sem dados pessoais (2026-08-13, v2.16.1)
O rodapé saía com `nome - whatsapp` do vendedor em TODAS as páginas. Esse PDF nasceu pra ir pro
cliente no WhatsApp, e dali é reencaminhado — o contato pessoal circulava junto. Agora sai só
"Prumo". O parâmetro `user` foi REMOVIDO da assinatura de `gerarPdfMudancasPreco` de propósito:
sem ele, não dá pra reintroduzir dado pessoal ali sem querer.
⚠️ O cartão do **Portfólio** continua mostrando o WhatsApp — lá o contato é o propósito da peça.

## ✋ Conferência obrigatória antes de mandar o pedido (2026-08-13, v2.17.0)
Trava OPCIONAL (⚙️ Configurações, vem desligada) antes do "Copiar Resumo" — que é onde o pedido vai
pro supervisor E a venda é contabilizada. Nasceu de erro por distração (TDAH).

⚠️ **O anexo NÃO é o que evita o erro; quem evita é a RELEITURA.** Por isso o texto do pedido aparece
grande e por inteiro no topo, e o upload fica embaixo. Se alguém "simplificar" escondendo o resumo,
o mecanismo perde a razão de existir.

- Três saídas: 📷 print (comprimido antes de subir), 🎤 áudio, ou 📞 "foi por ligação", que **exige uma
  linha escrita** do que o cliente pediu.
- Tem botão de **pular** (pedido do usuário). Ele não trava nada, mas **registra o pulo e mostra
  quantos foram no dia** — um escape sem atrito vira o padrão, e aí a trava deixa de existir.
- A prova sobe pro Storage em `provas-pedido/AAAA-MM/` e o link fica no próprio doc da compra
  (`purchases.prova`), então também serve de defesa se o supervisor cobrar. Pulado fica como
  `tipo: 'pulado'`, não como prova.
- Todo o fluxo virou `executarCopiaResumo(prova)`, chamado de dois lugares. Cobre a Fila junto,
  porque lá o botão é o mesmo — **não há porta dos fundos** (o teste verifica isso).
- ⚠️ Não consegui verificar as REGRAS do Firebase Storage daqui; se `provas-pedido/` der erro de
  permissão, é isso. ✅ `ferramentas/teste-conferencia-pedido.js`.

## 🔔 Lembretes (2026-08-13, v2.18.0)
Aba `lembretes`, coleção `lembretes` no Firestore filtrada por `userId` (vale no PC e no celular).
⚡ RÁPIDO = pontual, "Feito" conclui (`ativo:false`). 🔁 ROTINA = repete, "Feito" só marca o dia.
Quando: um dia só / todo dia / dia da semana. Hora opcional (vazia = primeira abertura do dia).

⚠️ **O ✕ NÃO resolve**: grava `ultimoAdiado`, NUNCA `ultimoFeito`. O lembrete segue pendente e acende
um ⚠️ vermelho pulsando no canto, em TODAS as telas, até o "Feito". É o ponto do recurso — por isso o
popup e o alerta vivem no **App**, não na aba. Clicar no ⚠️ limpa o `ultimoAdiado` e traz de volta.

⚠️ **LIMITE REAL**: site estático não manda push, então **não há aviso com o app fechado**. O lembrete
das 8h aparece na primeira abertura das 8h em diante. Não perde, atrasa — está escrito na própria
tela. Não prometer alarme. ✅ `ferramentas/teste-lembretes.js` (relógio controlado).

## 📄 Leitura de PDF CONSERTADA e unificada com a extensão (2026-08-13, v2.19.0 e v2.20.0)
⛔ **O bug, medido contra a tabela real de 27/08 (740 produtos):** o parser usava FAIXAS DE X FIXAS —
procurava o preço a partir de `x=535`. No PDF real a coluna à vista fica em **x≈354** e as 9 colunas
vão até ~570, então ele pegava a de **45 DIAS**. Resultado: **0 de 718 com o preço certo**, 699 com o
de 45 dias, **~8% mais caro**. Falhava em SILÊNCIO, com número plausível — pior que o R$ 0,00 do bug
antigo, que ao menos era visível. Ex.: `1602 DIANTEIRO BOVINO` saía 24,84 e o à vista é 23,00.

✅ **A correção é a MESMA lição de 04/07**: quando a ORDEM é previsível e a distância não é, extraia
por ORDEM. 740 de 740 corretos. De quebra o PDF passou a trazer `precoCartao` e os 7 `precosPrazo`.

⚠️ **CAMINHO ÚNICO**: PDF e extensão entregam na mesma função `carregarTabela(brutos, origem)`, então
carregar por um ou pelo outro mostra a MESMA coisa. **Se um dia divergirem, é porque alguém duplicou
essa função.** (Ela também foi tirada de dentro de um `useEffect [] `, onde congelava o `products` do
primeiro render e comparava preço contra tabela velha.)

⚠️ **O PDF NÃO RENOMEIA.** Quem manda no nome é a extensão, que lê do SPAmov. Nome não é cosmético:
alimenta `checkDiscountRules` (regra da fraldinha ramax) e `prodCategory` (categorias dos Disparos) —
trocar o nome MUDA COMPORTAMENTO, e foi isso que queimou o usuário antes. Única exceção:
`PDF_NOME_CORROMPIDO` (`Kg [L]`, `N Kg/N Un` — valores de coluna que vazaram pro nome). Conferido
contra os dados reais: **739 dos 740 nomes ficam idênticos**.

O nome é montado por **proximidade em Y**: ele transborda pra cima E pra baixo da linha do código, e
juntar "só a linha de baixo" colava o nome do produto seguinte no anterior.

🧪 **Debug → "Gerar PDF de conferência"**: despeja a tabela que o site usa (todos os preços) pra bater
contra o PDF da distribuidora. Foi assim que tudo acima foi descoberto.
✅ `ferramentas/teste-pdf-tabela.js` e `teste-pdf-conferencia.js`.

## ⚠️ Lição: componente dentro de componente inverte a digitação (2026-08-13, v2.20.1)
Na tela de Lembretes as letras saíam AO CONTRÁRIO. Causa: `const Campo = ...` declarado DENTRO do
`LembretesScreen`. Componente declarado no corpo de outro é **recriado a cada render**, o React trata
como TIPO NOVO, desmonta a árvore e monta outra — o `<textarea>` era destruído a cada tecla, perdia o
foco e o cursor voltava pra 0, então a letra seguinte entrava ANTES da anterior.

**Regra: componente sempre no nível do módulo (8 espaços de indentação).** Existem 17 outros assim no
arquivo (Kpi, Badge, Cartao, NavButton...), todos SEM campo de digitação dentro — remontam à toa, mas
não quebram nada visível. ✅ `ferramentas/teste-componentes-aninhados.js` varre e falha apontando a
linha (verificado reintroduzindo o bug de propósito).

## 🎨 Criador de arte individual (2026-09-25, v2.35.0)

- Fica em **Catálogo**: cada produto possui o botão **Criar arte**.
- Gera PNG 1080 × 1350 no próprio navegador, sem enviar a foto para serviços externos.
- Aceita uma foto temporária recebida pelo WhatsApp ou reutiliza a foto compartilhada do produto.
- Permite editar nome, linha, embalagem, peso, unidade, conservação, chamada, zoom e posição.
- A foto comum é usada em modo `cover` com transições escuras nas bordas, então não precisa ter fundo transparente.
- A foto escolhida só para a arte fica na memória do aparelho e não substitui a foto compartilhada no Cardápio.

## 🏪 Ofertas por tipo de comércio (2026-10-02, v2.36.0)

- A tela **Criar ofertas** consulta até 1.500 documentos recentes de `purchases` e mostra em cada produto quantos pedidos incluíram aquele código, igual ao Novo pedido.
- Perfis iniciais: Padaria, Açougue, Mercado/Mercearia, Restaurante, Pizzaria e Lanchonete.
- Cada perfil possui palavras-chave apenas para gerar a primeira sugestão; elas não são tratadas como decisão de IA.
- O vendedor abre **Ajustar itens deste perfil**, procura qualquer item da tabela, marca/desmarca e salva.
- As listas confirmadas ficam em `system_data/ofertas_perfis`, campo `codigos`, e são compartilhadas por toda a equipe.
- Ao aplicar um perfil, o título e a introdução da mensagem mudam para o ramo escolhido. A introdução continua editável antes de copiar.
- Itens da Lista Negra continuam excluídos das sugestões, da configuração e da mensagem final.

## ⚠️ Proteção de preço para itens fora da tabela (2026-10-13, v2.37.0)

- Um produto com `ativo === false` permanece pesquisável por causa do histórico, mas seu último preço é considerado não confiável.
- `montarBlocoProdutoZap` é a proteção central: ofertas, Novo pedido, campanhas e prospecção mostram **Preço sob consulta** para esses itens, sem enviar o número arquivado.
- Sugestões automáticas de ofertas e campanhas ignoram itens inativos. O vendedor ainda pode escolhê-los manualmente, sempre com etiqueta e alerta.
- No Resumo, item fora da tabela usa o preço lido do pedido atual (`precoFallback`/SPAmov); sem preço atual, o texto também informa preço sob consulta.
- O gerador de Catálogo remove itens inativos antes de criar a arte e avisa quantos foram retirados.

## 🛑 Confirmação preventiva e auditoria da carteira (2026-10-14, v2.38.0)

- Antes de copiar/faturar no **Resumo** ou na **Fila de Pedidos**, o Prumo lista os itens fora da tabela e exige confirmação explícita.
- A mesma confirmação protege **Criar ofertas**, a mensagem do **Novo pedido** e a vitrine da **Prospecção**. O modal oferece acesso direto ao site do vendedor para consulta.
- Em **Campanhas WhatsApp**, `auditoriaPrecos` cruza os clientes selecionados com seus históricos e conta quantos costumam comprar cada produto inativo.
- O painel da campanha mostra esses códigos antes do envio. As recomendações automáticas continuam excluindo-os; a confirmação permite seguir apenas com a campanha já protegida.

## 💲 Conferência e correção dos preços antigos (2026-10-14, v2.39.0)

- O modal de segurança permite digitar o preço à vista correto em cada item e salvá-lo sem sair da tela.
- O botão de consulta abre um seletor de cliente. A extensão reaproveita a automação do Novo pedido para colocar todos os itens fora da tabela num pedido temporário, sem confirmar nem faturar.
- Ao terminar, a extensão mostra **Atualizar preços no Prumo**. Ela só envia se a condição detectada for **À Vista** e se todos os códigos tiverem um `valorUnit` válido.
- Os valores retornam por `friganso_precos_conferidos_pendente` e são gravados em `system_data/precos_conferidos`.
- A confirmação fica marcada em `precoConfirmadoDia`; um item inativo é tratado como confiável somente naquele dia. No dia seguinte, a proteção volta automaticamente se o produto continuar fora da tabela.

### Produto ausente no SPAmov (v2.39.1)

- Se a conferência não encontrar um código, a extensão abre uma decisão por item: **Atualizar manualmente** ou **Produto não existe mais**.
- O preço manual entra junto dos preços lidos automaticamente. Um produto encerrado é enviado em `excluidos` e gravado em `system_data/produtos_excluidos`.
- A lista de exclusões funciona como bloqueio permanente: o item é removido do catálogo local, não volta numa sincronização posterior e não aparece em ofertas, pesquisas ou em “Tudo que já comprou”.
- Compras e pedidos antigos não são apagados; continuam preservados como histórico comercial.

## 👀 Vigia do lançamento de pedido (2026-11-09, v2.44.0)
Queixa: com internet ruim o lançamento "parava no meio" — sem o ID do cliente, sem item, ou pulando o
2º item. Causa: o robô (`processarRun` no `content.js`) marcava o passo como feito ANTES de conferir e só
andava quando a página recarregava. Agora:
- **Confere antes de avançar.** Cliente só conta quando `clienteNaTela()` (o "[j] código - NOME" logo
  depois de CLIENTE) bate com o pedido. Item só conta quando aparece em `itensNaTela()` (contagem por
  código na tabela do pedido) ou o SPAmov diz "item aceito" numa página recarregada depois do clique.
- **Nunca dobra item:** antes de lançar, pula o que já está na lista. Por isso repetir é seguro.
- **Vigia** (`vigiarRun`, `setInterval` de 4s em todo frame): passo parado há 25s (45s esperando o ✓) é
  refeito, até 4x por passo e 14x no pedido; depois para com aviso dizendo o que faltou. Volta um passo
  quando precisa (campo do cliente não apareceu → Novo de novo; lista não abriu → cliente de novo).
  Trava entre frames: cada frame assina `vigiaDono` no run e só age quem continua dono após 400ms.
- **Cliente errado na tela → para** antes de lançar qualquer item.
- **Vistoria** no fim: relança o que faltou (até 2 rodadas) e avisa item repetido.
- 🐞 Dois bugs antigos achados no teste: (1) `bodyText()` incluía a faixa de status do próprio robô, então
  "a página mudou" era sempre verdade e ele clicava Enviar antes do SPAmov achar o cliente — agora
  `bodyText()` tira o texto do `#friganso-status`; (2) a posição da linha do item era medida ANTES de
  digitar a quantidade; o foco rola a tela (no celular, sempre, por causa do viewport 1280) e o ✓ "sumia",
  aí ia Enter no lugar — agora mede de novo na hora de clicar.
- ✅ Testado contra um SPAmov falso que perde cliques de propósito (Novo, busca do cliente, Enviar, ✓,
  item que não entra, página lenta). Teste no SPAmov de verdade ainda é com o usuário.

## 🏪 Campanha: um número, várias lojas / uma loja, vários compradores (2026-11-09, v2.44.0)
- Disparos agora monta **destinos por número** (`montarDestinos`): lojas selecionadas com o mesmo
  WhatsApp viram UMA mensagem (`personalizarGrupo`) com a união dos produtos de cada loja, sem repetir.
  Preço é o da tabela do dia (igual pra todas), então uma lista só serve.
- `phonesExtra` (array no doc do cliente): "+ comprador" na lista de Disparos. Cada número recebe.
  A importação de clientes do SPAmov não toca nesse campo.
- Vale nos 3 caminhos de envio: balão do Android (`ZapBolha`), extensão (`ZAP_CAMPANHA`) e PC (`__frigZap`).

## 🔐 Separação de dados entre vendedores (2026-11-10, v2.45.0)
O app nasceu pra UMA pessoa. `clients`, `purchases`, `leads` e `purchases_lixeira` eram lidos
inteiros, sem filtro nenhum. No dia em que um segundo vendedor se cadastrou, ele abriu o app e viu a
carteira, as vendas e o placar de positivação do primeiro.

A convenção **já existia** no projeto — `lembretes` usa `userId`, `cadastros_processo` e
`locais_visitados` usam `vendedorId`. Foi estendida pro resto com o MESMO nome, em vez de inventar um
terceiro.

**Como se decide o dono** (`ehMeuRegistro`), em três degraus:
1. tem `vendedorId`/`userId` → é de quem o id apontar;
2. não tem, mas tem o **código** em `vendedor` → é de quem tiver esse código (salva o histórico de
   `purchases`, que grava `vendedor: user.code` desde o começo);
3. órfão (nem id nem código) → **visível só pro admin** até a migração carimbar.

⚠️ O degrau 3 é o delicado, e é o ponto todo do desenho: filtrar por `vendedorId` direto na consulta
seria mais simples, mas faria o histórico inteiro de quem já usava o app **sumir da tela dele**.
Conserto de privacidade que apaga o passado do usuário não é conserto.

`soMeus(lista)` é o filtro único, usado em **toda** leitura de dado pessoal. Ele lê `_usuarioAtual`,
uma variável de MÓDULO definida no corpo do render do `App` (não num `useEffect`: o efeito roda
depois dos filhos montarem, e as telas já teriam disparado os `onSnapshot` com usuário nulo, abrindo
a lista vazia na primeira pintura). Foi feito assim porque são 13 pontos lendo `purchases`, em telas
que nem todas recebem `user` por props — e sair plumbando prop por prop é exatamente como nasceu o
bug da tela branca. Pelo mesmo motivo, `carimboDono()` sem argumento usa o usuário atual: a
`ClientsScreen` não recebe `user`.

Sem ninguém logado, `soMeus` devolve **vazio**, nunca a lista inteira.

**Migração:** Diagnóstico → "Dono dos registros". Escaneia, mostra quantos órfãos tem em cada coleção
e com que código, e carimba em lotes de 450 (o limite do Firestore é 500). Não apaga nada e não toca
em registro que já tem dono. A coluna "código gravado" existe pra pegar o caso de órfãos que são de
OUTRO vendedor — esses devem ser carimbados no nome dele, numa segunda passada.

**Visão de equipe** (`prumo_admin_ver_tudo`): só admin, desligada por padrão — o número do painel tem
que ser o DELE, senão a meta de positivação vira a soma da equipe. Recarrega a página ao trocar,
porque os `onSnapshot` já montados guardaram a lista filtrada.

Importação do relatório: o "esse SPAMOV já existe?" passou a ser **dentro da carteira**. Sem isso o
pedido de um vendedor bloquearia — e o `update` sobrescreveria — o pedido do outro com o mesmo número.

### 🏭 Login do SPAmov mora em "Minha conta" (v2.45.1)
É a credencial de CADA vendedor, não uma configuração do sistema. Ficava no Diagnóstico, que só abre
pra `role === 'admin'` — então o vendedor comum não tinha como cadastrar o próprio login, e ficava sem
o "Abrir SPAmov e Logar" e sem o lançamento automático de pedido.

`CredenciaisSpamov` é componente de MÓDULO (dentro da tela, os campos perderiam o foco a cada letra —
o bug dos Lembretes) e existe num lugar só: a cópia do Debug foi removida, não duplicada.

⚠️ Usuário e senha ficam em `localStorage` (`friganso_spamov_user` / `friganso_spamov_pass`), ou seja
**no aparelho**, nunca no Firestore. Consequência prática: é por dispositivo — quem usa celular e PC
cadastra nos dois. E não há dono a separar aqui: um aparelho, um login.

### 🔑 A credencial do SPAmov é por CONTA, não por aparelho (v2.46.1)
Bug encontrado no uso real logo depois da v2.45.1: a chave era `friganso_spamov_user`/`_pass`, **uma
só pro navegador inteiro**. O usuário entrou na conta de um colega no mesmo computador, salvou o
login do SPAmov dele, voltou pra própria conta — e o login do colega estava lá, no lugar do seu.

⚠️ O sintoma visível (campo com o nome errado) é o menos grave. O grave é o silencioso: um clique em
"Abrir SPAmov e Logar" entraria no SPAmov com o usuário do colega e **lançaria pedido no nome da
pessoa errada**, sem nenhum aviso de que algo estava trocado.

Agora cada conta tem a sua chave: `prumo_spamov_<id do usuário>`. Três detalhes que fazem parte do
conserto e não são óbvios:

1. **A extensão guarda a PRÓPRIA cópia** (`chrome.storage.friganso_creds`). Sem avisá-la na troca de
   conta, ela seguiria logando com a credencial do dono anterior mesmo com o app já correto. Por isso
   `sincronizarCredenciaisExtensao` roda a cada troca de usuário — inclusive mandando **vazio** quando
   a conta nova ainda não cadastrou login.
2. **As chaves antigas NÃO são migradas**, são apagadas. No aparelho onde o bug aconteceu elas guardam
   o login de outra pessoa; adotá-las como "do usuário atual" seria repetir o erro com cara de
   conserto. O preço é cada um recadastrar uma vez — e é o preço certo.
3. O card leva `key={user.id}`. Ele lê a credencial na montagem; sem o `key`, trocar de conta sem
   remontar continuaria exibindo a do usuário anterior.

⚠️ Lição de API: `chaveSpamov` aceitava `null` e `undefined` como "a conta de agora". O teste pegou a
ambiguidade — um `null` vindo de variável não preenchida gravaria silenciosamente na conta errada.
Agora **só o argumento omitido** significa "conta atual"; `null` significa ninguém e devolve chave
vazia. Por isso `gravarCredenciaisSpamov(usuario, senha, user)` tem o usuário por ÚLTIMO: ninguém
precisa passar `null` posicional.

Coberto por `ferramentas/teste-credenciais-spamov.js` (17 checagens), incluindo a reprodução exata do
caso (gravar na conta A, voltar pra B) e uma varredura que falha se alguém voltar a ler a chave
compartilhada.

### ⚠️ Admin é CARGO, não pessoa (bug de 10/11/2026, v2.46.2)
A v2.45.0 separou os dados, e **mesmo assim vazou**. O cliente "Promessas", do dono original,
aparecia na conta do colega no CRM, no Novo pedido e no Resumo.

A causa foi o 3º degrau de `ehMeuRegistro`, escrito assim:

```js
return user.role === 'admin';   // registro órfão
```

A intenção era "a base antiga é de quem já usava o app". Mas isso amarra a propriedade a um
**cargo**. No dia em que o colega foi promovido a admin, ele herdou a base inteira do primeiro — sem
nenhuma ação, sem nenhum aviso. E como a migração ainda não tinha sido rodada, **todos** os clientes
antigos eram órfãos: vazou a carteira completa.

**Regra agora:** órfão pertence a uma PESSOA, nomeada em `system_data/propriedade.donoLegado` (um id
de usuário). Enquanto ninguém for nomeado, só o dono original do sistema (código `99206`, que já é a
definição de dono em outros dois pontos do app) enxerga órfão; o App nomeia esse usuário sozinho na
primeira abertura. A migração do Diagnóstico grava o nome junto do carimbo.

A **Visão de equipe** tinha o mesmo defeito e foi corrigida junto (`podeVerEquipe`): dependia só de
`role === 'admin'`, então bastava promover alguém pra ele abrir o Diagnóstico, ligar a chave e ver
tudo de todo mundo. Agora segue a mesma pessoa.

⚠️ **Lição, e ela é geral:** em regra de propriedade, cargo nunca substitui identidade. "É do admin"
parece seguro enquanto só existe um admin — e o dia em que existir o segundo não vem com aviso.
Sempre que aparecer `role === 'x'` decidindo QUAIS DADOS alguém vê (e não quais BOTÕES ele tem),
é quase certo que está errado.

⚠️ Enquanto existir registro órfão, essa regra é a única coisa segurando a separação. O estado final
é **não ter órfão**: Diagnóstico → Dono dos registros → Escanear → Carimbar.

Coberto por `ferramentas/teste-dono-registros.js`, que agora testa explicitamente o SEGUNDO ADMIN e
falha se o degrau do órfão voltar a decidir por cargo.

### ⛔ Isto NÃO é segurança de banco — e por quê
Todo mundo entra no Firebase como **anônimo** (`auth.signInAnonymously()`, index.html ~linha 294). O
login de verdade é uma consulta: `users.where('code').where('password', hash)`. Ou seja, o
`request.auth.uid` que chega no Firestore é um id descartável, **sem nenhuma relação** com o
documento do usuário.

Consequência: **não dá pra escrever regra de segurança por vendedor.** O servidor não tem como saber
quem é quem. O filtro desta versão separa o que cada um VÊ no aplicativo; quem souber abrir o console
do navegador continua conseguindo ler a coleção inteira — inclusive o `users`, que guarda os hashes
de senha de todo mundo.

O conserto de verdade é migrar o login pro **Firebase Auth** (e-mail/senha de verdade), gravar o
`uid` no documento do usuário e só então publicar `firestore.rules` com
`resource.data.vendedorId == request.auth.uid`. É um trabalho à parte, e precisa ser feito DEPOIS da
migração de dono acima — senão os registros órfãos ficam ilegíveis pra todo mundo.

Coberto por `ferramentas/teste-dono-registros.js` (18 checagens), incluindo uma varredura que falha
se alguma leitura nova de dado pessoal esquecer o `soMeus`.

## ⚡ Importação do Relatório de Vendas em lote (2026-11-10, v2.46.0)
Queixa: passando de 1.000 pedidos a importação "demora muito". Não era volume, era desenho — para
CADA pedido o código fazia uma consulta (`where('spamov','==',...)`) e uma gravação, as duas
sequenciais. **2 idas e voltas por pedido**: 1.000 pedidos = 2.000 viagens em fila indiana, 5+ minutos
com a tela parada em "Importando..." e sem como interromper.

Agora: as consultas vão **em bloco** (`where('spamov','in',[...30])`, 6 blocos em paralelo) e as
gravações em **lotes de 450** (`db.batch()`; o teto do Firestore é 500). Os mesmos 1.000 pedidos viram
~34 consultas paralelas + 3 commits.

⚠️ O `in` com 30 valores é recente; backend antigo só aceita 10. Se a consulta for recusada,
`buscarExistentes` **refaz tudo com blocos de 10** em vez de derrubar a importação inteira.

Quatro bugs achados na revisão, além da lentidão:
1. **Pedido que falhava sumia da tela.** O filtro final tirava TODOS os selecionados, não só os que
   entraram — quem deu erro desaparecia sem deixar como tentar de novo. Agora só sai quem gravou.
2. **Erro virava só um número.** `catch { falha++ }` engolia o motivo. Agora sai a lista com SPAMOV
   e motivo.
3. **O mesmo SPAMOV repetido na mesma leitura criava DOIS documentos** — o segundo consultava o
   banco e não achava o primeiro, que ainda estava no lote sem commit. A referência nova é guardada
   no mapa na hora, então o repetido vira atualização do mesmo documento.
4. **"Nenhum item com peso" era contado como erro**, misturado com falha de rede. São coisas
   diferentes e agora aparecem com motivo próprio.

A busca em bloco respeita o dono: pedido de OUTRO vendedor com o mesmo número é ignorado. Sem isso a
importação atualizaria a venda dele com os meus dados — não é lentidão, é perda de dado alheio.

Coberto por `ferramentas/teste-importar-lote.js` (16 checagens), incluindo a contagem real de
consultas contra um Firestore de mentira e uma varredura que falha se a consulta/gravação por pedido
voltar pra dentro do laço.

## 🗑️ Excluir cliente (2026-11-10, v2.47.0)
Disponível em **Clientes** (botão no card do cliente) e em **Rotas** (🗑️ ao lado do nome).

**Duas decisões que são o conserto inteiro:**

1. **As vendas NÃO são tocadas.** `purchases` guarda `clienteCode` e `clienteName` próprios, então o
   histórico e o faturamento continuam inteiros depois da exclusão. Apagar as vendas junto mudaria
   números de meses já fechados — nunca é isso que a pessoa quer quando pede pra "tirar o cliente da
   lista". O teste falha se a função encostar em `purchases`.
2. **Vai pra `clients_lixeira`, não some.** Mesma regra dos pedidos. A cópia é gravada **antes** do
   delete: na ordem inversa, uma falha no meio deixaria o cliente sem cópia nenhuma.

A checagem de dono fica dentro de `excluirCliente`, não só na tela: a função é chamada de dois
lugares e nada impede um terceiro passar um cliente que não é do usuário.

⚠️ Em Rotas as linhas eram um `<button>` inteiro. Botão dentro de botão é HTML inválido e o clique
fica imprevisível — a linha virou `div` com dois botões irmãos. O teste trava isso.

⚠️ `RotasScreen` não recebia `showMessage` e `ClientsScreen` não recebe `user`; os dois são o mesmo
tropeço de sempre (componente usando o que não recebeu). O primeiro ganhou a prop, o segundo usa o
usuário logado via `excluirCliente(cliente, null, showMessage)`.

Coberto por `ferramentas/teste-excluir-cliente.js` (15 checagens).

## 🎛️ Painel de ações arrastável no SPAmov (2026-11-10, v2.48.0)
Os botões que a extensão injeta eram `position:fixed` com um `bottom` fixo cada um (18px, 70px,
120px…). Três defeitos: a pilha ficava com **buracos** quando um botão não aparecia naquela tela
(eles são condicionais), dois disputavam a mesma altura (220px era do "ocultar" e também do
"Atualizar Tabela"), e não dava pra tirar da frente quando tapavam algo do SPAmov.

Agora é **um painel** que arrasta (mouse e toque) e recolhe, com a posição lembrada em
`localStorage.friganso_painel_pos`. O `bottom` não foi jogado fora: virou `style.order`, então a
sequência já pensada continua valendo — sem buraco.

⚠️ **Os ids dos botões NÃO mudaram, de propósito.** A fila troca o rótulo por `getElementById` e o
"esconder" varre `[id^="friganso-"]`. Trocar a embalagem não pode quebrar isso — o teste trava os ids.

⚠️ O "👁️ esconder" agora mora DENTRO do painel. Se ele escondesse o painel, esconderia a si mesmo e
não haveria como trazer nada de volta; por isso ele pula `#friganso-painel` e tudo que está dentro.
E arrastar é limitado à janela: soltar o painel fora da tela e não achar mais é pior que não arrastar.

No Android nada muda — lá quem manda é `instalarBarraAndroid()` (a barra "✦ PRUMO · abrir ações"),
e estes botões seguem ocultos. **Essa barra só existe quando `window.__frigInjected === true`**, marca
que só o navegador interno do APK coloca: é por isso que ela aparece no celular e nunca no Chrome.

Coberto por `ferramentas/teste-painel-acoes.js` (20 checagens).

### ✍️ DS→SP→PA é MANUAL, por escolha do vendedor (2026-11-10, v2.48.1)
O robô lança os itens e **para**. Passar o pedido de DS pra SP e pra PA é feito à mão, porque o
vendedor prefere assim — confirmado por ele em 10/11/2026.

Isso apareceu como "código órfão" numa vistoria (`finalizarPasso` e, em cascata, `estaEmPA`,
`acharMovBotao` e `clicavelPerto` — nada chamava nenhuma delas). As quatro foram removidas.

⚠️ **O ramo `if (stage === "finalizar")` em `processarRunPasso` NÃO é lixo e não pode ser removido**:
um lançamento guardado por uma versão antiga pode chegar com essa etapa, e sem o ramo o robô ficaria
preso num estado que ninguém mais trata. Ele encerra o lançamento e avisa. O rótulo correspondente em
`nomeDaEtapa` existe pelo mesmo motivo.

⚠️ E não "conserte" isso religando a etapa automática: a ausência é a decisão.

### 🧹 Vistoria de código morto (2026-11-10)
Varredura por função declarada e nunca chamada, em `content.js` e `index.html`. Achados e removidos:
`acharLinhaEntrada`, `naFaixa`, `finalizarPasso` (extensão) e `parsePrice` (site).

⚠️ **Cuidado ao repetir a varredura:** remover strings e comentários com expressão regular antes de
contar NÃO funciona aqui — uma expressão regular do próprio código que contenha aspas desbalanceia o
corte e engole metade do arquivo. Na primeira tentativa o resultado foi "135 de 146 funções sem uso",
que é obviamente falso. Contar no fonte quase cru (tirando só linhas 100% de comentário) erra pra
menos, que é o lado seguro.

## 🔄 A tela de atualização diz o que mudou (2026-11-10, v2.49.0)
Antes ela só pedia pra atualizar. Agora mostra **o que mudou** e, quando a entrega exige algo da
pessoa (reinstalar a extensão, abrir o app do celular), isso aparece **em destaque, acima da lista**,
antes do botão.

⚠️ **O detalhe que decide o desenho:** quem mostra essa tela é o app **ANTIGO**. Ele não tem como
conhecer o CHANGELOG da versão nova — essa lista vive dentro do `index.html` que ainda nem foi
baixado. A única coisa que ele lê do servidor é o `web-version.json`. Por isso as novidades viajam
nesse arquivo, igual o `apk-version.json` já fazia com `novidades`.

Se alguém "simplificar" lendo o CHANGELOG local, a tela passa a mostrar as novidades da versão
**velha** — e ninguém percebe, porque o texto parece certo. O teste trava isso.

**`ferramentas/gerar-web-version.js` monta o arquivo** a partir da entrada do topo do CHANGELOG, e
entrou no fluxo padrão de publicação. Escrever à mão seria mais um lugar com a mesma informação — e
a lição recorrente aqui é que, quando a pessoa precisa lembrar de copiar, uma hora não copia. A
**ação** é derivada das `areas` da entrega, não de alguém lembrar de escrever: `extensao` vira
"baixe a extensão de novo", `app` vira "abra o app pra ele se atualizar".

O `sincronizar.js` avisa se o `web-version.json` ficou descrevendo uma versão anterior à do
CHANGELOG. Formato antigo (só `{version}`) continua funcionando: sem `itens`, a tela fica como era.

Coberto por `ferramentas/teste-aviso-atualizacao.js` (11 checagens).

## 📦 Estoque da "Procura de Ítens" (2026-11-11, v2.50.0)
- Janela que abre de dentro do pedido no SPAmov (título "Procura de Ítens", spa.vendedorexterno.spadim).
  Colunas de estoque: Físico / Externo (sempre vazio) / Comercial / **Disponível** = Comercial − pedidos.
  O site usa SÓ o Disponível. O preço dessa tela é ignorado (não traz o do cartão).
- Extensão: `ehTelaEstoqueItens` / `extrairEstoqueItens` / `enviarEstoqueParaApp` → botão
  "📦 Atualizar Estoque do Site" (`friganso-estoque-btn`) → `friganso_estoque_pendente` → `ESTOQUE_PENDENTE`
  → `aplicarEstoqueSpamov` (App). Coluna decidida pela CÉLULA do título (os números são alinhados à
  direita, X do texto ≠ X do título); linha decidida pelo `<tr>` do código (a "Ultima Venda" quebra em 2 linhas).
- O site continua em kg (`kgUn`). Peso por unidade: kgUn antigo (kg÷un) → `estoqueSpamov.kgPorUn` →
  campo com "Kg" em pesoItem/tipo (⚠️ nos itens Kg [L] o pesoItem é "1 Pç"; o peso está no `tipo`) → nome
  (nunca PLT). Cada produto ganha `estoqueSpamov: { fisico, comercial, disponivel, un, kgPorUn, em }`.
- ⚠️ Produto ausente da lista NÃO é zerado: no 1º teste (843 itens, "Ítens por Página" = 843) faltaram 369
  produtos com saldo no EST-VENDA. A extensão oferece aumentar o "Ítens por Página" quando lê o limite exato.
  Se confirmar que a lista completa traz tudo, dá pra voltar a zerar quem não aparece.
- Etiqueta 📦 (v2.50.1): `estoqueRotulo` mostra as UNIDADES disponíveis + kg ("84 cx · 1.210 kg"; compacto
  = "84 cx") — o vendedor pediu o número de caixas. `estoqueNivel` com `estoqueSpamov` decide pelo Disponível.
- ⚠️ "Atualizar Tabela" depois do estoque volta o `kgUn` pro EST-VENDA e descarta o `estoqueSpamov`
  (o `carregarTabela` monta o produto campo a campo). Ordem certa no dia: Tabela primeiro, Estoque depois.

## 📲 Tabela e estoque vão pra TODO MUNDO na hora (2026-11-13, v2.51.0)
Queixa: vendedor carregava a tabela e ninguém recebia — o "Distribuir Tabela" era `user.role === 'admin'`.
- `distribuirTabelaNuvem(lista, user, {motivo, versao})` (módulo) grava `system_data/shared_pdf` com
  `atualizadoPor {nome, code}` e `motivo` (spamov / pdf / estoque / manual). Chamado SOZINHO por
  `carregarTabela` (extensão, PDF, retorno do APK) e por `aplicarEstoqueSpamov`. Estoque usa
  `versao:false` (não enche `pdf_versions` com cópia de ~500 KB a cada leitura). O botão virou
  "Enviar pra todos", pra qualquer conta — só reenvio, ex.: carregou sem internet.
- Sem regra do Firebase no caminho: todo mundo entra anônimo, vendedor grava igual admin.
- `mesclarTabela` (módulo) = a mescla que o `setProducts` sempre fez; quem carrega manda pra nuvem
  exatamente o que ficou no aparelho dele (com `ativo:false` nos que saíram).
- ⚠️ Quem RECEBE usa `receberTabelaNuvem`, não `setProducts`: o `setProducts` marcava tudo como ativo,
  e produto que saiu da tabela voltava pras ofertas nos outros aparelhos.
- `infoTabelaNuvem(data)` → "13/11 às 14:32 · por Fulano · tabela do SPAmov": na Tabela (onSnapshot,
  ao vivo) e no aviso "📥 Tabela atualizada por…" de quem recebe (não aparece na 1ª abertura, `localMs > 0`).
- Tamanho medido: ~430 KB (tabela) / ~500 KB (com estoque) — limite do documento Firestore é 1 MB.
  Se a tabela crescer muito, vai precisar dividir o documento.
- Testado com as gravações interceptadas (nada foi pra nuvem no teste): vendedor carrega → 1 set + 1
  histórico com `atualizadoPor`; estoque → 1 set; receber → inativos respeitados, aviso aparece.

## 📵 Relatório PDF dos clientes sem telefone (v2.52.0)

- Campanhas (DisparosScreen) → filtro `semtel` mostra a faixa com "📄 Baixar relatório (PDF)". Usa a `lista` já filtrada (respeita a busca).
- Gerador: `gerarPdfRelatorioClientes(clientes, titulo, layout)` (perto de `gerarPdfConferenciaTabela`), A4 deitado, mesmo visual escuro (`pdfPintarPagina`/`pdfRodape`). Colunas: código, cliente/contato, CNPJ/CPF, endereço, bairro, cidade/UF, CEP. Ordem cidade → bairro → nome, vazios no fim.
- Endereço tem link pro Google Maps (`doc.link`). Rodapé avisa que é relatório interno (tem CNPJ e endereço).
- A função é genérica (recebe qualquer lista de clientes) — dá pra reaproveitar em outros filtros.
## 🚫 Grupo 80 sem desconto por tempo indeterminado (v2.52.1, 17/11)

- `BLOQUEIO_DESCONTO_PADRAO` agora tem `ate: ''` (sem fim). Também foi gravado `system_data/bloqueio_desconto = {ativo:true, grupos:['80'], ate:''}` na nuvem, que vale mais que o padrão e pega até quem está com versão velha.
- Pra liberar: admin desliga em ⚙️ Configurações (ou põe uma data).

## ✅ Coluna DISPONÍVEL no PDF da Tabela de Preços (v2.52.2, 17/11)

- `gerarPdfTabelaPrecos`: nova coluna DISPONÍVEL (`disponivelTexto(p)` = `estoqueSpamov.disponivel` + unidade) entre ESTOQUE e À VISTA. PRODUTO encolheu de 98 pra 80 mm; `COL_AVISTA` = 6. Sem `estoqueSpamov` sai '—'.

## 📸 Sugestões de foto no Catálogo (v2.53.0, 17/11)

- Coleção `fotos_sugestoes/{code}` = {code, name, c:[{img, thumb, t}] (até 6), criadoEm}. Carregada em 17/11 com 378 produtos (com estoque >= 6, sem PLT/P.IND., sem foto), fotos achadas no Bing Imagens.
- `CardapioScreen`: botão "📸 Escolher fotos (N)" (N = ativos sem foto com sugestão). Tocar numa foto: baixa `img` (ou `thumb` do Bing se o site bloquear CORS), centraliza em quadrado branco 800x800 (`fotoQuadrada`), `subirFotoBlob` e apaga a sugestão. "Nenhuma serve" só apaga a sugestão.
- Pra recarregar sugestões: gerar a lista de novo e gravar em `fotos_sugestoes` (ver Downloads\fotos-catalogo\subir-sugestoes.html).

## 🔄 v2.54.0 (24/11/2026) — Oferta por tipo de comércio AUTOMÁTICA pelo estoque
Pedido: os perfis de "Criar ofertas" (Padaria, Açougue, Mercado, Restaurante, Pizzaria, Lanchonete)
indicarem sozinhos os itens de cada comércio e se atualizarem todo dia com o estoque, logo depois que
a extensão da Friganso manda o estoque. Antes cada perfil era lista FIXA em `ofertas_perfis.codigos`
(no dia, metade da Padaria/Restaurante estava sem saldo ou fora da tabela).
- Helpers globais logo depois de `OFERTA_PERFIS_COMERCIO`: `ofertaAutomaticaDoPerfil`,
  `candidatosDoPerfil`, `produtoServeParaOferta`, `ehPaleteOuIndustria`, `OFERTA_MIN_DISPONIVEL = 6`.
- candidatos = palavras do perfil ∪ `ajustes[id].extras` − `ajustes[id].fora`. Entra hoje = na tabela,
  fora da lista negra, sem PLT/IND/INDUSTRIA e `estoqueSpamov.disponivel >= 6`. Top 36 por vendas
  (desempate: kg em estoque). Recalcula sozinho porque `products` chega por onSnapshot; se o perfil está
  aberto e a seleção não foi mexida, ela acompanha.
- "Ajustar itens" agora salva só a diferença em `system_data/ofertas_perfis.ajustes.{id} = {extras, fora, em}`.
  O campo antigo `codigos` não é mais escrito; se um perfil não tem `ajustes`, o `codigos` antigo vira
  "extras" (nada escolhido a dedo se perde).
- Mercearia perdeu as palavras 'caixa' e 'cx ' (pegavam a tabela inteira) e ganhou cortes/embutidos.
- Campanhas (vitrine do dia) usa a mesma lista automática; se sobrar < 5, cai no comportamento antigo.

## 📸 v2.55.0 (24/11/2026) — Fotos sem Firebase Storage
- O Firebase Storage do projeto recusa envio ("storage/quota-exceeded", plano gratuito) e o dono NÃO
  quer pagar/ativar Blaze. Nunca mais depender de Storage pra foto.
- As 359 fotos escolhidas das sugestões estão no repo em `fotos/{code}.jpg` (800x800, fundo branco) e
  `system_data/produto_fotos.fotos[code] = https://tkadachii.github.io/prumo-erp/fotos/{code}.jpg`.
  `fotos_sugestoes` foi zerada. Escolhas/dados de origem: `Downloads\fotos-catalogo\` no PC do dono.
- Foto nova pelo site (`subirFotoBlob`): vai pro Firestore `produto_fotos_img/{code} = {data (dataURL
  JPEG ≤640px, ≤700k chars), em}` e o mapa recebe `"fs:{code}:{carimbo}"`. O App (`fotosBrutas` →
  `produtoFotos`) troca esse valor pela imagem; enquanto carrega mostra `FOTO_CARREGANDO`.
  `removerFotoProduto` apaga também o doc de `produto_fotos_img`. Miniatura continua em `produto_fotos_thumbs`.

## 🎨 v2.56.0 (24/11/2026) — Estúdio de artes (PC) + detalhes do produto
- `EstudioArtes` (antes de `CardapioScreen`): editor estilo Canva com Fabric.js 5.3.0 (jsdelivr),
  carregado SOB DEMANDA por `carregarFabric()` (espera as Google Fonts, máx. 4 s). Só abre se
  `ESTUDIO_EH_PC()` (= !isCapacitor e largura ≥ 900); senão `EstudioSoPcAviso`. Renderizado por
  `ReactDOM.createPortal(..., document.body)` — dentro da tela o menu/topo ficavam por cima.
  Modelos programáticos (Oferta do dia, Vários produtos, Natal, Em branco), produto = cartão branco +
  foto + nome + preço (Textbox com `papel:'preco'`, `dadosProduto:{code}` → "Atualizar preços").
  Salvas em `artes_modelos/{id} = {nome, tamanho, json, por, em}` (json ≤ 950k chars).
  Usuário pediu (24/11) que coisas só-de-PC não pesem no APK — o Estúdio já segue isso.
- `ProdutoDetalheModal`: tocar no card abre detalhes (preço via `checkDiscountRules`, cartão, prazos,
  estoque) + Nova foto / Editar capa / Criar arte / Remover / Pedir troca. Pedidos em
  `fotos_pedidos/{code} = {code, name, motivo, por, em}`; `subirFotoBlob` apaga o pedido ao salvar foto.
  Botão "🙋 Pedidos de troca (N)" filtra o grid. `CropFotoModal` agora aceita zoom < 1 (foto inteira
  com fundo branco) e `titulo`.

## 📱 v2.57.0 (24/11/2026) — Coisas só-de-PC fora do APK
Revisão pedida pelo usuário. Bibliotecas pesadas já eram sob demanda (`window.prumoLib`) e o Estúdio
idem, então o ganho é de menu/tela: no app (`isCapacitor`) somem "Importar vendas" (usa a extensão;
rota mostra `SoNoPcAviso`), os cartões "Aplicativo Mobile/Desktop" e "Extensão do Chrome" em Minha
conta e a nota da extensão no Login do SPAmov (o login fica: o app usa no SpamovActivity).
Ficaram no app (funcionam no celular): Tabela (PDF), Leads, Clientes, Campanhas (balão), etc.
(v2.58.0) A prova da `ConferenciaPedidoModal` saiu do Storage: vai pra `provas_pedido/{id}` =
{data (dataURL), tipo, nome, em}, venda guarda `prova.url = "fs-prova:{id}"`; arquivo máx. ~720 KB.
`ProvaVisor` mostra a prova no Histórico (antes nenhuma tela mostrava). Prova antiga (link do
Storage) abre direto. Nada mais do site grava no Firebase Storage.

## 📝 v2.59.0 (24/11/2026) — Descrição, fotos extras e Ficha do produto
Pedido: cliente pergunta "como é essa mussarela?" → abrir o item e ter o que falar + mandar foto.
- `DESCRICOES_TIPO` (regex por tipo, ORDEM IMPORTA — os ambíguos primeiro) + `descricaoSugerida(p)`
  e `fatosDoProduto(p)` (marca por `MARCAS_CONHECIDAS`, embalagem, peso, conservação, temperado).
  Textos ESCRITOS por nós (não copiados de site). Cobertura 701/751 ativos; o resto cai num genérico.
  Editado pela equipe vale mais: `produto_info/{code} = {descricao, destaques[], por, em}`.
- Fotos extras: `produto_fotos_extra/{auto} = {code, data (dataURL ≤800px), por, em}`; galeria no
  `ProdutoDetalheModal` com ✓ pra escolher o que vai na ficha, "⭐ Virar capa" e apagar.
  `escolherFoto(code, 'extra')` → crop → `confirmarCrop` grava como extra.
- `gerarFichaProduto` (canvas puro 1080×1350, funciona no APK): logo, até 4 fotos, nome, etiquetas,
  descrição, destaques, preço opcional (amarelo), validade, rodapé de contato.
  `textoClienteProduto` = texto no estilo Zap. Ficha: "Enviar/copiar" (Web Share no celular,
  clipboard no PC), baixar PNG e copiar texto.

## ⚖️ v2.60.0 (24/11/2026) — Comparar marcas + ficha nova
- `CompararMarcasModal` (Catálogo e detalhes): 2–4 produtos; sugestões = mesmo `tipoDoProduto` (índice em DESCRICOES_TIPO), com estoque, fora de PLT/IND, mais barato primeiro. `gerarComparativo` (canvas 1080×1350) + `textoComparativo`.
- Ficha redesenhada (`gerarFichaProduto`) e `nomeAmigavel(p)` (tira embalagem/peso do nome e põe em Título).
- `FRIGANSO_LOGO_BRANCO_PNG`: logo branco 441×399 embutido (recortado de Downloads\friganso.png; arquivo também em logo-friganso-branco.png). O FRIGANSO_LOGO_PNG antigo (112×98) segue nos outros geradores.

## 🏆 v2.61.0 (25/11/2026) — Destaque da Semana
- `DestaqueSemanaModal` + `gerarDestaqueSemana` (canvas 1080×até 1528, altura segue o nº de fileiras): até 8 produtos + cartão 'Consulte seu representante' (`catalogoContatos`) e validade. Preço = tabela (originalPrice, 'preço final' como o panfleto oficial) ou à vista −3% (opção). Nome editável por item (padrão `nomeAmigavel`). Rodapé da empresa em `DESTAQUE_RODAPE_EMPRESA`.
- Fotos: 318 itens novos (Downloads\fotos-catalogo\dados2/escolhas2-*) e revisão de todas: 26 trocadas (URL com ?v=3 pra furar cache). Sem foto de propósito: 0345, 0346, 1093, 12332, 1636, 1638, 1637, 2713, 70159.

## 📉 v2.62.0 (25/11/2026) — Filtros 'baixou de preço' no Destaque
- `DestaqueSemanaModal` busca só 2 docs de `pdf_versions` (última tabela antes de hoje e a de ~7 dias atrás, pulando `ignorada`) e compara `originalPrice`. Filtros: sugeridos / ultima / semana / estoque. Baixou = só com disponível > 0, 6+ primeiro e depois maior % de queda. Item com queda sai no panfleto com selo '▼ BAIXOU!'.

## 🏪 v2.63.0 (25/11/2026) — Tipo de comércio no Destaque
- `DestaqueSemanaModal`: `perfilId` + `candidatosDoPerfil` (mesmos perfis/ajustes do Criar ofertas, lidos de system_data/ofertas_perfis) filtram a base antes dos filtros de preço/estoque. Contador 'baixou' mostra '…' enquanto `pdf_versions` carrega (docs grandes, ~8 s).

## 🏷️ v2.64.0 (25/11/2026) — Selo Friganso e Boi no osso / Suíno banda
- `fatosDoProduto` devolve `propria` e `corte`. Friganso = nome tem FRIGANSO/FRIG, OU sem marca conhecida + grupo próprio (02, 11, 12, 14, 15, 16, 27, 80) + sem marca de terceiro (La Prima, Brumatti, Frigominas, Frigomar, Frired, Ecofrigo, Alibem, Naturafrig, Frivatti...). Regra do Bruno: sem marca no nome = Friganso.
- `corte`: grupo 16 = 'Boi no osso', 27 = 'Suíno banda'.
- `SeloFotoProduto` (logo branca em pílula vermelha + etiqueta âmbar) no card do Catálogo e no ProdutoDetalheModal; `gerarFichaProduto` desenha o mesmo selo na foto principal (escala pelo tamanho do cartão) e ganhou o cartão TIPO; `textoClienteProduto` ganhou a linha do corte.

## 📅 v2.64.1 (25/11/2026) — Validade padrão 1 dia
- `DestaqueSemanaModal`: validade padrão hoje→amanhã (pedido do Bruno); datas em horário LOCAL (toISOString virava o dia após 21h).
- `fotos/1602.jpg` trocada (a antiga tinha logo da Dinâmica); mapa com ?v=4.

## 🏆 v2.64.2 (25/11/2026) — Panfleto sem 'enquanto durarem os estoques'
- `gerarDestaqueSemana`: cartão do contato mostra só 'Ofertas válidas ...' (pedido do Bruno). Em v2.64.4 saiu de tudo (ficha, comparativo, artes): o Bruno não quer 'enquanto durar o estoque' em nada.

## 📄 v2.65.0 (26/11/2026) — Disponível + última atualização no PDF de mudanças
- `gerarPdfMudancasPreco(changes, novos, layout, opts)`: `opts.produtos` dá o DISPONÍVEL (estoqueSpamov.disponivel/un) numa coluna à direita do nome (nome agora 74 mm); 0 = 'sem estoque' em L.sobe, sem leitura = '—'. `opts.tabelaEm` (cloudInfo.ms) e `opts.estoqueEm` (maior estoqueSpamov.em) viram a faixa 'ÚLTIMA ATUALIZAÇÃO: dd/mm/aaaa às hh:mm' na 1ª página.

## 🖼️ v2.66.0 (26/11/2026) — Catálogo direto das Mudanças
- PdfScreen azerCatalogoMudancas: changes+novos (sem duplicar, fora quem tem estoqueSpamov.disponivel<=0 ou não está em products) vão em window.__prumoCatalogoPre = {codigos, semEstoque, auto:true} e setActiveRoute('cardapio') (PdfScreen agora recebe setActiveRoute).
- CardapioScreen lê e limpa esse handoff no 1º render: abre em modoCatalogo com os códigos marcados e um useEffect de montagem chama gerarCatalogo().

## 🏆 v2.66.1 (26/11/2026) — Destaque do Dia
- Pedido do Bruno: o panfleto virou 'DESTAQUE DO / DIA' e o selo 'CATÁLOGO DE OFERTAS DO DIA'; botão/título do modal 'Destaque do Dia', PNG 'destaque-do-dia-*.png'. Código segue com os nomes gerarDestaqueSemana/DestaqueSemanaModal; o filtro 'Baixou na semana' continua (é período de comparação).

## 🔧 v2.66.2 (27/11/2026) — Grupo 80 com desconto de novo
- 26/11 o Bruno pediu o desconto do grupo 80 de volta: system_data/bloqueio_desconto ficou ativo:false. BLOQUEIO_DESCONTO_PADRAO virou ativo:false — antes, até o onSnapshot chegar, o padrão (ativo:true) fazia o aviso 'Sem desconto no grupo 80' aparecer e travava o desconto.

## ⚖️ v2.66.3 (27/11/2026) — Peso '+-' do nome vale mais que a faixa da tabela
- atosDoProduto: se o nome tem '+-'/'+/-'/'±' e um 'NN KG', peso = 'aprox. NN kg' (antes vencia p.tipo, ex. banda suína '20 à 80 Kg'; o Bruno disse que a banda é +-45 kg). Sem '+-' no nome continua p.tipo.

## 📝 v2.66.4 (27/11/2026) — Peso inteiro na ficha
- gerarFichaProduto, cartões de info: valor com ' · ' que não cabe vira 2 linhas (fonte 20→15) em vez de cortar com '…' ('Peça · apr…').

## 🎨 v2.67.0 (27/11/2026) — Ficha no visual do Destaque + Disparos só pede grupo 16
- gerarFichaProduto reescrita no estilo de gerarDestaqueSemana (fundo vermelho, caixa '#7f1d1d' com 'FICHA DO'/'PRODUTO' Anton, logo à direita, painel branco com selo CÓDIGO, faixa preta com preço estilo destaque + 'Consulte seu representante' com contatos, rodapé DESTAQUE_RODAPE_EMPRESA). Sem preço: faixa só com o representante.
- Disparos: uditoriaPrecos filtra só códigos 16* (pedido do Bruno: preencher toda vez era chato; o resto fora da tabela só fica de fora). Modo 'Os escolhidos' agora também exclui produtoForaTabelaHoje.

## 🏆 v2.67.1 (27/11/2026) — Ficha virou Oferta do Dia de 1 item
- O Bruno não quer 'FICHA DO PRODUTO': gerarFichaProduto agora desenha 'OFERTA DO / DIA' (Anton), foto grande (até 3), selo 'OFERTA DO DIA' + selos Friganso/corte, nome, linha 'MARCA · EMBALAGEM · PESO · CONSERVAÇÃO', faixa preta de preço/representante, rodapé da empresa. Sem cartões e sem descrição (info.descricao não é mais desenhada; continua no texto do Zap). Botão '🏆 Oferta do dia', arquivo oferta-do-dia-{code}.png.

## 🙈 v2.67.2 (30/11/2026) — Ofertas sem itens fora da tabela
- O Bruno estranhou item com Disponível (estoque SPAmov) marcado 'Fora da tabela de hoje' (ex. 24037: ativo:false na tabela distribuída de 30/11 11:35). Não é bug: estoque e tabela vêm de fontes diferentes. Pedido: esconder. iltered e configResultados da tela de Ofertas agora tiram produtoForaTabelaHoje.

## 🙋 v2.68.0 (30/11/2026) — Destaque do Dia sem contatos
- DestaqueSemanaModal: checkbox semContatos (abaixo do à vista) manda contatos [] pro gerarDestaqueSemana; o cartão escuro mostra 'Faça seu pedido com / seu vendedor Friganso'. Pedido do Bruno: outros vendedores da Friganso usarem a arte.

## 🙋 v2.68.1 (30/11/2026) — Oferta do Dia (1 item) sem contatos
- ProdutoDetalheModal: semContatos (checkbox abaixo de 'Mostrar o preço de hoje') manda contatos [] pro gerarFichaProduto; faixa preta mostra 'PEÇA COM SEU VENDEDOR FRIGANSO' (com preço) ou 'Faça seu pedido com seu vendedor Friganso' (sem preço).

## 🏆 v2.69.0 (30/11/2026) — Mudanças → Destaque do Dia
- azerCatalogoMudancas agora manda {codigos (até 8), total, semEstoque, destaque:true}: ordem = baixaram (maior % primeiro), novos, subiram; tira sem estoque, palete/indústria e fora da tabela. CardapioScreen abre destaque direto (não o Montar Catálogo) e passa iniciais pro DestaqueSemanaModal; aviso 'Marquei 8 de N' quando passa de 8. Botão renomeado '🏆 Destaque do Dia'.

## 📇 v2.70.0 (30/11/2026) — Contatos das artes por conta
- system_data/catalogo_config.porUsuario[user.id] = [{icone, texto}] (merge). O campo antigo contatos (do Bruno) ficou só de histórico e NÃO é mais lido. Migrado: porUsuario['jiEjegtcHfyFH64iyQQo'] (Bruno Moura) = contatos antigos.
- Sem cadastro: artes mostram 'seu vendedor Friganso' (Destaque, Oferta do Dia, Catálogo) / 'Friganso' (Comparar). Botão '📇 Meus contatos' no topo do Cardápio (badge 'cadastrar' quando vazio); editor sugere o nome da conta. Aviso no Destaque quando vazio.

## 🎄 v2.71.0 (01/12/2026) — Tema de Natal nas artes
- gerarDestaqueSemana e gerarFichaProduto aceitam 
atal: fundo verde (#0b3d22→#15803d), enfeitesNatal (neve com semente fixa + varal de luzes), caixa do título vermelha com 'OFERTAS DE / NATAL' (Destaque) ou 'OFERTA DE / NATAL' (1 item), elementos escuros ESC=#14532d, selos de Natal. Caixinha '🎄 Tema de Natal' nos dois modais, ligada por padrão de 1 a 25/12.

## 🎄 v2.71.1 (01/12/2026) — Natal no catálogo Ofertas do Dia
- gerarCatalogoImagem(..., paginaInfo, natal): fundo verde + enfeitesNatal, selo '🎄 OFERTAS DE NATAL', rodapé vermelho. Estado 
atalCatalogo no CardapioScreen (ligado 1–25/12), caixinha acima de 'Gerar Catálogo'. Selo e validade desceram 12px (luzinhas).

## 🎄 v2.72.0 (01/12/2026) — Tema Natal do site + chave das artes
- aplicarTema: 'natal' (classes dark + tema-natal), window.periodoNatal() = 1–25/12. 'auto' vira natal nesse período; escolher 'natal' fora dele cai pro claro/escuro. Neve + luzinhas em .natal-neve (some no Modo Lite). CSS troca as variáveis do visual.css (--cosmic-*, --accent, --surface) via html.tema-natal. Opção Natal só aparece no seletor dentro do período.
- Artes: 	emaNatalDisponivel() = chave prumo_natal_artes != 'off' (⚙️ Configurações, por aparelho) E período; caixinhas 🎄 só aparecem e vêm marcadas nesse caso.

## 🐖 v2.72.1 (01/12/2026) — Tipos de banda suína
- Regra do Bruno: TRADICIONAL = completa (sem cabeça, com paleta e pernil); JUDEU = sem paleta; MINEIRA = sem paleta e sem pernil.
- DESCRICOES_TIPO ganhou 3 entradas no topo (exigem BANDA no nome, pra "LING. MINEIRA" não cair; e vêm antes do PERNIL). atosDoProduto.corte vira "Banda judeu · sem paleta" etc. (etiqueta da foto e das artes). Códigos: 2701/2704 tradicional, 2702 judeu, 2713 mineira.

## ⚠️ v2.72.2 (02/12/2026) — Letras miúdas nas artes
- `AVISOS_ARTE` + `desenharAvisosArte` (antes de gerarCatalogoImagem): 3 linhas no rodapé do catálogo Ofertas do Dia, do Destaque e da Oferta do Dia. Destaque/Oferta ficaram 72px mais altos (`HR` = base do rodapé).

## 🎯 v2.73.0 (02/12/2026) — Preço fixo até a tabela mudar + Novidades
- `system_data/valor_maximo`: além de `valores`, tem `bases[code]={v,p}` (preço fixo e preço da tabela na hora) e `desativados[code]`. `conferirValorMaximoTabela` roda só em quem CARREGA a tabela (ou reenvia); item que não veio não conta. `AvisoPrecoFixoDesativado` mostra uma vez por aparelho (7 dias).
- `novidadeEm` (AAAA-MM-DD) nos produtos: mesclarTabela marca item nunca visto. `DestaqueSemanaModal novidades` = últimos 15 dias ou ausente da tabela de ~7 dias atrás; aceita item adiantado sem preço (`ativo:false`, `originalPrice:0`), ex.: 0351 Manteiga Pazzoni.

## 📐 v2.73.1 (02/12/2026) — Panfleto ajusta pela quantidade
- `gerarDestaqueSemana`: 2-4 itens = 2 colunas, 5-8 = 3; o cartão é desenhado em medida base e escalado (`esc`). 1 item só = `gerarFichaProduto` (`novidade`, `nome`, `validadeAte`, `semDesconto`).

## 🧹 v2.73.2 (02/12/2026) — Sem código na arte
- `gerarFichaProduto` não desenha mais o selo CÓDIGO (pedido do Bruno).

## v2.73.3 — sem "preço final" nas artes
- Bruno achou agressivo: removidos o selo PREÇO FINAL dos cards, o rótulo da Oferta do Dia e o "Preços finais por kg" das Novidades. Cards de novidade mostram NOVO!.
- nomeAmigavel troca C/SAL→COM SAL e S/SAL→SEM SAL antes de quebrar o nome (a barra cortava o nome e sumia a marca).

## v2.74.0 — catálogo do pedido
- FazerPedidoScreen: botão 🖼️ Catálogo no Mandar pro cliente abre CatalogoPedidoModal (definido logo antes), que reusa gerarCatalogoImagem com os produtos do pedido (sem repetir, só os da tabela de hoje). Preset 4/8/16 pela quantidade, várias páginas acima de 16. Contatos vêm da prop catalogoContatos (passada no case 'pedido').

## v2.74.1 — pedido abre o Destaque do Dia
- Bruno não quis a arte antiga (gerarCatalogoImagem) no pedido: CatalogoPedidoModal foi apagado. O botão 🖼️ Catálogo do Novo pedido abre DestaqueSemanaModal com iniciais = códigos do pedido (só os da tabela de hoje, máx. 8) e aVistaInicial (prop nova, marca o preço à vista igual ao orçamento). FazerPedidoScreen recebe produtoFotos.

## v2.75.0 (03/12/2026) — nomes nas artes, já vendidos no Destaque, estoque preservado

- **Nomes só nas artes** (Ficha, Destaque/Natal/Novidades, Comparar marcas): `nomeArte(p)` expande as abreviações da tabela (PRES→Presunto, CONG→Congelado/Congelada pelo gênero, S/O→sem Osso…), corta peso/embalagem e põe a marca no fim. Tabelas `ARTE_PALAVRAS` / `ARTE_ADJ` / `ARTE_FEM` / `ARTE_MASC` / `ARTE_FORA`. A embalagem vira selo vermelho "CAIXA · APROX. 15 KG".
  - ↩️ **Pra voltar como era (v2.74.1)**: trocar `const NOME_ARTE_COMPLETO = true` para `false` — volta ao `nomeAmigavel` e à linha cinza de embalagem.
- `quebrarTexto`: a última linha agora recebe todas as palavras que cabem (antes ia 1 palavra + "…"). Nos cartões do Destaque o nome encolhe de 20 até 15px pra caber inteiro em 2 linhas.
- **Destaque do Dia**: lê `purchases` (só do vendedor, sem devoluções) e marca "⭐ Você já vendeu · Nx · última dd/mm"; esses itens sempre vão pro topo de qualquer filtro/busca.
- **Bug do estoque**: `mesclarTabela` montava os produtos novos sem `estoqueSpamov`/`kgUn`, então toda carga de tabela apagava o estoque lido do SPAmov. Agora copia do produto anterior.
## v2.75.1 (04/12/2026) — abreviações de embalagem

- Bruno: na tabela **IND = individual** (não industrial), **ITF = interfoliado**, **ENV = envelopado**, **BDJ = bandeja** — são tipos de embalagem diferentes. `P/IND` continua sendo "para indústria". Ajustado em `ARTE_PALAVRAS`/`ARTE_FORA`.

## v2.75.2 (04/12/2026) — mais abreviações (respostas do Bruno)

- Bruno confirmou: DESC=descascado, GARG=garganta, TR=traseiro, P.A.=ponta de agulha, COMP=completa, RECH=recheado, BCO=branco, PARB=parboilizado, COND=condimento. A/B depois do corte = classificação (A melhor).

## v2.75.3 (04/12/2026) — CG, SP e qualidade da picanha

- Bruno: CG=congelado, SP=sem pele; (A)/(M)/(L) nas picanhas = qualidade (vira Tipo X). Sem resposta ainda (foram pro supervisor): EVISC, IWP/PVAR, CP, HT/WT/UP, RC, C/OP, S/NOIX, EXT, CMS, MAND.

## v2.75.4 (10/12/2026) — busca por palavra inteira + ordem no Orçamento

- `relevanciaBusca(p,q)`: 2 se toda palavra digitada existe INTEIRA no nome (ou é o código), 1 se só casou por pedaço/som. `estoqueKgOrdem(p)` = disponível × kgPorUn (SPAmov) ou kg da tabela. Tela Orçamento (`filtered`): ordena relevância → vendas → estoque kg → nome.

## v2.75.5 (10/12/2026) — mesma ordem de busca em todas as telas

- `filtrarProdutos` agora ordena via `ordenarBusca` (relevância → vendas → estoque kg → nome). Vendas vêm de `_vendasGlobais`, preenchido por `lembrarVendas()` em todo `setPurchases(soMeus(...))` e guardado em localStorage `friganso_vendas_por_produto`. Tabela de Produtos mantém a ordem escolhida pelo usuário.

## v2.75.6 (11/12/2026) — modelo do texto no Fazer Pedido

- Fazer Pedido: `estiloZapPedido` virou state com botões Novo/Antigo na caixa Mandar pro cliente; grava em `ESTILO_ZAP_KEY` (mesma preferência do Criar ofertas). ``AVISO_FINAL_ZAP`` (perto de ``SEPARADOR_ZAP``) vai no fim do texto Antigo no Fazer Pedido e no Criar ofertas — não nos Disparos/Gerador de leads.

## v2.76.0 (14/12/2026) — Relatório geral de clientes (PDF)

- `montarDadosRelatorioClientes(clients, purchases)` + `gerarPdfRelatorioGeralClientes(dados, layout)` + `baixarRelatorioGeralClientes(showMessage, layout)` (busca purchases+clients com soMeus). Status: ativo ≤30d, esfriando ≤60, parado ≤120, sumido >120; ATRASADO = diasSem > 1,5× ritmo e ≥7 dias além. Devolução desconta valor/kg mas não conta como pedido. Botões: Radar de Clientes (cabeçalho) e Produtos vendidos.

## 🧪 Manutenção dos testes (2026-12-20)
A suíte tinha 3 testes falhando e 2 que nunca rodavam. **Nenhum era bug do app** — eram os testes
envelhecendo enquanto o código crescia. Agora são **22 rodando, 0 falhando, 0 pulado**.

O que quebrou, e a lição de cada um:

1. **Extrator parando na chave errada.** `gerarPdfMudancasPreco` ganhou `opts = {}` na assinatura, e
   o extrator contava chaves a partir da PRIMEIRA `{` depois do nome — que virou a do valor padrão:
   abre e fecha na mesma hora. Agora conta a partir do CORPO (`=> {`). Havia duas cópias do extrator
   no mesmo arquivo; consertar uma deixava a outra quebrada.
2. **Arrow sem chaves.** `ordenarBusca` é `(lista, q) => lista.filter(...)`. Casar chaves invadia a
   função seguinte e a página do teste nascia pela metade. O extrator agora entende os dois formatos.
3. **A função cresceu e ganhou vizinhos.** `carregarTabela` passou a chamar `mesclarTabela` e a
   distribuição pra nuvem; a busca do gráfico passou a usar `filtrarProdutos` → `matchProduto` →
   `chaveFonetica`, `ateUmErro`, `relevanciaBusca`, `estoqueKgOrdem` → `lerEstoque`, mais o
   `_vendasGlobais`. Faltando qualquer um, o erro acontecia DENTRO do `try/catch` do próprio app e o
   teste só via "não filtrou" / "setProducts nunca foi chamado" — **parecendo bug do app**.
   ⚠️ Quando um teste de recorte falhar, desconfie primeiro de dependência nova, não do app.
4. **`window.prumoLib`.** As bibliotecas pesadas passaram a descer sob demanda; a página do teste já
   as carrega, então ela só precisa de um `prumoLib` que responde "pronto".
5. **Navegador não encontrado.** A pasta do Chromium virou `chrome-linux64`, e a busca procurava
   `chrome-linux`. Virou `ferramentas/achar-navegador.js`, usado pelos dois testes visuais, tolerando
   os dois nomes e aceitando `PLAYWRIGHT_CHROME`.
6. **A lista fechava entre uma busca e outra.** O teste encadeava `fill()` contando que o dropdown
   continuasse aberto. Agora reabre o campo a cada termo, como a pessoa faz.

⚠️ **Teste não pode escrever em arquivo versionado.** O `teste-aviso-atualizacao` chamava o gerador
no modo normal, que grava o `web-version.json` — quem rodasse a suíte antes de commitar levava a
mudança junto sem perceber. O gerador ganhou `--conferir` (só lê, e explica a diferença) e
`--saida <arquivo>`; a comparação é pelo CONTEÚDO do JSON, não pelos espaços, porque o arquivo às
vezes é gerado no Windows com outra identação.

⚠️ **E o `acao` estava sumindo.** O `web-version.json` vinha sendo escrito à mão, sem o campo que o
gerador deriva das `areas`. Resultado: desde a v2.49.0 a tela de atualização mostrava *o que mudou*
mas nunca *o que você precisa fazer* — metade do recurso, calada. O `sincronizar.js` agora roda
`--conferir` e acusa.

⚠️ Comentário DENTRO do template da página de teste não pode ter crase: ela fecha o template e
quebra o arquivo inteiro.

## 🐞 PENDENTE / em investigação
- ⛔ **A EXTENSÃO lê errado o produto `29741` (ARROZ BCO T1, pallet):** dá R$ 510,00 quando o preço
  certo é **R$ 5.100,00** (confirmado pelo usuário e pelo PDF). O PDF lê certo. Suspeita: valores
  acima de R$ 999,99 na tela do SPAmov saem como `5.100,00` (com ponto de milhar) e o filtro
  `^\d{1,4}[.,]\d{2}$` do `extrairListaPrecos` não casa. **NÃO consertar no chute** — pedir o
  `🔍 Ler Página` → `💾 Baixar .txt` da Lista de Preços e olhar o `{x,y,t}` real da linha.
- 🧹 **30 "produtos fantasma"** na tabela do usuário, de cargas antigas do parser com bug: o código
  deles é na verdade o número da coluna EST-VENDA (`1199`, `1240`, `1428`, `2400`, `3168`...). O
  parser novo não cria mais, mas `setProducts` MESCLA e nunca apaga, então eles ficam. Falta um
  botão de limpeza no Debug (o usuário ainda não decidiu se apaga tudo de uma vez).
- **Bug do preço 00,00 no PDF `2206.pdf`**: vários itens vieram R$ 0,00. Ex.: código **13291**
  (correto = 30,63). Causa descoberta: NESSE PDF as colunas estão em posições X **diferentes** das
  outras tabelas (ex.: tipo ~208, preço ~535 com texto quebrado tipo "30 6" em vez de "30.63"; os
  números vêm partidos por espaços). O parser atual usa faixas de X fixas e não casa. Próximo passo:
  tornar a leitura das colunas robusta a layouts diferentes (detectar colunas dinamicamente, e juntar
  dígitos partidos). Ver scripts `friganso-mobile\dump2206.js` e `testfull.js` pra inspecionar o PDF.

## Continuidade entre PCs
- Conversa do Claude: fica local em `~/.claude/projects/<hash-do-caminho>/*.jsonl`. Não sincroniza
  sozinha. Pra retomar no mesmo PC: `claude --resume`.
- Pra "cérebro" compartilhado: este arquivo (vai junto no `git pull`).
- Export legível da conversa: `Downloads\Conversa-Prumo.html` (gerado por `friganso-mobile\exportar-conversa.js`).

## 🛑 Tabela cortada derrubava as buscas (v2.79.3, 28/12/2026)
Chegaram 336 produtos no lugar de ~756; quem não veio virou `ativo:false` e sumiu de busca, oferta e PDF em todas as contas.
- **Extensão:** `extrairListaPrecos` arredondava o topo da célula de 4 em 4 px e descartava calada a linha em que código e nome caíam em faixas diferentes (causa provável; reproduzida em página simulada, não no SPAmov real). Agora `agruparLinhasPorCodigo` junta pelo código mais próximo.
- **Site:** `carregarTabela` pergunta antes de gravar se faltarem mais de 25% de `vigentesNaTabela` (ativos + vistos em 7 dias). Continuando, o que faltou segue ativo com o último preço (`manter` no `mesclarTabela`).
- **v2.79.4:** a tabela já gravada cortada se cura no aparelho (`curarTabelaCortada`, aplicada no `products` do App): sumiu mais de 25% dos vigentes = volta tudo com `recuperado` e o último preço. Criar ofertas não esconde mais item: fora da tabela e lista negra vão pro fim com o motivo (troca a regra de 30/11, a pedido do Bruno).

## 🎆 v2.81.0 (28/12/2026): Tema Ano Novo do site
- `anonovo` (classes dark + tema-anonovo), `window.periodoAnoNovo()` = 26/12 a 06/01. O automático usa sozinho, e quem deixou `natal` escolhido passa pra ele. Fogos + confete em `.anonovo-festa` (some no Modo Lite).
- ⚠️ O PC do Bruno está com animação desligada no Windows (`prefers-reduced-motion`): o visual.css zera toda animação, então a decoração tem uma versão parada.

## 🗂️ v2.83.0 (29/12/2026): categoria "Tudo" no Desconto por grupo
- No `SeletorSemDesconto`, `escolherPctTudo(n)` põe o mesmo % em todos os grupos (menos 16/27/90, fixos) e tira os itens avulsos; 3% desmarca tudo.
- v2.83.1: aviso e "Valendo agora" usam `resumoRegrasHoje()` (texto curto; nunca listar grupo por grupo).

## 🏷️ v2.82.0 (28/12/2026): Desconto por grupo (0/1/2/3%)
- `system_data/bloqueio_desconto.descontos = { "80": 2 }`: limite do grupo que está em `grupos`. Sem número = 0%. Grupo fora de `grupos` = 3% normal. Só vale com `ativo` ligado e dentro de `ate`.
- `checkDiscountRules` devolve `pct` (use ele nos textos, nunca "3%" fixo). Com 1 ou 2% o "de" riscado é o à vista REAL; com 0% continua sendo à vista / 0,97.
- App/site com versão velha ignora `descontos` e trata o grupo como 0%.
