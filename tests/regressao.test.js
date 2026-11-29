'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'fs' );
const path = require( 'path' );
const { motor, simples } = require( './ambiente.js' );

const ARTIGO = fs.readFileSync( path.join( __dirname, 'fixtures', 'artigo.wiki' ), 'utf8' );

function rede() {
	return {
		api: async ( p ) => {
			if ( p.list === 'search' ) {
				return { query: { search: [] } };
			}
			if ( p.titles ) {
				return { query: { pages: p.titles.split( '|' ).map( ( t ) => ( { title: t, ns: 0 } ) ) } };
			}
			return {};
		},
		json: async ( u ) => {
			if ( /wayback\/available/.test( u ) && /antigo\.exemplo/.test( u ) ) {
				return { archived_snapshots: { closest: { available: true, status: '200', timestamp: '20120420000000',
					url: 'http://web.archive.org/web/20120420000000/http://antigo.exemplo.com.br/historia' } } };
			}
			if ( /wayback\/available/.test( u ) ) {
				return { archived_snapshots: {} };
			}
			return [];
		},
		citoid: async ( u ) => ( /books\.google/.test( u ) ?
			[ { itemType: 'book', title: 'Rios de Minas', author: [ [ 'Maria', 'Costa' ] ], publisher: 'UFMG', date: '1999', url: u } ] :
			[ { itemType: 'newspaperArticle', title: 'Notícia de exemplo', publicationTitle: 'G1', date: '2020-01-01', url: u } ] ),
		p18: async () => 'Vila Exemplo vista.jpg'
	};
}

test( 'artigo completo: todos os ajustes juntos', async () => {
	const AP = motor( rede() );
	const r = await AP.executar( ARTIGO, { titulo: 'Vila Exemplo', itemWikidata: 'Q123' } );
	const t = r.texto;

	// Marcas agrupadas
	assert.match( t, /^\{\{Múltiplos problemas\|\n\{\{Sem notas\|data=março de 2019\}\}\n\{\{Wikificação\|data=abril de 2020\}\}\n\{\{Revisão\|data=maio de 2021\}\}\n\}\}\n/ );
	// Parâmetro repetido saiu
	assert.equal( ( t.match( /\| estado = /g ) || [] ).length, 1 );
	// Rastreadores e domínio no obra
	assert.ok( !/utm_campaign|fbclid/.test( t ) );
	assert.match( t, /obra=\[\[Instituto Brasileiro de Geografia e Estatística\]\]/ );
	// Ligações
	assert.match( t, /\[\[Minas Gerais\]\], no \[\[Brasil\]\]/ );
	assert.match( t, /\[\[tropeiros\|tropeiro\]\]s/ );
	assert.match( t, /a Vila Exemplo tem/ );
	assert.match( t, /200 km de \[\[Belo Horizonte\]\]/ );
	assert.match( t, /e a Brasil tem outras/ );
	// Refs: [1][1], espaço antes, ref nua, ordem
	assert.match( t, /habitantes<ref name="ibge" \/>\./ );
	assert.match( t, /\[\[Belo Horizonte\]\]<ref>\{\{citar web \|título=Notícia de exemplo \|obra=G1 \|data=1 de janeiro de 2020 \|url=https:\/\/g1\.globo\.com\/mg\/minas-gerais\/noticia\/2020\/01\/01\/exemplo\.ghtml \|acessodata=29 de novembro de 2026\}\}<\/ref>/ );
	assert.match( t, /datam de 1850\.<ref name="ibge" ?\/><ref name="h2">/ );
	// Arquivo para a URL morta
	assert.match( t, /urlmorta=sim \|arquivourl=https:\/\/web\.archive\.org\/web\/20120420000000\/http:\/\/antigo\.exemplo\.com\.br\/historia \|arquivodata=20 de abril de 2012\}\}/ );
	// Google Books limpo e a ref nua virou {{citar livro}}
	assert.match( t, /<ref>\{\{citar livro \|último=Costa \|primeiro=Maria \|título=Rios de Minas \|editora=UFMG \|data=1999 \|url=https:\/\/books\.google\.com\.br\/books\?id=AbC123xyz&pg=PA42#v=onepage&q=rio&f=false \|acessodata=29 de novembro de 2026\}\}<\/ref>/ );
	// Cabeçalhos, imagem, categorias, interwikis
	assert.match( t, /\n== História ==\n/ );
	assert.match( t, /\[\[Ficheiro:Igreja\.jpg\|thumb\|250px\|Igreja matriz\]\]/ );
	assert.equal( ( t.match( /== Referências ==/g ) || [] ).length, 1 );
	assert.equal( ( t.match( /\[\[Categoria:Municípios de Minas Gerais\]\]/g ) || [] ).length, 1 );
	assert.ok( !/\[\[en:|\[\[es:/.test( t ) );
	assert.ok( t.endsWith( '[[Categoria:Municípios de Minas Gerais]]\n' ) );
	// O comentário ficou como estava
	assert.match( t, /<!-- Não alterar: \[\[Brasil\|Brasil\]\] https:\/\/x\.com\/\?utm_source=a -->/ );

	// Sinalizações
	const sinais = r.sinais.map( ( s ) => s.ajuste );

	[ 'encurtadores', 'wikipedia-fonte', 'imagem-wikidata' ].forEach( ( id ) => assert.ok( sinais.indexOf( id ) !== -1, id ) );
	assert.ok( r.sinais.some( ( s ) => s.ajuste === 'rastro-ia' && /ISBN/.test( s.mensagem ) ) );
} );

test( 'rodar duas vezes não muda mais nada (idempotência)', async () => {
	const AP = motor( rede() );
	const r1 = await AP.executar( ARTIGO, { titulo: 'Vila Exemplo', itemWikidata: 'Q123' } );
	const r2 = await AP.executar( r1.texto, { titulo: 'Vila Exemplo', itemWikidata: 'Q123' } );

	assert.equal( r2.texto, r1.texto );
	assert.deepEqual( simples( r2.alteracoes.map( ( a ) => a.ajuste ) ), [] );
} );

test( 'texto sem nada a ajustar fica idêntico', async () => {
	const AP = motor( rede() );
	const limpo = "'''Fulano''' é um [[ator]] brasileiro.<ref name=\"a\">{{citar web |url=https://exemplo.org/a |título=A |acessodata=1 de maio de 2020}}</ref>\n\n== Referências ==\n{{Referências}}\n\n[[Categoria:Atores]]\n";
	const r = await AP.executar( limpo, { titulo: 'Fulano', itemWikidata: 'Q1' } );

	assert.equal( r.texto, limpo );
	assert.equal( r.alteracoes.length, 0 );
} );
