const fs = require('fs');
// Precisa do jsPDF (no site ele vem de CDN, não é dependência do projeto).
let jsPDF;
try { jsPDF = require('jspdf').jsPDF; }
catch (e) {
    console.log('⏭️  Teste pulado: o pacote "jspdf" não está instalado.');
    console.log('   Pra rodar:  npm install jspdf');
    process.exit(0);
}
global.window = { jspdf: { jsPDF } };

// Extrai a função REAL do index.html
const src = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
// ⚠️ A função usa PDF_LAYOUTS (o cabeçalho/logo do PDF). Sem trazer essa constante junto, o
// teste quebra com "PDF_LAYOUTS is not defined" — falha do extrator, não do app.
// ⚠️ Começa a contar chaves a partir do CORPO (`=> {` ou `) {`), nunca da primeira `{` depois do
// nome. A assinatura ganhou `opts = {}` em dezembro/2026 e a primeira `{` passou a ser a do valor
// padrão: ela abre e fecha na mesma hora, o bloco terminava com meia linha e o teste quebrava com
// "Unexpected end of input" — parecendo bug do app, quando o app estava certo.
function extrairBloco(marcador) {
    const a = src.indexOf(marcador);
    if (a < 0) { console.log('❌ não achei ' + marcador); process.exit(1); }
    // onde o corpo realmente começa
    let inicioCorpo = src.indexOf('=> {', a);
    const chaveSolta = src.indexOf('{', a);
    if (inicioCorpo < 0 || (chaveSolta >= 0 && src.slice(a, chaveSolta).indexOf('(') < 0)) {
        inicioCorpo = chaveSolta;          // é um objeto (ex.: const PDF_LAYOUTS = {), não uma função
    } else {
        inicioCorpo += 3;
    }
    let p = 0, f = -1;
    for (let k = src.indexOf('{', inicioCorpo); k < src.length; k++) {
        if (src[k] === '{') p++; else if (src[k] === '}') { p--; if (!p) { f = k + 1; break; } }
    }
    if (f < 0) { console.log('❌ não consegui fechar o bloco de ' + marcador); process.exit(1); }
    return src.slice(a, f);
}
eval(extrairBloco('const PDF_LAYOUTS = {').replace(/^const /, 'globalThis.'));
// lerLayoutPdf decide qual cabeçalho usar quando a chamada não passa um; ela lê localStorage,
// que não existe no Node — daí o dublê abaixo, que devolve sempre o layout padrão.
globalThis.window = globalThis.window || { localStorage: { getItem: () => null, setItem: () => {} } };
globalThis.PDF_LAYOUT_KEY = 'prumo_pdf_layout';
globalThis.lerLayoutPdf = () => 'prumo';
// O PDF foi refatorado em ajudantes compartilhados; o teste precisa deles todos.
eval(extrairBloco('const pdfPintarPagina = (').replace(/^const /, 'globalThis.'));
eval(extrairBloco('const pdfRodape = (').replace(/^const /, 'globalThis.'));

// usa o MESMO extrator dos ajudantes — havia uma segunda cópia aqui, com o bug da chave do
// valor padrão, e consertar só a de cima deixava esta quebrada do mesmo jeito.
eval(extrairBloco('const gerarPdfMudancasPreco = (').replace(/^const /, 'globalThis.'));

let falhas = 0;
const ok = (c, m) => { console.log(`${c ? '✅' : '❌'} ${m}`); if (!c) falhas++; };

const novos = [
    { code: '10744', name: 'FILE DE PEITO ENV. JUSSARA CX/20KG', price: 15.00 },
    { code: '1602',  name: 'DIANTEIRO BOVINO',                   price: 23.00 },
    { code: '29741', name: 'ARROZ BCO T1 (BLUE PATNA) FD/6X5KG', price: 5100.00 },
];
const mudancas = [
    { code: '1603',  name: 'COSTELA BOVINA C/+ 14KG',            oldPrice: 22.90, newPrice: 20.90 },
    { code: '10131', name: 'FILE DE COXA S/COXA C/P ENV LAR/20KG', oldPrice: 41.25, newPrice: 40.01 },
    { code: '9999',  name: 'PICANHA MATURADA',                    oldPrice: 58.00, newPrice: 62.50 },
];

console.log('Assinatura da função:', extrairBloco('const gerarPdfMudancasPreco = (').split('\n')[0]);
ok(!/gerarPdfMudancasPreco = \(changes, user\)/.test(src), 'a função não recebe mais o `user`');

const doc = gerarPdfMudancasPreco(mudancas, novos);
const buf = Buffer.from(doc.output('arraybuffer'));
fs.writeFileSync(require('path').join(require('os').tmpdir(), 'friganso-mudancas-teste.pdf'), buf);
const cru = buf.toString('latin1');

console.log('\n═══ CONTEÚDO DO PDF GERADO ═══');
// jsPDF escreve o texto em blocos Tj/TJ legíveis quando não há compressão
// ⚠️ dentro do PDF os caracteres ( ) e \ vêm ESCAPADOS com barra invertida. Sem desescapar,
// procurar por "TABELA (3)" nunca casa — o texto está gravado como "TABELA \(3\)".
const desescapar = (t) => t.replace(/\\([()\\])/g, '$1');
const lerTextos = (buf) => [...buf.matchAll(/\((?:\\.|[^\\()])*\)\s*Tj/g)]
    .map(m => desescapar(m[0].slice(1, m[0].lastIndexOf(')'))));
const textos = lerTextos(cru);
console.log('   trechos de texto encontrados:', textos.length);

const nomesPessoais = ['Bruno', 'Moura', 'bruno'];
ok(!nomesPessoais.some(n => textos.some(t => t.includes(n))), 'nenhum nome pessoal no PDF');
// qualquer coisa com cara de telefone: (22) 9xxxx-xxxx, +55.., 9 dígitos seguidos
const telRe = /(\(\d{2}\)\s*\d{4,5}-?\d{4})|(\+?55\s?\d{2}\s?\d{4,5})|(\b\d{8,11}\b)/;
const suspeitos = textos.filter(t => telRe.test(t));
ok(suspeitos.length === 0, `nenhum telefone no PDF${suspeitos.length ? ' → achei: ' + JSON.stringify(suspeitos) : ''}`);
// ⚠️ Era `t === 'Friganso'` (igualdade exata). O rebrand pra Prumo e a junção do rodapé numa
// linha só ("<marca>  ·  <aviso>") quebraram a igualdade sem que nada de errado tivesse acontecido.
// O que importa aqui é a INTENÇÃO: o rodapé leva a marca da empresa, e nada pessoal — e isso é o
// que as duas checagens acima garantem.
ok(textos.some(t => /Prumo|Friganso/.test(t)), 'rodapé traz a marca da empresa');
ok(textos.some(t => t.includes('MUDANÇAS DE PREÇO') || t.includes('MUDAN')), 'título continua lá');
ok(textos.some(t => t.includes('1603')), 'os produtos continuam no PDF');
ok(textos.some(t => t.includes('BAIXARAM')), 'seção "BAIXARAM DE PREÇO" presente');
ok(textos.some(t => t.includes('SUBIRAM')), 'seção "SUBIRAM DE PREÇO" presente');
ok(textos.some(t => /Página 1 de \d/.test(t)), 'numeração de página mantida');

console.log('\n═══ ITENS ADICIONADOS À TABELA ═══');
ok(textos.some(t => /ITENS ADICIONADOS À TABELA \(3\)/.test(t)), 'seção "ITENS ADICIONADOS À TABELA" com a contagem');
ok(textos.some(t => t.includes('DIANTEIRO BOVINO')), 'nome do produto novo aparece');
ok(textos.some(t => t === '10744'), 'código do produto novo aparece');
ok(textos.some(t => /R\$ 5\.?100,00|R\$ 5100,00/.test(t)), 'preço acima de mil sai correto (R$ 5.100,00)');
ok(textos.some(t => /3 item\(ns\) adicionado\(s\)/.test(t)), 'o cabeçalho conta os adicionados');
// os novos NÃO podem entrar nas seções de "baixaram/subiram", que exigem preço anterior
const iNovos = textos.findIndex(t => /ITENS ADICIONADOS/.test(t));
const iSubiram = textos.findIndex(t => /SUBIRAM/.test(t));
ok(iNovos > iSubiram, 'a seção dos novos vem DEPOIS das de preço, não misturada');

console.log('\n═══ SÓ NOVOS, SEM MUDANÇA DE PREÇO ═══');
const doc2 = gerarPdfMudancasPreco([], novos);
const cru2 = Buffer.from(doc2.output('arraybuffer')).toString('latin1');
const t2 = lerTextos(cru2);
ok(t2.some(t => /ITENS ADICIONADOS À TABELA \(3\)/.test(t)), 'gera o PDF mesmo sem nenhuma mudança de preço');
ok(!t2.some(t => /BAIXARAM|SUBIRAM/.test(t)), 'sem seções vazias de preço');

console.log('\n   rodapé completo:', JSON.stringify(textos.filter(t => t === 'Friganso' || /Página/.test(t))));
console.log(falhas ? `\n❌ ${falhas} falha(s)` : '\n✅ todos passaram');
process.exit(falhas ? 1 : 0);
