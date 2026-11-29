/**
 * Publica na wiki os arquivos gerados por gerar-wiki.js (pasta wiki/), com uma
 * senha de robô (Especial:BotPasswords).
 *
 * Só edita as páginas cujo conteúdo mudou; as outras ficam como estão.
 *
 * Uso (na raiz do repositório):  npm run publicar
 *   ou: node ferramentas/publicar-wiki.js [pasta]   (padrão: wiki/ na raiz)
 * Variáveis de ambiente:
 *   WIKI_BOT_USER        nome da senha de robô, ex.: "Hyperxzy@AjustesPlus" (obrigatório)
 *   WIKI_BOT_PASSWORD    senha de robô (obrigatório)
 *   WIKI_API             API da wiki (padrão: https://pt.wikipedia.org/w/api.php)
 *   AJUSTESPLUS_BASE        prefixo das páginas de código (padrão: "Usuário:Hyperxzy/Scripts/")
 *   AJUSTESPLUS_DOC_PAGE    página da documentação (padrão: "Usuário:Hyperxzy/AjustesPlus");
 *                        o histórico vai para /Changelog, a lista de ajustes para /Ajustes e a
 *                        apresentação para /Apresentação
 *   WIKI_SUMMARY         resumo das edições (padrão: "Atualização do AjustesPlus <versão>")
 *   DRY_RUN              "true" = só mostra o que mudaria, sem editar
 *   FORCE_DOC            "true" = substitui as páginas de documentação mesmo se editadas na wiki
 *
 * A senha de robô precisa das permissões "Editar páginas existentes",
 * "Criar, editar e mover páginas" (para criar as páginas na primeira vez) e
 * "Editar o seu CSS/JSON/JavaScript de usuário".
 *
 * As páginas de documentação também podem ser editadas na wiki por pessoas.
 * Para não apagar essas edições, a página só é substituída se a última edição
 * dela foi feita por esta publicação (resumo começando por "Atualização do AjustesPlus");
 * se não, é pulada com um aviso, para que a mudança seja levada antes para o
 * repositório (docs/ ou CHANGELOG.md).
 */
'use strict';

const fs = require( 'fs' );
const path = require( 'path' );

const dir = path.resolve( __dirname, '..', process.argv[ 2 ] || 'wiki' );
const API = process.env.WIKI_API || 'https://pt.wikipedia.org/w/api.php';
const BASE = process.env.AJUSTESPLUS_BASE || 'Usuário:Hyperxzy/Scripts/';
const DOC = process.env.AJUSTESPLUS_DOC_PAGE || 'Usuário:Hyperxzy/AjustesPlus';
const OWN_SUMMARY = /^Atualização do AjustesPlus\b/;
const FORCE_DOC = /^(1|true|sim)$/i.test( process.env.FORCE_DOC || '' );
const USER = process.env.WIKI_BOT_USER;
const PASS = process.env.WIKI_BOT_PASSWORD;
const DRY = /^(1|true|sim)$/i.test( process.env.DRY_RUN || '' );
const UA = 'AjustesPlusPublisher/1.0 (https://github.com/eduardogott/AjustesPlus; User:Hyperxzy)';

// Ordem de publicação: o carregador por último, para que ele só peça arquivos já atualizados;
// depois, as páginas de documentação (protegidas contra sobrescrever edições feitas na wiki)
const ARQUIVOS = require( './arquivos.js' );
const FILES = ARQUIVOS.js.concat( ARQUIVOS.css, [ 'AjustesPlus-loader.js' ] ).map( ( f ) => ( { file: f, title: BASE + f } ) ).concat( [
	{ file: 'AjustesPlus-Changelog.wiki', title: DOC + '/Changelog', guard: true, optional: true },
	{ file: 'AjustesPlus-Ajustes.wiki', title: DOC + '/Ajustes', guard: true, optional: true },
	{ file: 'AjustesPlus-Apresentacao.wiki', title: DOC + '/Apresentação', guard: true, optional: true },
	{ file: 'AjustesPlus-Documentacao.wiki', title: DOC, guard: true, optional: true }
] );


const cookies = {};

function cookieHeader() {
	return Object.keys( cookies ).map( ( k ) => k + '=' + cookies[ k ] ).join( '; ' );
}

function keepCookies( res ) {
	const list = typeof res.headers.getSetCookie === 'function' ?
		res.headers.getSetCookie() :
		( res.headers.get( 'set-cookie' ) || '' ).split( /,(?=\s*[^;=\s]+=)/ );

	list.forEach( ( c ) => {
		const m = /^\s*([^=;\s]+)=([^;]*)/.exec( c );

		if ( m ) {
			cookies[ m[ 1 ] ] = m[ 2 ];
		}
	} );
}

async function api( params, post ) {
	const body = new URLSearchParams( Object.assign( { format: 'json', formatversion: '2' }, params ) );
	const res = await fetch( post ? API : API + '?' + body, {
		method: post ? 'POST' : 'GET',
		headers: Object.assign( { 'User-Agent': UA, Cookie: cookieHeader() },
			post ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {} ),
		body: post ? body : undefined
	} );
	let data;

	keepCookies( res );
	if ( !res.ok ) {
		throw new Error( 'HTTP ' + res.status + ' em ' + ( params.action || '?' ) );
	}
	data = await res.json();
	if ( data.error ) {
		throw new Error( data.error.code + ': ' + data.error.info );
	}
	return data;
}

async function login() {
	const t = await api( { action: 'query', meta: 'tokens', type: 'login' } );
	const r = await api( { action: 'login', lgname: USER, lgpassword: PASS, lgtoken: t.query.tokens.logintoken }, true );

	if ( !r.login || r.login.result !== 'Success' ) {
		throw new Error( 'Falha no login: ' + JSON.stringify( r.login || r ) );
	}
	console.log( 'Conectado como ' + r.login.lgusername );
}

/** Conteúdo e resumo da última edição; null se a página não existe */
async function current( title ) {
	const r = await api( { action: 'query', prop: 'revisions', titles: title, rvprop: 'content|comment|user', rvslots: 'main' } );
	const p = r.query.pages[ 0 ];

	return p.missing ? null : {
		text: p.revisions[ 0 ].slots.main.content,
		comment: p.revisions[ 0 ].comment || '',
		user: p.revisions[ 0 ].user || ''
	};
}

async function main() {
	let version = '', token, changed = 0;

	if ( !USER || !PASS ) {
		console.log( '::notice::WIKI_BOT_USER/WIKI_BOT_PASSWORD não definidos; nada foi publicado.' );
		return;
	}
	try {
		version = fs.readFileSync( path.join( dir, 'AjustesPlus-Versao.wiki' ), 'utf8' ).trim();
	} catch ( e ) {}

	const summary = process.env.WIKI_SUMMARY || ( 'Atualização do AjustesPlus' + ( version ? ' ' + version : '' ) );

	await login();
	if ( !DRY ) {
		token = ( await api( { action: 'query', meta: 'tokens', type: 'csrf' } ) ).query.tokens.csrftoken;
	}

	for ( const page of FILES ) {
		const title = page.title;
		const file = path.join( dir, page.file );

		if ( page.optional && !fs.existsSync( file ) ) {
			continue;
		}
		const text = fs.readFileSync( file, 'utf8' );
		const cur = await current( title );
		const old = cur && cur.text;

		if ( old !== null && old !== undefined && old.replace( /\s+$/, '' ) === text.replace( /\s+$/, '' ) ) {
			console.log( '= ' + title + ' (sem alterações)' );
			continue;
		}
		if ( page.guard && cur && !FORCE_DOC && !OWN_SUMMARY.test( cur.comment ) ) {
			console.log( '::warning::' + title + ' foi editada na wiki por ' + cur.user + ' ("' + cur.comment.slice( 0, 80 ) +
				'") e não foi substituída. Leve a mudança para o repositório e rode o workflow com ' +
				'"Substituir a documentação mesmo se editada na wiki".' );
			continue;
		}
		changed++;
		if ( DRY ) {
			console.log( '~ ' + title + ' (seria ' + ( !cur ? 'criada' : 'atualizada' ) + ')' );
			continue;
		}
		const r = await api( {
			action: 'edit',
			title: title,
			text: text,
			summary: summary,
			assert: 'user',
			watchlist: 'nochange',
			token: token
		}, true );

		if ( !r.edit || r.edit.result !== 'Success' ) {
			throw new Error( title + ': ' + JSON.stringify( r.edit || r ) );
		}
		console.log( '✓ ' + title + ( r.edit.nochange !== undefined ? ' (sem alterações)' : ' → revisão ' + r.edit.newrevid ) );
	}

	console.log( changed ? changed + ' página(s) ' + ( DRY ? 'mudariam' : 'atualizada(s)' ) + '.' : 'Tudo já estava atualizado.' );
}

main().catch( ( e ) => {
	console.error( '::error::' + e.message );
	process.exit( 1 );
} );
