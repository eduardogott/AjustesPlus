/**
 * AjustesPlus — carregar os arquivos do seu computador pelo console, sem criar páginas na wiki.
 *
 * 1. Na pasta src/ do repositório, sirva os arquivos localmente, por exemplo:
 *        python3 -m http.server 8000
 * 2. Abra a edição de uma página na wiki, abra o console (F12) e cole este trecho.
 *
 * Cada vez que você salvar um arquivo, basta colar o trecho de novo: os arquivos são
 * baixados sem cache e o botão anterior é removido.
 *
 * Se preferir não rodar servidor, use o dist/AjustesPlus-console.js (pacote único para colar).
 */
( function () {
	var base = 'http://localhost:8000/',
		files = [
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
		];

	function url( file ) {
		return base + file + '?_=' + Date.now(); // sem cache
	}

	$( '#ap-ajustar, #ap-console-css' ).remove();
	$( '<link rel="stylesheet" id="ap-console-css">' ).attr( 'href', url( 'AjustesPlus.css' ) ).appendTo( 'head' );

	mw.loader.using( [ 'jquery.ui', 'jquery.textSelection', 'mediawiki.api', 'mediawiki.util', 'mediawiki.user', 'mediawiki.storage', 'mediawiki.notification' ] ).then( function () {
		return $.when.apply( $, files.map( function ( file ) {
			return $.ajax( { url: url( file ), dataType: 'text' } );
		} ) ).then( function () {
			var texts = [].slice.call( arguments ).map( function ( a ) {
				return a[ 0 ];
			} );

			delete window.ajustesplus;
			texts.forEach( function ( code, i ) {
				$.globalEval( code + '\n//# sourceURL=' + files[ i ] );
			} );
		} );
	} ).then( function () {
		// eslint-disable-next-line no-console
		console.log( '[AjustesPlus] carregado', window.ajustesplus );
	}, function ( e ) {
		// eslint-disable-next-line no-console
		console.error( '[AjustesPlus] falha ao carregar — o servidor local está rodando em ' + base + '?', e );
	} );
}() );
