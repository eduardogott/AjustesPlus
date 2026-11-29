/**
 * AjustesPlus — ligações e wikitexto
 *
 * - ligacoes-codificadas: [[Fo%C3%A3o]] → [[Foão]]
 * - ligacoes: [[Foo|Foo]] → [[Foo]], [[Foo|Foos]] → [[Foo]]s, sublinhados e espaços
 *   no alvo, ligação externa para a pt.wikipedia → ligação interna, ligação para a
 *   própria página → texto
 * - ligacoes-caixa: ligação vermelha que existe com outra caixa ou acentuação
 * - sobreligacao: o mesmo alvo ligado de novo na prosa (fica a primeira ligação da
 *   introdução e a primeira do corpo)
 * - cabecalhos: negrito, dois-pontos final, ligações e "=" desiguais nos títulos de
 *   seção; seção vazia repetida
 * - interwikis: [[en:…]] locais, quando a página já tem item no Wikidata
 * - categorias: categoria repetida
 * - opcoes-imagem: opções vazias, repetidas e "px" malformado em [[Ficheiro:…]]
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt;

/* ---------- línguas (interwikis) ---------- */

// Prefixos de interlíngua da Wikipédia; a lista completa vem da API quando possível
AP.LINGUAS = ( 'aa ab ace ady af ak als alt am ami an ang anp ar arc ary arz as ast atj av avk awa ay az azb ba ban bar bat-smg bbc bcl be be-tarask ' +
	'be-x-old bew bg bh bi bjn blk bm bn bo bpy br bs bug bxr ca cbk-zam cdo ce ceb ch cho chr chy ckb co cr crh cs csb cu cv cy da dag de dga din diq dsb ' +
	'dtp dty dv dz ee el eml en eo es et eu ext fa fat ff fi fiu-vro fj fo fon fr frp frr fur fy ga gag gan gcr gd gl glk gn gom gor got gpe gu guc gur guw ' +
	'gv ha hak haw he hi hif ho hr hsb ht hu hy hyw hz ia iba id ie ig igl ii ik ilo inh io is it iu ja jam jbo jv ka kaa kab kbd kbp kcg kg kge ki kj kk kl ' +
	'km kn knc ko koi kr krc ks ksh ku kus kv kw ky la lad lb lbe lez lfn lg li lij lld lmo ln lo lrc lt ltg lv mad mai map-bms mdf mg mh mhr mi min mk ml mn ' +
	'mni mnw mos mr mrj ms mt mus mwl my myv mzn na nah nan nap nds nds-nl ne new ng nia nl nn no nov nqo nr nrm nso nup nv ny oc olo om or os pa pag pam ' +
	'pap pcd pcm pdc pfl pi pih pl pms pnb pnt ps pwn qu rm rmy rn ro roa-rup roa-tara rsk ru rue rw sa sah sat sc scn sco sd se sg sh shi shn si simple ' +
	'sk skr sl sm smn sn so sq sr srn ss st stq su sv sw syl szl szy ta tay tcy tdd te tet tg th ti tig tk tl tly tn to tpi tr trv ts tt tum tw ty tyv udm ' +
	'ug uk ur uz ve vec vep vi vls vo wa war wo wuu xal xh xmf yi yo yue za zea zgh zh zh-classical zh-min-nan zh-yue zu' ).split( ' ' );

/** Lista de prefixos de interlíngua (da API, guardada por uma semana; senão a fixa) */
AP.obterLinguas = function () {
	var chave = 'ajustesplus-linguas',
		guardada;

	if ( AP.cache.linguas ) {
		return Promise.resolve( AP.cache.linguas );
	}
	try {
		guardada = window.mw && mw.storage && JSON.parse( mw.storage.get( chave ) || 'null' );
	} catch ( e ) {
		guardada = null;
	}
	if ( guardada && guardada.ate > Date.now() && Array.isArray( guardada.lista ) ) {
		AP.cache.linguas = guardada.lista;
		return Promise.resolve( guardada.lista );
	}
	return AP.rede.api( { action: 'query', meta: 'siteinfo', siprop: 'interwikimap', sifilteriw: 'local' } ).then( function ( r ) {
		var lista = ( ( r.query || {} ).interwikimap || [] ).filter( function ( iw ) {
			return iw.language;
		} ).map( function ( iw ) {
			return iw.prefix.toLowerCase();
		} );

		lista = lista.length > 100 ? lista : AP.LINGUAS;
		AP.cache.linguas = lista;
		try {
			if ( window.mw && mw.storage ) {
				mw.storage.set( chave, JSON.stringify( { ate: Date.now() + 7 * 86400000, lista: lista } ) );
			}
		} catch ( e ) {}
		return lista;
	}, function () {
		AP.cache.linguas = AP.LINGUAS;
		return AP.LINGUAS;
	} );
};

/* ---------- ligações simples ---------- */

// [[alvo]] ou [[alvo|texto]] sem colchetes dentro (as de dentro das legendas também casam)
var reLigacao = /\[\[([^[\]{}|\n\u007f]+)(?:\|((?:[^[\]\n]|\[(?!\[)|\](?!\]))*))?\]\]/g,
	TRILHA = /^[a-záâãàéêẽíóôõúüçq̃ű]+/;

/** Percorre as ligações simples; fn( alvo, texto|null, bruto, posicao ) devolve a substituição ou undefined */
function trocarLigacoes( texto, fn ) {
	return texto.replace( reLigacao, function ( bruto, alvo, rotulo, pos ) {
		var r = fn( alvo, rotulo === undefined ? null : rotulo, bruto, pos );

		return typeof r === 'string' ? r : bruto;
	} );
}
AP.trocarLigacoes = trocarLigacoes;

/** Primeira letra sem diferença de caixa (como o MediaWiki compara títulos) */
function iguaisTitulo( a, b ) {
	return AP.normalizarTitulo( a ) === AP.normalizarTitulo( b );
}

/** Intervalos [ inicio, fim ] das refs, para saber se uma posição está dentro de uma */
function intervalosRefs( texto ) {
	return wt.refs( texto ).map( function ( r ) {
		return [ r.inicio, r.fim ];
	} );
}

function dentro( pos, intervalos ) {
	return intervalos.some( function ( i ) {
		return pos >= i[ 0 ] && pos < i[ 1 ];
	} );
}

AP.registrar( {
	id: 'ligacoes-codificadas',
	grupo: 'wikitexto',
	ordem: 30,
	executar: function ( ctx ) {
		return AP.obterLinguas().then( function ( linguas ) {
			ctx.texto = trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto ) {
				var dec;

				if ( !/%[0-9A-Fa-f]{2}/.test( alvo ) || wt.nsDe( alvo, linguas ) === 'interlingua' ) {
					return;
				}
				try {
					dec = decodeURIComponent( alvo );
				} catch ( e ) {
					return;
				}
				if ( /[[\]{}|<>\u0000-\u001f]/.test( dec ) ) {
					return;
				}
				var novo = '[[' + dec + ( rotulo !== null ? '|' + rotulo : '' ) + ']]';

				ctx.alterar( 'ligacoes-codificadas', bruto, novo );
				return novo;
			} );
		} );
	}
} );

AP.registrar( {
	id: 'ligacoes',
	grupo: 'wikitexto',
	ordem: 31,
	executar: function ( ctx ) {
		return AP.obterLinguas().then( function ( linguas ) {
			var refs = intervalosRefs( ctx.texto ),
				titulo = ctx.titulo ? AP.normalizarTitulo( ctx.titulo ) : null;

			// Ligação externa para a pt.wikipedia → interna (fora das refs, que são outro caso: fonte circular)
			ctx.texto = ctx.texto.replace( /\[https?:\/\/pt\.(?:m\.)?wikipedia\.org\/wiki\/([^\s\]?#]+)(#[^\s\]]*)?(?:\s+([^\]\n]*))?\]/gi, function ( m, t, ancora, rot, pos ) {
				var dec;

				if ( dentro( pos, refs ) ) {
					return m;
				}
				try {
					dec = decodeURIComponent( t ).replace( /_/g, ' ' );
				} catch ( e ) {
					return m;
				}
				if ( /[[\]{}|<>]/.test( dec ) ) {
					return m;
				}
				var alvo = dec + ( ancora ? decodeURIComponent( ancora ).replace( /_/g, ' ' ) : '' ),
					novo = rot && rot.trim() && !iguaisTitulo( rot.trim(), alvo ) ? '[[' + alvo + '|' + rot.trim() + ']]' : '[[' + alvo + ']]';

				ctx.alterar( 'ligacoes', m, novo );
				return novo;
			} );

			ctx.texto = trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto ) {
				if ( wt.nsDe( alvo, linguas ) !== 'principal' || /^\s*:/.test( alvo ) ) {
					return;
				}
				var limpo = alvo.replace( /_/g, ' ' ).replace( /\s+/g, ' ' ).trim(),
					novo;

				// Ligação para a própria página
				if ( titulo && limpo.indexOf( '#' ) === -1 && iguaisTitulo( limpo, titulo ) ) {
					novo = rotulo !== null && rotulo.trim() ? rotulo : limpo;
				} else if ( rotulo === null ) {
					novo = limpo !== alvo ? '[[' + limpo + ']]' : null;
				} else if ( !rotulo.trim() || /\n/.test( rotulo ) ) {
					return; // [[Foo|]] (truque do "|") ou rótulo estranho: não mexe
				} else if ( limpo.indexOf( '#' ) === -1 && iguaisTitulo( limpo, rotulo ) && rotulo === rotulo.trim() ) {
					novo = '[[' + rotulo + ']]';
				} else if ( limpo.indexOf( '#' ) === -1 && rotulo.length > limpo.length && iguaisTitulo( rotulo.slice( 0, limpo.length ), limpo ) &&
					TRILHA.test( rotulo.slice( limpo.length ) ) && TRILHA.exec( rotulo.slice( limpo.length ) )[ 0 ] === rotulo.slice( limpo.length ) ) {
					novo = '[[' + rotulo.slice( 0, limpo.length ) + ']]' + rotulo.slice( limpo.length );
				} else if ( limpo !== alvo ) {
					novo = '[[' + limpo + '|' + rotulo + ']]';
				}
				if ( novo && novo !== bruto ) {
					ctx.alterar( 'ligacoes', bruto, novo );
					return novo;
				}
			} );
		} );
	}
} );

/* ---------- caixa e acento ---------- */

/** Passa os acentos de `modelo` para `texto`, mantendo a caixa de `texto` (mesmo tamanho) */
AP.transferirAcentos = function ( texto, modelo ) {
	var t = Array.from( texto ),
		m = Array.from( modelo );

	if ( t.length !== m.length ) {
		return null;
	}
	return t.map( function ( c, i ) {
		var base = AP.semAcentos( c ).toLowerCase(),
			alvo = m[ i ];

		if ( AP.semAcentos( alvo ).toLowerCase() !== base ) {
			return c;
		}
		return c === c.toUpperCase() && c !== c.toLowerCase() ? alvo.toUpperCase() : alvo.toLowerCase();
	} ).join( '' );
};

function dobrar( s ) {
	return AP.semAcentos( String( s ).replace( /_/g, ' ' ).replace( /\s+/g, ' ' ).trim() ).toLowerCase();
}

AP.registrar( {
	id: 'ligacoes-caixa',
	grupo: 'wikitexto',
	ordem: 32,
	rede: true,
	executar: function ( ctx ) {
		return AP.obterLinguas().then( function ( linguas ) {
			var alvos = {};

			trocarLigacoes( ctx.texto, function ( alvo ) {
				var a = alvo.replace( /_/g, ' ' ).trim();

				if ( wt.nsDe( a, linguas ) === 'principal' && !/^:|#|%|\u007f/.test( a ) && a ) {
					alvos[ AP.normalizarTitulo( a ) ] = true;
				}
			} );
			var lista = Object.keys( alvos ),
				lotes = [];

			for ( var i = 0; i < lista.length; i += 50 ) {
				lotes.push( lista.slice( i, i + 50 ) );
			}
			if ( !lotes.length ) {
				return;
			}
			ctx.progresso( AP.msg( 'ap-progresso-ligacoes', lista.length ) );
			return Promise.all( lotes.map( function ( lote ) {
				return AP.rede.api( { action: 'query', titles: lote.join( '|' ) } ).then( function ( r ) {
					var norm = {};

					( ( r.query || {} ).normalized || [] ).forEach( function ( n ) {
						norm[ n.to ] = n.from;
					} );
					return ( ( r.query || {} ).pages || [] ).filter( function ( p ) {
						return p.missing !== undefined && p.ns === 0;
					} ).map( function ( p ) {
						return norm[ p.title ] || p.title;
					} );
				}, function () {
					return [];
				} );
			} ) ).then( function ( listas ) {
				var faltando = [].concat.apply( [], listas ).map( AP.normalizarTitulo ),
					cabe = AP.cota( ctx, faltando.length );

				faltando = faltando.slice( 0, cabe );
				return AP.emParalelo( faltando, ctx.config.paralelo, function ( t ) {
					return AP.rede.api( { action: 'query', list: 'search', srsearch: t, srwhat: 'nearmatch', srnamespace: 0, srlimit: 1 } ).then( function ( r ) {
						var achado = ( ( r.query || {} ).search || [] )[ 0 ];

						return achado && dobrar( achado.title ) === dobrar( t ) && achado.title !== t ? achado.title : null;
					}, function () {
						return null;
					} );
				} ).then( function ( achados ) {
					var certo = {};

					faltando.forEach( function ( t, j ) {
						if ( typeof achados[ j ] === 'string' ) {
							certo[ t ] = achados[ j ];
						}
					} );
					ctx.texto = trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto ) {
						var a = alvo.replace( /_/g, ' ' ).trim(),
							c = certo[ AP.normalizarTitulo( a ) ],
							novo;

						if ( !c ) {
							return;
						}
						if ( rotulo !== null ) {
							novo = '[[' + c + '|' + rotulo + ']]';
						} else {
							// Só acento diferente: o texto ganha os acentos; caixa diferente: o texto fica como estava
							var soAcento = a.toLowerCase() !== c.toLowerCase() && AP.semAcentos( a ).toLowerCase() === AP.semAcentos( c ).toLowerCase(),
								rot = soAcento ? AP.transferirAcentos( a, c ) || a : a;

							novo = iguaisTitulo( rot, c ) ? '[[' + rot + ']]' : '[[' + c + '|' + rot + ']]';
						}
						ctx.alterar( 'ligacoes-caixa', bruto, novo );
						return novo;
					} );
				} );
			} );
		} );
	}
} );

/* ---------- sobreligação ---------- */

var SECOES_LISTA = /^(?:ver também|veja também|ligações externas|links externos|bibliografia|leitura adicional|leituras adicionais|notas|referências|notas e referências|fontes|filmografia|discografia|obras|publicações|prêmios|prémios|prêmios e indicações|prémios e nomeações)$/i;

/** Intervalos que não são prosa: predefinições, refs, tabelas, galerias, cabeçalhos, listas, legendas de arquivo e seções de listas */
function naoProsa( texto, linguas ) {
	var ints = [],
		m,
		re;

	wt.acharPredefinicoes( texto ).forEach( function ( r ) {
		ints.push( [ r.inicio, r.fim ] );
	} );
	wt.refs( texto ).forEach( function ( r ) {
		ints.push( [ r.inicio, r.fim ] );
	} );
	wt.ligacoes( texto ).forEach( function ( l ) {
		var ns = wt.nsDe( l.alvo, linguas );

		if ( ns === 'arquivo' || ns === 'categoria' ) {
			ints.push( [ l.inicio, l.fim ] );
		}
	} );
	re = /<gallery\b[\s\S]*?<\/gallery\s*>|<(?:blockquote|poem)\b[\s\S]*?<\/(?:blockquote|poem)\s*>/gi;
	while ( ( m = re.exec( texto ) ) ) {
		ints.push( [ m.index, m.index + m[ 0 ].length ] );
	}
	// Linhas: cabeçalhos, listas, tabelas
	var pos = 0,
		profTabela = 0,
		secaoLista = false;

	texto.split( '\n' ).forEach( function ( linha ) {
		var fim = pos + linha.length,
			h = /^(=+)\s*(.*?)\s*\1\s*$/.exec( linha );

		if ( h ) {
			secaoLista = SECOES_LISTA.test( h[ 2 ].replace( /'''?/g, '' ) );
		}
		if ( /^\s*\{\|/.test( linha ) ) {
			profTabela++;
		}
		if ( h || profTabela > 0 || /^[*#:;]/.test( linha ) || secaoLista ) {
			ints.push( [ pos, fim ] );
		}
		if ( /^\s*\|\}/.test( linha ) && profTabela > 0 ) {
			profTabela--;
		}
		pos = fim + 1;
	} );
	return ints;
}

AP.registrar( {
	id: 'sobreligacao',
	grupo: 'wikitexto',
	ordem: 34,
	executar: function ( ctx ) {
		return AP.obterLinguas().then( function ( linguas ) {
			var excluir = naoProsa( ctx.texto, linguas ),
				primeiroCab = wt.cabecalhos( ctx.texto )[ 0 ],
				fimIntro = primeiroCab ? primeiroCab.inicio : ctx.texto.length,
				vistosIntro = {},
				vistosCorpo = {};

			ctx.texto = trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto, pos ) {
				if ( dentro( pos, excluir ) || wt.nsDe( alvo, linguas ) !== 'principal' || /^\s*:/.test( alvo ) ) {
					return;
				}
				var chave = AP.normalizarTitulo( alvo ),
					vistos = pos < fimIntro ? vistosIntro : vistosCorpo;

				if ( !vistos[ chave ] ) {
					vistos[ chave ] = true;
					return;
				}
				var novo = rotulo !== null && rotulo.trim() ? rotulo : alvo.trim();

				ctx.alterar( 'sobreligacao', bruto, novo );
				return novo;
			} );
		} );
	}
} );

/* ---------- cabeçalhos ---------- */

/** Texto de um título de seção sem negrito, sem dois-pontos final e sem ligações */
AP.limparTituloSecao = function ( t ) {
	var m = /^(\s*)([\s\S]*?)(\s*)$/.exec( t ),
		meio = m[ 2 ]
			.replace( /'''''([^']+)'''''/g, "''$1''" )
			.replace( /'''([^']+?)'''/g, '$1' )
			.replace( /\[\[(?!\s*(?:ficheiro|arquivo|imagem|file|image|categoria|category)\s*:)(?:[^\]|]*\|)?([^\]]*)\]\]/gi, '$1' )
			.replace( /\s*:\s*$/, '' );

	return m[ 1 ] + meio + m[ 3 ];
};

AP.registrar( {
	id: 'cabecalhos',
	grupo: 'wikitexto',
	ordem: 35,
	executar: function ( ctx ) {
		var cabs = wt.cabecalhos( ctx.texto ),
			trocas = [];

		// 1. Cada título
		cabs.forEach( function ( c ) {
			var nivel = c.nivel,
				texto = AP.limparTituloSecao( c.texto ),
				marcas = '='.repeat( nivel ),
				// "== X ===": o MediaWiki usa o menor nível e mostra o "=" que sobra; corrige para o menor
				novo = marcas + texto + marcas + c.resto;

			if ( nivel === 1 ) {
				ctx.sinalizar( 'cabecalhos', AP.msg( 'sinal-cabecalho-nivel1', c.texto.trim() ), c.bruto );
			}
			if ( novo !== c.bruto && wt.semMarcadores( texto ).trim() ) {
				trocas.push( { inicio: c.inicio, fim: c.fim, novo: novo } );
				ctx.alterar( 'cabecalhos', c.bruto, novo );
			}
		} );
		ctx.texto = wt.substituirTrechos( ctx.texto, trocas );

		// 2. Seção vazia com o mesmo título de outra do mesmo nível: sai a vazia
		cabs = wt.cabecalhos( ctx.texto );
		var porTitulo = {},
			remover = [];

		cabs.forEach( function ( c, i ) {
			var prox = cabs[ i + 1 ],
				corpo = ctx.texto.slice( c.fim, prox ? prox.inicio : ctx.texto.length ),
				vazia = !wt.semMarcadores( corpo ).trim() && ( !prox || prox.nivel <= c.nivel ),
				chave = c.nivel + '\u0001' + wt.semMarcadores( c.texto ).trim().toLowerCase();

			( porTitulo[ chave ] = porTitulo[ chave ] || [] ).push( { c: c, vazia: vazia, fimCorpo: prox ? prox.inicio : ctx.texto.length } );
		} );
		Object.keys( porTitulo ).forEach( function ( k ) {
			var lista = porTitulo[ k ];

			if ( lista.length < 2 ) {
				return;
			}
			var cheias = lista.filter( function ( x ) {
				return !x.vazia;
			} );

			lista.forEach( function ( x, i ) {
				// Sai a vazia, desde que fique pelo menos uma com o título
				if ( x.vazia && ( cheias.length || i > 0 ) ) {
					remover.push( { inicio: x.c.inicio, fim: x.fimCorpo, novo: '' } );
					ctx.alterar( 'cabecalhos', x.c.bruto, '', AP.msg( 'detalhe-secao-vazia' ) );
				}
			} );
			if ( cheias.length > 1 ) {
				ctx.sinalizar( 'cabecalhos', AP.msg( 'sinal-secao-repetida', lista[ 0 ].c.texto.trim() ), lista[ 1 ].c.bruto );
			}
		} );
		ctx.texto = wt.substituirTrechos( ctx.texto, remover );
	}
} );

/* ---------- interwikis e categorias ---------- */

/**
 * Remove os trechos [ { inicio, fim } ]; a linha que ficar só com espaços sai
 * inteira (com a quebra de linha). `extras` são outras trocas (sem sobreposição)
 * feitas na mesma passada, com posições do mesmo texto.
 */
function removerTrechos( texto, trechos, extras ) {
	var linhas = {};

	trechos.forEach( function ( t ) {
		var ini = texto.lastIndexOf( '\n', t.inicio - 1 ) + 1;

		( linhas[ ini ] = linhas[ ini ] || [] ).push( t );
	} );
	var trocas = [];

	Object.keys( linhas ).forEach( function ( k ) {
		var ini = +k,
			fim = texto.indexOf( '\n', ini ),
			lista = linhas[ k ].sort( function ( a, b ) {
				return a.inicio - b.inicio;
			} ),
			resto = '',
			pos = ini;

		if ( fim === -1 ) {
			fim = texto.length;
		}
		lista.forEach( function ( t ) {
			resto += texto.slice( pos, t.inicio );
			pos = t.fim;
		} );
		resto += texto.slice( pos, fim );
		if ( !resto.trim() ) {
			trocas.push( { inicio: ini, fim: Math.min( texto.length, fim + 1 ), novo: '' } );
		} else {
			lista.forEach( function ( t ) {
				// Leva junto um espaço que sobraria entre duas coisas
				var fimT = t.fim < fim && texto.charAt( t.fim ) === ' ' && ( t.inicio === ini || texto.charAt( t.inicio - 1 ) === ' ' ) ? t.fim + 1 : t.fim;

				trocas.push( { inicio: t.inicio, fim: fimT, novo: '' } );
			} );
		}
	} );
	return wt.substituirTrechos( texto, trocas.concat( extras || [] ) );
}

/** Item do Wikidata da página (o que veio da interface, ou pela API) */
AP.itemDaPagina = function ( ctx ) {
	if ( ctx.itemWikidata !== null && ctx.itemWikidata !== undefined ) {
		return Promise.resolve( ctx.itemWikidata || null );
	}
	if ( !ctx.titulo ) {
		return Promise.resolve( null );
	}
	return AP.rede.api( { action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', titles: ctx.titulo } ).then( function ( r ) {
		var p = ( ( r.query || {} ).pages || [] )[ 0 ],
			item = p && p.pageprops && p.pageprops.wikibase_item || '';

		ctx.itemWikidata = item;
		return item || null;
	}, function () {
		return null;
	} );
};

AP.registrar( {
	id: 'interwikis',
	grupo: 'wikitexto',
	ordem: 36,
	executar: function ( ctx ) {
		return AP.obterLinguas().then( function ( linguas ) {
			var achadas = [];

			trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto, pos ) {
				if ( wt.nsDe( alvo, linguas ) === 'interlingua' ) {
					achadas.push( { inicio: pos, fim: pos + bruto.length, bruto: bruto } );
				}
			} );
			if ( !achadas.length ) {
				return;
			}
			return AP.itemDaPagina( ctx ).then( function ( item ) {
				if ( !item ) {
					ctx.sinalizar( 'interwikis', AP.msg( 'sinal-interwikis-sem-item', achadas.length ), achadas[ 0 ].bruto );
					return;
				}
				achadas.forEach( function ( a ) {
					ctx.alterar( 'interwikis', a.bruto, '' );
				} );
				ctx.texto = removerTrechos( ctx.texto, achadas );
			} );
		} );
	}
} );

AP.registrar( {
	id: 'categorias',
	grupo: 'wikitexto',
	ordem: 37,
	executar: function ( ctx ) {
		var vistas = {},
			trocas = [],
			remover = [];

		trocarLigacoes( ctx.texto, function ( alvo, rotulo, bruto, pos ) {
			if ( wt.nsDe( alvo, [] ) !== 'categoria' ) {
				return;
			}
			var nome = AP.normalizarTitulo( alvo.slice( alvo.indexOf( ':' ) + 1 ) ),
				chave = rotulo !== null ? rotulo.trim() : '',
				ant = vistas[ nome ];

			if ( !ant ) {
				vistas[ nome ] = { inicio: pos, fim: pos + bruto.length, bruto: bruto, chave: chave, alvo: alvo };
				return;
			}
			if ( chave && ant.chave && chave !== ant.chave ) {
				ctx.sinalizar( 'categorias', AP.msg( 'sinal-categoria-chaves', nome, ant.chave, chave ), bruto );
				return;
			}
			if ( chave && !ant.chave ) {
				// A repetida tem a chave de ordenação: passa para a primeira
				var nova = '[[' + ant.alvo + '|' + chave + ']]';

				trocas.push( { inicio: ant.inicio, fim: ant.fim, novo: nova } );
				ant.chave = chave;
			}
			remover.push( { inicio: pos, fim: pos + bruto.length } );
			ctx.alterar( 'categorias', bruto, '' );
		} );
		ctx.texto = removerTrechos( ctx.texto, remover, trocas );
	}
} );

/* ---------- opções de imagem ---------- */

// Palavras mágicas das opções de imagem na pt.wiki (substituídas pelas da API quando possível)
AP.PALAVRAS_IMAGEM = {
	img_thumbnail: [ 'miniaturadaimagem', 'miniatura', 'thumb', 'thumbnail' ],
	img_manualthumb: [ 'miniaturadaimagem=$1', 'miniatura=$1', 'thumb=$1', 'thumbnail=$1' ],
	img_right: [ 'direita', 'right' ],
	img_left: [ 'esquerda', 'left' ],
	img_none: [ 'nenhum', 'none' ],
	img_center: [ 'centro', 'center', 'centre' ],
	img_framed: [ 'commoldura', 'comborda', 'frame', 'framed', 'enframed' ],
	img_frameless: [ 'semmoldura', 'frameless' ],
	img_border: [ 'borda', 'border', 'moldura' ],
	img_page: [ 'página=$1', 'página $1', 'page=$1', 'page $1' ],
	img_upright: [ 'superiordireito', 'superiordireito=$1', 'superiordireito $1', 'upright', 'upright=$1', 'upright $1' ],
	img_width: [ '$1px' ],
	img_baseline: [ 'linhadebase', 'baseline' ],
	img_sub: [ 'sub' ],
	img_super: [ 'super', 'sup' ],
	img_top: [ 'acima', 'top' ],
	img_text_top: [ 'text-top' ],
	img_middle: [ 'meio', 'middle' ],
	img_bottom: [ 'abaixo', 'bottom' ],
	img_text_bottom: [ 'text-bottom' ],
	img_link: [ 'ligação=$1', 'link=$1' ],
	img_alt: [ 'alt=$1' ],
	img_class: [ 'class=$1' ],
	img_lang: [ 'lang=$1' ]
};

// Opções que não podem aparecer juntas com valores diferentes
var CONJUNTOS = {
	img_thumbnail: 'formato', img_manualthumb: 'formato', img_framed: 'formato', img_frameless: 'formato',
	img_right: 'horizontal', img_left: 'horizontal', img_none: 'horizontal', img_center: 'horizontal',
	img_baseline: 'vertical', img_sub: 'vertical', img_super: 'vertical', img_top: 'vertical', img_text_top: 'vertical',
	img_middle: 'vertical', img_bottom: 'vertical', img_text_bottom: 'vertical'
};

AP.obterPalavrasImagem = function () {
	if ( AP.cache.palavrasImagem ) {
		return Promise.resolve( AP.cache.palavrasImagem );
	}
	return AP.rede.api( { action: 'query', meta: 'siteinfo', siprop: 'magicwords' } ).then( function ( r ) {
		var mapa = {};

		( ( r.query || {} ).magicwords || [] ).forEach( function ( w ) {
			if ( /^img_/.test( w.name ) ) {
				mapa[ w.name ] = w.aliases;
			}
		} );
		AP.cache.palavrasImagem = Object.keys( mapa ).length > 10 ? mapa : AP.PALAVRAS_IMAGEM;
		return AP.cache.palavrasImagem;
	}, function () {
		AP.cache.palavrasImagem = AP.PALAVRAS_IMAGEM;
		return AP.PALAVRAS_IMAGEM;
	} );
};

/** Classifica uma opção: { id, valor } ou null (desconhecida: legenda, ou opção inválida) */
AP.classificarOpcao = function ( opcao, palavras ) {
	var o = opcao.trim(),
		achado = null;

	Object.keys( palavras ).some( function ( id ) {
		return palavras[ id ].some( function ( alias ) {
			var re = new RegExp( '^' + AP.escaparRegex( alias ).replace( '\\$1', id === 'img_width' ? '(\\d*(?:x\\d+)?)' : '([\\s\\S]*)' ) + '$', id === 'img_width' ? '' : 'i' ),
				m = re.exec( o );

			if ( m ) {
				achado = { id: id, valor: m[ 1 ] !== undefined ? m[ 1 ].trim() : '' };
				return true;
			}
			return false;
		} );
	} );
	return achado;
};

AP.registrar( {
	id: 'opcoes-imagem',
	grupo: 'wikitexto',
	ordem: 38,
	executar: function ( ctx ) {
		return Promise.all( [ AP.obterLinguas(), AP.obterPalavrasImagem() ] ).then( function ( r ) {
			var linguas = r[ 0 ],
				palavras = r[ 1 ],
				trocas = [];

			wt.ligacoes( ctx.texto ).forEach( function ( l ) {
				if ( wt.nsDe( l.alvo, linguas ) !== 'arquivo' || l.partes.length < 2 ) {
					return;
				}
				var opcoes = l.partes.slice( 1 ),
					vistas = {},
					conjuntos = {},
					saida = [],
					conflito = false;

				opcoes.forEach( function ( op, i ) {
					var ultima = i === opcoes.length - 1,
						corrigida = op
							.replace( /^(\s*)(\d+(?:x\d+)?|x\d+)\s+px(\s*)$/i, '$1$2px$3' )
							.replace( /^(\s*)(\d+(?:x\d+)?|x\d+)\s*(?:px\s*){2,}$/i, '$1$2px' ),
						cl;

					// Opção vazia no meio: sai
					if ( !corrigida.trim() && !ultima ) {
						return;
					}
					cl = AP.classificarOpcao( corrigida, palavras );
					if ( cl ) {
						var chave = cl.id + '=' + cl.valor,
							conj = CONJUNTOS[ cl.id ] || cl.id;

						if ( vistas[ chave ] ) {
							return; // repetida: sai
						}
						if ( conjuntos[ conj ] && conjuntos[ conj ] !== chave ) {
							conflito = true;
						}
						vistas[ chave ] = true;
						conjuntos[ conj ] = conjuntos[ conj ] || chave;
					} else if ( !ultima && corrigida.trim() ) {
						conflito = true; // opção desconhecida que não é a legenda
					}
					saida.push( corrigida );
				} );
				var novo = '[[' + l.partes[ 0 ] + saida.map( function ( o ) {
					return '|' + o;
				} ).join( '' ) + ']]';

				if ( conflito ) {
					ctx.sinalizar( 'opcoes-imagem', AP.msg( 'sinal-opcoes-imagem', l.partes[ 0 ].trim() ), l.bruto );
				}
				if ( novo !== l.bruto ) {
					trocas.push( { inicio: l.inicio, fim: l.fim, novo: novo } );
					ctx.alterar( 'opcoes-imagem', l.bruto, novo );
				}
			} );
			ctx.texto = wt.substituirTrechos( ctx.texto, trocas );
		} );
	}
} );

}() );
