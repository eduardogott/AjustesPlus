// @target Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js
// AjustesPlus — veículos de imprensa e instituições conhecidos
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

var AP = window.ajustesplus;

AP.veiculos = [
	{ nome: 'Folha de S.Paulo', dominios: [ 'folha.uol.com.br', 'folha.com.br', 'folha.com', 'folhaonline.com.br' ] },
	{ nome: 'piauí', artigo: 'Piauí (revista)', dominios: [ 'piaui.folha.uol.com.br', 'revistapiaui.estadao.com.br' ] },
	{ nome: 'O Estado de S. Paulo', dominios: [ 'estadao.com.br' ] },
	{ nome: 'O Globo', dominios: [ 'oglobo.globo.com' ] },
	{ nome: 'G1', dominios: [ 'g1.globo.com' ] },
	{ nome: 'ge', artigo: 'Ge (portal)', dominios: [ 'ge.globo.com', 'globoesporte.globo.com' ] },
	{ nome: 'Valor Econômico', dominios: [ 'valor.globo.com', 'valor.com.br', 'valoreconomico.com.br' ] },
	{ nome: 'Época', artigo: 'Época (revista)', dominios: [ 'epoca.globo.com', 'epoca.oglobo.globo.com', 'revistaepoca.globo.com' ] },
	{ nome: 'Galileu', artigo: 'Galileu (revista)', dominios: [ 'revistagalileu.globo.com' ] },
	{ nome: 'Universo Online', dominios: [ 'uol.com.br' ] },
	{ nome: 'Veja', artigo: 'Veja (revista)', dominios: [ 'veja.abril.com.br', 'veja.com', 'veja.com.br' ] },
	{ nome: 'Exame', artigo: 'Exame (revista)', dominios: [ 'exame.com', 'exame.abril.com.br' ] },
	{ nome: 'Superinteressante', dominios: [ 'super.abril.com.br' ] },
	{ nome: 'IstoÉ', dominios: [ 'istoe.com.br' ] },
	{ nome: 'CartaCapital', dominios: [ 'cartacapital.com.br' ] },
	{ nome: 'Correio Braziliense', dominios: [ 'correiobraziliense.com.br' ] },
	{ nome: 'Zero Hora', dominios: [ 'gauchazh.clicrbs.com.br', 'zh.clicrbs.com.br', 'zerohora.clicrbs.com.br' ] },
	{ nome: 'Gazeta do Povo', dominios: [ 'gazetadopovo.com.br' ] },
	{ nome: 'Estado de Minas', dominios: [ 'em.com.br' ] },
	{ nome: 'Jornal do Brasil', dominios: [ 'jb.com.br' ] },
	{ nome: 'Agência Brasil', dominios: [ 'agenciabrasil.ebc.com.br' ] },
	{ nome: 'CNN Brasil', dominios: [ 'cnnbrasil.com.br' ] },
	{ nome: 'BBC News Brasil', dominios: [ 'bbc.com/portuguese', 'bbc.co.uk/portuguese' ] },
	{ nome: 'R7', dominios: [ 'r7.com' ] },
	{ nome: 'Terra', artigo: 'Terra Networks', dominios: [ 'terra.com.br' ] },
	{ nome: 'Metrópoles', dominios: [ 'metropoles.com' ] },
	{ nome: 'Poder360', dominios: [ 'poder360.com.br' ] },
	{ nome: 'Nexo Jornal', dominios: [ 'nexojornal.com.br' ] },
	{ nome: 'TecMundo', dominios: [ 'tecmundo.com.br' ] },
	{ nome: 'InfoMoney', dominios: [ 'infomoney.com.br' ] },
	{ nome: 'Instituto Brasileiro de Geografia e Estatística', dominios: [ 'ibge.gov.br' ] },
	{ nome: 'Senado Federal', artigo: 'Senado Federal do Brasil', dominios: [ 'senado.leg.br', 'senado.gov.br' ] },
	{ nome: 'Câmara dos Deputados', artigo: 'Câmara dos Deputados do Brasil', dominios: [ 'camara.leg.br', 'camara.gov.br' ] },
	{ nome: 'Tribunal Superior Eleitoral', dominios: [ 'tse.jus.br' ] },
	{ nome: 'Supremo Tribunal Federal', dominios: [ 'stf.jus.br' ] },
	{ nome: 'Público', artigo: 'Público (jornal)', dominios: [ 'publico.pt' ] },
	{ nome: 'Expresso', artigo: 'Expresso (jornal)', dominios: [ 'expresso.pt', 'expresso.sapo.pt' ] },
	{ nome: 'Diário de Notícias', dominios: [ 'dn.pt' ] },
	{ nome: 'Jornal de Notícias', dominios: [ 'jn.pt' ] },
	{ nome: 'Correio da Manhã', artigo: 'Correio da Manhã (Portugal)', dominios: [ 'cmjornal.pt', 'cmjornal.xl.pt' ] },
	{ nome: 'Observador', artigo: 'Observador (jornal)', dominios: [ 'observador.pt' ] },
	{ nome: 'SIC Notícias', dominios: [ 'sicnoticias.pt' ] },
	{ nome: 'RTP', artigo: 'Rádio e Televisão de Portugal', dominios: [ 'rtp.pt' ] },
	{ nome: 'TSF', artigo: 'TSF Rádio Notícias', dominios: [ 'tsf.pt' ] },
	{ nome: 'Agência Lusa', dominios: [ 'lusa.pt' ] },
	{ nome: 'Visão', artigo: 'Visão (revista)', dominios: [ 'visao.sapo.pt', 'visao.pt' ] },
	{ nome: 'Sábado', artigo: 'Sábado (revista)', dominios: [ 'sabado.pt' ] },
	{ nome: 'Jornal de Negócios', dominios: [ 'jornaldenegocios.pt' ] },
	{ nome: 'Record', artigo: 'Record (jornal)', dominios: [ 'record.pt', 'record.xl.pt' ] },
	{ nome: 'A Bola', dominios: [ 'abola.pt' ] },
	{ nome: 'O Jogo', dominios: [ 'ojogo.pt' ] },
	{ nome: 'Instituto Nacional de Estatística', artigo: 'Instituto Nacional de Estatística (Portugal)', dominios: [ 'ine.pt' ] },
	{ nome: 'Diário da República', dominios: [ 'dre.pt', 'diariodarepublica.pt' ] },
	{ nome: 'Jornal de Angola', dominios: [ 'jornaldeangola.ao', 'jornaldeangola.sapo.ao' ] },
	{ nome: 'ANGOP', artigo: 'Agência Angola Press', dominios: [ 'angop.ao', 'portalangop.co.ao' ] },
	{ nome: 'BBC', dominios: [ 'bbc.co.uk', 'bbc.com' ] },
	{ nome: 'The New York Times', dominios: [ 'nytimes.com' ] },
	{ nome: 'The Guardian', dominios: [ 'theguardian.com', 'guardian.co.uk' ] },
	{ nome: 'The Washington Post', dominios: [ 'washingtonpost.com' ] },
	{ nome: 'Reuters', dominios: [ 'reuters.com' ] },
	{ nome: 'Associated Press', dominios: [ 'apnews.com' ] },
	{ nome: 'Agence France-Presse', dominios: [ 'afp.com' ] },
	{ nome: 'CNN', dominios: [ 'cnn.com' ] },
	{ nome: 'El País', dominios: [ 'elpais.com' ] },
	{ nome: 'Le Monde', dominios: [ 'lemonde.fr' ] },
	{ nome: 'Deutsche Welle', dominios: [ 'dw.com' ] },
	{ nome: 'Al Jazeera', dominios: [ 'aljazeera.com', 'aljazeera.net' ] },
	{ nome: 'The Independent', dominios: [ 'independent.co.uk' ] },
	{ nome: 'The Daily Telegraph', dominios: [ 'telegraph.co.uk' ] },
	{ nome: 'Financial Times', dominios: [ 'ft.com' ] },
	{ nome: 'The Economist', dominios: [ 'economist.com' ] },
	{ nome: 'Time', artigo: 'Time (revista)', dominios: [ 'time.com' ] },
	{ nome: 'Forbes', dominios: [ 'forbes.com', 'forbes.com.br' ] },
	{ nome: 'Billboard', dominios: [ 'billboard.com' ] },
	{ nome: 'Variety', dominios: [ 'variety.com' ] },
	{ nome: 'The Hollywood Reporter', dominios: [ 'hollywoodreporter.com' ] },
	{ nome: 'Rolling Stone', dominios: [ 'rollingstone.com' ] },
	{ nome: 'NME', dominios: [ 'nme.com' ] },
	{ nome: 'ESPN', dominios: [ 'espn.com', 'espn.com.br', 'espn.co.uk' ] },
	{ nome: 'UEFA', artigo: 'União das Associações Europeias de Futebol', dominios: [ 'uefa.com' ] },
	{ nome: 'FIFA', artigo: 'Federação Internacional de Futebol', dominios: [ 'fifa.com' ] },
	{ nome: 'Nature', artigo: 'Nature (revista)', dominios: [ 'nature.com' ] },
	{ nome: 'Science', artigo: 'Science (revista)', dominios: [ 'science.org', 'sciencemag.org' ] },
	{ nome: 'National Geographic', artigo: 'National Geographic (revista)', dominios: [ 'nationalgeographic.com', 'nationalgeographicbrasil.com' ] },
	{ nome: 'Encyclopædia Britannica', dominios: [ 'britannica.com' ] },
	{ nome: 'AllMusic', dominios: [ 'allmusic.com' ] },
	{ nome: 'Box Office Mojo', dominios: [ 'boxofficemojo.com' ] },
	{ nome: 'Rotten Tomatoes', dominios: [ 'rottentomatoes.com' ] },
	{ nome: 'Metacritic', dominios: [ 'metacritic.com' ] },
	{ nome: 'NASA', dominios: [ 'nasa.gov' ] },
	{ nome: 'Organização das Nações Unidas', dominios: [ 'un.org', 'news.un.org' ] },
	{ nome: 'Organização Mundial da Saúde', dominios: [ 'who.int' ] }
];

AP.acrescentarVeiculos = function ( lista ) {
	( lista || [] ).forEach( function ( v ) {
		if ( v && v.nome && Array.isArray( v.dominios ) ) {
			AP.veiculos.unshift( v );
		}
	} );
};
AP.acrescentarVeiculos( ( window.ajustesplusConfig || {} ).veiculos );

AP.veiculoDe = function ( urlOuDominio ) {
	var s = String( urlOuDominio ).trim().replace( /^\[\[|\]\]$/g, '' ),
		url = /^https?:\/\//i.test( s ) ? s : 'http://' + s,
		servidor = AP.wt.servidor( url ),
		caminho = ( AP.wt.partesUrl( url ).base.replace( /^https?:\/\/[^/]+/i, '' ) || '/' ).toLowerCase(),
		melhor = null,
		tamanho = 0;

	AP.veiculos.forEach( function ( v ) {
		v.dominios.forEach( function ( d ) {
			var i = d.indexOf( '/' ),
				dom = i === -1 ? d : d.slice( 0, i ),
				cam = i === -1 ? '' : d.slice( i );

			if ( AP.wt.servidorEh( servidor, dom ) && ( !cam || caminho.indexOf( cam ) === 0 ) && d.length > tamanho ) {
				melhor = v;
				tamanho = d.length;
			}
		} );
	} );
	return melhor;
};

}() );
//</nowiki>
