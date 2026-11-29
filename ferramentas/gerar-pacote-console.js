/**
 * Gera dist/AjustesPlus-console.js: todos os arquivos do AjustesPlus (e o CSS) num
 * único trecho para colar no console do navegador, sem criar páginas na wiki.
 * Abra a edição de uma página (editor de wikitexto), cole o arquivo inteiro no
 * console e pressione Enter: o botão "Ajustar" aparece ao lado de "Mostrar alterações".
 * Nada é gravado: os ajustes só mudam o texto da caixa de edição.
 *
 * Uso (na raiz do repositório):  npm run console
 */
'use strict';

const fs = require( 'fs' );
const path = require( 'path' );
const ARQUIVOS = require( './arquivos.js' );

const root = path.resolve( __dirname, '..' );
const dir = path.join( root, 'src' );
const css = ARQUIVOS.css.map( ( f ) => fs.readFileSync( path.join( dir, f ), 'utf8' ) ).join( '\n' );
const body = ARQUIVOS.js.map( ( f ) =>
	'/* ===== ' + f + ' ===== */\n' + fs.readFileSync( path.join( dir, f ), 'utf8' )
).join( '\n' );

const out = `/**
 * AjustesPlus — pacote para o console (gerado por gerar-pacote-console.js).
 * Abra a edição de uma página, cole este arquivo inteiro no console e pressione Enter.
 * Inspirado no Ajustes.js de Dbastro e Luizdl.
 */
mw.loader.using( ${ JSON.stringify( ARQUIVOS.dependencias ) } ).then( function () {
// Permite colar de novo sem duplicar o botão
$( '#ap-ajustar, #ap-console-css' ).remove();
delete window.ajustesplus;
$( '<style id="ap-console-css"></style>' ).text( ${ JSON.stringify( css ) } ).appendTo( 'head' );

${ body }
console.log( '[AjustesPlus] carregado', window.ajustesplus );
} );
`;

fs.mkdirSync( path.join( root, 'dist' ), { recursive: true } );
fs.writeFileSync( path.join( root, 'dist', 'AjustesPlus-console.js' ), out );
console.log( 'dist/AjustesPlus-console.js gerado (' + Math.round( out.length / 1024 ) + ' KB)' );
