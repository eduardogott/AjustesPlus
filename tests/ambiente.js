/**
 * Ambientes de teste.
 *
 * motor( rede ): carrega o motor (sem a interface) num contexto do Node, com a rede
 *   trocada pelas respostas de `rede` (api, json, texto, citoid, doi, p18).
 *   Devolve o objeto `ajustesplus`.
 *
 * navegador( opts ): jsdom + jQuery + jQuery UI + um `mw` simulado, com a página de
 *   edição (textarea #wpTextbox1, resumo, botão "Mostrar alterações") e todos os
 *   arquivos carregados como o carregador faria. Devolve { w, $, AP, salvas, esperar }.
 */
'use strict';

const fs = require( 'fs' );
const path = require( 'path' );
const vm = require( 'vm' );
const { JSDOM, VirtualConsole } = require( 'jsdom' );
const ARQUIVOS = require( '../ferramentas/arquivos.js' );

const SRC = path.join( __dirname, '..', 'src' );
const FNF = fs.readFileSync( path.join( __dirname, 'fixtures', 'fontes-nao-confiaveis-lista.txt' ), 'utf8' );
const HOJE = Date.UTC( 2026, 10, 29 );

/** Rede padrão: nada existe, nenhum serviço responde, a lista de FNF é a do arquivo */
function redePadrao() {
	return {
		api: async () => ( {} ),
		json: async () => {
			throw new Error( 'sem rede' );
		},
		texto: async () => FNF,
		citoid: async () => {
			throw new Error( 'sem citoid' );
		},
		doi: async () => ( { existe: true } ),
		p18: async () => null
	};
}

function motor( rede ) {
	const caixa = { console, setTimeout, clearTimeout, Promise, URL };

	caixa.window = caixa;
	// Nos testes, o verificador só entra quando o teste o liga
	caixa.ajustesplusConfig = { verificador: '' };
	caixa.ajustesplus = { rede: Object.assign( redePadrao(), rede || {} ) };
	vm.createContext( caixa );
	ARQUIVOS.js.filter( ( f ) => f !== 'AjustesPlus-interface.js' ).forEach( ( f ) => {
		vm.runInContext( fs.readFileSync( path.join( SRC, f ), 'utf8' ), caixa, { filename: f } );
	} );
	caixa.ajustesplus._agora = HOJE;
	return caixa.ajustesplus;
}

/** Roda só os ajustes pedidos e devolve o resultado */
function rodar( AP, texto, ids, opcoes ) {
	return AP.executar( texto, Object.assign( { somente: [].concat( ids ), titulo: 'Teste' }, opcoes || {} ) );
}

function silencioso() {
	const vc = new VirtualConsole();

	[ 'warn', 'error' ].forEach( ( nivel ) => {
		vc.on( nivel, ( ...args ) => {
			if ( !/^\[AjustesPlus\]/.test( String( args[ 0 ] ) ) ) {
				console[ nivel ]( ...args );
			}
		} );
	} );
	vc.on( 'jsdomError', ( e ) => {
		if ( !/navigation \(except hash changes\)|Not implemented: HTMLFormElement/.test( e.message ) ) {
			console.error( e );
		}
	} );
	return vc;
}

function navegador( opts ) {
	opts = opts || {};
	const dom = new JSDOM( '<!doctype html><html><body><div id="mw-content-text"><form id="editform">' +
		'<textarea id="wpTextbox1" name="wpTextbox1"></textarea>' +
		'<input id="wpSummary" name="wpSummary" value="">' +
		'<span id="wpDiffWidget"><input type="submit" id="wpDiff" name="wpDiff" value="Mostrar alterações"></span>' +
		'</form></div></body></html>', {
		runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://pt.wikipedia.org/w/index.php?title=Teste&action=edit' + ( opts.consulta || '' ),
		virtualConsole: silencioso()
	} );
	const w = dom.window;
	const opcoesUsuario = Object.assign( {}, opts.opcoes || {} );
	const salvas = [];
	const notificacoes = [];
	const armazenado = {};

	w.eval( fs.readFileSync( require.resolve( 'jquery/dist/jquery.js' ), 'utf8' ) );
	w.eval( fs.readFileSync( require.resolve( 'jquery-ui/dist/jquery-ui.js' ), 'utf8' ) );
	const $ = w.jQuery;

	// jquery.textSelection mínimo (o do MediaWiki faz o mesmo sobre o textarea)
	$.fn.textSelection = function ( cmd, arg ) {
		const el = this[ 0 ];

		if ( cmd === 'getContents' ) {
			return el.value;
		}
		if ( cmd === 'setContents' ) {
			el.value = arg;
			return this;
		}
		if ( cmd === 'setSelection' ) {
			el.selectionStart = arg.start;
			el.selectionEnd = arg.end;
			return this;
		}
		return this;
	};

	const config = Object.assign( {
		wgPageName: 'Teste', wgTitle: 'Teste', wgAction: 'edit', wgNamespaceNumber: 0, wgScript: '/w/index.php',
		wgServer: 'https://pt.wikipedia.org', wgCurRevisionId: 10, wgRevisionId: 10, wgPageContentModel: 'wikitext',
		wgUserName: 'Eu', wgWikibaseItemId: opts.item === undefined ? 'Q1' : opts.item,
		wgNamespaceIds: { ficheiro: 6, arquivo: 6, imagem: 6, file: 6, image: 6, categoria: 14, category: 14, 'usuário': 2, 'wikipédia': 4, predefinição: 10 }
	}, opts.config || {} );

	w.mw = {
		config: { get: ( k ) => ( k === undefined ? config : config[ k ] ) },
		user: {
			isAnon: () => false,
			options: { get: ( k ) => opcoesUsuario[ k ] || null, set: ( k, v ) => {
				opcoesUsuario[ k ] = v;
			} },
			tokens: { get: () => '+\\' }
		},
		storage: { get: ( k ) => ( k in armazenado ? armazenado[ k ] : null ), set: ( k, v ) => {
			armazenado[ k ] = v;
			return true;
		} },
		util: {
			getUrl: ( t, q ) => '/wiki/' + encodeURIComponent( String( t ).replace( / /g, '_' ) ) + ( q ? '?' + $.param( q ) : '' ),
			getParamValue: ( k ) => new w.URL( w.location.href ).searchParams.get( k ),
			addPortletLink: () => w.document.createElement( 'li' )
		},
		Api: function () {
			this.get = () => $.Deferred().resolve( {} ).promise();
			this.saveOption = ( k, v ) => {
				salvas.push( [ k, v ] );
				return $.Deferred().resolve( {} ).promise();
			};
		},
		notify: ( m, o ) => notificacoes.push( [ String( m ), o ] ),
		hook: () => ( { add: () => {} } ),
		loader: { using: () => $.Deferred().resolve().promise(), load: () => {} }
	};
	w.ajustesplusConfig = opts.ajustesplusConfig;
	w.ajustesplus = { rede: Object.assign( redePadrao(), opts.rede || {} ) };
	w.document.getElementById( 'wpTextbox1' ).value = opts.texto || '';
	w.document.getElementById( 'wpSummary' ).value = opts.resumo || '';

	ARQUIVOS.js.forEach( ( f ) => {
		w.eval( fs.readFileSync( path.join( SRC, f ), 'utf8' ) + '\n//# sourceURL=' + f );
	} );
	w.ajustesplus._agora = HOJE;

	return {
		w, $, AP: w.ajustesplus, salvas, notificacoes, armazenado, opcoesUsuario,
		texto: () => w.document.getElementById( 'wpTextbox1' ).value,
		resumo: () => w.document.getElementById( 'wpSummary' ).value,
		botao: ( texto ) => $( '.ui-dialog-buttonpane button' ).filter( function () {
			return $( this ).text() === texto;
		} ),
		esperar: ( ms ) => new Promise( ( r ) => setTimeout( r, ms || 0 ) )
	};
}

/** Objetos criados no contexto do motor têm outros protótipos: compara pelo JSON */
function simples( v ) {
	return JSON.parse( JSON.stringify( v ) );
}

module.exports = { motor, rodar, navegador, simples, FNF, HOJE };
