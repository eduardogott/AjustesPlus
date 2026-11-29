/**
 * AjustesPlus — sinalizações sobre as fontes (nada é alterado)
 *
 * - fnf: domínios da lista de fontes não confiáveis (WP:FNF), lida ao vivo de
 *   Wikipédia:Fontes não confiáveis/Lista
 * - wikipedia-fonte: a Wikipédia (ou um espelho dela) usada como fonte
 * - tipos-fonte: conteúdo gerado por usuários, autopublicado, comunicados de imprensa,
 *   redes sociais, lojas
 * - rastro-ia: marcas de texto gerado por ferramentas de IA (utm_source=chatgpt.com,
 *   oaicite, turn0search…), DOI inexistente (e, com o verificador, DOI de outro
 *   trabalho) e ISBN com dígito verificador errado
 * - datas-incoerentes: acessodata no futuro, acesso antes da publicação etc.
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt,
	P = wt.P;

/**
 * URLs das referências e das ligações externas, com a URL original das capturas
 * de arquivo: [ { url, original, trecho } ] (uma entrada por URL)
 */
function urlsDasFontes( texto ) {
	var vistas = {},
		res = [];

	wt.urls( texto ).forEach( function ( u ) {
		var original = wt.ehArquivo( u.url ) ? wt.urlDentroDoArquivo( u.url ) : u.url;

		if ( original && !vistas[ original ] ) {
			vistas[ original ] = true;
			res.push( { url: u.url, original: original, servidor: wt.servidor( original ), inicio: u.inicio } );
		}
	} );
	return res;
}
AP.urlsDasFontes = urlsDasFontes;

/** Agrupa por chave e sinaliza uma vez por grupo, com o número de ocorrências */
function sinalizarAgrupado( ctx, id, itens, chave, mensagem ) {
	var grupos = {},
		ordem = [];

	itens.forEach( function ( i ) {
		var k = chave( i );

		if ( !grupos[ k ] ) {
			grupos[ k ] = [];
			ordem.push( k );
		}
		grupos[ k ].push( i );
	} );
	ordem.forEach( function ( k ) {
		var g = grupos[ k ];

		ctx.sinalizar( id, mensagem( g[ 0 ], g.length ), g[ 0 ].url, { url: g[ 0 ].url, ocorrencias: g.length } );
	} );
}

/* ---------- WP:FNF ---------- */

/**
 * Lê a tabela de Wikipédia:Fontes não confiáveis/Lista:
 * [ { nome, area, discussao, dominios: [ … ], listaNegra: [ … ] } ]
 */
AP.lerListaFnf = function ( wikitexto ) {
	var linhas = String( wikitexto ).split( /\n\|-\s*\n/ ),
		res = [];

	linhas.forEach( function ( bloco ) {
		var celulas = bloco.split( '\n' ).filter( function ( l ) {
				return /^\|(?![-}+])/.test( l );
			} ).map( function ( l ) {
				return l.replace( /^\|\s*/, '' );
			} ),
			m, m2, dominios = [], negra = [], re;

		if ( celulas.length < 4 ) {
			return;
		}
		m = /\[\[([^\]|]+)\|([^\]]+)\]\]/.exec( celulas[ 0 ] ) || /\[\[([^\]|]+)\]\]/.exec( celulas[ 0 ] );
		re = /('''\s*)?<nowiki>\s*([^<\s]+)\s*<\/nowiki>/g;
		while ( ( m2 = re.exec( celulas[ 3 ] ) ) ) {
			dominios.push( m2[ 2 ].toLowerCase().replace( /^www\./, '' ) );
			if ( m2[ 1 ] ) {
				negra.push( m2[ 2 ].toLowerCase() );
			}
		}
		if ( !dominios.length ) {
			return;
		}
		res.push( {
			nome: m ? ( m[ 2 ] || m[ 1 ] ).trim() : celulas[ 0 ].replace( /<[^>]+>/g, '' ).trim(),
			discussao: m ? m[ 1 ].trim() : '',
			area: celulas[ 1 ].trim(),
			dominios: dominios,
			listaNegra: negra
		} );
	} );
	return res;
};

/** Lista de WP:FNF, guardada por um dia no navegador */
AP.obterListaFnf = function () {
	var chave = 'ajustesplus-fnf',
		guardada;

	if ( AP.cache.fnf ) {
		return Promise.resolve( AP.cache.fnf );
	}
	try {
		guardada = window.mw && mw.storage && JSON.parse( mw.storage.get( chave ) || 'null' );
	} catch ( e ) {
		guardada = null;
	}
	if ( guardada && guardada.ate > Date.now() && Array.isArray( guardada.lista ) ) {
		AP.cache.fnf = guardada.lista;
		return Promise.resolve( guardada.lista );
	}
	return AP.rede.texto( AP.config.paginaFnf ).then( function ( t ) {
		var lista = AP.lerListaFnf( t );

		AP.cache.fnf = lista;
		try {
			if ( window.mw && mw.storage && lista.length ) {
				mw.storage.set( chave, JSON.stringify( { ate: Date.now() + 86400000, lista: lista } ) );
			}
		} catch ( e ) {}
		return lista;
	} );
};

AP.registrar( {
	id: 'fnf',
	grupo: 'fontes',
	tipo: 'sinal',
	rede: true,
	ordem: 80,
	executar: function ( ctx ) {
		var urls = urlsDasFontes( ctx.texto );

		if ( !urls.length ) {
			return;
		}
		return AP.obterListaFnf().then( function ( lista ) {
			var achados = [];

			urls.forEach( function ( u ) {
				lista.some( function ( f ) {
					var dom = f.dominios.filter( function ( d ) {
						return wt.servidorEh( u.servidor, d.split( '/' )[ 0 ] ) && ( d.indexOf( '/' ) === -1 || u.original.toLowerCase().indexOf( d.slice( d.indexOf( '/' ) ) ) !== -1 );
					} )[ 0 ];

					if ( dom ) {
						achados.push( AP.estender( {}, u, { fonte: f } ) );
						return true;
					}
					return false;
				} );
			} );
			sinalizarAgrupado( ctx, 'fnf', achados, function ( a ) {
				return a.fonte.nome;
			}, function ( a, n ) {
				return AP.msg( 'sinal-fnf', a.fonte.nome, a.fonte.area, n, a.fonte.discussao || AP.config.paginaFnf );
			} );
		}, function () {
			ctx.aviso( 'fnf', AP.msg( 'aviso-fnf-indisponivel' ) );
		} );
	}
} );

/* ---------- Wikipédia como fonte ---------- */

var ESPELHOS = [ 'wikipedia.org', 'wikiwand.com', 'dbpedia.org', 'wiki2.org', 'wikizero.com', 'wikimili.com', 'infogalactic.com',
	'everybodywiki.com', 'justapedia.org', 'wikibrief.org', 'wikimonde.com', 'wikiital.com', 'wiki.edu.vn', 'thereaderwiki.com',
	'en-academic.com', 'pt-academic.com', 'academic-accelerator.com', 'alchetron.com', 'wikiwix.com/index.php', 'wikitia.com',
	'm.wikipedia.org', 'wikipedia.com', 'wikiqube.net', 'jsonpedia', 'encyclopedia.thefreedictionary.com', 'wiki.alquds.edu',
	'wikiredia.com', 'wikimedia.org' ];
// Editoras de livros que são compilações de artigos da Wikipédia
var EDITORAS_ESPELHO = /\b(?:books llc|alphascript|betascript|fastbook|vdm publishing|general books|hephaestus books|webster'?s digital services|icon group international|crypt publishing|duc|lambert academic publishing|morebooks)\b/i;

AP.registrar( {
	id: 'wikipedia-fonte',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 81,
	executar: function ( ctx ) {
		var refs = wt.refs( ctx.texto ).filter( function ( r ) {
				return r.conteudo;
			} ),
			achados = [];

		refs.forEach( function ( r ) {
			urlsDasFontes( r.conteudo ).forEach( function ( u ) {
				var espelho = ESPELHOS.filter( function ( d ) {
					var dom = d.split( '/' )[ 0 ];

					return wt.servidorEh( u.servidor, dom ) && ( d.indexOf( '/' ) === -1 || u.original.indexOf( d.slice( d.indexOf( '/' ) ) ) !== -1 );
				} )[ 0 ];

				// Commons e Wikidata têm sinalização própria em "tipos de fonte"; aqui só a enciclopédia e os espelhos
				if ( espelho && !/^(?:commons|upload|meta|species|www)\.wikimedia\.org$/.test( u.servidor ) ) {
					achados.push( AP.estender( {}, u, { espelho: u.servidor } ) );
				}
			} );
			wt.listarPredefinicoes( r.conteudo ).forEach( function ( item ) {
				var p = item.pred,
					obra = wt.semMarcadores( p.preenchido( P.obra ) + ' ' + p.preenchido( P.publicado ) );

				if ( !wt.ehCitacao( p.nome() ) ) {
					return;
				}
				if ( /\bwikip[eé]dia\b/i.test( obra ) ) {
					achados.push( { url: r.bruto, espelho: 'Wikipédia', original: r.bruto } );
				} else if ( EDITORAS_ESPELHO.test( obra ) ) {
					ctx.sinalizar( 'wikipedia-fonte', AP.msg( 'sinal-livro-espelho', obra.trim() ), r.bruto );
				}
			} );
		} );
		sinalizarAgrupado( ctx, 'wikipedia-fonte', achados, function ( a ) {
			return a.espelho;
		}, function ( a, n ) {
			return AP.msg( 'sinal-wikipedia-fonte', a.espelho, n );
		} );
	}
} );

/* ---------- outros tipos de fonte ---------- */

AP.TIPOS_FONTE = [
	{ tipo: 'gerado', dominios: [ 'fandom.com', 'wikia.com', 'wikia.org', 'wikidot.com', 'quora.com', 'reddit.com', 'answers.yahoo.com',
		'br.answers.yahoo.com', 'brainly.com.br', 'brainly.com', 'imdb.com', 'discogs.com', 'genius.com', 'letras.mus.br', 'vagalume.com.br',
		'azlyrics.com', 'lyrics.com', 'musixmatch.com', 'findagrave.com', 'geni.com', 'familysearch.org', 'ancestry.com', 'goodreads.com',
		'rateyourmusic.com', 'setlist.fm', 'tvtropes.org', 'wikidata.org', 'wikitree.com', 'everipedia.org', 'scribd.com', 'slideshare.net',
		'academia.edu', 'researchgate.net', 'stackexchange.com', 'stackoverflow.com', 'webcache.googleusercontent.com' ] },
	{ tipo: 'autopublicado', dominios: [ 'blogspot.com', 'blogspot.com.br', 'blogspot.pt', 'blogger.com', 'wordpress.com', 'medium.com',
		'substack.com', 'tumblr.com', 'wixsite.com', 'weebly.com', 'webnode.com', 'webnode.com.br', 'webnode.pt', 'jimdo.com',
		'jimdofree.com', 'sites.google.com', 'blogs.sapo.pt', 'recantodasletras.com.br', 'overblog.com', 'livejournal.com', 'linktr.ee',
		'carrd.co', 'github.io', 'neocities.org', 'angelfire.com', 'tripod.com', 'geocities.com', 'geocities.ws', 'free.fr' ] },
	{ tipo: 'imprensa', dominios: [ 'prnewswire.com', 'prnewswire.com.br', 'businesswire.com', 'globenewswire.com', 'einpresswire.com',
		'accesswire.com', 'prweb.com', 'newswire.com', 'openpr.com', 'dino.com.br', 'prlog.org', 'marketwatch.com/press-release',
		'issuewire.com', 'newsfilecorp.com' ] },
	{ tipo: 'social', dominios: [ 'facebook.com', 'fb.com', 'fb.watch', 'instagram.com', 'twitter.com', 'x.com', 'tiktok.com', 'threads.net',
		'linkedin.com', 'kwai.com', 'pinterest.com', 'snapchat.com', 'vk.com', 'bsky.app', 'mastodon.social', 't.me', 'whatsapp.com' ] },
	{ tipo: 'loja', dominios: [ 'amazon.com', 'amazon.com.br', 'amazon.co.uk', 'amazon.de', 'amazon.es', 'amazon.fr', 'amazon.it',
		'mercadolivre.com.br', 'mercadolibre.com', 'americanas.com.br', 'submarino.com.br', 'magazineluiza.com.br', 'ebay.com', 'aliexpress.com',
		'shopee.com.br', 'estantevirtual.com.br', 'saraiva.com.br', 'fnac.pt', 'wook.pt', 'bertrand.pt', 'olx.com.br', 'olx.pt', 'etsy.com' ] }
];

AP.registrar( {
	id: 'tipos-fonte',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 82,
	executar: function ( ctx ) {
		var achados = [];

		wt.refs( ctx.texto ).forEach( function ( r ) {
			if ( !r.conteudo ) {
				return;
			}
			urlsDasFontes( r.conteudo ).forEach( function ( u ) {
				AP.TIPOS_FONTE.some( function ( t ) {
					var d = t.dominios.filter( function ( dom ) {
						var base = dom.split( '/' )[ 0 ];

						return wt.servidorEh( u.servidor, base ) && ( dom.indexOf( '/' ) === -1 || u.original.indexOf( dom.slice( dom.indexOf( '/' ) ) ) !== -1 );
					} )[ 0 ];

					if ( d ) {
						achados.push( AP.estender( {}, u, { tipo: t.tipo, dominio: d.split( '/' )[ 0 ] } ) );
						return true;
					}
					return false;
				} );
			} );
		} );
		sinalizarAgrupado( ctx, 'tipos-fonte', achados, function ( a ) {
			return a.tipo + '|' + a.dominio;
		}, function ( a, n ) {
			return AP.msg( 'sinal-tipo-' + a.tipo, a.dominio, n );
		} );
	}
} );

/* ---------- rastro de IA ---------- */

var MARCAS_IA = [
	{ re: /[?&]utm_source=(chatgpt\.com|openai|perplexity(?:\.ai)?|copilot\.microsoft\.com|gemini\.google\.com|claude\.ai|bard\.google\.com|you\.com|phind)/i, msg: 'sinal-ia-utm' },
	{ re: /:?contentReference\[oaicite:\d+\]|\boaicite\b/i, msg: 'sinal-ia-artefato' },
	{ re: /\bcite(?:turn\d+(?:search|news|view|fetch)\d+)+|\bturn\d+(?:search|news|view|fetch)\d+\b/i, msg: 'sinal-ia-artefato' },
	{ re: /【\d+(?::\d+)?†[^】]*】/, msg: 'sinal-ia-artefato' },
	{ re: /\b(?:como (?:um )?modelo de (?:linguagem|IA)|as an AI language model|como uma IA|sou uma inteligência artificial|minha (?:última )?atualização de conhecimento|até a minha data de corte|my knowledge cutoff|as of my last (?:knowledge )?update)\b/i, msg: 'sinal-ia-frase' },
	{ re: /^(?:Claro!|Certamente!|Com certeza!|Aqui está (?:um|o|a) |Espero que (?:isso|isto) (?:ajude|tenha ajudado)|Sure! Here)/im, msg: 'sinal-ia-frase' },
	{ re: /\[(?:inserir|insira|adicione|adicionar) [^\]]{3,40}\]/i, msg: 'sinal-ia-lacuna' },
	// Markdown: negrito numa linha só ("**Título**") e ligação [texto](url); "##" não, que é lista numerada no wikitexto
	{ re: /^\*\*\S[^*\n]*\S\*\*\s*$|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)/m, msg: 'sinal-ia-markdown' }
];

/** ISBN-10 ou ISBN-13 com dígito verificador certo */
AP.isbnValido = function ( isbn ) {
	var s = String( isbn ).replace( /[\s-]/g, '' ).toUpperCase(),
		soma = 0,
		i;

	if ( /^\d{9}[\dX]$/.test( s ) ) {
		for ( i = 0; i < 10; i++ ) {
			soma += ( s.charAt( i ) === 'X' ? 10 : +s.charAt( i ) ) * ( 10 - i );
		}
		return soma % 11 === 0;
	}
	if ( /^\d{13}$/.test( s ) ) {
		for ( i = 0; i < 13; i++ ) {
			soma += +s.charAt( i ) * ( i % 2 ? 3 : 1 );
		}
		return soma % 10 === 0;
	}
	return false;
};

if ( !AP.rede.doi ) {
	/**
	 * { existe: true|false, titulo }. A existência vem da API de handles do doi.org
	 * (permitida pela CSP da Wikipédia); o título, do Crossref pelo verificador,
	 * quando configurado (o api.crossref.org não é permitido pela CSP).
	 */
	AP.rede.doi = function ( doi ) {
		return AP.rede.json( 'https://doi.org/api/handles/' + encodeURIComponent( doi ) + '?type=URL' ).then( function ( h ) {
			if ( h && ( h._status === 404 || h.responseCode === 100 ) ) {
				return { existe: false };
			}
			if ( !AP.config.verificador ) {
				return { existe: true };
			}
			return AP.rede.json( AP.config.verificador.replace( /\/$/, '' ) + '/crossref?doi=' + encodeURIComponent( doi ) ).then( function ( r ) {
				var t = r && r.message && r.message.title && r.message.title[ 0 ];

				return { existe: true, titulo: t || '' };
			}, function () {
				return { existe: true };
			} );
		} );
	};
}

/** Semelhança grosseira entre dois títulos (palavras em comum), de 0 a 1 */
function semelhanca( a, b ) {
	function palavras( s ) {
		return AP.semAcentos( String( s ).toLowerCase() ).replace( /<[^>]+>|''+/g, '' ).split( /[^a-z0-9]+/ ).filter( function ( w ) {
			return w.length > 2;
		} );
	}
	var pa = palavras( a ),
		pb = palavras( b ),
		comuns = pa.filter( function ( w ) {
			return pb.indexOf( w ) !== -1;
		} ).length;

	return pa.length && pb.length ? comuns / Math.min( pa.length, pb.length ) : 1;
}

AP.registrar( {
	id: 'rastro-ia',
	grupo: 'fontes',
	tipo: 'sinal',
	original: true,
	rede: true,
	ordem: 1,
	executar: function ( ctx ) {
		var texto = ctx.texto,
			vistas = {};

		MARCAS_IA.forEach( function ( m ) {
			var re = new RegExp( m.re.source, m.re.flags.indexOf( 'g' ) === -1 ? m.re.flags + 'g' : m.re.flags ),
				r,
				n = 0,
				primeiro = null;

			while ( ( r = re.exec( texto ) ) && n < 50 ) {
				n++;
				primeiro = primeiro || r;
				if ( !r[ 0 ] ) {
					re.lastIndex++;
				}
			}
			if ( primeiro && !vistas[ m.msg + primeiro[ 0 ] ] ) {
				vistas[ m.msg + primeiro[ 0 ] ] = true;
				var ini = Math.max( 0, texto.lastIndexOf( '\n', primeiro.index ) + 1 ),
					fim = texto.indexOf( '\n', primeiro.index );

				ctx.sinalizar( 'rastro-ia', AP.msg( m.msg, primeiro[ 1 ] || primeiro[ 0 ].trim(), n ),
					texto.slice( Math.max( ini, primeiro.index - 60 ), fim === -1 ? Math.min( texto.length, primeiro.index + 120 ) : Math.min( fim, primeiro.index + 120 ) ) );
			}
		} );

		// ISBN e DOI das citações
		var dois = [];

		wt.listarPredefinicoes( texto ).forEach( function ( item ) {
			var p = item.pred,
				isbn, doi;

			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			isbn = wt.semMarcadores( p.preenchido( P.isbn ) ).trim();
			if ( isbn && /^[\d\sX-]+$/i.test( isbn ) && !AP.isbnValido( isbn ) ) {
				ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-isbn-invalido', isbn ), p.toString() );
			}
			doi = wt.semMarcadores( p.preenchido( P.doi ) ).trim();
			if ( /^10\.\d{4,9}\/\S+$/.test( doi ) ) {
				dois.push( { doi: doi, titulo: wt.semMarcadores( p.preenchido( P.titulo ) ), trecho: p.toString() } );
			}
		} );
		dois = dois.filter( function ( d, i ) {
			return dois.findIndex( function ( e ) {
				return e.doi === d.doi;
			} ) === i;
		} );
		var cabe = AP.cota( ctx, dois.length );

		dois = dois.slice( 0, Math.min( cabe, 30 ) );
		if ( !dois.length ) {
			return;
		}
		ctx.progresso( AP.msg( 'ap-progresso-doi', dois.length ) );
		return AP.emParalelo( dois, ctx.config.paralelo, function ( d ) {
			return AP.rede.doi( d.doi );
		} ).then( function ( res ) {
			dois.forEach( function ( d, i ) {
				var r = res[ i ];

				if ( !r || r.erro ) {
					return;
				}
				if ( r.existe === false ) {
					ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-doi-inexistente', d.doi ), d.trecho );
				} else if ( r.titulo && d.titulo && semelhanca( r.titulo, d.titulo ) < 0.3 ) {
					ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-doi-outro', d.doi, AP.resumirTrecho( r.titulo, 90 ) ), d.trecho );
				}
			} );
		} );
	}
} );

/* ---------- datas incoerentes ---------- */

AP.registrar( {
	id: 'datas-incoerentes',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 83,
	executar: function ( ctx ) {
		var hoje = AP.hoje(),
			amanha = { ano: hoje.ano, mes: hoje.mes, dia: hoje.dia + 1 };

		wt.listarPredefinicoes( ctx.texto ).forEach( function ( item ) {
			var p = item.pred;

			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			var tPub = p.preenchido( P.data ) || p.preenchido( P.ano ) || p.preenchido( P.datapub ),
				tAcesso = p.preenchido( P.acessodata ),
				tArq = p.preenchido( P.arquivodata ),
				pub = AP.lerData( wt.semMarcadores( tPub ) ),
				acesso = AP.lerData( wt.semMarcadores( tAcesso ) ),
				arq = AP.lerData( wt.semMarcadores( tArq ) ),
				trecho = p.toString(),
				problemas = [];

			if ( acesso && AP.compararDatas( acesso, amanha ) > 0 ) {
				problemas.push( AP.msg( 'sinal-data-acesso-futura', tAcesso ) );
			}
			if ( pub && AP.compararDatas( pub, amanha ) > 0 && !/^citar (?:evento|episódio)/i.test( p.nome() ) ) {
				problemas.push( AP.msg( 'sinal-data-publicacao-futura', tPub ) );
			}
			if ( arq && AP.compararDatas( arq, amanha ) > 0 ) {
				problemas.push( AP.msg( 'sinal-data-arquivo-futura', tArq ) );
			}
			if ( acesso && pub && AP.compararDatas( acesso, pub ) < 0 ) {
				problemas.push( AP.msg( 'sinal-acesso-antes-publicacao', tAcesso, tPub ) );
			}
			if ( arq && pub && AP.compararDatas( arq, pub ) < 0 ) {
				problemas.push( AP.msg( 'sinal-arquivo-antes-publicacao', tArq, tPub ) );
			}
			if ( acesso && acesso.ano < 1995 && p.preenchido( P.url ) ) {
				problemas.push( AP.msg( 'sinal-acesso-antigo', tAcesso ) );
			}
			problemas.forEach( function ( m ) {
				ctx.sinalizar( 'datas-incoerentes', m, trecho );
			} );
		} );
	}
} );

}() );
