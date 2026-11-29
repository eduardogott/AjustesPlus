// @target Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js
// AjustesPlus — fontes mortas e arquivamento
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

var AP = window.ajustesplus,
	wt = AP.wt,
	P = wt.P;

var MORTA = /^(?:sim|s|yes|y|true|dead|morta|morto|inativa|inactiva|1)$/i,
	VIVA = /^(?:não|nao|no|n|false|live|viva|vivo|ativa|activa|0)$/i;

function situacao( p ) {
	var v = p.valor( P.urlmorta );

	if ( v === null ) {
		return '';
	}
	return /^(?:não|no)$/i.test( v.trim() ) ? 'viva' : 'morta';
}
AP.situacaoUrl = situacao;

function normalizarValor( v ) {
	v = String( v ).trim();
	if ( MORTA.test( v ) ) {
		return 'sim';
	}
	if ( VIVA.test( v ) ) {
		return 'não';
	}
	return null;
}

function formatoIso( p ) {
	return /^\d{4}-\d{2}-\d{2}$/.test( ( p.valor( P.acessodata ) || '' ).trim() );
}

function dataAlvo( p ) {
	return AP.lerData( p.valor( P.acessodata ) ) || AP.lerData( p.valor( P.data ) ) ||
		AP.lerData( p.valor( P.ano ) ) || AP.hoje();
}

function viaVerificador( caminho ) {
	return AP.config.verificador ? AP.rede.json( AP.config.verificador.replace( /\/$/, '' ) + caminho ) : Promise.reject( new Error( 'sem verificador' ) );
}

AP.consultarWayback = function ( url, carimbo ) {
	var q = '?url=' + encodeURIComponent( url ) + '&timestamp=' + carimbo;

	return AP.rede.json( 'https://archive.org/wayback/available' + q ).catch( function () {
		return viaVerificador( '/wayback' + q );
	} ).then( function ( r ) {
		var c = r && r.archived_snapshots && r.archived_snapshots.closest;

		if ( !c || !c.available || String( c.status ) !== '200' || !c.url ) {
			return null;
		}
		return {
			url: c.url.replace( /^http:\/\/web\.archive\.org(?::80)?\//, 'https://web.archive.org/' ),
			carimbo: c.timestamp,
			fonte: 'Wayback Machine'
		};
	} );
};

AP.consultarArquivoPt = function ( url, carimbo ) {
	var q = '?url=' + encodeURIComponent( url ) + '&output=json&sort=closest&closest=' + carimbo + '000000&limit=10';

	if ( !AP.config.verificador ) {
		return Promise.resolve( null );
	}
	return viaVerificador( '/arquivopt' + q ).then( function ( r ) {
		var linhas = Array.isArray( r ) ? r : r ? [ r ] : [],
			boa = linhas.filter( function ( l ) {
				return l && l.timestamp && String( l.status || l.statuscode ) === '200';
			} )[ 0 ];

		if ( !boa ) {
			return null;
		}
		return {
			url: 'https://arquivo.pt/wayback/' + boa.timestamp + '/' + ( boa.url || url ),
			carimbo: boa.timestamp,
			fonte: 'Arquivo.pt'
		};
	} );
};

AP.pedirCaptura = function ( url ) {
	return viaVerificador( '/capturar?url=' + encodeURIComponent( url ) ).then( function ( r ) {
		return !!( r && r.ok );
	}, function () {
		return false;
	} );
};

AP.buscarArquivo = function ( url, alvo ) {
	var cache = AP.cache.arquivos = AP.cache.arquivos || {},
		chave = url + '|' + AP.carimbo( alvo ),
		pt = /\.pt$/.test( wt.servidor( url ) ),
		ordem = pt ? [ AP.consultarArquivoPt, AP.consultarWayback ] : [ AP.consultarWayback, AP.consultarArquivoPt ];

	if ( cache[ chave ] !== undefined ) {
		return Promise.resolve( cache[ chave ] );
	}
	return ordem.reduce( function ( p, f ) {
		return p.then( function ( achado ) {
			return achado || f( url, AP.carimbo( alvo ) ).catch( function () {
				return null;
			} );
		} );
	}, Promise.resolve( null ) ).then( function ( achado ) {
		cache[ chave ] = achado;
		return achado;
	} );
};

AP.estadoUrl = function ( url ) {
	var cache = AP.cache.estado = AP.cache.estado || {};

	if ( cache[ url ] !== undefined ) {
		return Promise.resolve( cache[ url ] );
	}
	return viaVerificador( '/estado?url=' + encodeURIComponent( url ) ).then( function ( r ) {
		var e = r && /^(?:viva|morta)$/.test( r.estado ) ? r.estado : 'incerta';

		cache[ url ] = e;
		return e;
	}, function () {
		return 'incerta';
	} );
};

function urlsDasCitacoes( texto, filtro ) {
	var lista = [];

	wt.listarPredefinicoes( texto ).forEach( function ( item ) {
		var p = item.pred,
			url;

		if ( !wt.ehCitacao( p.nome() ) ) {
			return;
		}
		url = wt.semMarcadores( p.preenchido( P.url ) ).trim();
		if ( !/^https?:\/\//i.test( url ) || wt.ehArquivo( url ) ) {
			return;
		}
		if ( filtro( p, url ) ) {
			lista.push( { url: url, alvo: dataAlvo( p ) } );
		}
	} );
	return lista.filter( function ( x, i ) {
		return lista.findIndex( function ( y ) {
			return y.url === x.url;
		} ) === i;
	} );
}

AP.registrar( {
	id: 'urlmorta',
	grupo: 'arquivo',
	ordem: 16,
	executar: function ( ctx ) {
		ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			var antes = p.toString(),
				status = p.parte( P.urlstatus ),
				morta = p.parte( P.urlmorta ),
				novo;

			if ( morta && !morta.posicional ) {
				novo = normalizarValor( morta.valor );
				if ( novo && novo !== morta.valor.trim() ) {
					p.definir( P.urlmorta, novo );
				}
				if ( morta.nome !== 'urlmorta' && /^(?:dead-?url)$/.test( morta.nome ) ) {
					p.renomear( morta, 'urlmorta' );
				}
			}
			if ( status ) {
				var v = status.valor.trim().toLowerCase(),
					equiv = v === 'live' ? 'não' : v === 'dead' ? 'sim' : /^(?:unfit|usurped|bot: unknown)$/.test( v ) ? v : null;

				if ( equiv ) {
					if ( !morta ) {
						p.renomear( status, 'urlmorta' );
						p.definir( P.urlmorta, equiv );
					} else if ( ( situacao( p ) === 'viva' ) === ( equiv === 'não' ) ) {
						p.remover( status );
					} else {
						ctx.sinalizar( 'urlmorta', AP.msg( 'sinal-urlmorta-conflito', morta.valor.trim(), v ), antes );
					}
				}
			}
			var depois = p.toString();

			if ( depois !== antes ) {
				ctx.alterar( 'urlmorta', antes, depois );
				return depois;
			}
		} );

		if ( !ctx.config.verificador ) {
			return;
		}
		var lista = urlsDasCitacoes( ctx.texto, function () {
				return true;
			} ),
			n = AP.cota( ctx, lista.length );

		if ( n < lista.length ) {
			ctx.aviso( 'urlmorta', AP.msg( 'aviso-limite-consultas', n, lista.length ) );
		}
		lista = lista.slice( 0, n );
		if ( !lista.length ) {
			return;
		}
		ctx.progresso( AP.msg( 'ap-progresso-verificando', lista.length ) );
		return AP.emParalelo( lista, ctx.config.paralelo, function ( x ) {
			return AP.estadoUrl( x.url );
		} ).then( function ( estados ) {
			var mapa = {};

			lista.forEach( function ( x, i ) {
				mapa[ x.url ] = estados[ i ];
			} );
			ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
				if ( !wt.ehCitacao( p.nome() ) ) {
					return;
				}
				var url = wt.semMarcadores( p.preenchido( P.url ) ).trim(),
					e = mapa[ url ],
					sit = situacao( p ),
					antes = p.toString(),
					valorAtual = ( p.valor( P.urlmorta ) || '' ).trim().toLowerCase();

				if ( !e || e === 'incerta' || /^(?:unfit|usurped)$/.test( valorAtual ) ) {
					return;
				}
				if ( e === 'viva' && sit === 'morta' && p.preenchido( P.arquivourl ) ) {
					p.definir( P.urlmorta, 'não' );
				} else if ( e === 'morta' && sit !== 'morta' ) {
					p.definir( P.urlmorta, 'sim' );
				} else {
					return;
				}
				var depois = p.toString();

				ctx.alterar( 'urlmorta', antes, depois, e === 'viva' ? AP.msg( 'detalhe-ligacao-voltou' ) : AP.msg( 'detalhe-ligacao-morta' ) );
				return depois;
			} );
		} );
	}
} );

var LIGACAO_INATIVA = /\{\{\s*(?:ligação inativa|ligação inactiva|dead link|link morto|ligação quebrada|link quebrado|ligacao inativa)\s*(?:\|[^{}]*)?\}\}/i;

AP.registrar( {
	id: 'buscar-arquivo',
	grupo: 'arquivo',
	ordem: 17,
	rede: true,
	executar: function ( ctx ) {
		var marcadas = {};

		wt.refs( ctx.texto ).forEach( function ( r ) {
			if ( r.conteudo && LIGACAO_INATIVA.test( r.conteudo ) ) {
				wt.listarPredefinicoes( r.conteudo ).forEach( function ( item ) {
					var u = wt.semMarcadores( item.pred.preenchido( P.url ) ).trim();

					if ( wt.ehCitacao( item.pred.nome() ) && u ) {
						marcadas[ u ] = true;
					}
				} );
				if ( !/\{\{\s*(?:citar|cite|citation)/i.test( r.conteudo ) ) {
					var semCit = wt.urls( r.conteudo ).filter( function ( u ) {
						return !wt.ehArquivo( u.url );
					} )[ 0 ];

					if ( semCit ) {
						marcadas[ '\u0000' + semCit.url ] = r.conteudo;
					}
				}
			}
		} );

		var lista = urlsDasCitacoes( ctx.texto, function ( p, url ) {
				return !p.preenchido( P.arquivourl ) && ( situacao( p ) === 'morta' || marcadas[ url ] ) &&
					!/^(?:unfit|usurped)$/i.test( ( p.valor( P.urlmorta ) || '' ).trim() );
			} ),
			soltas = Object.keys( marcadas ).filter( function ( k ) {
				return k.charAt( 0 ) === '\u0000';
			} ).map( function ( k ) {
				return { url: k.slice( 1 ), alvo: AP.hoje(), solta: marcadas[ k ] };
			} ),
			todas = lista.concat( soltas ),
			n = AP.cota( ctx, todas.length );

		if ( n < todas.length ) {
			ctx.aviso( 'buscar-arquivo', AP.msg( 'aviso-limite-consultas', n, todas.length ) );
		}
		todas = todas.slice( 0, n );
		if ( !todas.length ) {
			return;
		}
		ctx.progresso( AP.msg( 'ap-progresso-arquivos', todas.length ) );
		return AP.emParalelo( todas, ctx.config.paralelo, function ( x ) {
			return AP.buscarArquivo( x.url, x.alvo );
		} ).then( function ( achados ) {
			var mapa = {};

			todas.forEach( function ( x, i ) {
				var a = achados[ i ] && achados[ i ].url ? achados[ i ] : null;

				if ( x.solta ) {
					ctx.sinalizar( 'buscar-arquivo', a ? AP.msg( 'sinal-arquivo-ref-solta', x.url, a.url ) : AP.msg( 'sinal-sem-arquivo', x.url ), x.solta, a ? { url: a.url } : { url: x.url } );
				} else if ( a ) {
					mapa[ x.url ] = a;
				} else {
					ctx.sinalizar( 'buscar-arquivo', AP.msg( 'sinal-sem-arquivo', x.url ), x.url, { url: x.url } );
				}
			} );
			ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
				if ( !wt.ehCitacao( p.nome() ) || p.preenchido( P.arquivourl ) ) {
					return;
				}
				var url = wt.semMarcadores( p.preenchido( P.url ) ).trim(),
					a = mapa[ url ],
					antes = p.toString();

				if ( !a ) {
					return;
				}
				p.definir( P.arquivourl, a.url );
				p.definir( P.arquivodata, AP.formatarData( AP.dataDoCarimbo( a.carimbo ), formatoIso( p ) ) );
				p.definir( P.urlmorta, 'sim' );
				var depois = p.toString();

				ctx.alterar( 'buscar-arquivo', antes, depois, a.fonte );
				return depois;
			} );
			var trocas = [];

			wt.refs( ctx.texto ).forEach( function ( r ) {
				if ( !r.conteudo || !LIGACAO_INATIVA.test( r.conteudo ) ) {
					return;
				}
				var temArquivo = wt.listarPredefinicoes( r.conteudo ).some( function ( item ) {
					var u = wt.semMarcadores( item.pred.preenchido( P.url ) ).trim();

					return wt.ehCitacao( item.pred.nome() ) && mapa[ u ] && item.pred.preenchido( P.arquivourl );
				} );

				if ( temArquivo ) {
					var novoConteudo = r.conteudo.replace( new RegExp( '\\s*' + LIGACAO_INATIVA.source, 'gi' ), '' );

					trocas.push( { inicio: r.inicio, fim: r.fim, novo: r.bruto.replace( r.conteudo, novoConteudo ) } );
				}
			} );
			ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
		} );
	}
} );

var NAO_ARQUIVAR = /^https?:\/\/(?:(?:dx\.)?doi\.org|hdl\.handle\.net|(?:www\.)?google\.[a-z.]+\/search|books\.google\.|(?:www\.)?worldcat\.org|(?:www\.)?jstor\.org\/stable|arxiv\.org\/abs|(?:www\.)?ncbi\.nlm\.nih\.gov|pubmed\.ncbi|(?:www\.)?wikidata\.org)/i;

AP.registrar( {
	id: 'arquivar',
	grupo: 'arquivo',
	ordem: 18,
	rede: true,
	executar: function ( ctx ) {
		var lista = urlsDasCitacoes( ctx.texto, function ( p, url ) {
				return !p.preenchido( P.arquivourl ) && situacao( p ) !== 'morta' && !NAO_ARQUIVAR.test( url );
			} ),
			n = AP.cota( ctx, lista.length ),
			criterio = {};

		if ( n < lista.length ) {
			ctx.aviso( 'arquivar', AP.msg( 'aviso-limite-consultas', n, lista.length ) );
		}
		lista = lista.slice( 0, n );
		if ( !lista.length ) {
			return;
		}
		wt.listarPredefinicoes( ctx.texto ).forEach( function ( item ) {
			var p = item.pred,
				u = wt.semMarcadores( p.preenchido( P.url ) ).trim();

			if ( wt.ehCitacao( p.nome() ) && u && !criterio[ u ] ) {
				criterio[ u ] = {
					acesso: AP.lerData( p.valor( P.acessodata ) ),
					publicacao: AP.lerData( p.valor( P.data ) ) || AP.lerData( p.valor( P.ano ) )
				};
			}
		} );
		ctx.progresso( AP.msg( 'ap-progresso-arquivos', lista.length ) );
		return AP.emParalelo( lista, ctx.config.paralelo, function ( x ) {
			return AP.buscarArquivo( x.url, x.alvo );
		} ).then( function ( achados ) {
			var mapa = {},
				capturas = [];

			lista.forEach( function ( x, i ) {
				var a = achados[ i ] && achados[ i ].url ? achados[ i ] : null,
					c = criterio[ x.url ] || {},
					d = a && AP.dataDoCarimbo( a.carimbo ),
					serve = d && ( c.acesso ? AP.diasEntre( d, c.acesso ) <= ctx.config.diasCaptura :
						!c.publicacao || AP.compararDatas( d, c.publicacao ) >= 0 );

				if ( serve ) {
					mapa[ x.url ] = a;
				} else if ( ctx.config.pedirCaptura ) {
					capturas.push( x.url );
				}
			} );
			ctx.texto = wt.mapearPredefinicoes( ctx.texto, function ( p ) {
				if ( !wt.ehCitacao( p.nome() ) || p.preenchido( P.arquivourl ) ) {
					return;
				}
				var url = wt.semMarcadores( p.preenchido( P.url ) ).trim(),
					a = mapa[ url ],
					antes = p.toString();

				if ( !a || situacao( p ) === 'morta' ) {
					return;
				}
				p.definir( P.arquivourl, a.url );
				p.definir( P.arquivodata, AP.formatarData( AP.dataDoCarimbo( a.carimbo ), formatoIso( p ) ) );
				p.definir( P.urlmorta, 'não' );
				var depois = p.toString();

				ctx.alterar( 'arquivar', antes, depois, a.fonte );
				return depois;
			} );
			if ( capturas.length && !ctx.config.verificador ) {
				ctx.aviso( 'arquivar', AP.msg( 'aviso-captura-sem-verificador' ) );
			} else if ( capturas.length ) {
				capturas = capturas.slice( 0, 10 );
				return AP.emParalelo( capturas, 2, AP.pedirCaptura ).then( function ( ok ) {
					var pedidas = capturas.filter( function ( u, i ) {
						return ok[ i ] === true;
					} );

					if ( pedidas.length ) {
						ctx.sinalizar( 'arquivar', AP.msg( 'sinal-capturas-pedidas', pedidas.length ), '', { urls: pedidas } );
					}
					if ( pedidas.length < capturas.length ) {
						ctx.aviso( 'arquivar', AP.msg( 'aviso-captura-falhou', capturas.length - pedidas.length ) );
					}
				} );
			}
		} );
	}
} );

}() );
//</nowiki>
