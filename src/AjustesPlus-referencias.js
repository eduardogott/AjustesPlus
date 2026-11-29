/**
 * AjustesPlus — referências
 *
 * - refs-nuas: <ref>URL</ref> e <ref>[URL título]</ref> viram citação completa pelo
 *   Citoid (o mesmo serviço do editor visual).
 * - obra: domínio no |obra= ou |publicado= vira o nome do veículo; ligação só na
 *   primeira ocorrência no artigo.
 * - refs-repetidas: refs idênticas viram uma <ref name> com o nome do site e um
 *   número (g1-1, folha-3); as demais reutilizam o nome.
 * - ref-repetida-frase: a mesma ref duas vezes seguidas ([1][1]) fica uma só; na
 *   mesma frase, mas separadas por texto, é só sinalizada.
 * - espaco-ref: "texto <ref>" → "texto<ref>".
 * - ordenar-refs: [3][1] → [1][3].
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt,
	P = wt.P;

/* ---------- Citoid ---------- */

if ( !AP.rede.citoid ) {
	AP.rede.citoid = function ( url ) {
		var api = ( window.mw && mw.config.get( 'wgServer' ) || '' ) + '/api/rest_v1/data/citation/mediawiki/' + encodeURIComponent( url );

		return AP.rede.json( api );
	};
}

// Títulos que denunciam página de erro, de bloqueio ou de entrada
var TITULO_RUIM = /^(?:\d{3}\b|página não encontrada|page not found|not found|erro|error|access denied|acesso negado|forbidden|just a moment|attention required|are you a robot|robot check|captcha|sign in|log ?in|entrar|iniciar sessão|cloudflare|security check|redirecting|loading|carregando|untitled|sem título|home|início|página inicial|website)\b|^\s*$/i;

function limparCampo( v ) {
	return String( v ).replace( /\s+/g, ' ' ).replace( /\|/g, '&#124;' ).replace( /\[/g, '&#91;' ).replace( /\]/g, '&#93;' )
		.replace( /\{\{/g, '{ {' ).replace( /\}\}/g, '} }' ).replace( /</g, '&lt;' ).trim();
}

/**
 * Monta a citação a partir de um item do Citoid (formato "mediawiki").
 * Devolve null se o item não presta (sem título, ou título de página de erro).
 */
AP.citacaoDoCitoid = function ( it, url, tituloOriginal ) {
	var tipo = it.itemType || 'webpage',
		livro = tipo === 'book' || tipo === 'bookSection',
		periodico = tipo === 'journalArticle',
		pred = periodico ? 'citar periódico' : livro ? 'citar livro' : 'citar web',
		campos = [],
		titulo = it.title && !TITULO_RUIM.test( it.title.trim() ) ? it.title : tituloOriginal,
		data = AP.lerData( it.date ),
		lingua = String( it.language || '' ).toLowerCase().split( /[-_]/ )[ 0 ],
		obra, n = 0;

	if ( !titulo || TITULO_RUIM.test( titulo.trim() ) || titulo.trim() === url ) {
		return null;
	}

	function add( k, v ) {
		if ( v !== undefined && v !== null && String( v ).trim() ) {
			campos.push( [ k, limparCampo( v ) ] );
		}
	}

	( it.author || [] ).slice( 0, 9 ).forEach( function ( a ) {
		var primeiro = ( a[ 0 ] || '' ).trim(),
			ultimo = ( a[ 1 ] || '' ).trim(),
			sufixo = n ? String( n + 1 ) : '';

		if ( !primeiro && !ultimo ) {
			return;
		}
		n++;
		if ( primeiro && ultimo ) {
			add( 'último' + sufixo, ultimo );
			add( 'primeiro' + sufixo, primeiro );
		} else {
			add( 'autor' + sufixo, primeiro || ultimo );
		}
	} );
	if ( tipo === 'bookSection' && it.bookTitle ) {
		add( 'capítulo', titulo );
		add( 'título', it.bookTitle );
	} else {
		add( 'título', titulo );
	}
	if ( periodico ) {
		add( 'periódico', it.publicationTitle );
		add( 'volume', it.volume );
		add( 'número', it.issue );
		add( 'páginas', it.pages );
	} else if ( livro ) {
		add( 'editora', it.publisher );
		add( 'local', it.place );
		add( 'isbn', ( it.ISBN || [] )[ 0 ] );
		add( 'páginas', it.pages );
	} else {
		obra = it.websiteTitle || it.publicationTitle || '';
		add( 'obra', obra );
		if ( it.publisher && it.publisher !== obra ) {
			add( 'publicado', it.publisher );
		}
	}
	if ( data ) {
		add( 'data', AP.formatarData( data ) );
	}
	if ( periodico || livro ) {
		add( 'doi', it.DOI );
		add( 'pmid', it.PMID );
		add( 'pmc', String( it.PMCID || '' ).replace( /^PMC/i, '' ) );
	}
	add( 'url', url );
	add( 'acessodata', AP.formatarData( AP.hoje() ) );
	if ( /^[a-z]{2,3}$/.test( lingua ) && lingua !== 'pt' ) {
		add( 'língua', lingua );
	}
	return '{{' + pred + ' |' + campos.map( function ( c ) {
		return c[ 0 ] + '=' + c[ 1 ];
	} ).join( ' |' ) + '}}';
};

/** Conteúdo de uma ref nua: { url, titulo } ou null */
AP.refNua = function ( conteudo ) {
	var c = String( conteudo || '' ).trim(),
		m;

	if ( wt.reMarcador.test( c ) ) {
		wt.reMarcador.lastIndex = 0;
		return null;
	}
	wt.reMarcador.lastIndex = 0;
	if ( ( m = /^(https?:\/\/[^\s<>[\]{}|]+?)\.?$/i.exec( c ) ) ) {
		return { url: m[ 1 ], titulo: '' };
	}
	if ( ( m = /^\[(https?:\/\/[^\s\]]+)(?:\s+([^\]]*))?\]\.?$/i.exec( c ) ) ) {
		return { url: m[ 1 ], titulo: ( m[ 2 ] || '' ).replace( /'''?/g, '' ).trim() };
	}
	return null;
};

AP.registrar( {
	id: 'refs-nuas',
	grupo: 'refs',
	ordem: 13,
	rede: true,
	executar: function ( ctx ) {
		var nuas = wt.refs( ctx.texto ).map( function ( r ) {
				var n = r.conteudo !== null && AP.refNua( r.conteudo );

				return n && !wt.ehArquivo( n.url ) ? { ref: r, url: n.url, titulo: n.titulo } : null;
			} ).filter( Boolean ),
			urls = nuas.map( function ( n ) {
				return n.url;
			} ).filter( function ( u, i, a ) {
				return a.indexOf( u ) === i;
			} ),
			cache = AP.cache.citoid = AP.cache.citoid || {},
			cabe = AP.cota( ctx, urls.length );

		if ( !urls.length ) {
			return;
		}
		if ( cabe < urls.length ) {
			ctx.aviso( 'refs-nuas', AP.msg( 'aviso-limite-consultas', cabe, urls.length ) );
			urls = urls.slice( 0, cabe );
		}
		ctx.progresso( AP.msg( 'ap-progresso-citoid', urls.length ) );
		return AP.emParalelo( urls, Math.min( 3, ctx.config.paralelo ), function ( u ) {
			if ( cache[ u ] !== undefined ) {
				return cache[ u ];
			}
			return AP.rede.citoid( u ).then( function ( r ) {
				cache[ u ] = Array.isArray( r ) && r[ 0 ] ? r[ 0 ] : null;
				return cache[ u ];
			}, function () {
				return null;
			} );
		} ).then( function ( itens ) {
			var porUrl = {},
				trocas = [];

			urls.forEach( function ( u, i ) {
				porUrl[ u ] = itens[ i ] && !itens[ i ].erro ? itens[ i ] : null;
			} );
			nuas.forEach( function ( n ) {
				if ( !( n.url in porUrl ) ) {
					return;
				}
				var cit = porUrl[ n.url ] && AP.citacaoDoCitoid( porUrl[ n.url ], n.url, n.titulo );

				if ( !cit ) {
					ctx.sinalizar( 'refs-nuas', AP.msg( 'sinal-ref-nua-sem-dados', n.url ), n.ref.bruto, { url: n.url } );
					return;
				}
				var nova = n.ref.bruto.replace( n.ref.conteudo, cit );

				trocas.push( { inicio: n.ref.inicio, fim: n.ref.fim, novo: nova } );
				ctx.alterar( 'refs-nuas', n.ref.bruto, nova );
			} );
			ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
		} );
	}
} );

/* ---------- obra / publicado ---------- */

var PARECE_DOMINIO = /^(?:https?:\/\/)?(?:www\d?\.)?[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+(?:\/[^\s|]*)?$/i;

/** Veículos já ligados em alguma citação do artigo (pelo nome do artigo) */
function veiculosLigados( texto ) {
	var ligados = {};

	wt.listarPredefinicoes( texto ).forEach( function ( item ) {
		if ( !wt.ehCitacao( item.pred.nome() ) ) {
			return;
		}
		[ item.pred.preenchido( P.obra ), item.pred.preenchido( P.publicado ) ].forEach( function ( v ) {
			var m = /\[\[\s*([^\]|]+)/.exec( v || '' );

			if ( m ) {
				ligados[ AP.normalizarTitulo( m[ 1 ] ) ] = true;
			}
		} );
	} );
	return ligados;
}

/** Quais artigos existem e não são desambiguações: { 'Título': true } */
AP.artigosExistentes = function ( titulos ) {
	var lotes = [],
		ok = {};

	for ( var i = 0; i < titulos.length; i += 50 ) {
		lotes.push( titulos.slice( i, i + 50 ) );
	}
	return Promise.all( lotes.map( function ( lote ) {
		return AP.rede.api( { action: 'query', titles: lote.join( '|' ), redirects: 1, prop: 'pageprops', ppprop: 'disambiguation' } ).then( function ( r ) {
			var q = r.query || {},
				destino = {};

			( q.normalized || [] ).concat( q.redirects || [] ).forEach( function ( x ) {
				destino[ x.from ] = x.to;
			} );
			var paginas = {};

			( q.pages || [] ).forEach( function ( p ) {
				paginas[ p.title ] = !p.missing && !p.invalid && !( p.pageprops && p.pageprops.disambiguation !== undefined );
			} );
			lote.forEach( function ( t ) {
				var d = t;

				while ( destino[ d ] && destino[ d ] !== d ) {
					d = destino[ d ];
				}
				ok[ t ] = !!paginas[ d ];
			} );
		} );
	} ) ).then( function () {
		return ok;
	}, function () {
		return ok;
	} );
};

AP.registrar( {
	id: 'obra',
	grupo: 'refs',
	ordem: 15,
	executar: function ( ctx ) {
		var planos = [],
			artigos = {};

		// 1. O que trocar: domínio no campo, ou campo vazio numa citação web de veículo conhecido
		wt.listarPredefinicoes( ctx.texto ).forEach( function ( item ) {
			var p = item.pred;

			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			[ P.obra, P.publicado ].forEach( function ( nomes ) {
				var v = wt.semMarcadores( p.preenchido( nomes ) ).replace( /^\[\[|\]\]$/g, '' ).trim(),
					veic = v && PARECE_DOMINIO.test( v ) && AP.veiculoDe( v );

				if ( veic ) {
					artigos[ veic.artigo || veic.nome ] = true;
				}
			} );
			var url = wt.semMarcadores( p.preenchido( P.url ) ),
				veic2 = url && !p.preenchido( P.obra ) && !p.preenchido( P.publicado ) && /^citar (?:web|notícia|jornal)$/i.test( p.nome() ) && AP.veiculoDe( url );

			if ( veic2 ) {
				artigos[ veic2.artigo || veic2.nome ] = true;
			}
		} );
		planos = Object.keys( artigos );
		if ( !planos.length ) {
			return;
		}
		var ligados = veiculosLigados( ctx.texto );

		return AP.artigosExistentes( planos.filter( function ( t ) {
			return !ligados[ AP.normalizarTitulo( t ) ];
		} ) ).then( function ( existe ) {
			function valorPara( veic ) {
				var artigo = veic.artigo || veic.nome,
					chave = AP.normalizarTitulo( artigo );

				if ( ligados[ chave ] || !existe[ artigo ] ) {
					return veic.nome;
				}
				ligados[ chave ] = true;
				return artigo === veic.nome ? '[[' + artigo + ']]' : '[[' + artigo + '|' + veic.nome + ']]';
			}

			ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
				if ( !wt.ehCitacao( p.nome() ) ) {
					return;
				}
				var antes = p.toString();

				[ P.obra, P.publicado ].forEach( function ( nomes ) {
					var bruto = p.preenchido( nomes ),
						v = wt.semMarcadores( bruto ).replace( /^\[\[|\]\]$/g, '' ).trim(),
						veic = v && PARECE_DOMINIO.test( v ) && AP.veiculoDe( v );

					if ( veic ) {
						p.definir( nomes, valorPara( veic ) );
					}
				} );
				var url = wt.semMarcadores( p.preenchido( P.url ) ),
					veic2 = url && !p.preenchido( P.obra ) && !p.preenchido( P.publicado ) && /^citar (?:web|notícia|jornal)$/i.test( p.nome() ) && AP.veiculoDe( url );

				if ( veic2 ) {
					p.definir( [ 'obra' ], valorPara( veic2 ) );
				}
				var depois = p.toString();

				if ( depois !== antes ) {
					ctx.alterar( 'obra', antes, depois );
					return depois;
				}
			} );
		} );
	}
} );

/* ---------- refs repetidas ---------- */

// Partes do domínio que não servem de nome (subdomínios genéricos, edições, sufixos)
var GENERICOS = /^(?:www\d*|m|amp|mobile|wap|news|noticias|notícias|edition|edicao|international|intl|blog|blogs|esporte|esportes|br|pt|en|es|fr|de|brasil|portugal|web|site|home|portal|static|cdn|img|images|media|old|beta|app|api|books|maps)$/;
var SUFIXOS = /^(?:com|org|net|gov|edu|mil|int|info|biz|br|pt|ao|mz|cv|gw|st|tl|mo|uk|co|us|fr|de|es|it|nl|jp|ru|cn|in|ar|mx|ca|au|eu|io|tv|fm|me|ly|gl|jus|leg|mp|def|art|nom|ind|tur|adv|eng|med|ac|or|ne|go|gob|gouv|pro|online)$/;
// Plataformas que hospedam vários veículos: o nome é o subdomínio antes delas (folha.uol → folha)
var PLATAFORMAS = /^(?:uol|globo|abril|clicrbs|ig|sapo|xl|ebc|blogspot|wordpress|terra|r7|estadao)$/;
var ESPECIAIS = { 'books.google': 'google-books', 'news.google': 'google-news', 'web.archive': 'wayback', 'pt.wikipedia': 'wikipedia' };

function slug( s ) {
	return AP.semAcentos( String( s ).toLowerCase() ).replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' ).slice( 0, 24 );
}

/** Base do nome de uma ref: o site (g1, folha, bbc) ou, sem URL, o sobrenome do autor ou o título */
AP.baseNomeRef = function ( conteudo ) {
	var url = null,
		autor = '',
		titulo = '';

	wt.listarPredefinicoes( conteudo ).some( function ( item ) {
		if ( wt.ehCitacao( item.pred.nome() ) ) {
			url = wt.semMarcadores( item.pred.preenchido( P.url ) ) || null;
			autor = wt.semMarcadores( item.pred.preenchido( P.autor ) );
			titulo = wt.semMarcadores( item.pred.preenchido( P.titulo ) );
			return true;
		}
		return false;
	} );
	if ( !url ) {
		var u = wt.urls( conteudo ).filter( function ( x ) {
			return !wt.ehArquivo( x.url );
		} )[ 0 ];

		url = u && u.url;
	}
	if ( url ) {
		var original = wt.ehArquivo( url ) && wt.urlDentroDoArquivo( url ) || url,
			partes = wt.servidor( original ).split( '.' ),
			chave = partes.slice( 0, 2 ).join( '.' );

		if ( ESPECIAIS[ chave ] ) {
			return ESPECIAIS[ chave ];
		}
		// Tira os sufixos do fim, os subdomínios genéricos e, se houver algo antes, a plataforma
		while ( partes.length > 1 && SUFIXOS.test( partes[ partes.length - 1 ] ) ) {
			partes.pop();
		}
		var candidatos = partes.filter( function ( p ) {
				return !GENERICOS.test( p );
			} ),
			proprios = candidatos.filter( function ( p ) {
				return !PLATAFORMAS.test( p );
			} ),
			escolha = proprios[ 0 ] || candidatos[ 0 ] || partes[ partes.length - 1 ];

		if ( slug( escolha ) ) {
			return slug( escolha );
		}
	}
	autor = autor.replace( /\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1' ).split( /[,;]/ )[ 0 ].trim().split( /\s+/ ).pop();
	if ( slug( autor ) ) {
		return slug( autor );
	}
	titulo = titulo.replace( /\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1' ).replace( /''+/g, '' );
	return slug( titulo.split( /\s+/ ).filter( function ( w ) {
		return w.length > 3;
	} )[ 0 ] || '' ) || 'ref';
};

/** Conteúdo normalizado, para achar refs idênticas apesar de espaços diferentes */
function chaveConteudo( c ) {
	return wt.semMarcadores( c ).replace( /\s+/g, ' ' ).replace( /\s*([|=])\s*/g, '$1' ).replace( /\s*\}\}/g, '}}' ).trim();
}
AP.chaveConteudoRef = chaveConteudo;

AP.registrar( {
	id: 'refs-repetidas',
	grupo: 'refs',
	ordem: 50,
	executar: function ( ctx ) {
		var todas = wt.refs( ctx.texto ),
			usados = {},
			grupos = {},
			ordem = [],
			trocas = [],
			renomes = {};

		todas.forEach( function ( r ) {
			if ( r.nome ) {
				usados[ r.nome ] = true;
			}
		} );
		todas.forEach( function ( r, i ) {
			if ( r.lista || r.conteudo === null || !chaveConteudo( r.conteudo ) ) {
				return;
			}
			var k = r.grupo + '\u0001' + chaveConteudo( r.conteudo );

			if ( !grupos[ k ] ) {
				grupos[ k ] = [];
				ordem.push( k );
			}
			grupos[ k ].push( i );
		} );
		ordem.forEach( function ( k ) {
			var idx = grupos[ k ];

			if ( idx.length < 2 ) {
				return;
			}
			var refs = idx.map( function ( i ) {
					return todas[ i ];
				} ),
				comNome = refs.filter( function ( r ) {
					return r.nome;
				} )[ 0 ],
				nome = comNome && comNome.nome,
				grupo = refs[ 0 ].grupo;

			if ( !nome ) {
				var base = AP.baseNomeRef( refs[ 0 ].conteudo ),
					n = 1;

				while ( usados[ base + '-' + n ] ) {
					n++;
				}
				nome = base + '-' + n;
				usados[ nome ] = true;
			}
			refs.forEach( function ( r, j ) {
				if ( r.nome && r.nome !== nome ) {
					renomes[ grupo + '\u0001' + r.nome ] = nome;
				}
				trocas.push( { inicio: r.inicio, fim: r.fim, novo: wt.montarRef( nome, grupo, j === 0 ? r.conteudo : null ) } );
			} );
			ctx.alterar( 'refs-repetidas', refs[ 0 ].bruto, wt.montarRef( nome, grupo, refs[ 0 ].conteudo ), AP.msg( 'detalhe-refs-repetidas', refs.length, nome ) );
		} );
		// Reutilizações dos nomes que foram unificados
		todas.forEach( function ( r ) {
			var novo = r.nome && renomes[ r.grupo + '\u0001' + r.nome ];

			if ( novo && r.conteudo === null ) {
				trocas.push( { inicio: r.inicio, fim: r.fim, novo: wt.montarRef( novo, r.grupo, null ) } );
			}
		} );
		ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
	}
} );

/* ---------- agrupamentos de refs ---------- */

/** Refs seguidas, separadas só por espaço: [ [ ref, ref… ], … ] (fora de listas) */
function agrupamentos( texto ) {
	var refs = wt.refs( texto ).filter( function ( r ) {
			return !r.lista;
		} ),
		grupos = [],
		atual = [];

	refs.forEach( function ( r ) {
		var anterior = atual[ atual.length - 1 ];

		if ( anterior && /^\s*$/.test( texto.slice( anterior.fim, r.inicio ) ) && !/\n/.test( texto.slice( anterior.fim, r.inicio ) ) ) {
			atual.push( r );
		} else {
			if ( atual.length ) {
				grupos.push( atual );
			}
			atual = [ r ];
		}
	} );
	if ( atual.length ) {
		grupos.push( atual );
	}
	return { grupos: grupos, refs: refs };
}

function identidade( r ) {
	return r.grupo + '\u0001' + ( r.nome ? 'n:' + r.nome : 'c:' + chaveConteudo( r.conteudo || '' ) );
}

AP.registrar( {
	id: 'ref-repetida-frase',
	grupo: 'refs',
	ordem: 51,
	executar: function ( ctx ) {
		var dados = agrupamentos( ctx.texto ),
			trocas = [];

		// 1. Seguidas: [1][1] → [1]
		dados.grupos.forEach( function ( g ) {
			var vistos = {};

			g.forEach( function ( r ) {
				var k = identidade( r ),
					primeiro = vistos[ k ];

				if ( !primeiro ) {
					vistos[ k ] = r;
					return;
				}
				// Se a removida tem o conteúdo e a mantida não, o conteúdo passa para a mantida
				if ( r.conteudo !== null && primeiro.conteudo === null ) {
					trocas.push( { inicio: primeiro.inicio, fim: primeiro.fim, novo: wt.montarRef( r.nome, r.grupo, r.conteudo ) } );
				}
				trocas.push( { inicio: r.inicio, fim: r.fim, novo: '' } );
				ctx.alterar( 'ref-repetida-frase', primeiro.bruto + r.bruto, primeiro.conteudo !== null ? primeiro.bruto : wt.montarRef( r.nome, r.grupo, r.conteudo ) );
			} );
		} );
		ctx.texto = wt.substituirTrechos( ctx.texto, trocas );

		// 2. Na mesma frase, separadas por texto: só aponta
		var refs = wt.refs( ctx.texto ).filter( function ( r ) {
				return !r.lista;
			} ),
			ultima = {};

		refs.forEach( function ( r ) {
			var k = identidade( r ),
				ant = ultima[ k ];

			ultima[ k ] = r;
			if ( !ant ) {
				return;
			}
			var entre = ctx.texto.slice( ant.fim, r.inicio ).replace( /<ref\b(?:[^>/]|\/(?!>))*(?:\/>|>[\s\S]*?<\/ref\s*>)/gi, '' );

			if ( entre.trim() && !/[.!?…](?:['"»”)\]]*)(?:\s|$)|\n|\{\{|\}\}|\|/.test( entre ) && entre.length < 600 ) {
				ctx.sinalizar( 'ref-repetida-frase', AP.msg( 'sinal-ref-mesma-frase', r.nome || AP.resumirTrecho( r.conteudo, 40 ) ), ctx.texto.slice( ant.inicio, r.fim ) );
			}
		} );
	}
} );

AP.registrar( {
	id: 'espaco-ref',
	grupo: 'refs',
	ordem: 52,
	executar: function ( ctx ) {
		ctx.texto = ctx.texto.replace( /([^\s=|!])([ \t]|&nbsp;)+(<ref\b)/gi, function ( m, a, esp, ref, pos, todo ) {
			var ini = todo.lastIndexOf( '\n', pos ) + 1,
				inicioDaLinha = todo.slice( ini, pos + 1 );

			// Linha com espaço no início (texto pré-formatado) ou ref logo após o marcador de lista: não mexe
			if ( todo.charAt( ini ) === ' ' || /^[*#:;]+$/.test( inicioDaLinha ) ) {
				return m;
			}
			ctx.alterar( 'espaco-ref', m, a + ref );
			return a + ref;
		} );
	}
} );

AP.registrar( {
	id: 'ordenar-refs',
	grupo: 'refs',
	ordem: 53,
	executar: function ( ctx ) {
		var dados = agrupamentos( ctx.texto ),
			numeros = {},
			contador = {},
			trocas = [];

		// Número de cada ref, como o MediaWiki numera: pela primeira aparição, em cada grupo
		dados.refs.forEach( function ( r ) {
			var g = r.grupo;

			contador[ g ] = contador[ g ] || 0;
			numeros[ g ] = numeros[ g ] || {};
			if ( r.nome ) {
				if ( !numeros[ g ][ r.nome ] ) {
					numeros[ g ][ r.nome ] = ++contador[ g ];
				}
				r.numero = numeros[ g ][ r.nome ];
			} else {
				r.numero = ++contador[ g ];
			}
		} );
		dados.grupos.forEach( function ( g ) {
			if ( g.length < 2 || g.some( function ( r ) {
				return r.grupo !== g[ 0 ].grupo;
			} ) ) {
				return;
			}
			var ordenadas = g.slice().sort( function ( a, b ) {
				return a.numero - b.numero || a.inicio - b.inicio;
			} );

			if ( ordenadas.every( function ( r, i ) {
				return r === g[ i ];
			} ) ) {
				return;
			}
			var ini = g[ 0 ].inicio,
				fim = g[ g.length - 1 ].fim,
				antes = ctx.texto.slice( ini, fim ),
				depois = '';

			g.forEach( function ( r, i ) {
				depois += ordenadas[ i ].bruto + ( i < g.length - 1 ? ctx.texto.slice( r.fim, g[ i + 1 ].inicio ) : '' );
			} );
			trocas.push( { inicio: ini, fim: fim, novo: depois } );
			ctx.alterar( 'ordenar-refs', antes, depois, '[' + g.map( function ( r ) {
				return r.numero;
			} ).join( '][' ) + '] → [' + ordenadas.map( function ( r ) {
				return r.numero;
			} ).join( '][' ) + ']' );
		} );
		ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
	}
} );

}() );
