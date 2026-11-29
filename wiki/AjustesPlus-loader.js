// @target Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js
// AjustesPlus — carregador
// Documentação: [[Usuário:Hyperxzy/AjustesPlus]]
// Código-fonte: https://github.com/eduardogott/AjustesPlus
// Inspirado no [[Usuário:Dbastro/Ajustes.js|Ajustes.js]] de [[Usuário:Dbastro|Dbastro]] e [[Usuário:Luizdl|Luizdl]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-mensagens.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-core.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-wikitexto.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-urls.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-veiculos.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-referencias.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-arquivo.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-ligacoes.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-predefinicoes.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-fontes.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus-interface.js]]
// [[Usuário:Hyperxzy/Scripts/AjustesPlus.css]]
//<nowiki>
( function () {
'use strict';

var BASE = 'Usuário:Hyperxzy/Scripts/',
	FILES = [
		'AjustesPlus-mensagens.js',
		'AjustesPlus-core.js',
		'AjustesPlus-wikitexto.js',
		'AjustesPlus-urls.js',
		'AjustesPlus-veiculos.js',
		'AjustesPlus-referencias.js',
		'AjustesPlus-arquivo.js',
		'AjustesPlus-ligacoes.js',
		'AjustesPlus-predefinicoes.js',
		'AjustesPlus-fontes.js',
		'AjustesPlus-interface.js'
	],
	STYLES = [ 'AjustesPlus.css' ],
	DEPS = [
		'jquery.ui',
		'jquery.textSelection',
		'mediawiki.api',
		'mediawiki.util',
		'mediawiki.user',
		'mediawiki.storage',
		'mediawiki.notification'
	],
	NAMESPACES = [ 0, 2, 102, 118 ],
	carregando = null;

if ( window.ajustesplusLoaderStarted ) {
	return;
}
window.ajustesplusLoaderStarted = true;

function log( level ) {
	console[ level ].apply( console, [ '[AjustesPlus]' ].concat( [].slice.call( arguments, 1 ) ) );
}

function url( file, type ) {
	return mw.config.get( 'wgScript' ) + '?' + $.param( { title: BASE + file, action: 'raw', ctype: type } );
}

function request( file ) {
	return $.ajax( { url: url( file, 'text/javascript' ), dataType: 'text', cache: true } ).then(
		function ( code ) {
			return { file: file, code: code };
		},
		function ( xhr ) {
			return $.Deferred().resolve( { file: file, error: xhr.status || 'erro de rede' } ).promise();
		}
	);
}

function run( item ) {
	if ( item.error ) {
		log( 'error', 'não foi possível baixar ' + item.file + ' (' + item.error + ')' );
		return false;
	}
	try {
		$.globalEval( item.code + '\n//# sourceURL=' + item.file );
		return true;
	} catch ( e ) {
		log( 'error', 'erro ao executar ' + item.file, e );
		return false;
	}
}

function carregar() {
	if ( carregando ) {
		return carregando;
	}
	STYLES.forEach( function ( file ) {
		mw.loader.load( url( file, 'text/css' ), 'text/css' );
	} );
	carregando = $.when.apply( $, [ mw.loader.using( DEPS ) ].concat( FILES.map( request ) ) ).then( function () {
		var items = [].slice.call( arguments, 1 ),
			loaded = [];

		if ( run( items[ 0 ] ) ) {
			loaded.push( items[ 0 ].file );
		}
		if ( !run( items[ 1 ] ) || !window.ajustesplus ) {
			log( 'error', 'o núcleo não carregou; nada mais foi executado.' );
			return $.Deferred().reject().promise();
		}
		loaded.push( items[ 1 ].file );
		items.slice( 2 ).forEach( function ( item ) {
			if ( run( item ) ) {
				loaded.push( item.file );
			}
		} );
		log( 'log', 'versão ' + window.ajustesplus.version + ' carregada: ' + loaded.join( ', ' ) );
		return window.ajustesplus;
	}, function ( e ) {
		log( 'error', 'não foi possível carregar as dependências', e );
	} );
	return carregando;
}

var acao = mw.config.get( 'wgAction' ),
	wikitexto = mw.config.get( 'wgPageContentModel' ) === 'wikitext';

if ( !wikitexto ) {
	return;
}
if ( acao === 'edit' || acao === 'submit' ) {
	carregar();
} else if ( acao === 'view' && mw.config.get( 'wgIsProbablyEditable' ) && NAMESPACES.indexOf( mw.config.get( 'wgNamespaceNumber' ) ) !== -1 &&
	mw.config.get( 'wgRevisionId' ) === mw.config.get( 'wgCurRevisionId' ) ) {
	$.when( mw.loader.using( [ 'mediawiki.util' ] ), $.ready ).then( function () {
		var link = mw.util.addPortletLink( 'p-cactions', mw.util.getUrl( mw.config.get( 'wgPageName' ), { action: 'edit', ajustesplus: 1 } ),
			'Ajustar', 'ca-ajustesplus', 'Ajustes de manutenção (AjustesPlus): abre a edição e mostra o que foi ajustado' );

		$( link ).on( 'click', function ( e ) {
			if ( $( 'html' ).hasClass( 've-activated' ) ) {
				e.preventDefault();
				carregar().then( function ( AP ) {
					AP.ajustar();
				} );
			}
		} );
	} );
}

}() );
//</nowiki>
