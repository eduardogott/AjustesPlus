/**
 * Lista única dos arquivos do AjustesPlus, na ordem em que o carregador os executa.
 * As ferramentas e os testes usam esta lista; o carregador (src/AjustesPlus-loader.js)
 * tem a sua cópia, conferida por `npm run verificar`.
 */
'use strict';

module.exports = {
	js: [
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
	css: [ 'AjustesPlus.css' ],
	descricoes: {
		'AjustesPlus-loader.js': 'AjustesPlus — carregador',
		'AjustesPlus-mensagens.js': 'AjustesPlus — mensagens de interface',
		'AjustesPlus-core.js': 'AjustesPlus — núcleo',
		'AjustesPlus-wikitexto.js': 'AjustesPlus — leitura de wikitexto',
		'AjustesPlus-urls.js': 'AjustesPlus — URLs (rastreadores, Google Books, encurtadores, identificadores)',
		'AjustesPlus-veiculos.js': 'AjustesPlus — veículos de imprensa e instituições conhecidos',
		'AjustesPlus-referencias.js': 'AjustesPlus — referências (Citoid, obra, refs repetidas, ordem)',
		'AjustesPlus-arquivo.js': 'AjustesPlus — fontes mortas e arquivamento',
		'AjustesPlus-ligacoes.js': 'AjustesPlus — ligações, cabeçalhos, interwikis, categorias e imagens',
		'AjustesPlus-predefinicoes.js': 'AjustesPlus — predefinições e manutenção',
		'AjustesPlus-fontes.js': 'AjustesPlus — sinalizações sobre as fontes',
		'AjustesPlus-interface.js': 'AjustesPlus — interface (botão Ajustar, painel e preferências)',
		'AjustesPlus.css': 'AjustesPlus — estilo'
	},
	dependencias: [
		'jquery.ui',
		'jquery.textSelection',
		'mediawiki.api',
		'mediawiki.util',
		'mediawiki.user',
		'mediawiki.storage',
		'mediawiki.notification'
	]
};
