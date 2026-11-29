/**
 * Gera os arquivos para colar na wiki a partir do código do repositório.
 *
 * Para cada arquivo do AjustesPlus:
 * - tira os comentários (o código continua igual; a análise é feita pelo acorn,
 *   então textos dentro de strings e expressões regulares não são tocados);
 * - acrescenta o cabeçalho da wiki: @target (sempre o carregador), a descrição,
 *   a ligação para a documentação, os créditos, as ligações para todos os arquivos
 *   e o <nowiki> (no CSS, as mesmas linhas como comentários de CSS);
 * - confere se o resultado continua sendo JavaScript válido.
 * Também grava:
 * - AjustesPlus-Versao.wiki, com a versão de ajustesplus.version;
 * - AjustesPlus-Changelog.wiki, o CHANGELOG.md convertido em wikitexto (cada versão
 *   com uma âncora de mesmo nome, ex.: [[/Changelog#0.1.0]]);
 * - AjustesPlus-Documentacao.wiki, docs/documentacao.wiki com a versão da infobox
 *   atualizada e ligada ao histórico;
 * - AjustesPlus-Ajustes.wiki e AjustesPlus-Apresentacao.wiki, cópias de
 *   docs/ajustes.wiki e docs/apresentacao.wiki.
 *
 * Uso (na raiz do repositório):  npm install && npm run wiki
 *   ou: node ferramentas/gerar-wiki.js [pasta de saída]   (padrão: wiki/ na raiz)
 * Opções (variáveis de ambiente):
 *   AJUSTESPLUS_BASE       prefixo das páginas (padrão: "Usuário:Hyperxzy/Scripts/")
 *   AJUSTESPLUS_DOC_PAGE   página de documentação (padrão: "Usuário:Hyperxzy/AjustesPlus")
 */
'use strict';

const fs = require( 'fs' );
const path = require( 'path' );
let acorn;

try {
	acorn = require( 'acorn' );
} catch ( e ) {
	console.error( 'Falta o acorn. Rode antes, na raiz do repositório: npm install' );
	process.exit( 1 );
}

const root = path.resolve( __dirname, '..' );
const dir = path.join( root, 'src' );
const out = path.resolve( root, process.argv[ 2 ] || 'wiki' );
const BASE = process.env.AJUSTESPLUS_BASE || 'Usuário:Hyperxzy/Scripts/';
const DOC = process.env.AJUSTESPLUS_DOC_PAGE || 'Usuário:Hyperxzy/AjustesPlus';
const REPO = 'https://github.com/eduardogott/AjustesPlus';
const ARQUIVOS = require( './arquivos.js' );

// Ordem do carregador; a descrição vai na segunda linha do cabeçalho
const FILES = {};

[ 'AjustesPlus-loader.js' ].concat( ARQUIVOS.js, ARQUIVOS.css ).forEach( ( f ) => {
	FILES[ f ] = ARQUIVOS.descricoes[ f ];
} );

const PARSE = { ecmaVersion: 2020, allowHashBang: true };

function tidy( text ) {
	return text.split( '\n' ).map( ( l ) => l.replace( /[ \t]+$/, '' ) ).join( '\n' )
		.replace( /\n{3,}/g, '\n\n' ).trim();
}

/** Tira os comentários; linhas que só tinham comentário somem por inteiro */
function stripJs( code, name ) {
	const ranges = [];
	let res = code;

	acorn.parse( code, Object.assign( {}, PARSE, {
		onComment: ( block, text, start, end ) => ranges.push( [ start, end ] )
	} ) );

	ranges.sort( ( a, b ) => b[ 0 ] - a[ 0 ] ).forEach( ( [ s, e ] ) => {
		const lineStart = res.lastIndexOf( '\n', s - 1 ) + 1;
		let lineEnd = res.indexOf( '\n', e );

		if ( lineEnd === -1 ) {
			lineEnd = res.length;
		}
		if ( !res.slice( lineStart, s ).trim() && !res.slice( e, lineEnd ).trim() ) {
			res = res.slice( 0, lineStart ) + res.slice( Math.min( lineEnd + 1, res.length ) );
		} else {
			res = res.slice( 0, s ).replace( /[ \t]+$/, '' ) + res.slice( e );
		}
	} );

	try {
		acorn.parse( res, PARSE );
	} catch ( e ) {
		throw new Error( name + ': o código ficou inválido depois de tirar os comentários (' + e.message + ')' );
	}
	return tidy( res );
}

function stripCss( code ) {
	return tidy( code.replace( /\/\*[\s\S]*?\*\//g, '' ) );
}

// Documentação e ligações entre os arquivos, no formato de comentário de cada linguagem
const linkLines = [ 'Documentação: [[' + DOC + ']]', 'Código-fonte: ' + REPO,
	'Inspirado no [[Usuário:Dbastro/Ajustes.js|Ajustes.js]] de [[Usuário:Dbastro|Dbastro]] e [[Usuário:Luizdl|Luizdl]]' ].concat( Object.keys( FILES ).map( ( f ) => '[[' + BASE + f + ']]' ) );
const links = linkLines.map( ( l ) => '// ' + l + '\n' ).join( '' );
const cssLinks = linkLines.map( ( l ) => '/* ' + l + ' */\n' ).join( '' );
const target = BASE + 'AjustesPlus-loader.js';

fs.mkdirSync( out, { recursive: true } );

Object.keys( FILES ).forEach( ( f ) => {
	const src = path.join( dir, f );
	let code, text;

	if ( !fs.existsSync( src ) ) {
		throw new Error( 'Arquivo ausente: ' + f );
	}
	code = fs.readFileSync( src, 'utf8' );

	if ( f.endsWith( '.css' ) ) {
		text = '/* @target ' + target + ' */\n/* ' + FILES[ f ] + ' */\n' + cssLinks + '/* <nowiki> */\n' +
			stripCss( code ) + '\n/* </nowiki> */\n';
	} else {
		text = '// @target ' + target + '\n// ' + FILES[ f ] + '\n' + links +
			'//<nowiki>\n' + stripJs( code, f ) + '\n//</nowiki>\n';
		acorn.parse( text, PARSE );
	}

	fs.writeFileSync( path.join( out, f ), text );
	console.log( f.padEnd( 24 ) + String( code.length ).padStart( 7 ) + ' → ' + text.length );
} );

// Versão
const version = ( function () {
	const m = /AP\.version\s*=\s*'([^']+)'/.exec( fs.readFileSync( path.join( dir, 'AjustesPlus-core.js' ), 'utf8' ) );

	if ( !m ) {
		throw new Error( 'AP.version não encontrada em AjustesPlus-core.js' );
	}
	fs.writeFileSync( path.join( out, 'AjustesPlus-Versao.wiki' ), m[ 1 ] );
	console.log( 'Versão ' + m[ 1 ] + ' → ' + path.relative( root, out ) + '/' );
	return m[ 1 ];
}() );

/**
 * Markdown do CHANGELOG → wikitexto. Cobre o que o arquivo usa: títulos "## ",
 * listas "- " (e aninhadas), **negrito**, `código` e [texto](endereço).
 * Fora do código, {{ e [[ ficam em <nowiki> para não virarem predefinição ou ligação.
 */
function inlineWiki( line ) {
	const parts = line.split( /(`[^`]*`)/ );

	return parts.map( ( part, i ) => {
		if ( i % 2 ) {
			return '<code><nowiki>' + part.slice( 1, -1 ) + '</nowiki></code>';
		}
		return part
			.replace( /\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '[$2 $1]' )
			.replace( /\[([^\]]+)\]\(([^)\s]+)\)/g, '$1' ) // ligações para arquivos do repositório: só o texto
			.replace( /\{\{|\}\}|\[\[|\]\]/g, ( m ) => '<nowiki>' + m + '</nowiki>' )
			.replace( /\*\*([^*]+)\*\*/g, "'''$1'''" );
	} ).join( '' );
}

function changelogWiki( md ) {
	const res = [
		'Histórico de versões do [[' + DOC + '|AjustesPlus]]. Cada versão tem uma âncora com o próprio número, por exemplo <code><nowiki>[[/Changelog#' + version + ']]</nowiki></code>.',
		'',
		'<small>Página gerada automaticamente a partir do [' + REPO + '/blob/main/CHANGELOG.md CHANGELOG.md] do repositório; edições feitas aqui são substituídas na próxima atualização.</small>',
		''
	];
	let skip = true;

	md.split( '\n' ).forEach( ( line ) => {
		const h = /^##\s+(.+?)\s*$/.exec( line );
		let m;

		if ( h ) {
			m = /^(\d+(?:\.\d+)+)\b/.exec( h[ 1 ] );
			// Só seções de versão; as demais (ex.: "Repositório") são de interesse do desenvolvimento
			skip = !m;
			if ( !skip ) {
				res.push( '== <span id="' + m[ 1 ] + '"></span>' + inlineWiki( h[ 1 ] ) + ' ==' );
			}
			return;
		}
		if ( skip ) {
			return;
		}
		m = /^(\s*)[-*]\s+(.*)$/.exec( line );
		if ( m ) {
			res.push( '*'.repeat( 1 + Math.floor( m[ 1 ].length / 2 ) ) + ' ' + inlineWiki( m[ 2 ] ) );
		} else if ( line.trim() ) {
			res.push( inlineWiki( line.trim() ) );
		} else if ( res[ res.length - 1 ] !== '' ) {
			res.push( '' );
		}
	} );
	return res.join( '\n' ).trim() + '\n';
}

// Histórico de versões, documentação, lista de ajustes e apresentação
( function () {
	const changelog = path.join( root, 'CHANGELOG.md' ),
		doc = path.join( root, 'docs', 'documentacao.wiki' );
	let text;

	if ( fs.existsSync( changelog ) ) {
		fs.writeFileSync( path.join( out, 'AjustesPlus-Changelog.wiki' ), changelogWiki( fs.readFileSync( changelog, 'utf8' ) ) );
		console.log( 'CHANGELOG.md → AjustesPlus-Changelog.wiki' );
	}
	if ( fs.existsSync( doc ) ) {
		text = fs.readFileSync( doc, 'utf8' );
		if ( !/^\|\s*versão\s*=.*$/m.test( text ) ) {
			throw new Error( 'docs/documentacao.wiki: a infobox não tem o campo "versão"' );
		}
		text = text.replace( /^(\|\s*versão\s*=\s*).*$/m, '$1[[/Changelog#' + version + '|' + version + ']]' );
		fs.writeFileSync( path.join( out, 'AjustesPlus-Documentacao.wiki' ), text );
		console.log( 'docs/documentacao.wiki → AjustesPlus-Documentacao.wiki' );
	}
	[ [ 'ajustes.wiki', 'AjustesPlus-Ajustes.wiki' ], [ 'apresentacao.wiki', 'AjustesPlus-Apresentacao.wiki' ] ].forEach( ( [ de, para ] ) => {
		const f = path.join( root, 'docs', de );

		if ( fs.existsSync( f ) ) {
			fs.writeFileSync( path.join( out, para ), fs.readFileSync( f, 'utf8' ).replace( /\{\{VERSÃO-AJUSTESPLUS\}\}/g, version ) );
			console.log( 'docs/' + de + ' → ' + para );
		}
	} );
}() );
