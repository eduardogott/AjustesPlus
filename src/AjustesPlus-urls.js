/**
 * AjustesPlus — URLs
 *
 * - rastreadores: tira utm_*, fbclid, gclid… das URLs (fora das URLs de arquivo)
 * - google-books: reduz ligações do Google Books a id + página
 * - encurtadores: expande bit.ly, t.co… pelo verificador; sem ele, sinaliza
 * - identificadores: DOI, PMID, PMC, arXiv, JSTOR, HDL e OCLC de dentro da URL
 *   viram parâmetros próprios da citação
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt;

/* ---------- rastreadores ---------- */

// Parâmetros de rastreamento que nunca mudam o conteúdo da página
var RASTREADORES = /^(?:utm_[a-z0-9_]+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|yclid|twclid|ttclid|mc_cid|mc_eid|igshid|igsh|_ga|_gl|_hsenc|_hsmi|__hstc|__hssc|__hsfp|hsctatracking|mkt_tok|ref_src|ref_url|cmpid|xtor|ocid|ns_campaign|ns_mchannel|ns_source|ns_linkname|ns_fee|wt\.mc_id|wt_mc_id|at_medium|at_campaign|at_custom\d|sr_share|mibextid|__tn__|__cft__\[\d+\]|rdid|share_id|vero_id|oly_enc_id|oly_anon_id|rb_clickid|s_cid|ito|spm_id_from|vd_source|share_source|share_medium)$/i;

// Parâmetros que só são rastreadores em certos sites
var POR_SITE = [
	{ dominio: [ 'youtube.com', 'youtu.be', 'music.youtube.com' ], params: /^(?:si|pp|feature|ab_channel)$/i, valor: function ( k, v ) {
		return k.toLowerCase() !== 'feature' || /^(?:share|shared|youtu\.be|emb_title|emb_logo|related|mfu_in_order|c4-overview)$/i.test( v );
	} },
	{ dominio: [ 'open.spotify.com', 'spotify.link' ], params: /^(?:si|context|nd)$/i },
	{ dominio: [ 'twitter.com', 'x.com', 'mobile.twitter.com' ], params: /^(?:s|t|ref_src|ref_url|lang)$/i },
	{ dominio: [ 'instagram.com' ], params: /^(?:igshid|igsh|img_index|hl)$/i },
	{ dominio: [ 'facebook.com', 'm.facebook.com', 'fb.watch' ], params: /^(?:mibextid|rdid|share_url|sfnsn|refsrc|_rdr|fref|ref|hc_ref|__xts__\[\d+\])$/i },
	{ dominio: [ 'tiktok.com' ], params: /^(?:is_from_webapp|sender_device|sender_web_id|_r|_t|is_copy_url|web_id|lang)$/i },
	{ dominio: [ 'linkedin.com' ], params: /^(?:trk|trkinfo|lipi|originalsubdomain|trackingid|refid)$/i },
	{ dominio: [ 'amazon.com', 'amazon.com.br', 'amazon.co.uk', 'amazon.de', 'amazon.es', 'amazon.fr', 'amazon.it', 'amazon.ca', 'amazon.co.jp' ],
		params: /^(?:ref|ref_|pd_rd_[a-z]+|pf_rd_[a-z]+|psc|qid|sr|keywords|dib|dib_tag|crid|sprefix|content-id|linkcode|tag|camp|creative|creativeasin|linkid)$/i }
];

/** Tira os rastreadores de uma URL; devolve a mesma string se nada mudou */
AP.limparUrl = function ( url ) {
	var p = wt.partesUrl( url ),
		servidor = wt.servidor( url ),
		regras = POR_SITE.filter( function ( r ) {
			return r.dominio.some( function ( d ) {
				return wt.servidorEh( servidor, d );
			} );
		} ),
		mudou = false;

	if ( p.consulta ) {
		p.consulta = p.consulta.filter( function ( par ) {
			var i = par.indexOf( '=' ),
				k = i === -1 ? par : par.slice( 0, i ),
				v = i === -1 ? '' : par.slice( i + 1 ),
				chave;

			try {
				chave = decodeURIComponent( k.replace( /\+/g, ' ' ) );
			} catch ( e ) {
				chave = k;
			}
			var sai = RASTREADORES.test( chave ) || regras.some( function ( r ) {
				return r.params.test( chave ) && ( !r.valor || r.valor( chave, v ) );
			} );

			mudou = mudou || sai;
			return !sai;
		} );
	}
	// Fragmento de texto do Chrome (#:~:text=…) e fragmentos de rastreamento
	if ( p.fragmento !== null ) {
		var frag = p.fragmento.replace( /:~:text=.*$/, '' ).replace( /^(?:xtor|utm_[a-z]+|Echobox)=.*$/i, '' );

		if ( frag !== p.fragmento ) {
			mudou = true;
			p.fragmento = frag || null;
		}
	}
	return mudou ? wt.montarUrl( p ) : url;
};

/**
 * Aplica fn( url ) a todas as URLs do texto (exceto as de arquivo, que
 * precisam ficar exatamente como foram capturadas) e registra as mudanças.
 */
function trocarUrls( ctx, id, fn ) {
	var trocas = [];

	wt.urls( ctx.texto ).forEach( function ( u ) {
		if ( wt.ehArquivo( u.url ) ) {
			return;
		}
		var nova = fn( u.url );

		if ( nova && nova !== u.url ) {
			trocas.push( { inicio: u.inicio, fim: u.fim, novo: nova } );
			ctx.alterar( id, u.url, nova );
		}
	} );
	ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
}
AP.trocarUrls = trocarUrls;

AP.registrar( {
	id: 'rastreadores',
	grupo: 'urls',
	ordem: 11,
	executar: function ( ctx ) {
		trocarUrls( ctx, 'rastreadores', AP.limparUrl );
	}
} );

/* ---------- Google Books ---------- */

/** Reduz uma URL do Google Books a id (+ página); null se não for do Google Books */
AP.googleBooks = function ( url ) {
	var s = wt.servidor( url ),
		p, id, pg, m, q;

	if ( /^books\.google\.[a-z.]+$/.test( s ) ) {
		p = wt.partesUrl( url );
		if ( !/\/books(?:\/about\/[^/?#]*)?(?:\.html)?$|\/books$|\/$/.test( p.base ) && !/\/books\?/.test( url ) ) {
			return null;
		}
		( p.consulta || [] ).forEach( function ( par ) {
			var kv = par.split( '=' );

			if ( kv[ 0 ] === 'id' ) {
				id = kv[ 1 ];
			} else if ( kv[ 0 ] === 'pg' ) {
				pg = kv[ 1 ];
			}
		} );
		if ( !id && ( m = /\/books\/about\/[^/?#]*\.html/.exec( p.base ) ) ) {
			return null;
		}
		if ( !id ) {
			return null;
		}
		// Busca dentro do livro (#v=onepage&q=termo): mantém o termo, que ajuda a conferir
		if ( p.fragmento && ( m = /(?:^|&)q=([^&]+)/.exec( p.fragmento ) ) ) {
			q = m[ 1 ];
		}
		return 'https://' + s + '/books?id=' + id + ( pg ? '&pg=' + pg : '' ) + ( q ? '#v=onepage&q=' + q + '&f=false' : '' );
	}
	// Novo formato: google.com/books/edition/Título/ID?gbpv=1&pg=PA12
	if ( /^google\.[a-z.]+$/.test( s ) && ( m = /\/books\/edition\/[^/?#]*\/([A-Za-z0-9_-]{8,})/.exec( url ) ) ) {
		id = m[ 1 ];
		pg = ( /[?&]pg=([^&#]+)/.exec( url ) || [] )[ 1 ];
		return 'https://books.google.com/books?id=' + id + ( pg ? '&pg=' + pg : '' );
	}
	return null;
};

AP.registrar( {
	id: 'google-books',
	grupo: 'urls',
	ordem: 12,
	executar: function ( ctx ) {
		trocarUrls( ctx, 'google-books', function ( u ) {
			return AP.googleBooks( u );
		} );
	}
} );

/* ---------- encurtadores ---------- */

AP.ENCURTADORES = [ 'bit.ly', 'bitly.com', 'bit.do', 't.co', 'goo.gl', 'tinyurl.com', 'ow.ly', 'buff.ly', 'is.gd', 'v.gd', 'cutt.ly',
	'rebrand.ly', 'shorturl.at', 'rb.gy', 'tiny.cc', 'lnkd.in', 'dlvr.it', 'fb.me', 'amzn.to', 'amzn.eu', 'a.co', 'shorte.st', 'adf.ly',
	't.ly', 's.id', 'wp.me', 'trib.al', 'ift.tt', 'smarturl.it', 'tinyurl.is', 'u.to', 'qr.ae', 'po.st', 'x.co', 'db.tt', 'spoti.fi',
	'apple.co', 'g.co', 'forms.gle', 'maps.app.goo.gl', 'g.page', 'twitter.com/i/web', 'encurtador.com.br', 'l1nk.dev', 'migre.me',
	'kutt.it', 'surl.li', 'urlshortener.dev' ];

AP.ehEncurtador = function ( url ) {
	var s = wt.servidor( url );

	return AP.ENCURTADORES.some( function ( d ) {
		return d.indexOf( '/' ) === -1 ? s === d : ( s + wt.partesUrl( url ).base.replace( /^https?:\/\/[^/]+/i, '' ) ).indexOf( d ) === 0;
	} );
};

/** Pergunta ao verificador para onde a URL leva: { final } ou null */
AP.expandir = function ( url ) {
	var cache = AP.cache.expandir = AP.cache.expandir || {};

	if ( !AP.config.verificador ) {
		return Promise.resolve( null );
	}
	if ( cache[ url ] !== undefined ) {
		return Promise.resolve( cache[ url ] );
	}
	return AP.rede.json( AP.config.verificador.replace( /\/$/, '' ) + '/expandir?url=' + encodeURIComponent( url ) ).then( function ( r ) {
		var v = r && r.final && r.final !== url && /^https?:\/\//.test( r.final ) && !AP.ehEncurtador( r.final ) ? r.final : null;

		cache[ url ] = v;
		return v;
	} );
};

AP.registrar( {
	id: 'encurtadores',
	grupo: 'urls',
	ordem: 10,
	rede: true,
	executar: function ( ctx ) {
		var achadas = wt.urls( ctx.texto ).filter( function ( u ) {
				return AP.ehEncurtador( u.url );
			} ),
			unicas = achadas.map( function ( u ) {
				return u.url;
			} ).filter( function ( u, i, a ) {
				return a.indexOf( u ) === i;
			} );

		if ( !unicas.length ) {
			return;
		}
		if ( !ctx.config.verificador ) {
			unicas.forEach( function ( u ) {
				ctx.sinalizar( 'encurtadores', AP.msg( 'sinal-encurtador-sem-verificador', u ), u, { url: u } );
			} );
			return;
		}
		ctx.progresso( AP.msg( 'ap-progresso-encurtadores', unicas.length ) );
		return AP.emParalelo( unicas, ctx.config.paralelo, AP.expandir ).then( function ( finais ) {
			var mapa = {};

			unicas.forEach( function ( u, i ) {
				if ( typeof finais[ i ] === 'string' ) {
					mapa[ u ] = AP.limparUrl( finais[ i ] );
				} else {
					ctx.sinalizar( 'encurtadores', AP.msg( 'sinal-encurtador-falhou', u ), u, { url: u } );
				}
			} );
			trocarUrls( ctx, 'encurtadores', function ( u ) {
				return mapa[ u ];
			} );
		} );
	}
} );

/* ---------- identificadores ---------- */

// Cada regra: parâmetro, aliases, padrão na URL e se a URL é só o resolvedor (então sai)
var IDENTIFICADORES = [
	{ param: 'doi', re: /^https?:\/\/(?:dx\.)?doi\.org\/(10\.\d{4,9}\/[^\s?#]+)$/i, resolvedor: true },
	{ param: 'doi', re: /^https?:\/\/[^/]+\/(?:doi\/(?:abs\/|full\/|pdf\/|epdf\/|book\/)?)(10\.\d{4,9}\/[^\s?#]+?)(?:\/?$|[?#])/i, resolvedor: false },
	{ param: 'pmid', re: /^https?:\/\/(?:www\.)?(?:ncbi\.nlm\.nih\.gov\/pubmed|pubmed\.ncbi\.nlm\.nih\.gov)\/(\d+)\/?(?:[?#].*)?$/i, resolvedor: true },
	{ param: 'pmc', re: /^https?:\/\/(?:www\.)?(?:ncbi\.nlm\.nih\.gov\/pmc\/articles|pmc\.ncbi\.nlm\.nih\.gov\/articles)\/PMC(\d+)\/?(?:[?#].*)?$/i, resolvedor: true },
	{ param: 'arxiv', re: /^https?:\/\/(?:www\.)?arxiv\.org\/abs\/([a-z\-.]*\/?\d{4}\.?\d{4,5}(?:v\d+)?|[a-z\-.]+\/\d{7}(?:v\d+)?)\/?$/i, resolvedor: true },
	{ param: 'jstor', re: /^https?:\/\/(?:www\.)?jstor\.org\/stable\/(\d+)\/?(?:[?#].*)?$/i, resolvedor: true },
	{ param: 'hdl', re: /^https?:\/\/hdl\.handle\.net\/(\d[\d.]*\/[^\s?#]+)$/i, resolvedor: true },
	{ param: 'oclc', re: /^https?:\/\/(?:www\.)?worldcat\.org\/(?:[a-z]{2}\/)?(?:title\/(?:[^/]+\/)?oclc\/|oclc\/|title\/)(\d+)\/?(?:[?#].*)?$/i, resolvedor: true }
];

/** Identificador dentro de uma URL: { param, valor, resolvedor } ou null */
AP.identificadorDaUrl = function ( url ) {
	var i, m, v;

	for ( i = 0; i < IDENTIFICADORES.length; i++ ) {
		m = IDENTIFICADORES[ i ].re.exec( url.trim() );
		if ( m ) {
			try {
				v = decodeURIComponent( m[ 1 ] );
			} catch ( e ) {
				v = m[ 1 ];
			}
			return { param: IDENTIFICADORES[ i ].param, valor: v, resolvedor: IDENTIFICADORES[ i ].resolvedor };
		}
	}
	return null;
};

AP.registrar( {
	id: 'identificadores',
	grupo: 'urls',
	ordem: 14,
	executar: function ( ctx ) {
		ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			var antes = p.toString(),
				url = p.preenchido( wt.P.url ),
				id = url && AP.identificadorDaUrl( wt.semMarcadores( url ) ),
				existente;

			if ( !id ) {
				return;
			}
			existente = p.preenchido( wt.P[ id.param ] );
			if ( existente ) {
				if ( existente.toLowerCase() !== id.valor.toLowerCase() ) {
					ctx.sinalizar( 'identificadores', AP.msg( 'sinal-identificador-diferente', id.param, existente, id.valor ), antes );
					return;
				}
			} else {
				p.definir( wt.P[ id.param ], id.valor );
			}
			// Se a URL só leva ao resolvedor do identificador e não há arquivo, ela sai (com acessodata, que exige URL)
			if ( id.resolvedor && !p.preenchido( wt.P.arquivourl ) ) {
				p.remover( wt.P.url );
				p.remover( wt.P.acessodata );
				p.remover( wt.P.urlmorta );
			}
			var depois = p.toString();

			if ( depois !== antes ) {
				ctx.alterar( 'identificadores', antes, depois, id.param + '=' + id.valor );
				return depois;
			}
		} );
	}
} );

}() );
