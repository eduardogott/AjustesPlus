/**
 * AjustesPlus — predefinições e manutenção
 *
 * - parametros-duplicados: o mesmo parâmetro duas vezes numa predefinição qualquer;
 *   iguais ou vazios saem; valores diferentes são sinalizados
 * - multiplas-marcas: três ou mais marcas de manutenção no topo viram
 *   {{Múltiplos problemas}} (ou {{Multitag}}, nas preferências)
 * - esboco: {{Esboço}} em artigo com muita prosa (sinaliza)
 * - imagem-wikidata: infocaixa sem imagem quando o item do Wikidata tem P18
 *   (sinaliza, com botão para inserir)
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt;

/* ---------- parâmetros duplicados ---------- */

AP.registrar( {
	id: 'parametros-duplicados',
	grupo: 'wikitexto',
	ordem: 5,
	executar: function ( ctx ) {
		ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
			var porNome = {},
				antes = p.toString(),
				mudou = false;

			p.partes.forEach( function ( parte ) {
				if ( !parte.posicional ) {
					( porNome[ parte.nome ] = porNome[ parte.nome ] || [] ).push( parte );
				}
			} );
			Object.keys( porNome ).forEach( function ( nome ) {
				var partes = porNome[ nome ];

				if ( partes.length < 2 ) {
					return;
				}
				var cheias = partes.filter( function ( x ) {
						return wt.semMarcadores( x.valor ).trim();
					} ),
					distintos = cheias.map( function ( x ) {
						return x.valor.trim();
					} ).filter( function ( v, i, a ) {
						return a.indexOf( v ) === i;
					} );

				if ( distintos.length > 1 ) {
					ctx.sinalizar( 'parametros-duplicados', AP.msg( 'sinal-parametro-diferente', nome, p.nome(), distintos.map( function ( v ) {
						return AP.resumirTrecho( v, 40 );
					} ).join( ' / ' ) ), antes );
					return;
				}
				// Fica só uma: a última preenchida (a que o MediaWiki já mostra), ou a última de todas
				var fica = cheias.length ? cheias[ cheias.length - 1 ] : partes[ partes.length - 1 ];

				partes.forEach( function ( x ) {
					if ( x !== fica ) {
						p.remover( x );
						mudou = true;
					}
				} );
			} );
			if ( mudou ) {
				var depois = p.toString();

				ctx.alterar( 'parametros-duplicados', antes, depois );
				return depois;
			}
		} );
	}
} );

/* ---------- marcas de manutenção no topo ---------- */

// Marcas de manutenção conhecidas e o código de cada uma no {{Multitag}}
AP.MARCAS = {
	'Sem cat': 'scat', 'Sem categoria': 'scat', 'Sem fontes': 'sfontes', 'Sem notas': 'snot', 'Mais fontes': 'mnot', 'Mais notas': 'mnot',
	'Sem-fontes-bpv': 'sfontes-bpv', 'Mais notas-bpv': 'mnot-bpv', 'Fontes primárias': 'fp', 'Revisão': 'rev', 'Reciclagem': 'rec',
	'Wikificação': 'wkf', 'Formatar referências': 'fref', 'Parcial': 'parcial', 'Pesquisa inédita': 'pi', 'Publicidade': 'pub',
	'Técnico': 'tec', 'Não enciclopédico': 'nao-enc', 'Corrigir': 'corr', 'Corrigir variante': 'corr-var', 'Má tradução': 'trad',
	'Má introdução': 'intro', 'Contextualizar': 'contx', 'Contextualizar2': 'contx2', 'Links ambíguos': 'ambig', 'Global': 'glob',
	'Global/Brasil': 'glob-br', 'Global/Portugal': 'glob-pt', 'Global/Lusofonia': 'glob-lus', 'Expandir2': 'expand',
	'Expandir': null, 'Fontes secundárias': null, 'Atualizar': null, 'Desatualizado': null, 'Tradução': null, 'Órfão': null,
	'Sem infocaixa': null, 'Conflito de interesse': null, 'Factual': null, 'Neutralidade': null, 'Controverso': null,
	'Sem imagem': null, 'Ligações externas': null, 'Matéria de fato': null, 'Fontes não fiáveis': null, 'Mais notas de rodapé': null,
	'Cópia': null, 'Promocional': null, 'Curiosidades': null, 'Excesso de citações': null, 'Ver também': null
};

var DATA = [ 'data', 'Data', 'date', 'Date' ];

/** Marcas de manutenção logo no início do texto: [ { inicio, fim, pred } ], além do invólucro, se houver */
function marcasNoTopo( texto, ehMarca ) {
	var res = [],
		pos = 0,
		envolto = null,
		tops = wt.acharPredefinicoes( texto );

	for ( var i = 0; i < tops.length; i++ ) {
		var r = tops[ i ],
			entre = texto.slice( pos, r.inicio );

		// Só espaço, quebras e comentários entre as marcas
		if ( wt.semMarcadores( entre ).trim() ) {
			break;
		}
		var p = new wt.Predefinicao( texto.slice( r.inicio, r.fim ) ),
			nome = p.nome();

		if ( /^(?:Múltiplos problemas|Multiple issues|Problemas múltiplos)$/i.test( nome ) ) {
			envolto = { inicio: r.inicio, fim: r.fim, pred: p };
		} else if ( /^Multitag$/i.test( nome ) ) {
			return { marcas: [], multitag: true };
		} else if ( ehMarca( nome ) ) {
			res.push( { inicio: r.inicio, fim: r.fim, pred: p, nome: nome } );
		} else if ( res.length || envolto ) {
			break;
		}
		pos = r.fim;
	}
	return { marcas: res, envolto: envolto };
}

/** Quais nomes são marcas: as conhecidas e as da categoria de avisos (pela API) */
function classificarMarcas( texto ) {
	var nomes = [];

	wt.acharPredefinicoes( texto ).slice( 0, 15 ).forEach( function ( r ) {
		nomes.push( new wt.Predefinicao( texto.slice( r.inicio, r.fim ) ).nome() );
	} );
	var desconhecidos = nomes.filter( function ( n, i ) {
		return !( n in AP.MARCAS ) && nomes.indexOf( n ) === i && !/^(?:Info\/|Infobox|Múltiplos problemas|Multitag|Esboço)/i.test( n );
	} );

	if ( !desconhecidos.length ) {
		return Promise.resolve( {} );
	}
	return AP.rede.api( {
		action: 'query',
		titles: desconhecidos.map( function ( n ) {
			return 'Predefinição:' + n;
		} ).join( '|' ),
		redirects: 1,
		prop: 'categories',
		clcategories: 'Categoria:!Avisos para artigos com problemas|Categoria:!Predefinições de manutenção'
	} ).then( function ( r ) {
		var q = r.query || {},
			de = {},
			sim = {};

		( q.normalized || [] ).concat( q.redirects || [] ).forEach( function ( x ) {
			de[ x.to ] = de[ x.from ] || x.from;
		} );
		( q.pages || [] ).forEach( function ( pg ) {
			if ( pg.categories && pg.categories.length ) {
				var original = de[ pg.title ] || pg.title;

				sim[ original.replace( /^Predefinição:/, '' ) ] = pg.title.replace( /^Predefinição:/, '' );
				sim[ pg.title.replace( /^Predefinição:/, '' ) ] = pg.title.replace( /^Predefinição:/, '' );
			}
		} );
		return sim;
	}, function () {
		return {};
	} );
}

AP.registrar( {
	id: 'multiplas-marcas',
	grupo: 'manutencao',
	ordem: 60,
	executar: function ( ctx ) {
		return classificarMarcas( ctx.texto ).then( function ( daApi ) {
			var topo = marcasNoTopo( ctx.texto, function ( nome ) {
					return nome in AP.MARCAS || !!daApi[ nome ];
				} ),
				marcas = topo.marcas,
				total = marcas.length + ( topo.envolto ? 1 : 0 );

			if ( topo.multitag || !marcas.length || ( !topo.envolto && marcas.length < ctx.config.minimoMarcas ) ) {
				return;
			}
			if ( total < 2 ) {
				return;
			}
			var ini = Math.min.apply( null, marcas.map( function ( m ) {
					return m.inicio;
				} ).concat( topo.envolto ? [ topo.envolto.inicio ] : [] ) ),
				fim = Math.max.apply( null, marcas.map( function ( m ) {
					return m.fim;
				} ).concat( topo.envolto ? [ topo.envolto.fim ] : [] ) ),
				antes = ctx.texto.slice( ini, fim ),
				novo;

			if ( ctx.config.formatoMarcas === 'multitag' && !topo.envolto && marcas.every( function ( m ) {
				return AP.MARCAS[ daApi[ m.nome ] || m.nome ];
			} ) ) {
				// {{Multitag|cod1|cod2|data=…}}: uma data só (a mais antiga)
				var datas = marcas.map( function ( m ) {
						return { texto: m.pred.preenchido( DATA ), d: AP.lerData( m.pred.preenchido( DATA ) ) };
					} ).filter( function ( x ) {
						return x.d;
					} ).sort( function ( a, b ) {
						return AP.compararDatas( a.d, b.d );
					} ),
					codigos = marcas.map( function ( m ) {
						return AP.MARCAS[ daApi[ m.nome ] || m.nome ];
					} );

				novo = '{{Multitag|' + codigos.join( '|' ) + ( datas.length ? '|data=' + datas[ 0 ].texto : '' ) + '}}';
			} else {
				var dentroAntes = topo.envolto ? ( topo.envolto.pred.valor( '1' ) || '' ).trim() : '',
					linhas = ( dentroAntes ? [ dentroAntes ] : [] ).concat( marcas.map( function ( m ) {
						return m.pred.toString();
					} ) );

				novo = '{{Múltiplos problemas|\n' + linhas.join( '\n' ) + '\n}}';
			}
			if ( novo === antes ) {
				return;
			}
			ctx.texto = ctx.texto.slice( 0, ini ) + novo + ctx.texto.slice( fim );
			ctx.alterar( 'multiplas-marcas', antes, novo, AP.msg( 'detalhe-marcas', marcas.length ) );
		} );
	}
} );

/* ---------- prosa ---------- */

/** Caracteres de prosa: sem predefinições, refs, tabelas, arquivos, categorias, cabeçalhos e listas */
AP.tamanhoProsa = function ( texto ) {
	var t = wt.semMarcadores( texto ),
		tops = wt.acharPredefinicoes( t );

	tops.reverse().forEach( function ( r ) {
		t = t.slice( 0, r.inicio ) + t.slice( r.fim );
	} );
	t = t.replace( /<ref\b(?:[^>/]|\/(?!>))*(?:\/>|>[\s\S]*?<\/ref\s*>)/gi, '' )
		.replace( /^\{\|[\s\S]*?^\|\}/gm, '' )
		.replace( /<gallery\b[\s\S]*?<\/gallery\s*>/gi, '' )
		.replace( /<[^>]+>/g, '' );
	wt.ligacoes( t ).reverse().forEach( function ( l ) {
		var ns = wt.nsDe( l.alvo, AP.LINGUAS );

		t = t.slice( 0, l.inicio ) + ( ns === 'principal' ? ( l.texto !== null ? l.texto : l.alvo ) : '' ) + t.slice( l.fim );
	} );
	return t.split( '\n' ).filter( function ( linha ) {
		return !/^\s*(?:=|[*#:;]|\||!|\{\||__)/.test( linha );
	} ).join( '\n' ).replace( /'''?/g, '' ).replace( /\[https?:\/\/\S+\s*([^\]]*)\]/g, '$1' ).replace( /\s+/g, ' ' ).trim().length;
};

AP.registrar( {
	id: 'esboco',
	grupo: 'manutencao',
	tipo: 'sinal',
	ordem: 85,
	executar: function ( ctx ) {
		var esbocos = wt.listarPredefinicoes( ctx.texto ).filter( function ( item ) {
			return item.profundidade === 0 && /^Esboço(?:-|\b)/i.test( item.pred.nome() );
		} );

		if ( !esbocos.length ) {
			return;
		}
		var n = AP.tamanhoProsa( ctx.texto );

		if ( n > ctx.config.limiteEsboco ) {
			ctx.sinalizar( 'esboco', AP.msg( 'sinal-esboco', esbocos[ 0 ].pred.nome(), n ), esbocos[ 0 ].pred.toString() );
		}
	}
} );

/* ---------- imagem do Wikidata ---------- */

var PARAMS_IMAGEM = [ 'imagem', 'image', 'foto', 'img', 'imagem1', 'imagem_nome', 'imagem-nome', 'nome_imagem', 'imagem_principal', 'logo', 'logotipo', 'bandeira', 'mapa' ];

if ( !AP.rede.p18 ) {
	/** Arquivo da propriedade P18 de um item do Wikidata, ou null */
	AP.rede.p18 = function ( item ) {
		return AP.rede.json( 'https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&property=P18&entity=' + encodeURIComponent( item ) ).then( function ( r ) {
			var c = r && r.claims && r.claims.P18 && r.claims.P18[ 0 ],
				v = c && c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value;

			return typeof v === 'string' ? v : null;
		} );
	};
}

/** Define |imagem= na primeira infocaixa (ação do botão "Inserir imagem") */
AP.inserirImagemNaInfocaixa = function ( texto, arquivo ) {
	var feito = false;

	return wt.mapearPredefinicoes( texto, function ( p, info ) {
		if ( feito || info.profundidade || !/^(?:Info\/|Infobox)/i.test( p.nome() ) ) {
			return;
		}
		feito = true;
		var existente = p.parte( PARAMS_IMAGEM.slice( 0, 7 ) );

		p.definir( existente ? existente.nome : 'imagem', arquivo );
		return p.toString();
	} );
};

AP.registrar( {
	id: 'imagem-wikidata',
	grupo: 'manutencao',
	tipo: 'sinal',
	rede: true,
	ordem: 86,
	executar: function ( ctx ) {
		var info = wt.listarPredefinicoes( ctx.texto ).filter( function ( item ) {
			return item.profundidade === 0 && /^(?:Info\/|Infobox)/i.test( item.pred.nome() );
		} )[ 0 ];

		if ( !info || PARAMS_IMAGEM.some( function ( n ) {
			return info.pred.preenchido( n );
		} ) ) {
			return;
		}
		return AP.itemDaPagina( ctx ).then( function ( item ) {
			return item && AP.rede.p18( item ).then( function ( arquivo ) {
				if ( arquivo ) {
					ctx.sinalizar( 'imagem-wikidata', AP.msg( 'sinal-imagem-wikidata', arquivo, item ), info.pred.toString().slice( 0, 60 ), {
						acao: 'inserir-imagem',
						arquivo: arquivo,
						rotuloAcao: AP.msg( 'acao-inserir-imagem' )
					} );
				}
			}, function () {} );
		} );
	}
} );

}() );
