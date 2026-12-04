/**
 * AjustesPlus — núcleo
 *
 * Ajustes de manutenção para a Wikipédia em português, feitos só quando a
 * pessoa clica em "Ajustar". Inspirado no Ajustes.js de Dbastro e Luizdl
 * (Usuário:Dbastro/Ajustes.js); veja CREDITOS.md.
 *
 * Este arquivo define o espaço de nomes `ajustesplus`, a configuração, as
 * mensagens, o registro dos ajustes, a execução em sequência e o acesso à
 * rede. Os ajustes ficam nos outros arquivos e se registram com
 * `ajustesplus.registrar( { id, grupo, tipo, executar } )`.
 *
 * O motor não depende de jQuery nem de `mw` para carregar: os testes o rodam
 * no Node. `mw` só é usado quando um ajuste precisa da API.
 */
( function () {
'use strict';

var AP = window.ajustesplus = window.ajustesplus || {};

AP.version = '0.1.1';

/* ---------- utilidades gerais ---------- */

function estender( alvo ) {
	[].slice.call( arguments, 1 ).forEach( function ( o ) {
		Object.keys( o || {} ).forEach( function ( k ) {
			alvo[ k ] = o[ k ];
		} );
	} );
	return alvo;
}
AP.estender = estender;

/** Escapa um texto para usar numa expressão regular */
AP.escaparRegex = function ( s ) {
	return String( s ).replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
};

/** Escapa um texto para HTML */
AP.escaparHtml = function ( s ) {
	return String( s ).replace( /[&<>"']/g, function ( c ) {
		return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ c ];
	} );
};

/** Tira acentos e cedilha (para comparar "São Paulo" com "Sao Paulo") */
AP.semAcentos = function ( s ) {
	return String( s ).normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' );
};

/** Título no formato do MediaWiki: sem sublinhados, espaços simples, primeira letra maiúscula */
AP.normalizarTitulo = function ( t ) {
	var s = String( t ).replace( /_/g, ' ' ).replace( /\s+/g, ' ' ).trim();

	return s.charAt( 0 ).toUpperCase() + s.slice( 1 );
};

/** Encurta um texto para mostrar no painel */
AP.resumirTrecho = function ( s, max ) {
	s = String( s ).replace( /\s+/g, ' ' ).trim();
	max = max || 140;
	return s.length > max ? s.slice( 0, max - 1 ) + '…' : s;
};

/* ---------- configuração ---------- */

AP.padroes = {
	// Página de documentação, usada no resumo de edição
	paginaDoc: 'Usuário:Hyperxzy/AjustesPlus',
	// Lista de fontes não confiáveis lida ao vivo (tabela de WP:FNF)
	paginaFnf: 'Wikipédia:Fontes não confiáveis/Lista',
	// Página JSON opcional com veículos extras (mesmo formato de AP.veiculos)
	paginaVeiculos: '',
	// Endereço do verificador de ligações no Toolforge (servicos/verificador); vazio = sem verificador
	verificador: 'https://ajustesplus-ptwiki.toolforge.org',
	// Pede ao Internet Archive para capturar as páginas sem arquivo
	pedirCaptura: false,
	// Arquivo preventivo: aceita capturas até este número de dias da data de acesso
	diasCaptura: 365,
	// Quantas URLs consultar, no máximo, por execução (arquivo, verificador)
	limiteConsultas: 80,
	// Quantas consultas ao mesmo tempo
	paralelo: 4,
	// Tempo máximo de cada consulta externa, em milissegundos
	tempoLimite: 15000,
	// Formato ao juntar marcas: 'multiplos' ({{Múltiplos problemas}}) ou 'multitag' ({{Multitag}})
	formatoMarcas: 'multiplos',
	// Mínimo de marcas no topo para juntar
	minimoMarcas: 3,
	// {{Esboço}} é sinalizado acima deste número de caracteres de prosa
	limiteEsboco: 5000,
	// Ajustes desligados pela pessoa (ids)
	desligados: []
};

AP.config = estender( {}, AP.padroes, window.ajustesplusConfig || {} );

/* ---------- mensagens ---------- */

AP.mensagens = estender( {}, window.ajustesplusMensagens || {}, AP.mensagens || {} );

/**
 * Mensagem da interface, com $1, $2… trocados pelos argumentos.
 * Chave ausente aparece entre ⧼ ⧽, como no MediaWiki.
 */
AP.msg = function ( chave ) {
	var args = [].slice.call( arguments, 1 ),
		t = Object.prototype.hasOwnProperty.call( AP.mensagens, chave ) ? AP.mensagens[ chave ] : '⧼' + chave + '⧽';

	return t.replace( /\$(\d+)/g, function ( m, n ) {
		var v = args[ n - 1 ];

		return v === undefined ? m : String( v );
	} );
};

/* ---------- registro dos ajustes ---------- */

/**
 * Cada ajuste:
 *   id        identificador (também a chave das mensagens "ajuste-<id>" e "ajuste-<id>-desc")
 *   grupo     'arquivo' | 'fontes' | 'urls' | 'refs' | 'wikitexto' | 'manutencao'
 *   tipo      'ajuste' (muda o texto) ou 'sinal' (só aponta)
 *   ordem     número; menor roda antes
 *   rede      true se consulta a rede
 *   original  true se roda sobre o texto original, antes de todos (ex.: rastro de IA)
 *   executar  function ( ctx ) → undefined | Promise
 */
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

/* ---------- rede ---------- */

/**
 * Tudo o que sai para a rede passa por aqui, para que os testes troquem
 * por respostas fixas: AP.rede.api, AP.rede.json, AP.rede.texto (e, nos outros
 * arquivos, AP.rede.citoid, AP.rede.doi, AP.rede.p18).
 *
 * A política de segurança (CSP) da Wikipédia só deixa os scripts falarem com
 * alguns sites: a própria wiki, *.wikidata.org, archive.org, doi.org e
 * *.toolforge.org, entre outros. O que fica de fora passa pelo verificador.
 */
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
	/** GET na API da própria wiki (mw.Api), com nova tentativa após HTTP 429 */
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
	/** JSON de outro site (CORS) */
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

/** JSON ou JSON por linha (uma resposta do CDX vira uma lista) */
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
	/** Texto de uma página da wiki (action=raw), com cache do navegador */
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

/**
 * Roda `fn` sobre os itens com no máximo `n` ao mesmo tempo; a promessa
 * resolve com os resultados na mesma ordem (erros viram { erro }).
 */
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

/**
 * Limite de consultas externas por execução (AP.config.limiteConsultas), dividido
 * entre os ajustes: devolve quantas das `n` pedidas ainda cabem.
 */
AP.cota = function ( ctx, n ) {
	ctx.consultas = ctx.consultas || 0;
	var livre = Math.max( 0, ctx.config.limiteConsultas - ctx.consultas ),
		dadas = Math.min( livre, n );

	ctx.consultas += dadas;
	return dadas;
};

/* ---------- datas ---------- */

AP.MESES = [ 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro' ];

var MESES_LER = {
	janeiro: 1, jan: 1, january: 1, fevereiro: 2, fev: 2, february: 2, feb: 2, 'março': 3, marco: 3, mar: 3, march: 3,
	abril: 4, abr: 4, april: 4, apr: 4, maio: 5, mai: 5, may: 5, junho: 6, jun: 6, june: 6, julho: 7, jul: 7, july: 7,
	agosto: 8, ago: 8, august: 8, aug: 8, setembro: 9, set: 9, september: 9, sep: 9, sept: 9, outubro: 10, out: 10,
	october: 10, oct: 10, novembro: 11, nov: 11, november: 11, dezembro: 12, dez: 12, december: 12, dec: 12
};

/**
 * Lê uma data de citação. Devolve { ano, mes, dia } (mes e dia podem faltar)
 * ou null. Aceita "5 de março de 2020", "1º de março de 2020", "março de 2020",
 * "2020-03-05", "2020-03", "2020", "05/03/2020", "March 5, 2020", "5 March 2020".
 */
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

/**
 * Compara duas datas na precisão que as duas têm: -1, 0 ou 1.
 * "2020" e "5 de março de 2020" são iguais (0).
 */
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

/** Data por extenso ("5 de março de 2020") ou ISO ("2020-03-05") */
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

/** Data de um carimbo do Wayback (20150101123456) */
AP.dataDoCarimbo = function ( ts ) {
	var m = /^(\d{4})(\d{2})(\d{2})/.exec( String( ts ) );

	return m ? { ano: +m[ 1 ], mes: +m[ 2 ], dia: +m[ 3 ] } : null;
};

/** Carimbo AAAAMMDD de uma data (o que faltar vira 01) */
AP.carimbo = function ( d ) {
	return d.ano + dois( d.mes || 1 ) + dois( d.dia || 1 );
};

/** Diferença em dias entre duas datas completas (aproximada para datas parciais) */
AP.diasEntre = function ( a, b ) {
	function ms( d ) {
		return Date.UTC( d.ano, ( d.mes || 1 ) - 1, d.dia || 1 );
	}
	return Math.abs( ms( a ) - ms( b ) ) / 86400000;
};

/* ---------- execução ---------- */

/**
 * Contexto passado a cada ajuste:
 *   ctx.texto           texto atual, com as zonas protegidas mascaradas
 *   ctx.titulo          título da página
 *   ctx.config          AP.config
 *   ctx.alterar( id, antes, depois, detalhe )  registra uma alteração (para o painel e o resumo)
 *   ctx.sinalizar( id, mensagem, trecho, extra ) registra uma sinalização
 *   ctx.aviso( id, mensagem )                  problema não fatal (ex.: serviço fora do ar)
 *   ctx.progresso( mensagem )
 *   ctx.cache           objeto que sobrevive entre execuções da mesma página
 */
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

	// Os que leem o texto original rodam primeiro, sobre o texto ainda intocado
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

/** Conta as alterações por ajuste: { id: n } */
AP.contar = function ( resultado ) {
	var c = {};

	resultado.alteracoes.forEach( function ( a ) {
		c[ a.ajuste ] = ( c[ a.ajuste ] || 0 ) + 1;
	} );
	return c;
};

/** Resumo de edição: "[[Usuário:…/AjustesPlus|AjustesPlus]]: rastreadores (3), …" */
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

/** Junta o resumo do AjustesPlus ao que a pessoa já escreveu (trocando o de uma execução anterior) */
AP.juntarResumo = function ( existente, novo ) {
	var limpo = String( existente || '' ).replace( /\s*(?:;\s*)?\[\[[^\]|]*\|AjustesPlus\]\]:[^;]*$/, '' ).trim();

	if ( !novo ) {
		return limpo;
	}
	return limpo ? limpo + '; ' + novo : novo;
};

}() );
