// @target Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js
// AjustesPlus — núcleo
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

var AP = window.ajustesplus = window.ajustesplus || {};

AP.version = '0.1.1';

function estender( alvo ) {
	[].slice.call( arguments, 1 ).forEach( function ( o ) {
		Object.keys( o || {} ).forEach( function ( k ) {
			alvo[ k ] = o[ k ];
		} );
	} );
	return alvo;
}
AP.estender = estender;

AP.escaparRegex = function ( s ) {
	return String( s ).replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
};

AP.escaparHtml = function ( s ) {
	return String( s ).replace( /[&<>"']/g, function ( c ) {
		return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ c ];
	} );
};

AP.semAcentos = function ( s ) {
	return String( s ).normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' );
};

AP.normalizarTitulo = function ( t ) {
	var s = String( t ).replace( /_/g, ' ' ).replace( /\s+/g, ' ' ).trim();

	return s.charAt( 0 ).toUpperCase() + s.slice( 1 );
};

AP.resumirTrecho = function ( s, max ) {
	s = String( s ).replace( /\s+/g, ' ' ).trim();
	max = max || 140;
	return s.length > max ? s.slice( 0, max - 1 ) + '…' : s;
};

AP.padroes = {
	paginaDoc: 'Usuário:Hyperxzy/AjustesPlus',
	paginaFnf: 'Wikipédia:Fontes não confiáveis/Lista',
	paginaVeiculos: '',
	verificador: 'https://ajustesplus-ptwiki.toolforge.org',
	pedirCaptura: false,
	diasCaptura: 365,
	limiteConsultas: 80,
	paralelo: 4,
	tempoLimite: 15000,
	formatoMarcas: 'multiplos',
	minimoMarcas: 3,
	limiteEsboco: 5000,
	desligados: []
};

AP.config = estender( {}, AP.padroes, window.ajustesplusConfig || {} );

AP.mensagens = estender( {}, window.ajustesplusMensagens || {}, AP.mensagens || {} );

AP.msg = function ( chave ) {
	var args = [].slice.call( arguments, 1 ),
		t = Object.prototype.hasOwnProperty.call( AP.mensagens, chave ) ? AP.mensagens[ chave ] : '⧼' + chave + '⧽';

	return t.replace( /\$(\d+)/g, function ( m, n ) {
		var v = args[ n - 1 ];

		return v === undefined ? m : String( v );
	} );
};

AP.ajustes = AP.ajustes || [];

AP.registrar = function ( def ) {
	AP.ajustes = AP.ajustes.filter( function ( a ) {
		return a.id !== def.id;
	} );
	AP.ajustes.push( estender( { tipo: 'ajuste', ordem: 50, rede: false }, def ) );
	AP.ajustes.sort( function ( a, b ) {
		return a.ordem - b.ordem;
	} );
};

AP.ajuste = function ( id ) {
	return AP.ajustes.filter( function ( a ) {
		return a.id === id;
	} )[ 0 ];
};

AP.GRUPOS = [ 'arquivo', 'fontes', 'urls', 'refs', 'wikitexto', 'manutencao' ];

AP.rede = AP.rede || {};

function comTempoLimite( promessa, ms ) {
	return new Promise( function ( resolve, reject ) {
		var t = setTimeout( function () {
			reject( new Error( 'tempo esgotado' ) );
		}, ms );

		Promise.resolve( promessa ).then( function ( v ) {
			clearTimeout( t );
			resolve( v );
		}, function ( e ) {
			clearTimeout( t );
			reject( e );
		} );
	} );
}
AP.comTempoLimite = comTempoLimite;

if ( !AP.rede.api ) {
	AP.rede.api = function ( params ) {
		var api = new mw.Api(),
			tentar = function ( n ) {
				return Promise.resolve( api.get( estender( { formatversion: 2 }, params ) ) ).catch( function ( e ) {
					if ( n > 0 && /ratelimited|http/.test( String( e ) ) ) {
						return new Promise( function ( r ) {
							setTimeout( r, 2000 );
						} ).then( function () {
							return tentar( n - 1 );
						} );
					}
					throw e;
				} );
			};

		return tentar( 1 );
	};
}

if ( !AP.rede.json ) {
	AP.rede.json = function ( url ) {
		return comTempoLimite( fetch( url, { credentials: 'omit' } ), AP.config.tempoLimite ).then( function ( r ) {
			if ( r.status === 404 ) {
				return { _status: 404 };
			}
			if ( !r.ok ) {
				throw new Error( 'HTTP ' + r.status );
			}
			return r.text().then( AP.lerJson );
		} );
	};
}

AP.lerJson = function ( t ) {
	t = String( t ).trim();
	if ( !t ) {
		return null;
	}
	try {
		return JSON.parse( t );
	} catch ( e ) {
		return t.split( /\n+/ ).map( function ( l ) {
			try {
				return JSON.parse( l );
			} catch ( e2 ) {
				return null;
			}
		} ).filter( Boolean );
	}
};

if ( !AP.rede.texto ) {
	AP.rede.texto = function ( titulo ) {
		var url = mw.config.get( 'wgScript' ) + '?action=raw&title=' + encodeURIComponent( titulo );

		return comTempoLimite( fetch( url, { credentials: 'same-origin' } ), AP.config.tempoLimite ).then( function ( r ) {
			if ( !r.ok ) {
				throw new Error( 'HTTP ' + r.status );
			}
			return r.text();
		} );
	};
}

AP.emParalelo = function ( itens, n, fn ) {
	var resultados = new Array( itens.length ),
		i = 0;

	function proximo() {
		var j = i++;

		if ( j >= itens.length ) {
			return Promise.resolve();
		}
		return Promise.resolve().then( function () {
			return fn( itens[ j ], j );
		} ).then( function ( v ) {
			resultados[ j ] = v;
		}, function ( e ) {
			resultados[ j ] = { erro: e };
		} ).then( proximo );
	}

	return Promise.all( Array.apply( null, Array( Math.max( 1, Math.min( n, itens.length ) ) ) ).map( proximo ) ).then( function () {
		return resultados;
	} );
};

AP.cota = function ( ctx, n ) {
	ctx.consultas = ctx.consultas || 0;
	var livre = Math.max( 0, ctx.config.limiteConsultas - ctx.consultas ),
		dadas = Math.min( livre, n );

	ctx.consultas += dadas;
	return dadas;
};

AP.MESES = [ 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro' ];

var MESES_LER = {
	janeiro: 1, jan: 1, january: 1, fevereiro: 2, fev: 2, february: 2, feb: 2, 'março': 3, marco: 3, mar: 3, march: 3,
	abril: 4, abr: 4, april: 4, apr: 4, maio: 5, mai: 5, may: 5, junho: 6, jun: 6, june: 6, julho: 7, jul: 7, july: 7,
	agosto: 8, ago: 8, august: 8, aug: 8, setembro: 9, set: 9, september: 9, sep: 9, sept: 9, outubro: 10, out: 10,
	october: 10, oct: 10, novembro: 11, nov: 11, november: 11, dezembro: 12, dez: 12, december: 12, dec: 12
};

AP.lerData = function ( s ) {
	var m, mes;

	s = String( s || '' ).replace( /\[\[|\]\]/g, '' ).replace( /&nbsp;/g, ' ' ).trim().toLowerCase();
	if ( !s ) {
		return null;
	}
	if ( ( m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec( s ) ) ) {
		return valida( +m[ 1 ], +m[ 2 ], m[ 3 ] && +m[ 3 ] );
	}
	if ( ( m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec( s ) ) ) {
		return valida( +m[ 3 ], +m[ 2 ], +m[ 1 ] );
	}
	if ( ( m = /^(\d{1,2})(?:º|°|o)?\s*(?:de\s+)?([a-zç]+)\.?,?\s*(?:de\s+)?(\d{4})$/.exec( s ) ) && ( mes = MESES_LER[ m[ 2 ] ] ) ) {
		return valida( +m[ 3 ], mes, +m[ 1 ] );
	}
	if ( ( m = /^([a-zç]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec( s ) ) && ( mes = MESES_LER[ m[ 1 ] ] ) ) {
		return valida( +m[ 3 ], mes, +m[ 2 ] );
	}
	if ( ( m = /^([a-zç]+)\.?,?\s*(?:de\s+)?(\d{4})$/.exec( s ) ) && ( mes = MESES_LER[ m[ 1 ] ] ) ) {
		return valida( +m[ 2 ], mes );
	}
	if ( ( m = /^(\d{4})$/.exec( s ) ) ) {
		return valida( +m[ 1 ] );
	}
	return null;

	function valida( ano, mes2, dia ) {
		if ( mes2 && ( mes2 < 1 || mes2 > 12 ) ) {
			return null;
		}
		if ( dia && ( dia < 1 || dia > 31 ) ) {
			return null;
		}
		var r = { ano: ano };

		if ( mes2 ) {
			r.mes = mes2;
			if ( dia ) {
				r.dia = dia;
			}
		}
		return r;
	}
};

AP.compararDatas = function ( a, b ) {
	var campos = [ 'ano', 'mes', 'dia' ],
		i;

	for ( i = 0; i < campos.length; i++ ) {
		if ( a[ campos[ i ] ] === undefined || b[ campos[ i ] ] === undefined ) {
			return 0;
		}
		if ( a[ campos[ i ] ] !== b[ campos[ i ] ] ) {
			return a[ campos[ i ] ] < b[ campos[ i ] ] ? -1 : 1;
		}
	}
	return 0;
};

AP.hoje = function () {
	var d = AP._agora ? new Date( AP._agora ) : new Date();

	return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
};

function dois( n ) {
	return ( n < 10 ? '0' : '' ) + n;
}

AP.formatarData = function ( d, iso ) {
	if ( iso ) {
		return d.ano + ( d.mes ? '-' + dois( d.mes ) + ( d.dia ? '-' + dois( d.dia ) : '' ) : '' );
	}
	if ( d.dia ) {
		return d.dia + ' de ' + AP.MESES[ d.mes - 1 ] + ' de ' + d.ano;
	}
	if ( d.mes ) {
		return AP.MESES[ d.mes - 1 ] + ' de ' + d.ano;
	}
	return String( d.ano );
};

AP.dataDoCarimbo = function ( ts ) {
	var m = /^(\d{4})(\d{2})(\d{2})/.exec( String( ts ) );

	return m ? { ano: +m[ 1 ], mes: +m[ 2 ], dia: +m[ 3 ] } : null;
};

AP.carimbo = function ( d ) {
	return d.ano + dois( d.mes || 1 ) + dois( d.dia || 1 );
};

AP.diasEntre = function ( a, b ) {
	function ms( d ) {
		return Date.UTC( d.ano, ( d.mes || 1 ) - 1, d.dia || 1 );
	}
	return Math.abs( ms( a ) - ms( b ) ) / 86400000;
};

AP.cache = AP.cache || {};

AP.executar = function ( texto, opcoes ) {
	opcoes = opcoes || {};

	var desligados = ( opcoes.desligados || AP.config.desligados || [] ),
		mascara = AP.wt.mascarar( texto ),
		inicio = Date.now(),
		ctx = {
			texto: mascara.texto,
			original: mascara.texto,
			titulo: opcoes.titulo || '',
			itemWikidata: opcoes.itemWikidata || null,
			config: AP.config,
			cache: AP.cache,
			alteracoes: [],
			sinais: [],
			avisos: [],
			atual: null
		},
		ativos = AP.ajustes.filter( function ( a ) {
			return desligados.indexOf( a.id ) === -1 && ( !opcoes.somente || opcoes.somente.indexOf( a.id ) !== -1 );
		} );

	ctx.alterar = function ( id, antes, depois, detalhe ) {
		ctx.alteracoes.push( { ajuste: id, antes: antes, depois: depois, detalhe: detalhe || '' } );
	};
	ctx.sinalizar = function ( id, mensagem, trecho, extra ) {
		ctx.sinais.push( estender( { ajuste: id, mensagem: mensagem, trecho: trecho || '' }, extra || {} ) );
	};
	ctx.aviso = function ( id, mensagem ) {
		ctx.avisos.push( { ajuste: id, mensagem: mensagem } );
	};
	ctx.progresso = function ( m ) {
		if ( opcoes.progresso ) {
			opcoes.progresso( m, ctx.atual );
		}
	};

	var primeiro = ativos.filter( function ( a ) {
			return a.original;
		} ),
		depois = ativos.filter( function ( a ) {
			return !a.original;
		} );

	return primeiro.concat( depois ).reduce( function ( p, a ) {
		return p.then( function () {
			ctx.atual = a.id;
			ctx.progresso( AP.msg( 'ap-progresso', AP.msg( 'ajuste-' + a.id ) ) );
			return Promise.resolve().then( function () {
				return a.executar( ctx );
			} ).catch( function ( e ) {
				ctx.aviso( a.id, AP.msg( 'ap-erro-ajuste', String( e && e.message || e ) ) );
				if ( window.console && console.error ) {
					console.error( '[AjustesPlus] ' + a.id, e );
				}
			} );
		} );
	}, Promise.resolve() ).then( function () {
		var desm = function ( s ) {
			return mascara.desmascarar( String( s ) );
		};

		return {
			texto: desm( ctx.texto ),
			original: texto,
			alteracoes: ctx.alteracoes.map( function ( a ) {
				return estender( {}, a, { antes: desm( a.antes ), depois: desm( a.depois ) } );
			} ),
			sinais: ctx.sinais.map( function ( s ) {
				return estender( {}, s, { trecho: desm( s.trecho ), mensagem: desm( s.mensagem ) } );
			} ),
			avisos: ctx.avisos,
			duracao: Date.now() - inicio,
			desligados: desligados.slice()
		};
	} );
};

AP.contar = function ( resultado ) {
	var c = {};

	resultado.alteracoes.forEach( function ( a ) {
		c[ a.ajuste ] = ( c[ a.ajuste ] || 0 ) + 1;
	} );
	return c;
};

AP.resumo = function ( resultado ) {
	var c = AP.contar( resultado ),
		partes = AP.ajustes.filter( function ( a ) {
			return c[ a.id ];
		} ).map( function ( a ) {
			return AP.msg( 'resumo-' + a.id ) + ( c[ a.id ] > 1 ? ' (' + c[ a.id ] + ')' : '' );
		} );

	if ( !partes.length ) {
		return '';
	}
	return '[[' + AP.config.paginaDoc + '|AjustesPlus]]: ' + partes.join( ', ' );
};

AP.juntarResumo = function ( existente, novo ) {
	var limpo = String( existente || '' ).replace( /\s*(?:;\s*)?\[\[[^\]|]*\|AjustesPlus\]\]:[^;]*$/, '' ).trim();

	if ( !novo ) {
		return limpo;
	}
	return limpo ? limpo + '; ' + novo : novo;
};

}() );
//</nowiki>
