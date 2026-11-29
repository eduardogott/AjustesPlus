'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { navegador } = require( './ambiente.js' );

const TEXTO = '{{Info/Pessoa\n| nome = A\n| imagem =\n}}\n\'\'\'A\'\'\' é [[Foo|Foo]] e [[Bar|Bar]].<ref>{{citar web |url=https://x.com/a?utm_source=y |título=T}}</ref>\n' +
	'<ref>https://www.transfermarkt.com.br/z</ref>\n== Referências ==\n{{Referências}}';

async function ajustar( n ) {
	await n.AP.ajustar();
	await n.esperar( 10 );
}

test( 'o botão "Ajustar" aparece ao lado de "Mostrar alterações"', () => {
	const n = navegador( { texto: 'x' } );

	assert.equal( n.$( '#ap-ajustar' ).length, 1 );
	assert.equal( n.$( '#wpDiffWidget' ).next().attr( 'id' ), 'ap-ajustar' );
} );

test( 'nada muda antes do clique', async () => {
	const n = navegador( { texto: TEXTO } );

	await n.esperar( 20 );
	assert.equal( n.texto(), TEXTO );
	assert.equal( n.$( '.ap-painel' ).length, 0 );
} );

test( 'Ajustar troca o texto, preenche o resumo e mostra o painel; Desfazer volta tudo', async () => {
	const n = navegador( { texto: TEXTO, resumo: 'meu resumo', rede: { p18: async () => 'Foto.jpg' } } );

	n.$( '#ap-ajustar' ).trigger( 'click' );
	await n.esperar( 30 );
	assert.match( n.texto(), /\[\[Foo\]\] e \[\[Bar\]\]/ );
	assert.match( n.texto(), /url=https:\/\/x\.com\/a \|título=T/ );
	assert.ok( !/utm_source/.test( n.texto() ) );
	assert.match( n.resumo(), /^meu resumo; \[\[Usuário:Hyperxzy\/AjustesPlus\|AjustesPlus\]\]: .*ligações \(2\)/ );
	assert.equal( n.$( '.ap-painel' ).length, 1 );
	assert.ok( n.$( '.ap-ajustes li' ).length >= 2 );
	assert.ok( n.$( '.ap-sinais li' ).text().match( /Transfermarkt/ ) );
	assert.match( n.$( '.ap-creditos' ).text(), /Dbastro.*Luizdl/ );

	n.botao( 'Desfazer tudo' ).trigger( 'click' );
	assert.equal( n.texto(), TEXTO );
	assert.equal( n.resumo(), 'meu resumo' );
} );

test( 'desmarcar um ajuste e reaplicar refaz sem ele', async () => {
	const n = navegador( { texto: TEXTO } );

	await ajustar( n );
	assert.match( n.texto(), /\[\[Foo\]\]/ );
	n.$( 'input[data-ajuste="ligacoes"]' ).prop( 'checked', false ).trigger( 'change' );
	assert.equal( n.botao( 'Reaplicar sem os desmarcados' ).prop( 'disabled' ), false );
	n.botao( 'Reaplicar sem os desmarcados' ).trigger( 'click' );
	await n.esperar( 30 );
	assert.match( n.texto(), /\[\[Foo\|Foo\]\]/ );
	assert.ok( !/utm_source/.test( n.texto() ) );
	assert.ok( !/ligações \(/.test( n.resumo() ) );
	// O ajuste desmarcado continua na lista, para poder ser marcado de novo
	assert.equal( n.$( 'input[data-ajuste="ligacoes"]' ).length, 1 );
} );

test( 'a ação "Inserir imagem" preenche a infocaixa e o resumo', async () => {
	const n = navegador( { texto: TEXTO, rede: { p18: async () => 'Foto de A.jpg' } } );

	await ajustar( n );
	const $b = n.$( '.ap-acao' );

	assert.equal( $b.length, 1 );
	$b.trigger( 'click' );
	await n.esperar( 10 );
	assert.match( n.texto(), /\| imagem = Foto de A\.jpg\n/ );
	assert.match( n.resumo(), /imagem do Wikidata na infocaixa/ );
} );

test( '"ir" seleciona o trecho no editor', async () => {
	const n = navegador( { texto: TEXTO } );

	await ajustar( n );
	n.$( '.ap-sinais .ap-ir' ).first().trigger( 'click' );
	await n.esperar( 10 );
	const el = n.w.document.getElementById( 'wpTextbox1' );

	assert.match( el.value.slice( el.selectionStart, el.selectionEnd ), /transfermarkt/ );
} );

test( 'preferências: desligar um ajuste grava a opção e vale na próxima execução', async () => {
	const n = navegador( { texto: '[[Foo|Foo]] https://x.com/?fbclid=1' } );

	n.AP.abrirPreferencias();
	const $d = n.$( '.ap-prefs' );

	assert.ok( $d.find( 'input[name="ajuste"]' ).length >= 25 );
	$d.find( 'input[name="ajuste"][value="ligacoes"]' ).prop( 'checked', false );
	$d.find( 'input[name="verificador"]' ).val( 'https://ajustesplus.toolforge.org' );
	n.botao( 'Gravar' ).trigger( 'click' );
	await n.esperar( 10 );
	assert.equal( n.salvas.length, 1 );
	const gravado = JSON.parse( n.salvas[ 0 ][ 1 ] );

	assert.deepEqual( gravado.desligados, [ 'ligacoes' ] );
	assert.equal( gravado.verificador, 'https://ajustesplus.toolforge.org' );
	assert.equal( n.AP.config.verificador, 'https://ajustesplus.toolforge.org' );

	await ajustar( n );
	assert.equal( n.texto(), '[[Foo|Foo]] https://x.com/' );
} );

test( 'preferências: verificador sem https é recusado', async () => {
	const n = navegador( { texto: 'x' } );

	n.AP.abrirPreferencias();
	n.$( '.ap-prefs input[name="verificador"]' ).val( 'http://inseguro.example' );
	n.botao( 'Gravar' ).trigger( 'click' );
	await n.esperar( 10 );
	assert.equal( n.salvas.length, 0 );
	assert.ok( n.notificacoes.some( ( x ) => /https/.test( x[ 0 ] ) ) );
} );

test( 'vindo do menu "Ajustar" (?ajustesplus=1), roda ao abrir a edição', async () => {
	const n = navegador( { texto: '[[Foo|Foo]]', consulta: '&ajustesplus=1' } );

	await n.esperar( 400 );
	assert.equal( n.texto(), '[[Foo]]' );
	assert.equal( n.$( '.ap-painel' ).length, 1 );
} );

test( 'sem nada a fazer, o painel diz isso e o resumo não muda', async () => {
	const n = navegador( { texto: 'Texto simples.', resumo: 'r' } );

	await ajustar( n );
	assert.match( n.$( '.ap-sumario' ).text(), /Nada a ajustar/ );
	assert.equal( n.resumo(), 'r' );
} );

test( 'texto vindo do artigo é escapado no painel', async () => {
	const n = navegador( { texto: '<ref>https://www.transfermarkt.com.br/"><img src=x onerror=alert(1)></ref>' } );

	await ajustar( n );
	assert.equal( n.$( '.ap-painel img' ).length, 0 );
	assert.equal( n.$( '.ap-painel [onerror]' ).length, 0 );
} );

test( 'preferências gravadas valem sobre o ajustesplusConfig do common.js', () => {
	const n = navegador( {
		texto: 'x',
		ajustesplusConfig: { limiteEsboco: 1000, formatoMarcas: 'multitag' },
		opcoes: { 'userjs-ajustesplus': JSON.stringify( { limiteEsboco: 9000 } ) }
	} );

	assert.equal( n.AP.config.limiteEsboco, 9000 );
	assert.equal( n.AP.config.formatoMarcas, 'multitag' );
} );
