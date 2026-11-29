/**
 * Verificações rápidas, sem navegador:
 * - sintaxe de todos os arquivos de src/ e das ferramentas;
 * - a versão do package.json é a mesma de ajustesplus.version (src/AjustesPlus-core.js)
 *   e tem entrada no topo do CHANGELOG.md;
 * - toda chave usada em msg( '…' ) existe em src/AjustesPlus-mensagens.js;
 * - todo ajuste registrado tem nome, descrição e resumo (ajuste-<id>, ajuste-<id>-desc,
 *   resumo-<id>), todo grupo tem nome e todo tipo de fonte tem mensagem;
 * - a lista de arquivos é a mesma no carregador, nas ferramentas e nos testes.
 *
 * Uso (na raiz do repositório):  npm run verificar
 */
'use strict';

const fs = require( 'fs' );
const path = require( 'path' );
const vm = require( 'vm' );
const { execFileSync } = require( 'child_process' );

const root = path.resolve( __dirname, '..' );
const src = path.join( root, 'src' );
const ARQUIVOS = require( './arquivos.js' );
let erros = 0;

function erro( m ) {
	console.error( '✗ ' + m );
	erros++;
}

// 1. Sintaxe
const js = fs.readdirSync( src ).filter( ( f ) => f.endsWith( '.js' ) ).map( ( f ) => path.join( src, f ) )
	.concat( fs.readdirSync( __dirname ).filter( ( f ) => f.endsWith( '.js' ) ).map( ( f ) => path.join( __dirname, f ) ) );

js.forEach( ( f ) => {
	try {
		execFileSync( process.execPath, [ '--check', f ], { stdio: 'pipe' } );
	} catch ( e ) {
		erro( 'sintaxe: ' + path.relative( root, f ) + '\n' + String( e.stderr || e.message ) );
	}
} );

// 2. Versão
const core = fs.readFileSync( path.join( src, 'AjustesPlus-core.js' ), 'utf8' );
const versao = ( /AP\.version\s*=\s*'([^']+)'/.exec( core ) || [] )[ 1 ];
const pkg = JSON.parse( fs.readFileSync( path.join( root, 'package.json' ), 'utf8' ) );
const changelog = fs.readFileSync( path.join( root, 'CHANGELOG.md' ), 'utf8' );

if ( !versao ) {
	erro( 'AP.version não encontrada em src/AjustesPlus-core.js' );
} else {
	if ( pkg.version !== versao ) {
		erro( 'versões diferentes: package.json ' + pkg.version + ', src/AjustesPlus-core.js ' + versao );
	}
	const primeira = ( /^##\s+(\d+\.\d+\.\d+)/m.exec( changelog ) || [] )[ 1 ];

	if ( primeira !== versao ) {
		erro( 'a primeira versão do CHANGELOG.md (' + primeira + ') não é ' + versao );
	}
}

// 3. Arquivos: os de src/ são os da lista, e a lista é a mesma no carregador
const emSrc = fs.readdirSync( src ).filter( ( f ) => /\.(js|css)$/.test( f ) && f !== 'AjustesPlus-loader.js' ).sort();
const lista = ARQUIVOS.js.concat( ARQUIVOS.css ).sort();

if ( JSON.stringify( emSrc ) !== JSON.stringify( lista ) ) {
	erro( 'ferramentas/arquivos.js não bate com src/: ' + emSrc.join( ', ' ) );
}
const loader = fs.readFileSync( path.join( src, 'AjustesPlus-loader.js' ), 'utf8' );
const noLoader = ( /FILES = \[([\s\S]*?)\]/.exec( loader ) || [] )[ 1 ] || '';

if ( JSON.stringify( ( noLoader.match( /'([^']+)'/g ) || [] ).map( ( s ) => s.slice( 1, -1 ) ) ) !== JSON.stringify( ARQUIVOS.js ) ) {
	erro( 'a lista FILES do carregador não é a de ferramentas/arquivos.js (mesma ordem)' );
}

// 4. Mensagens
const caixa = { console, setTimeout, clearTimeout, Promise };

caixa.window = caixa;
vm.createContext( caixa );
ARQUIVOS.js.filter( ( f ) => f !== 'AjustesPlus-interface.js' ).forEach( ( f ) => {
	vm.runInContext( fs.readFileSync( path.join( src, f ), 'utf8' ), caixa, { filename: f } );
} );
const AP = caixa.ajustesplus;
const mensagens = AP.mensagens;
let usos = 0;

function exige( chave, onde ) {
	usos++;
	if ( !Object.prototype.hasOwnProperty.call( mensagens, chave ) ) {
		erro( 'mensagem inexistente (' + onde + '): ' + chave );
	}
}

fs.readdirSync( src ).filter( ( f ) => f.endsWith( '.js' ) && f !== 'AjustesPlus-mensagens.js' ).forEach( ( f ) => {
	const texto = fs.readFileSync( path.join( src, f ), 'utf8' );
	const re = /\bmsg\(\s*'([a-z0-9-]+)'/g;
	let m;

	while ( ( m = re.exec( texto ) ) ) {
		if ( m[ 1 ].endsWith( '-' ) ) {
			continue;
		}
		exige( m[ 1 ], 'src/' + f );
	}
} );
AP.ajustes.forEach( ( a ) => {
	[ 'ajuste-' + a.id, 'ajuste-' + a.id + '-desc', 'resumo-' + a.id ].forEach( ( k ) => exige( k, 'ajuste ' + a.id ) );
	if ( AP.GRUPOS.indexOf( a.grupo ) === -1 ) {
		erro( 'grupo desconhecido no ajuste ' + a.id + ': ' + a.grupo );
	}
} );
AP.GRUPOS.forEach( ( g ) => exige( 'grupo-' + g, 'grupos' ) );
AP.TIPOS_FONTE.forEach( ( t ) => exige( 'sinal-tipo-' + t.tipo, 'tipos de fonte' ) );

const ids = AP.ajustes.map( ( a ) => a.id );

if ( new Set( ids ).size !== ids.length ) {
	erro( 'ids de ajuste repetidos' );
}

if ( erros ) {
	console.error( '\n' + erros + ' problema(s).' );
	process.exit( 1 );
}
console.log( '✓ ' + js.length + ' arquivos, versão ' + versao + ', ' + ids.length + ' ajustes, ' +
	Object.keys( mensagens ).length + ' mensagens (' + usos + ' usos conferidos): tudo certo.' );
