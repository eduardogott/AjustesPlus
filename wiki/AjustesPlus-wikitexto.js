// @target Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js
// AjustesPlus — leitura de wikitexto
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
var wt = AP.wt = {};

var TAGS_PROTEGIDAS = [ 'nowiki', 'pre', 'syntaxhighlight', 'source', 'math', 'chem', 'ce', 'score', 'timeline',
	'graph', 'templatedata', 'mapframe', 'maplink', 'inputbox', 'hiero', 'templatestyles' ];

var MARCA = '\u007f',
	reMarcador = /\u007fAP(\d+)\u007f/g;

wt.reMarcador = reMarcador;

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

wt.semMarcadores = function ( s ) {
	return String( s ).replace( reMarcador, '' );
};

wt.acharPredefinicoes = function ( texto ) {
	var res = [],
		pilha = [],
		i = 0,
		n = texto.length;

	while ( i < n - 1 ) {
		if ( texto.charCodeAt( i ) === 123 && texto.charCodeAt( i + 1 ) === 123 ) {
			if ( texto.charCodeAt( i + 2 ) === 123 && texto.charCodeAt( i + 3 ) !== 123 ) {
				var f = texto.indexOf( '}}}', i + 3 );

				if ( f !== -1 ) {
					i = f + 3;
					continue;
				}
			}
			pilha.push( i );
			i += 2;
		} else if ( texto.charCodeAt( i ) === 125 && texto.charCodeAt( i + 1 ) === 125 && pilha.length ) {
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
			var f = s.indexOf( '>', i );

			if ( f !== -1 ) {
				i = f;
			}
		}
	}
	return -1;
}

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

Predefinicao.prototype.nome = function () {
	var n = wt.semMarcadores( this.brutoNome ).replace( /^\s*(?:safe)?subst:/i, '' )
		.replace( /^\s*(?:predefinição|template|predefinicao)\s*:/i, '' );

	return AP.normalizarTitulo( n );
};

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

Predefinicao.prototype.valor = function ( nomes ) {
	var p = this.parte( nomes );

	return p ? p.valor.trim() : null;
};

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
		var prefixo = !m[ 2 ] && valor && /\s=$/.test( m[ 1 ] ) ? m[ 1 ] + ' ' : m[ 1 ];

		parte.bruto = prefixo + valor + m[ 3 ];
	}
	parte.valor = valor;
}

Predefinicao.prototype.definir = function ( nomes, valor ) {
	nomes = [].concat( nomes );

	var p = this.parte( nomes ),
		modelo, espIni, espFim, igual, m;

	if ( p ) {
		trocarValor( p, valor );
		return this;
	}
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

Predefinicao.prototype.remover = function ( nomesOuParte ) {
	var self = this,
		nomes = typeof nomesOuParte === 'object' && !Array.isArray( nomesOuParte ) ? null : [].concat( nomesOuParte );

	this.partes = this.partes.filter( function ( p, i ) {
		var sai = nomes ? nomes.indexOf( p.nome ) !== -1 && !p.posicional : p === nomesOuParte;

		if ( sai && i === self.partes.length - 1 && i > 0 ) {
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

wt.listarPredefinicoes = function ( texto ) {
	var lista = [];

	wt.mapearPredefinicoes( texto, function ( p, info ) {
		lista.push( { pred: p, profundidade: info.profundidade } );
	} );
	return lista;
};

wt.ehCitacao = function ( nome ) {
	return /^(?:(?:citar|cite)\s.+|citar|citation)$/i.test( nome );
};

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

wt.atributos = function ( s ) {
	var at = {},
		re = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+(?:\/(?!>|$)[^\s"'>/]*)*))/g,
		m;

	while ( ( m = re.exec( s || '' ) ) ) {
		at[ m[ 1 ].toLowerCase() ] = m[ 2 ] !== undefined ? m[ 2 ] : m[ 3 ] !== undefined ? m[ 3 ] : m[ 4 ];
	}
	return at;
};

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

wt.montarRef = function ( nome, grupo, conteudo ) {
	var at = ( nome ? ' name="' + nome.replace( /"/g, '' ) + '"' : '' ) + ( grupo ? ' group="' + grupo.replace( /"/g, '' ) + '"' : '' );

	return conteudo === null || conteudo === undefined ? '<ref' + at + ' />' : '<ref' + at + '>' + conteudo + '</ref>';
};

wt.substituirTrechos = function ( texto, trocas ) {
	trocas = trocas.slice().sort( function ( a, b ) {
		return b.inicio - a.inicio;
	} );
	trocas.forEach( function ( t ) {
		texto = texto.slice( 0, t.inicio ) + t.novo + texto.slice( t.fim );
	} );
	return texto;
};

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
		return 'outro';
	}
	return 'principal';
};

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

wt.urls = function ( texto ) {
	var res = [],
		re = /\bhttps?:\/\/[^\s<>[\]{}|"\u007f]+/gi,
		m;

	while ( ( m = re.exec( texto ) ) ) {
		var u = m[ 0 ],
			antes;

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

wt.servidor = function ( url ) {
	var m = /^(?:https?:)?\/\/([^/?#:]+)/i.exec( String( url ).trim() );

	return m ? m[ 1 ].toLowerCase().replace( /^www\d*\./, '' ) : '';
};

wt.servidorEh = function ( servidor, dominio ) {
	dominio = dominio.toLowerCase().replace( /^www\./, '' );
	return servidor === dominio || servidor.slice( -dominio.length - 1 ) === '.' + dominio;
};

var ARQUIVOS = [ 'web.archive.org', 'archive.org', 'wayback.archive.org', 'arquivo.pt', 'archive.today', 'archive.ph', 'archive.is',
	'archive.li', 'archive.md', 'archive.vn', 'archive.fo', 'webcitation.org', 'ghostarchive.org', 'perma.cc', 'webarchive.org.uk',
	'webarchive.loc.gov', 'wikiwix.com', 'archive-it.org', 'timetravel.mementoweb.org' ];

wt.ehArquivo = function ( url ) {
	var s = wt.servidor( url );

	return ARQUIVOS.some( function ( d ) {
		return wt.servidorEh( s, d );
	} ) && !/^https?:\/\/(?:www\.)?archive\.org\/details\//i.test( url );
};

wt.urlDentroDoArquivo = function ( url ) {
	var m = /\/(?:web|wayback)\/(?:\d{1,14}|\*)(?:[a-z]{2}_)?\*?\/(.+)$/i.exec( url ) ||
		/^https?:\/\/archive\.(?:today|ph|is|li|md|vn|fo)\/(?:\d{14}|[^/]+\/\d{14})\/(.+)$/i.exec( url );

	if ( !m ) {
		return null;
	}
	return /^https?:/i.test( m[ 1 ] ) ? m[ 1 ] : 'http://' + m[ 1 ];
};

}() );
//</nowiki>
