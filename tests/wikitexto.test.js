'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { motor, simples } = require( './ambiente.js' );

const AP = motor();
const wt = AP.wt;

test( 'mascarar protege comentários, nowiki, pre e math e devolve o original', () => {
	const t = 'a <!-- [[X|X]] --> b <nowiki>[[Y|Y]]</nowiki> <pre>{{z}}</pre> <math>x</math> <syntaxhighlight lang="js">a|b</syntaxhighlight> c';
	const m = wt.mascarar( t );

	assert.ok( !/\[\[X|\[\[Y|\{\{z\}\}/.test( m.texto ) );
	assert.equal( m.desmascarar( m.texto ), t );
	assert.equal( m.guardados.length, 5 );
} );

test( 'comentário sem fechamento vai até o fim', () => {
	const m = wt.mascarar( 'a <!-- aberto [[X]]' );

	assert.ok( !/\[\[X/.test( m.texto ) );
} );

test( 'acharPredefinicoes encontra só as de primeiro nível, com aninhadas', () => {
	const t = 'x {{a|b={{c|d}}|e=[[f|g]]}} y {{h}} {{{1}}} z';
	const r = wt.acharPredefinicoes( t );

	assert.deepEqual( simples( r.map( ( x ) => t.slice( x.inicio, x.fim ) ) ), [ '{{a|b={{c|d}}|e=[[f|g]]}}', '{{h}}' ] );
} );

test( 'Predefinicao lê nome, parâmetros nomeados e posicionais', () => {
	const p = new wt.Predefinicao( '{{ Predefinição:citar web |url=http://x |título= T [[a|b]] |posicional|nota=<ref name=x>y</ref>}}' );

	assert.equal( p.nome(), 'Citar web' );
	assert.equal( p.valor( 'url' ), 'http://x' );
	assert.equal( p.valor( [ 'title', 'título' ] ), 'T [[a|b]]' );
	assert.equal( p.valor( '1' ), 'posicional' );
	assert.equal( p.valor( 'nota' ), '<ref name=x>y</ref>' );
	assert.equal( p.valor( 'nada' ), null );
} );

test( 'Predefinicao.definir mantém o estilo de espaçamento', () => {
	const linha = new wt.Predefinicao( '{{citar web |url=a |título=b}}' );

	linha.definir( 'acessodata', 'c' );
	assert.equal( linha.toString(), '{{citar web |url=a |título=b |acessodata=c}}' );

	const colado = new wt.Predefinicao( '{{citar web|url=a|título=b}}' );

	colado.definir( 'acessodata', 'c' );
	assert.equal( colado.toString(), '{{citar web|url=a|título=b|acessodata=c}}' );

	const bloco = new wt.Predefinicao( '{{Info/Pessoa\n| nome = A\n| local = B\n}}' );

	bloco.definir( 'imagem', 'X.jpg' );
	assert.equal( bloco.toString(), '{{Info/Pessoa\n| nome = A\n| local = B\n| imagem = X.jpg\n}}' );

	bloco.definir( 'nome', 'Outro' );
	assert.equal( bloco.toString(), '{{Info/Pessoa\n| nome = Outro\n| local = B\n| imagem = X.jpg\n}}' );
} );

test( 'Predefinicao.remover e renomear', () => {
	const p = new wt.Predefinicao( '{{a\n| x = 1\n| y = 2\n}}' );

	p.remover( 'y' );
	assert.equal( p.toString(), '{{a\n| x = 1\n}}' );
	p.renomear( p.parte( 'x' ), 'z' );
	assert.equal( p.toString(), '{{a\n| z = 1\n}}' );
} );

test( 'mapearPredefinicoes troca de dentro para fora e ignora funções', () => {
	const t = '{{a|{{b|x=1}}}} {{#if:{{c}}|s}} {{DEFAULTSORT:Z}}';
	const vistas = [];
	const r = wt.mapearPredefinicoes( t, ( p ) => {
		vistas.push( p.nome() );
		if ( p.nome() === 'B' ) {
			return '{{b|x=2}}';
		}
	} );

	assert.deepEqual( simples( vistas ), [ 'B', 'A', 'C' ] );
	assert.equal( r, '{{a|{{b|x=2}}}} {{#if:{{c}}|s}} {{DEFAULTSORT:Z}}' );
} );

test( 'refs: nome, grupo, conteúdo, autofechadas e listas', () => {
	const t = 'a<ref name="x" group=n>um</ref> b<ref name=y/> c<ref>dois</ref>\n<references>\n<ref name="z">três</ref>\n</references>';
	const r = wt.refs( t );

	assert.equal( r.length, 4 );
	assert.deepEqual( simples( [ r[ 0 ].nome, r[ 0 ].grupo, r[ 0 ].conteudo ] ), [ 'x', 'n', 'um' ] );
	assert.deepEqual( simples( [ r[ 1 ].nome, r[ 1 ].conteudo ] ), [ 'y', null ] );
	assert.equal( r[ 2 ].nome, null );
	assert.equal( r[ 3 ].lista, true );
	assert.equal( wt.montarRef( 'a', '', null ), '<ref name="a" />' );
} );

test( 'ligacoes encontra as de primeiro nível, com legendas aninhadas', () => {
	const t = '[[A|b]] e [[Ficheiro:X.jpg|thumb|Foto de [[Lisboa]]]] e [[C]]';
	const l = wt.ligacoes( t );

	assert.deepEqual( simples( l.map( ( x ) => x.alvo ) ), [ 'A', 'Ficheiro:X.jpg', 'C' ] );
	assert.equal( wt.nsDe( 'Ficheiro:X.jpg' ), 'arquivo' );
	assert.equal( wt.nsDe( 'Categoria:X' ), 'categoria' );
	assert.equal( wt.nsDe( 'en:Foo', [ 'en' ] ), 'interlingua' );
	assert.equal( wt.nsDe( ':en:Foo', [ 'en' ] ), 'outro' );
	assert.equal( wt.nsDe( 'Star Wars: Episódio I', [ 'en' ] ), 'principal' );
} );

test( 'urls deixam a pontuação final de fora', () => {
	const t = 'Ver https://x.com/a. E (https://y.com/b_(c)) e https://z.com/d, fim; [https://w.com/e?x=1 t]';

	assert.deepEqual( simples( wt.urls( t ).map( ( u ) => u.url ) ), [ 'https://x.com/a', 'https://y.com/b_(c)', 'https://z.com/d', 'https://w.com/e?x=1' ] );
} );

test( 'servidor, arquivo e URL de dentro do arquivo', () => {
	assert.equal( wt.servidor( 'https://www1.folha.uol.com.br/x' ), 'folha.uol.com.br' );
	assert.ok( wt.servidorEh( 'g1.globo.com', 'globo.com' ) );
	assert.ok( !wt.servidorEh( 'naoglobo.com', 'globo.com' ) );
	assert.ok( wt.ehArquivo( 'https://web.archive.org/web/2020/https://x.com' ) );
	assert.ok( !wt.ehArquivo( 'https://archive.org/details/livro' ) );
	assert.equal( wt.urlDentroDoArquivo( 'https://web.archive.org/web/20150101000000/http://x.com/a' ), 'http://x.com/a' );
	assert.equal( wt.urlDentroDoArquivo( 'https://arquivo.pt/wayback/20150101000000/https://publico.pt/a' ), 'https://publico.pt/a' );
} );

test( 'datas: leitura, comparação e formato', () => {
	assert.deepEqual( simples( AP.lerData( '5 de março de 2020' ) ), { ano: 2020, mes: 3, dia: 5 } );
	assert.deepEqual( simples( AP.lerData( '1º de janeiro de 2001' ) ), { ano: 2001, mes: 1, dia: 1 } );
	assert.deepEqual( simples( AP.lerData( 'março de 2020' ) ), { ano: 2020, mes: 3 } );
	assert.deepEqual( simples( AP.lerData( '2020-03-05' ) ), { ano: 2020, mes: 3, dia: 5 } );
	assert.deepEqual( simples( AP.lerData( '05/03/2020' ) ), { ano: 2020, mes: 3, dia: 5 } );
	assert.deepEqual( simples( AP.lerData( 'March 5, 2020' ) ), { ano: 2020, mes: 3, dia: 5 } );
	assert.deepEqual( simples( AP.lerData( '[[2019]]' ) ), { ano: 2019 } );
	assert.equal( AP.lerData( 'ontem' ), null );
	assert.equal( AP.compararDatas( { ano: 2020 }, { ano: 2020, mes: 5 } ), 0 );
	assert.equal( AP.compararDatas( { ano: 2020, mes: 4 }, { ano: 2020, mes: 5 } ), -1 );
	assert.equal( AP.formatarData( { ano: 2020, mes: 3, dia: 5 } ), '5 de março de 2020' );
	assert.equal( AP.formatarData( { ano: 2020, mes: 3, dia: 5 }, true ), '2020-03-05' );
	assert.deepEqual( simples( AP.dataDoCarimbo( '20150301123456' ) ), { ano: 2015, mes: 3, dia: 1 } );
} );

test( 'resumo de edição e junção com o resumo da pessoa', () => {
	const r = { alteracoes: [ { ajuste: 'rastreadores' }, { ajuste: 'rastreadores' }, { ajuste: 'ligacoes' } ] };
	const s = AP.resumo( r );

	assert.equal( s, '[[Usuário:Hyperxzy/AjustesPlus|AjustesPlus]]: rastreadores (2), ligações' );
	assert.equal( AP.juntarResumo( 'revisão', s ), 'revisão; ' + s );
	// Rodar de novo troca o trecho anterior em vez de repetir
	assert.equal( AP.juntarResumo( 'revisão; ' + s, s ), 'revisão; ' + s );
	assert.equal( AP.juntarResumo( s, '' ), '' );
} );

test( 'emParalelo respeita a ordem e transforma erros em { erro }', async () => {
	const r = await AP.emParalelo( [ 1, 2, 3 ], 2, async ( x ) => {
		if ( x === 2 ) {
			throw new Error( 'x' );
		}
		return x * 10;
	} );

	assert.equal( r[ 0 ], 10 );
	assert.ok( r[ 1 ].erro );
	assert.equal( r[ 2 ], 30 );
} );
