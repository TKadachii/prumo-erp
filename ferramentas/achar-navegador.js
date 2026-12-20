// 🔎 Acha um Chromium já instalado na máquina, pros testes que precisam abrir uma página de verdade.
//
// Por que existe: a busca estava escrita dentro de um teste só, procurando exatamente
// `/opt/pw-browsers/chromium-*/chrome-linux/chrome`. Em dezembro/2026 a pasta do navegador passou a
// se chamar `chrome-linux64` e a busca parou de achar — o Playwright então tentava o caminho que ELE
// esperava, que não existia, e o teste falhava com "Executable doesn't exist" parecendo um problema
// do projeto. Agora a busca é uma só, tolera os dois nomes de pasta, e o caminho pode ser forçado
// pela variável PLAYWRIGHT_CHROME quando o navegador estiver em outro lugar.
'use strict';
const fs = require('fs');
const path = require('path');

function acharNavegador() {
    const forcado = process.env.PLAYWRIGHT_CHROME;
    if (forcado && fs.existsSync(forcado)) return forcado;

    const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
    if (!fs.existsSync(base)) return null;

    const nomes = ['chrome', 'chrome-headless-shell', 'headless_shell'];
    const pastas = ['chrome-linux64', 'chrome-linux', 'chrome-headless-shell-linux64'];
    for (const dir of fs.readdirSync(base).filter(d => d.startsWith('chromium'))) {
        for (const sub of pastas) {
            for (const bin of nomes) {
                const alvo = path.join(base, dir, sub, bin);
                if (fs.existsSync(alvo)) return alvo;
            }
        }
    }
    return null;
}

// Pronto pra entregar direto ao chromium.launch(): {} quando não achar, pra deixar o Playwright
// tentar o caminho dele.
function opcoesDoNavegador(extra) {
    const exe = acharNavegador();
    return Object.assign({}, extra || {}, exe ? { executablePath: exe } : {});
}

module.exports = { acharNavegador, opcoesDoNavegador };
