/**
 * AjustesPlus — leitura de wikitexto
 *
 * Em vez de uma lista de expressões regulares aplicadas em sequência, os ajustes
 * usam estas funções, que entendem predefinições aninhadas, <ref>, ligações e
 * as zonas que nunca devem ser alteradas:
 *
 * - mascarar( texto ): troca comentários, <nowiki>, <pre>, <syntaxhighlight>,
 *   <math> etc. por marcadores opacos; desmascarar() devolve o original.
 * - mapearPredefinicoes( texto, fn ): chama fn( Predefinicao ) para cada
 *   predefinição, das mais internas para as mais externas, e troca pelo retorno.
 * - Predefinicao: lê e altera parâmetros preservando o espaçamento original.
 * - refs( texto ), ligacoes( texto ), cabecalhos( texto ), urls( texto ).
 */
( function () {
'use strict';

var AP = window.ajustesplus;
var wt = AP.wt = {};

/* ---------- zonas protegidas ---------- */

var TAGS_PROTEGIDAS = [ 'nowiki', 'pre', 'syntaxhighlight', 'source', 'math', 'chem', 'ce', 'score', 'timeline',
	'graph', 'templatedata', 'mapframe', 'maplink', 'inputbox', 'hiero', 'templatestyles' ];

var MARCA = '\u007f',
	reMarcador = /\u007fAP(\d+)\u007f/g;

wt.reMarcador = reMarcador;

/**
 * Mascara as zonas protegidas. Os marcadores têm a forma DEL AP n DEL e não
 * contêm | { } [ ] = nem espaços, então não interferem na leitura do restante.
 */
wt.mascarar = function ( texto ) {
	var guardados = [],
		re = new RegExp( '<!--[\\s\\S]*?(?:-->|$)|<(' + TAGS_PROTEGIDAS.join( '|' ) + ')(?:\\s[^>]*)?\\/>|<(' +
			TAGS_PROTEGIDAS.join( '|' ) + ')(?:\\s[^>]*)?>[\\s\\S]*?<\\/\\2\\s*>', 'gi' ),
		mascarado = String( texto ).replace( re, function ( m ) {
			guardados.push( m );
			return MARCA + 'AP' + ( guardados.length - 1 ) + MARCA;
		} );

	return {
		texto: mascarado,
		guardados: guardados,
		desmascarar: function ( s ) {
			var anterior;

			// Um marcador pode guardar outro (não acontece hoje, mas não custa)
			do {
				anterior = s;
				s = s.replace( reMarcador, function ( m, n ) {
					return guardados[ +n ] !== undefined ? guardados[ +n ] : m;
				} );
			} while ( s !== anterior );
			return s;
		}
	};
};

/** Texto sem os marcadores (para comparar ou medir) */
wt.semMarcadores = function ( s ) {
	return String( s ).replace( reMarcador, '' );
};

/* ---------- predefinições ---------- */

/**
 * Posições das predefinições de primeiro nível: [ { inicio, fim } ].
 * "{{{" (parâmetro de predefinição) é ignorado; chaves sem par ficam de fora.
 */
wt.acharPredefinicoes = function ( texto ) {
	var res = [],
		pilha = [],
		i = 0,
		n = texto.length;

	while ( i < n - 1 ) {
		if ( texto.charCodeAt( i ) === 123 && texto.charCodeAt( i + 1 ) === 123 ) { // {{
			if ( texto.charCodeAt( i + 2 ) === 123 && texto.charCodeAt( i + 3 ) !== 123 ) {
				// {{{param}}}: pula até o fechamento
				var f = texto.indexOf( '}}}', i + 3 );

				if ( f !== -1 ) {
					i = f + 3;
					continue;
				}
			}
			pilha.push( i );
			i += 2;
		} else if ( texto.charCodeAt( i ) === 125 && texto.charCodeAt( i + 1 ) === 125 && pilha.length ) { // }}
			var ini = pilha.pop();

			if ( !pilha.length ) {
				res.push( { inicio: ini, fim: i + 2 } );
			}
			i += 2;
		} else {
			i++;
		}
	}
	return res;
};

/** Divide no separador `sep` de primeiro nível (fora de {{ }} e [[ ]]) */
wt.dividir = function ( texto, sep ) {
	var partes = [],
		chaves = 0,
		colchetes = 0,
		atual = '',
		i, c, d;

	sep = sep || '|';
	for ( i = 0; i < texto.length; i++ ) {
		c = texto.charAt( i );
		d = texto.substr( i, 2 );
		if ( d === '{{' ) {
			chaves++;
			atual += d;
			i++;
			continue;
		}
		if ( d === '}}' && chaves > 0 ) {
			chaves--;
			atual += d;
			i++;
			continue;
		}
		if ( d === '[[' ) {
			colchetes++;
			atual += d;
			i++;
			continue;
		}
		if ( d === ']]' && colchetes > 0 ) {
			colchetes--;
			atual += d;
			i++;
			continue;
		}
		if ( c === sep && !chaves && !colchetes ) {
			partes.push( atual );
			atual = '';
			continue;
		}
		atual += c;
	}
	partes.push( atual );
	return partes;
};

/** Posição do primeiro "=" de primeiro nível, ou -1 */
function igualDePrimeiroNivel( s ) {
	var chaves = 0,
		colchetes = 0,
		i, d;

	for ( i = 0; i < s.length; i++ ) {
		d = s.substr( i, 2 );
		if ( d === '{{' ) {
			chaves++;
			i++;
		} else if ( d === '}}' && chaves ) {
			chaves--;
			i++;
		} else if ( d === '[[' ) {
			colchetes++;
			i++;
		} else if ( d === ']]' && colchetes ) {
			colchetes--;
			i++;
		} else if ( s.charAt( i ) === '=' && !chaves && !colchetes ) {
			return i;
		} else if ( s.charAt( i ) === '<' && /^<\/?[a-z]/i.test( s.slice( i, i + 3 ) ) ) {
			// "=" dentro de uma etiqueta HTML (<ref name=x>) não separa nome e valor
			var f = s.indexOf( '>', i );

			if ( f !== -1 ) {
				i = f;
			}
		}
	}
	return -1;
}

/**
 * Uma predefinição lida de "{{Nome|a=1|b}}".
 * Cada parte guarda o texto bruto entre os "|", para que a reescrita mantenha
 * espaços e quebras de linha de quem escreveu.
 */
function Predefinicao( texto ) {
	var interno = texto.slice( 2, -2 ),
		pedacos = wt.dividir( interno, '|' ),
		pos = 0;

	this.brutoNome = pedacos[ 0 ];
	this.partes = pedacos.slice( 1 ).map( function ( bruto ) {
		var eq = igualDePrimeiroNivel( bruto ),
			parte = { bruto: bruto };

		if ( eq === -1 ) {
			pos++;
			parte.nome = String( pos );
			parte.posicional = true;
			parte.valor = bruto;
		} else {
			parte.nome = bruto.slice( 0, eq ).trim();
			parte.valor = bruto.slice( eq + 1 );
		}
		return parte;
	} );
	this.original = texto;
}

/** Nome normalizado: "citar web", sem "Predefinição:", sem subst:, primeira letra maiúscula */
Predefinicao.prototype.nome = function () {
	var n = wt.semMarcadores( this.brutoNome ).replace( /^\s*(?:safe)?subst:/i, '' )
		.replace( /^\s*(?:predefinição|template|predefinicao)\s*:/i, '' );

	return AP.normalizarTitulo( n );
};

/** Parte com um dos nomes (a última, que é a que o MediaWiki usa) */
Predefinicao.prototype.parte = function ( nomes ) {
	var achada = null;

	nomes = [].concat( nomes );
	this.partes.forEach( function ( p ) {
		if ( nomes.indexOf( p.nome ) !== -1 ) {
			achada = p;
		}
	} );
	return achada;
};

/** Valor sem espaços nas pontas; null se o parâmetro não existe */
Predefinicao.prototype.valor = function ( nomes ) {
	var p = this.parte( nomes );

	return p ? p.valor.trim() : null;
};

/** Valor não vazio, ou '' */
Predefinicao.prototype.preenchido = function ( nomes ) {
	var v = this.valor( nomes );

	return v && wt.semMarcadores( v ).trim() ? v : '';
};

function trocarValor( parte, valor ) {
	var m = /^(\s*[^=]*?=[ \t]*)([\s\S]*?)(\s*)$/.exec( parte.bruto );

	if ( parte.posicional || !m ) {
		var p = /^(\s*)([\s\S]*?)(\s*)$/.exec( parte.bruto );

		parte.bruto = p[ 1 ] + valor + p[ 3 ];
	} else {
		// "| imagem =" vazio no estilo "nome = valor": põe o espaço depois do "="
		var prefixo = !m[ 2 ] && valor && /\s=$/.test( m[ 1 ] ) ? m[ 1 ] + ' ' : m[ 1 ];

		parte.bruto = prefixo + valor + m[ 3 ];
	}
	parte.valor = valor;
}

/**
 * Define o valor de um parâmetro. Se ele já existe (com qualquer um dos nomes),
 * troca o valor no lugar; senão, acrescenta no fim imitando o estilo do último.
 */
Predefinicao.prototype.definir = function ( nomes, valor ) {
	nomes = [].concat( nomes );

	var p = this.parte( nomes ),
		modelo, espIni, espFim, igual, m;

	if ( p ) {
		trocarValor( p, valor );
		return this;
	}
	// Imita a última parte nomeada (ou a última de todas): espaço antes, "=" e espaço depois
	modelo = this.partes.filter( function ( x ) {
		return !x.posicional;
	} ).pop() || this.partes[ this.partes.length - 1 ];
	if ( modelo ) {
		var ultima = this.partes[ this.partes.length - 1 ],
			anteriores = [ this.brutoNome ].concat( this.partes.slice( 0, -1 ).map( function ( x ) {
				return x.bruto;
			} ) ).map( function ( b ) {
				return /\s*$/.exec( b )[ 0 ];
			} ),
			comum = anteriores.length && anteriores.every( function ( w ) {
				return w === anteriores[ 0 ];
			} ) ? anteriores[ 0 ] : null;

		espIni = /^[ \t]*/.exec( modelo.bruto )[ 0 ];
		espFim = /\s*$/.exec( ultima.bruto )[ 0 ];
		// Estilo "{{citar web |a=1 |b=2}}": o espaço fica no fim de cada parte, menos na última
		if ( comum !== null && comum !== espFim ) {
			ultima.bruto = ultima.bruto.slice( 0, ultima.bruto.length - espFim.length ) + comum;
		}
		m = /^\s*[^=]*?([ \t]*=[ \t]*)/.exec( modelo.bruto );
		igual = !modelo.posicional && m ? m[ 1 ] : '=';
	} else {
		espIni = '';
		espFim = /\n\s*$/.test( this.brutoNome ) ? '\n' : '';
		igual = '=';
	}
	this.partes.push( { nome: nomes[ 0 ], valor: valor, bruto: espIni + nomes[ 0 ] + igual + valor + espFim } );
	return this;
};

/** Remove todas as partes com esses nomes (ou só a parte dada) */
Predefinicao.prototype.remover = function ( nomesOuParte ) {
	var self = this,
		nomes = typeof nomesOuParte === 'object' && !Array.isArray( nomesOuParte ) ? null : [].concat( nomesOuParte );

	this.partes = this.partes.filter( function ( p, i ) {
		var sai = nomes ? nomes.indexOf( p.nome ) !== -1 && !p.posicional : p === nomesOuParte;

		if ( sai && i === self.partes.length - 1 && i > 0 ) {
			// Mantém o espaço antes do "}}" (ex.: a quebra de linha final)
			var fim = /\s*$/.exec( p.bruto )[ 0 ],
				anterior = self.partes[ i - 1 ];

			if ( fim && !/\s$/.test( anterior.bruto ) ) {
				anterior.bruto += fim;
			}
		}
		return !sai;
	} );
	return this;
};

/** Troca o nome de um parâmetro mantendo valor e espaçamento */
Predefinicao.prototype.renomear = function ( parte, novoNome ) {
	parte.bruto = parte.bruto.replace( /^(\s*)[^=]*?(\s*=)/, function ( m, a, b ) {
		return a + novoNome + b;
	} );
	parte.nome = novoNome;
	return this;
};

Predefinicao.prototype.toString = function () {
	return '{{' + this.brutoNome + this.partes.map( function ( p ) {
		return '|' + p.bruto;
	} ).join( '' ) + '}}';
};

wt.Predefinicao = Predefinicao;

/**
 * Chama fn( predefinicao, info ) para cada predefinição, das internas para as
 * externas. Se fn devolver uma string, ela substitui a predefinição.
 * info.profundidade: 0 para as de primeiro nível.
 */
wt.mapearPredefinicoes = function ( texto, fn, profundidade ) {
	var tops = wt.acharPredefinicoes( texto ),
		saida = '',
		pos = 0;

	profundidade = profundidade || 0;
	tops.forEach( function ( r ) {
		var bruto = texto.slice( r.inicio, r.fim ),
			interno = wt.mapearPredefinicoes( bruto.slice( 2, -2 ), fn, profundidade + 1 ),
			novo = '{{' + interno + '}}',
			ret;

		saida += texto.slice( pos, r.inicio );
		// "{{#if:…}}" e afins não são predefinições
		if ( /^\s*#/.test( interno ) || /^\s*[A-Z_]+\s*:/.test( interno ) ) {
			saida += novo;
		} else {
			ret = fn( new Predefinicao( novo ), { profundidade: profundidade, inicio: r.inicio } );
			saida += typeof ret === 'string' ? ret : novo;
		}
		pos = r.fim;
	} );
	return saida + texto.slice( pos );
};

/** Lista as predefinições (todas, inclusive aninhadas), sem alterar nada */
wt.listarPredefinicoes = function ( texto ) {
	var lista = [];

	wt.mapearPredefinicoes( texto, function ( p, info ) {
		lista.push( { pred: p, profundidade: info.profundidade } );
	} );
	return lista;
};

/** Predefinições de citação: Citar web, Cite news, Citation… (não {{Citação}}, que é de citação textual) */
wt.ehCitacao = function ( nome ) {
	return /^(?:(?:citar|cite)\s.+|citar|citation)$/i.test( nome );
};

/** Aliases de parâmetros das citações (Módulo:Citação/CS1/Configuração) */
wt.P = {
	url: [ 'url', 'URL' ],
	arquivourl: [ 'arquivourl', 'arquivo-url', 'urlarquivo', 'archive-url', 'archiveurl', 'urlarchivo' ],
	arquivodata: [ 'arquivodata', 'arquivo-data', 'archive-date', 'archivedate' ],
	urlmorta: [ 'urlmorta', 'datali', 'li', 'ligação inativa', 'ligação inactiva', 'dead-url', 'deadurl' ],
	urlstatus: [ 'url-status' ],
	acessodata: [ 'acessodata', 'acesso', 'acesso-data', 'accessodata', 'acessadoem', 'dataacesso', 'accessdate', 'access-date', 'fechaacceso', 'consulta', 'acessdate' ],
	data: [ 'data', 'date', 'airdate', 'dataemissão', 'fecha', 'data2' ],
	ano: [ 'ano', 'year', 'Ano', 'año' ],
	datapub: [ 'data-publicação', 'data-publicacao', 'publication-date', 'publicationdate', 'fecha-publicación' ],
	titulo: [ 'titulo', 'título', 'title', 'titlo', 'Título' ],
	obra: [ 'obra', 'jornal', 'revista', 'website', 'site', 'periódico', 'periodico', 'publicação', 'publicacao', 'trabalho',
		'work', 'journal', 'newspaper', 'magazine', 'dicionário', 'dicionario', 'encyclopedia', 'enciclopédia', 'enciclopedia' ],
	publicado: [ 'publicado', 'editora', 'Editora', 'publisher', 'produtora', 'instituição', 'instituicao', 'universidade',
		'institution', 'editorial', 'publicadopor', 'publicado por' ],
	doi: [ 'doi', 'DOI' ],
	pmid: [ 'pmid', 'PMID' ],
	pmc: [ 'pmc', 'PMC' ],
	arxiv: [ 'arxiv', 'ARXIV', 'eprint' ],
	jstor: [ 'jstor', 'JSTOR' ],
	hdl: [ 'hdl', 'HDL' ],
	oclc: [ 'oclc', 'OCLC' ],
	isbn: [ 'isbn', 'ISBN', 'isbn13', 'ISBN13' ],
	autor: [ 'autor', 'autor1', 'último', 'último1', 'ultimo', 'ultimo1', 'sobrenome', 'sobrenome1', 'last', 'last1', 'author', 'author1', 'autores', 'cognome', 'apelido' ]
};

/* ---------- referências ---------- */

/** Atributos de uma etiqueta: { name: 'x', group: 'y' } */
wt.atributos = function ( s ) {
	var at = {},
		re = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+(?:\/(?!>|$)[^\s"'>/]*)*))/g,
		m;

	while ( ( m = re.exec( s || '' ) ) ) {
		at[ m[ 1 ].toLowerCase() ] = m[ 2 ] !== undefined ? m[ 2 ] : m[ 3 ] !== undefined ? m[ 3 ] : m[ 4 ];
	}
	return at;
};

/**
 * As <ref> do texto, em ordem: [ { inicio, fim, bruto, attrs, nome, grupo,
 * conteudo (null nas autofechadas), lista (true se dentro de <references>…</references>
 * ou de {{Referências|refs=…}}) } ].
 */
wt.refs = function ( texto ) {
	var res = [],
		listas = [],
		re = /<ref\b((?:[^>/]|\/(?!>))*)(?:\/>|>([\s\S]*?)<\/ref\s*>)/gi,
		reLista = /<references\b[^>]*?>[\s\S]*?<\/references\s*>/gi,
		m;

	while ( ( m = reLista.exec( texto ) ) ) {
		listas.push( [ m.index, m.index + m[ 0 ].length ] );
	}
	wt.acharPredefinicoes( texto ).forEach( function ( r ) {
		var s = texto.slice( r.inicio, r.fim );

		if ( /^\{\{\s*(?:referências|reflist|notas)\s*\|[\s\S]*\brefs\s*=/i.test( s ) ) {
			listas.push( [ r.inicio, r.fim ] );
		}
	} );
	while ( ( m = re.exec( texto ) ) ) {
		var attrs = wt.atributos( m[ 1 ] ),
			ini = m.index;

		res.push( {
			inicio: ini,
			fim: ini + m[ 0 ].length,
			bruto: m[ 0 ],
			abertura: m[ 1 ],
			attrs: attrs,
			nome: attrs.name !== undefined ? attrs.name.trim() : null,
			grupo: attrs.group !== undefined ? attrs.group.trim() : '',
			conteudo: m[ 2 ] === undefined ? null : m[ 2 ],
			lista: listas.some( function ( l ) {
				return ini >= l[ 0 ] && ini < l[ 1 ];
			} )
		} );
	}
	return res;
};

/** Monta uma <ref> */
wt.montarRef = function ( nome, grupo, conteudo ) {
	var at = ( nome ? ' name="' + nome.replace( /"/g, '' ) + '"' : '' ) + ( grupo ? ' group="' + grupo.replace( /"/g, '' ) + '"' : '' );

	return conteudo === null || conteudo === undefined ? '<ref' + at + ' />' : '<ref' + at + '>' + conteudo + '</ref>';
};

/** Troca trechos do texto por posição: [ { inicio, fim, novo } ] (sem sobreposição) */
wt.substituirTrechos = function ( texto, trocas ) {
	trocas = trocas.slice().sort( function ( a, b ) {
		return b.inicio - a.inicio;
	} );
	trocas.forEach( function ( t ) {
		texto = texto.slice( 0, t.inicio ) + t.novo + texto.slice( t.fim );
	} );
	return texto;
};

/* ---------- ligações internas ---------- */

/**
 * As ligações [[…]] de primeiro nível: [ { inicio, fim, bruto, alvo, texto (ou null),
 * interno (o que está entre os colchetes) } ]. As de dentro da legenda de um
 * arquivo vêm em `dentro`.
 */
wt.ligacoes = function ( texto ) {
	var res = [],
		pilha = [],
		i = 0;

	while ( i < texto.length - 1 ) {
		var d = texto.substr( i, 2 );

		if ( d === '[[' ) {
			pilha.push( i );
			i += 2;
		} else if ( d === ']]' && pilha.length ) {
			var ini = pilha.pop(),
				bruto = texto.slice( ini, i + 2 ),
				interno = bruto.slice( 2, -2 ),
				partes = wt.dividir( interno, '|' ),
				lig = {
					inicio: ini,
					fim: i + 2,
					bruto: bruto,
					interno: interno,
					alvo: partes[ 0 ],
					texto: partes.length > 1 ? partes.slice( 1 ).join( '|' ) : null,
					partes: partes,
					profundidade: pilha.length
				};

			res.push( lig );
			i += 2;
		} else {
			i++;
		}
	}
	return res.filter( function ( l ) {
		return l.profundidade === 0;
	} ).sort( function ( a, b ) {
		return a.inicio - b.inicio;
	} );
};

/** Domínio de um alvo: 'arquivo', 'categoria', 'interlingua' (precisa da lista), 'outro' ou 'principal' */
wt.nsDe = function ( alvo, linguas ) {
	var m = /^\s*(:?)\s*([^:]+?)\s*:/.exec( alvo ),
		prefixo,
		ids = window.mw && mw.config && mw.config.get( 'wgNamespaceIds' ) || {};

	if ( !m ) {
		return 'principal';
	}
	prefixo = m[ 2 ].toLowerCase().replace( / /g, '_' );
	if ( /^(?:ficheiro|arquivo|imagem|file|image)$/.test( prefixo ) || ids[ prefixo ] === 6 ) {
		return m[ 1 ] ? 'outro' : 'arquivo';
	}
	if ( /^(?:categoria|category)$/.test( prefixo ) || ids[ prefixo ] === 14 ) {
		return m[ 1 ] ? 'outro' : 'categoria';
	}
	if ( !m[ 1 ] && linguas && linguas.indexOf( prefixo ) !== -1 ) {
		return 'interlingua';
	}
	if ( ids[ prefixo ] !== undefined || /^(?:wikipédia|wp|usuário|usuária|user|predefinição|template|ajuda|help|portal|anexo|especial|special|discussão|talk|módulo|wikt|wikcionário|commons|c|d|wikidata|w|s|q|b|n|v|meta|m|mw|phab|toolforge)$/.test( prefixo ) ) {
		return 'outro';
	}
	if ( linguas && linguas.indexOf( prefixo ) !== -1 ) {
		return 'outro'; // [[:en:…]], ligação visível para outra língua
	}
	return 'principal';
};

/* ---------- cabeçalhos ---------- */

/** Linhas de cabeçalho: [ { inicio, fim, nivel, texto, abre, fecha, bruto } ] */
wt.cabecalhos = function ( texto ) {
	var res = [],
		re = /^(=+)(.*?)(=+)([ \t]*(?:\u007fAP\d+\u007f[ \t]*)*)$/gm,
		m;

	while ( ( m = re.exec( texto ) ) ) {
		if ( m[ 2 ].trim() === '' && m[ 1 ].length + m[ 3 ].length < 2 ) {
			continue;
		}
		res.push( {
			inicio: m.index,
			fim: m.index + m[ 0 ].length,
			bruto: m[ 0 ],
			abre: m[ 1 ],
			fecha: m[ 3 ],
			nivel: Math.min( m[ 1 ].length, m[ 3 ].length ),
			texto: m[ 2 ],
			resto: m[ 4 ]
		} );
	}
	return res;
};

/* ---------- URLs ---------- */

/** URLs http(s) do texto: [ { inicio, fim, url } ]; pontuação final fica de fora */
wt.urls = function ( texto ) {
	var res = [],
		re = /\bhttps?:\/\/[^\s<>[\]{}|"\u007f]+/gi,
		m;

	while ( ( m = re.exec( texto ) ) ) {
		var u = m[ 0 ],
			antes;

		// Tira a pontuação final; ")" só sai se estiver sem par; "''" é itálico
		do {
			antes = u;
			u = u.replace( /''+$/, '' ).replace( /[.,;:!?'’]+$/, '' );
			if ( /\)$/.test( u ) && ( u.match( /\(/g ) || [] ).length < ( u.match( /\)/g ) || [] ).length ) {
				u = u.slice( 0, -1 );
			}
		} while ( u !== antes );
		res.push( { inicio: m.index, fim: m.index + u.length, url: u } );
	}
	return res;
};

/** Divide uma URL sem reescrever a codificação: { base, consulta: [ 'a=1', … ], fragmento } */
wt.partesUrl = function ( url ) {
	var f = url.indexOf( '#' ),
		fragmento = f === -1 ? null : url.slice( f + 1 ),
		semFrag = f === -1 ? url : url.slice( 0, f ),
		q = semFrag.indexOf( '?' );

	return {
		base: q === -1 ? semFrag : semFrag.slice( 0, q ),
		consulta: q === -1 ? null : semFrag.slice( q + 1 ).split( '&' ),
		fragmento: fragmento
	};
};

wt.montarUrl = function ( p ) {
	var c = ( p.consulta || [] ).filter( function ( x ) {
		return x !== '';
	} );

	return p.base + ( c.length ? '?' + c.join( '&' ) : '' ) + ( p.fragmento !== null && p.fragmento !== undefined && p.fragmento !== '' ? '#' + p.fragmento : '' );
};

/** Nome do servidor, em minúsculas e sem "www." */
wt.servidor = function ( url ) {
	var m = /^(?:https?:)?\/\/([^/?#:]+)/i.exec( String( url ).trim() );

	return m ? m[ 1 ].toLowerCase().replace( /^www\d*\./, '' ) : '';
};

/** O servidor é o domínio ou um subdomínio dele */
wt.servidorEh = function ( servidor, dominio ) {
	dominio = dominio.toLowerCase().replace( /^www\./, '' );
	return servidor === dominio || servidor.slice( -dominio.length - 1 ) === '.' + dominio;
};

var ARQUIVOS = [ 'web.archive.org', 'archive.org', 'wayback.archive.org', 'arquivo.pt', 'archive.today', 'archive.ph', 'archive.is',
	'archive.li', 'archive.md', 'archive.vn', 'archive.fo', 'webcitation.org', 'ghostarchive.org', 'perma.cc', 'webarchive.org.uk',
	'webarchive.loc.gov', 'wikiwix.com', 'archive-it.org', 'timetravel.mementoweb.org' ];

/** URL de um serviço de arquivamento */
wt.ehArquivo = function ( url ) {
	var s = wt.servidor( url );

	return ARQUIVOS.some( function ( d ) {
		return wt.servidorEh( s, d );
	} ) && !/^https?:\/\/(?:www\.)?archive\.org\/details\//i.test( url );
};

/** URL original de dentro de uma URL de arquivo ("…/web/2015…/http://x" → "http://x") */
wt.urlDentroDoArquivo = function ( url ) {
	var m = /\/(?:web|wayback)\/(?:\d{1,14}|\*)(?:[a-z]{2}_)?\*?\/(.+)$/i.exec( url ) ||
		/^https?:\/\/archive\.(?:today|ph|is|li|md|vn|fo)\/(?:\d{14}|[^/]+\/\d{14})\/(.+)$/i.exec( url );

	if ( !m ) {
		return null;
	}
	return /^https?:/i.test( m[ 1 ] ) ? m[ 1 ] : 'http://' + m[ 1 ];
};

}() );
