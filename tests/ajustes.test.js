'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { motor, rodar, simples } = require( './ambiente.js' );

/* ---------- URLs ---------- */

test( 'rastreadores: tira utm, fbclid e afins; mantém o resto; não toca em arquivos', async () => {
	const AP = motor();
	const t = '<ref>[https://x.com/a?id=5&utm_source=tw&utm_medium=s&fbclid=AbC t]</ref> https://youtu.be/abc?si=XYZ&t=10 ' +
		'https://y.com/b#:~:text=foo https://web.archive.org/web/2020/https://z.com/?utm_source=a https://open.spotify.com/track/1?si=q';
	const r = await rodar( AP, t, 'rastreadores' );

	assert.equal( r.texto, '<ref>[https://x.com/a?id=5 t]</ref> https://youtu.be/abc?t=10 https://y.com/b ' +
		'https://web.archive.org/web/2020/https://z.com/?utm_source=a https://open.spotify.com/track/1' );
	assert.equal( r.alteracoes.length, 4 );
} );

test( 'rastreadores: "feature" do YouTube só sai quando é de compartilhamento', async () => {
	const AP = motor();

	assert.equal( AP.limparUrl( 'https://www.youtube.com/watch?v=1&feature=youtu.be' ), 'https://www.youtube.com/watch?v=1' );
	assert.equal( AP.limparUrl( 'https://www.youtube.com/watch?v=1&feature=outra' ), 'https://www.youtube.com/watch?v=1&feature=outra' );
	assert.equal( AP.limparUrl( 'https://x.com/a?b=1' ), 'https://x.com/a?b=1' );
} );

test( 'google-books: id e página, com a busca dentro do livro; novo formato', async () => {
	const AP = motor();

	assert.equal( AP.googleBooks( 'https://books.google.com.br/books?id=AbC123&pg=PA10&lpg=PA10&dq=x&source=bl&ots=1&sig=2&hl=pt-BR&sa=X&ved=3#v=onepage&q=termo&f=false' ),
		'https://books.google.com.br/books?id=AbC123&pg=PA10#v=onepage&q=termo&f=false' );
	assert.equal( AP.googleBooks( 'https://books.google.pt/books?id=Q1&printsec=frontcover&hl=pt-PT#v=onepage&q&f=false' ),
		'https://books.google.pt/books?id=Q1' );
	assert.equal( AP.googleBooks( 'https://www.google.com/books/edition/Um_livro/AbCdEfGh123?hl=en&gbpv=1&pg=PA12&printsec=frontcover' ),
		'https://books.google.com/books?id=AbCdEfGh123&pg=PA12' );
	assert.equal( AP.googleBooks( 'https://www.google.com/search?q=x' ), null );
} );

test( 'encurtadores: sem verificador, só sinaliza; com verificador, expande e limpa', async () => {
	let AP = motor();
	let r = await rodar( AP, 'Ver https://bit.ly/abc e https://bit.ly/abc.', 'encurtadores' );

	assert.equal( r.texto, 'Ver https://bit.ly/abc e https://bit.ly/abc.' );
	assert.equal( r.sinais.length, 1 );

	AP = motor( { json: async ( u ) => ( /expandir/.test( u ) ? { final: 'https://exemplo.com/noticia?utm_source=bitly' } : {} ) } );
	AP.config.verificador = 'https://ajustesplus.toolforge.org';
	r = await rodar( AP, 'Ver https://bit.ly/abc e https://t.co/zzz', 'encurtadores' );
	assert.equal( r.texto, 'Ver https://exemplo.com/noticia e https://exemplo.com/noticia' );
} );

test( 'identificadores: DOI e PMID saem da URL; URL de editora mantém a URL', async () => {
	const AP = motor();
	const t = '{{citar periódico |título=A |url=https://doi.org/10.1000/xyz123 |acessodata=1 de maio de 2020}} ' +
		'{{citar periódico |título=B |url=https://pubmed.ncbi.nlm.nih.gov/123456/}} ' +
		'{{citar periódico |título=C |url=https://www.tandfonline.com/doi/full/10.1080/abc.2020.1}} ' +
		'{{citar periódico |título=D |url=https://doi.org/10.1000/x |doi=10.2000/y}}';
	const r = await rodar( AP, t, 'identificadores' );

	assert.match( r.texto, /\{\{citar periódico \|título=A \|doi=10\.1000\/xyz123\}\}/ );
	assert.match( r.texto, /\{\{citar periódico \|título=B \|pmid=123456\}\}/ );
	assert.match( r.texto, /título=C \|url=https:\/\/www\.tandfonline\.com\/doi\/full\/10\.1080\/abc\.2020\.1 \|doi=10\.1080\/abc\.2020\.1/ );
	assert.match( r.texto, /título=D \|url=https:\/\/doi\.org\/10\.1000\/x \|doi=10\.2000\/y/ );
	assert.equal( r.sinais.length, 1 );
} );

/* ---------- arquivo ---------- */

function redeArquivo( registro ) {
	return {
		json: async ( u ) => {
			registro.push( u );
			if ( /wayback\/available/.test( u ) ) {
				if ( /morta\.com/.test( u ) || /viva\.com/.test( u ) ) {
					return { archived_snapshots: { closest: { available: true, status: '200', timestamp: '20150310000000',
						url: 'http://web.archive.org/web/20150310000000/' + decodeURIComponent( /url=([^&]+)/.exec( u )[ 1 ] ) } } };
				}
				return { archived_snapshots: {} };
			}
			if ( /\/capturar\?/.test( u ) ) {
				return { ok: true };
			}
			if ( /\/arquivopt\?/.test( u ) ) {
				if ( /publico\.pt/.test( u ) ) {
					return [ { timestamp: '20140101000000', status: '200', url: 'https://www.publico.pt/x' } ];
				}
				return [];
			}
			if ( /\/estado\?/.test( u ) ) {
				return { estado: /voltou/.test( u ) ? 'viva' : /caiu/.test( u ) ? 'morta' : 'incerta' };
			}
			throw new Error( 'sem rede' );
		}
	};
}

test( 'urlmorta: normaliza yes/no/live/dead e url-status', async () => {
	const AP = motor();
	const t = '{{citar web|url=a|urlmorta=yes}} {{citar web|url=b|deadurl=no}} {{citar web|url=c|urlmorta=live}} ' +
		'{{citar web|url=d|url-status=live}} {{citar web|url=e|urlmorta=sim|url-status=dead}} {{citar web|url=f|urlmorta=não|url-status=dead}}';
	const r = await rodar( AP, t, 'urlmorta' );

	assert.equal( r.texto, '{{citar web|url=a|urlmorta=sim}} {{citar web|url=b|urlmorta=não}} {{citar web|url=c|urlmorta=não}} ' +
		'{{citar web|url=d|urlmorta=não}} {{citar web|url=e|urlmorta=sim}} {{citar web|url=f|urlmorta=não|url-status=dead}}' );
	assert.equal( r.sinais.length, 1 );
} );

test( 'urlmorta: com o verificador, corrige sim ↔ não pelo estado da ligação', async () => {
	const AP = motor( redeArquivo( [] ) );

	AP.config.verificador = 'https://ajustesplus.toolforge.org';
	const t = '{{citar web|url=https://voltou.com/a|urlmorta=sim|arquivourl=https://web.archive.org/web/1/https://voltou.com/a}} ' +
		'{{citar web|url=https://caiu.com/b}} {{citar web|url=https://incerta.com/c|urlmorta=sim}}';
	const r = await rodar( AP, t, 'urlmorta' );

	assert.match( r.texto, /voltou\.com\/a\|urlmorta=não/ );
	assert.match( r.texto, /caiu\.com\/b\|urlmorta=sim\}\}/ );
	assert.match( r.texto, /incerta\.com\/c\|urlmorta=sim\}\}/ );
} );

test( 'buscar-arquivo: preenche a captura para URL morta e tira o {{Ligação inativa}}', async () => {
	const pedidos = [];
	const AP = motor( redeArquivo( pedidos ) );

	AP.config.verificador = 'https://ajustesplus.toolforge.org';
	const t = '<ref>{{citar web |url=https://morta.com/a |título=A |acessodata=2015-03-01 |urlmorta=sim}}</ref>' +
		'<ref>{{citar web |url=https://morta.com/b |título=B}} {{Ligação inativa|data=maio de 2020}}</ref>' +
		'<ref>{{citar web |url=https://semarquivo.com/c |título=C |urlmorta=sim}}</ref>' +
		'<ref>{{citar web |url=https://www.publico.pt/x |título=D |urlmorta=sim}}</ref>';
	const r = await rodar( AP, t, 'buscar-arquivo' );

	assert.match( r.texto, /título=A \|acessodata=2015-03-01 \|urlmorta=sim \|arquivourl=https:\/\/web\.archive\.org\/web\/20150310000000\/https:\/\/morta\.com\/a \|arquivodata=2015-03-10\}\}/ );
	assert.match( r.texto, /título=B \|arquivourl=https:\/\/web\.archive\.org\/web\/20150310000000\/https:\/\/morta\.com\/b \|arquivodata=10 de março de 2015 \|urlmorta=sim\}\}<\/ref>/ );
	assert.ok( !/Ligação inativa/.test( r.texto ) );
	assert.match( r.texto, /arquivourl=https:\/\/arquivo\.pt\/wayback\/20140101000000\/https:\/\/www\.publico\.pt\/x/ );
	assert.equal( r.sinais.filter( ( s ) => /semarquivo/.test( s.mensagem ) ).length, 1 );
	// Para .pt, o Arquivo.pt é consultado primeiro
	assert.ok( pedidos.some( ( u ) => /toolforge\.org\/arquivopt\?.*publico/.test( u ) ) );
	assert.ok( !pedidos.some( ( u ) => /archive\.org\/wayback.*publico/.test( u ) ) );
} );

test( 'arquivar: usa captura perto da acessodata e marca urlmorta=não; longe demais, não', async () => {
	const AP = motor( redeArquivo( [] ) );
	const t = '{{citar web |url=https://viva.com/a |título=A |acessodata=1 de março de 2015}} ' +
		'{{citar web |url=https://viva.com/b |título=B |acessodata=1 de março de 2022}} ' +
		'{{citar web |url=https://doi.org/10.1/x |título=C}}';
	const r = await rodar( AP, t, 'arquivar' );

	assert.match( r.texto, /título=A \|acessodata=1 de março de 2015 \|arquivourl=https:\/\/web\.archive\.org\/web\/20150310000000\/https:\/\/viva\.com\/a \|arquivodata=10 de março de 2015 \|urlmorta=não\}\}/ );
	assert.match( r.texto, /título=B \|acessodata=1 de março de 2022\}\}/ );
	assert.equal( r.alteracoes.length, 1 );
} );

test( 'arquivar: pede captura pelo verificador quando ligado nas preferências', async () => {
	const pedidos = [];
	const AP = motor( redeArquivo( pedidos ) );

	AP.config.pedirCaptura = true;
	AP.config.verificador = 'https://ajustesplus.toolforge.org';
	const r = await rodar( AP, '{{citar web |url=https://nova.com/a |título=A}}', 'arquivar' );

	assert.ok( pedidos.indexOf( 'https://ajustesplus.toolforge.org/capturar?url=https%3A%2F%2Fnova.com%2Fa' ) !== -1 );
	assert.equal( r.sinais.length, 1 );
	assert.deepEqual( simples( r.sinais[ 0 ].urls ), [ 'https://nova.com/a' ] );
} );

test( 'sem verificador: Arquivo.pt e capturas novas ficam de fora (CSP da Wikipédia), com aviso', async () => {
	const pedidos = [];
	const AP = motor( redeArquivo( pedidos ) );

	AP.config.pedirCaptura = true;
	const r = await rodar( AP, '{{citar web |url=https://www.publico.pt/y |título=A |urlmorta=sim}} {{citar web |url=https://nova.com/b |título=B}}', [ 'buscar-arquivo', 'arquivar' ] );

	assert.ok( !pedidos.some( ( u ) => /arquivo\.pt|arquivopt|capturar|web\.archive\.org\/save/.test( u ) ) );
	assert.ok( pedidos.some( ( u ) => /archive\.org\/wayback\/available.*publico/.test( u ) ) );
	assert.equal( r.avisos.length, 1 );
} );

test( 'limite de consultas: avisa e para', async () => {
	const AP = motor( redeArquivo( [] ) );

	AP.config.limiteConsultas = 1;
	const r = await rodar( AP, '{{citar web|url=https://morta.com/1|urlmorta=sim}} {{citar web|url=https://morta.com/2|urlmorta=sim}}', 'buscar-arquivo' );

	assert.equal( r.alteracoes.length, 1 );
	assert.equal( r.avisos.length, 1 );
} );

/* ---------- referências ---------- */

test( 'refs-nuas: Citoid vira {{citar web}}; título de erro não é usado', async () => {
	const AP = motor( { citoid: async ( u ) => ( /erro/.test( u ) ? [ { itemType: 'webpage', title: '404 Not Found' } ] : [ {
		itemType: 'newspaperArticle', title: 'Título | com barra', publicationTitle: 'O Globo', date: '2021-07-04',
		author: [ [ 'Ana', 'Souza' ], [ '', 'Redação' ] ], language: 'en-US', url: u
	} ] ) } );
	const t = '<ref name="n">https://oglobo.globo.com/x</ref> <ref>[https://site.com/erro Página]</ref> <ref>[https://site.com/erro2]</ref>';
	const r = await rodar( AP, t, 'refs-nuas' );

	assert.match( r.texto, /^<ref name="n">\{\{citar web \|último=Souza \|primeiro=Ana \|autor2=Redação \|título=Título &#124; com barra \|obra=O Globo \|data=4 de julho de 2021 \|url=https:\/\/oglobo\.globo\.com\/x \|acessodata=29 de novembro de 2026 \|língua=en\}\}<\/ref>/ );
	// Título original da ref é usado quando o do Citoid é de página de erro
	assert.match( r.texto, /título=Página/ );
	assert.match( r.texto, /<ref>\[https:\/\/site\.com\/erro2\]<\/ref>/ );
	assert.equal( r.sinais.length, 1 );
} );

test( 'refs-nuas: livro e periódico', async () => {
	const AP = motor();

	assert.equal( AP.citacaoDoCitoid( { itemType: 'book', title: 'Livro', author: [ [ 'José', 'Saramago' ] ], publisher: 'Caminho', place: 'Lisboa', date: '1995', ISBN: [ '9789722110' ] }, 'https://books.google.com/books?id=1' ),
		'{{citar livro |último=Saramago |primeiro=José |título=Livro |editora=Caminho |local=Lisboa |isbn=9789722110 |data=1995 |url=https://books.google.com/books?id=1 |acessodata=29 de novembro de 2026}}' );
	assert.match( AP.citacaoDoCitoid( { itemType: 'journalArticle', title: 'Art', publicationTitle: 'Nature', volume: '5', issue: '2', pages: '1-9', DOI: '10.1/x', PMCID: 'PMC77' }, 'https://x' ),
		/^\{\{citar periódico \|título=Art \|periódico=Nature \|volume=5 \|número=2 \|páginas=1-9 \|doi=10\.1\/x \|pmc=77 \|url=https:\/\/x/ );
} );

test( 'obra: domínio vira o nome do veículo, ligado só na primeira vez e só se o artigo existe', async () => {
	const AP = motor( { api: async ( p ) => ( { query: { pages: p.titles.split( '|' ).map( ( t ) => ( t === 'G1' ? { title: t, missing: true } : { title: t } ) ) } } ) } );
	const t = '{{citar web |url=https://www1.folha.uol.com.br/a |obra=folha.uol.com.br}} {{citar web |url=x |obra=www.folha.uol.com.br}} ' +
		'{{citar web |url=https://g1.globo.com/b}} {{citar web |url=y |publicado=bbc.com/portuguese}} {{citar web |url=z |obra=exemplo.com}}';
	const r = await rodar( AP, t, 'obra' );

	assert.equal( r.texto, '{{citar web |url=https://www1.folha.uol.com.br/a |obra=[[Folha de S.Paulo]]}} {{citar web |url=x |obra=Folha de S.Paulo}} ' +
		'{{citar web |url=https://g1.globo.com/b |obra=G1}} {{citar web |url=y |publicado=[[BBC News Brasil]]}} {{citar web |url=z |obra=exemplo.com}}' );
} );

test( 'refs-repetidas: nome com o site e número; reaproveita nome existente e não repete nomes', async () => {
	const AP = motor();
	const c1 = '{{citar web |url=https://g1.globo.com/a |título=A}}';
	const c2 = '{{citar web|url=https://www1.folha.uol.com.br/b|título=B}}';
	const t = 'a<ref>' + c1 + '</ref> b<ref>' + c1 + '</ref> c<ref name="g1-1">outra</ref> d<ref>' + c2 + '</ref> ' +
		'e<ref name="ja">' + c2.replace( /\|/g, ' | ' ) + '</ref> f<ref name=ja/> g<ref>' + c2 + '</ref>';
	const r = await rodar( AP, t, 'refs-repetidas' );

	assert.equal( r.texto, 'a<ref name="g1-2">' + c1 + '</ref> b<ref name="g1-2" /> c<ref name="g1-1">outra</ref> d<ref name="ja">' + c2 + '</ref> ' +
		'e<ref name="ja" /> f<ref name=ja/> g<ref name="ja" />' );
} );

test( 'baseNomeRef: plataformas, subdomínios genéricos e livros sem URL', () => {
	const AP = motor();

	assert.equal( AP.baseNomeRef( '{{citar web|url=https://noticias.uol.com.br/x}}' ), 'uol' );
	assert.equal( AP.baseNomeRef( '{{citar web|url=https://oglobo.globo.com/x}}' ), 'oglobo' );
	assert.equal( AP.baseNomeRef( '{{citar web|url=https://www.bbc.co.uk/x}}' ), 'bbc' );
	assert.equal( AP.baseNomeRef( '{{citar web|url=https://brasil.elpais.com/x}}' ), 'elpais' );
	assert.equal( AP.baseNomeRef( '{{citar web|url=https://books.google.com.br/books?id=1}}' ), 'google-books' );
	assert.equal( AP.baseNomeRef( '{{citar livro|último=Saramago|título=Ensaio}}' ), 'saramago' );
	assert.equal( AP.baseNomeRef( 'texto solto' ), 'ref' );
} );

test( 'ref-repetida-frase: [1][1] vira [1]; na mesma frase separada por texto, sinaliza', async () => {
	const AP = motor();
	const t = 'A<ref name="a">x</ref><ref name="a" /> B<ref name="b" /><ref name="c" /><ref name="b" />. ' +
		'C<ref name="d" /> e D<ref name="d" />. E<ref name="e" />. F<ref name="e" />.';
	const r = await rodar( AP, t, 'ref-repetida-frase' );

	assert.equal( r.texto, 'A<ref name="a">x</ref> B<ref name="b" /><ref name="c" />. C<ref name="d" /> e D<ref name="d" />. E<ref name="e" />. F<ref name="e" />.' );
	assert.equal( r.sinais.length, 1 );
	assert.match( r.sinais[ 0 ].mensagem, /\(d\)/ );
} );

test( 'ref-repetida-frase: se a removida tem o conteúdo, ele passa para a mantida', async () => {
	const AP = motor();
	const r = await rodar( AP, 'A<ref name="a" /><ref name="a">x</ref>.', 'ref-repetida-frase' );

	assert.equal( r.texto, 'A<ref name="a">x</ref>.' );
} );

test( 'espaco-ref: tira o espaço, mas não após "=", "|" nem no início de lista', async () => {
	const AP = motor();
	const t = 'texto <ref>a</ref> e [[x]] <ref>b</ref>\n|nota= <ref>c</ref>\n* <ref>d</ref>\n pre <ref>e</ref>';
	const r = await rodar( AP, t, 'espaco-ref' );

	assert.equal( r.texto, 'texto<ref>a</ref> e [[x]]<ref>b</ref>\n|nota= <ref>c</ref>\n* <ref>d</ref>\n pre <ref>e</ref>' );
} );

test( 'ordenar-refs: [3][1] → [1][3] pela numeração do MediaWiki', async () => {
	const AP = motor();
	const t = 'A<ref name="a">1</ref> B<ref name="b">2</ref> C<ref name="c">3</ref><ref name="a" /> D<ref name="b" /><ref name="a" /><ref>4</ref>';
	const r = await rodar( AP, t, 'ordenar-refs' );

	assert.equal( r.texto, 'A<ref name="a">1</ref> B<ref name="b">2</ref> C<ref name="a" /><ref name="c">3</ref> D<ref name="a" /><ref name="b" /><ref>4</ref>' );
	assert.equal( r.alteracoes.length, 2 );
} );

/* ---------- ligações e wikitexto ---------- */

test( 'ligacoes: redundantes, trilha, sublinhados, externa para a pt.wiki e autoligação', async () => {
	const AP = motor();
	const t = '[[Foo|Foo]] [[foo|Foo]] [[Foo|foos]] [[Foo_bar|x]] [[ Foo ]] [[Foo#S|Foo]] [[Foo|]] ' +
		'[https://pt.wikipedia.org/wiki/S%C3%A3o_Paulo SP] [[Teste]] [[Teste|o teste]] [[Ficheiro:X.jpg|thumb|Foo]] [[Categoria:Foo|Foo]]';
	const r = await rodar( AP, t, 'ligacoes' );

	assert.equal( r.texto, '[[Foo]] [[Foo]] [[foo]]s [[Foo bar|x]] [[Foo]] [[Foo#S|Foo]] [[Foo|]] ' +
		'[[São Paulo|SP]] Teste o teste [[Ficheiro:X.jpg|thumb|Foo]] [[Categoria:Foo|Foo]]' );
} );

test( 'ligacoes-codificadas', async () => {
	const AP = motor();
	const r = await rodar( AP, '[[Fo%C3%A3o]] [[Fo%C3%A3o|x]] [[A%7CB]] [[100%]]', 'ligacoes-codificadas' );

	assert.equal( r.texto, '[[Foão]] [[Foão|x]] [[A%7CB]] [[100%]]' );
} );

test( 'ligacoes-caixa: troca o alvo; só acento muda também o texto', async () => {
	const AP = motor( { api: async ( p ) => {
		if ( p.list === 'search' ) {
			return { query: { search: [ { title: { 'Sao paulo': 'São Paulo', 'Partido dos trabalhadores': 'Partido dos Trabalhadores', 'Outra': 'Outro' }[ p.srsearch ] } ] } };
		}
		return { query: { pages: p.titles.split( '|' ).map( ( t ) => ( { title: t, ns: 0, missing: /Sao|trabalhadores|Outra/.test( t ) ? true : undefined } ) ) } };
	} } );
	const t = '[[sao paulo]] [[Partido dos trabalhadores]] [[Partido dos trabalhadores|PT]] [[Outra]] [[Existe]]';
	const r = await rodar( AP, t, 'ligacoes-caixa' );

	assert.match( r.texto, /^\[\[São Paulo\|são paulo\]\] / );
	assert.match( r.texto, /\[\[Partido dos Trabalhadores\|Partido dos trabalhadores\]\] \[\[Partido dos Trabalhadores\|PT\]\] \[\[Outra\]\] \[\[Existe\]\]$/ );
} );

test( 'transferirAcentos mantém a caixa do texto', () => {
	const AP = motor();

	assert.equal( AP.transferirAcentos( 'Sao paulo', 'São Paulo' ), 'São paulo' );
	assert.equal( AP.transferirAcentos( 'SAO PAULO', 'São Paulo' ), 'SÃO PAULO' );
	assert.equal( AP.transferirAcentos( 'abc', 'abcd' ), null );
} );

test( 'sobreligacao: fica a primeira da introdução e a primeira do corpo; listas, tabelas e infocaixas não contam', async () => {
	const AP = motor();
	const t = '{{Info|x=[[A]]}}\n[[A]] e [[A|outro A]] e [[B]].\n== S ==\n[[A]] de novo, [[A]] e [[B]]s e [[B]].\n* [[A]]\n{|\n| [[A]]\n|}\n<ref>[[A]]</ref>\n== Ver também ==\nTexto [[A]]';
	const r = await rodar( AP, t, 'sobreligacao' );

	assert.equal( r.texto, '{{Info|x=[[A]]}}\n[[A]] e outro A e [[B]].\n== S ==\n[[A]] de novo, A e [[B]]s e B.\n* [[A]]\n{|\n| [[A]]\n|}\n<ref>[[A]]</ref>\n== Ver também ==\nTexto [[A]]' );
} );

test( 'cabecalhos: negrito, dois-pontos, ligação, "=" desiguais e seção vazia repetida', async () => {
	const AP = motor();
	const t = "== '''História:''' ==\na\n=== [[Lisboa|A cidade]] ====\nb\n== Referências ==\n== Referências ==\n{{Referências}}\n= Topo =\nc";
	const r = await rodar( AP, t, 'cabecalhos' );

	assert.equal( r.texto, '== História ==\na\n=== A cidade ===\nb\n== Referências ==\n{{Referências}}\n= Topo =\nc' );
	assert.equal( r.sinais.length, 1 );
} );

test( 'interwikis: saem com item no Wikidata; sem item, só sinaliza', async () => {
	let AP = motor();
	const t = 'Texto.\n[[Categoria:X]]\n[[en:Foo]]\n[[es:Foo]] [[fr:Foo]]\n[[:en:Foo|inline]]';
	let r = await rodar( AP, t, 'interwikis', { itemWikidata: 'Q1' } );

	assert.equal( r.texto, 'Texto.\n[[Categoria:X]]\n[[:en:Foo|inline]]' );

	AP = motor( { api: async () => ( { query: { pages: [ { title: 'Teste' } ] } } ) } );
	r = await rodar( AP, t, 'interwikis' );
	assert.equal( r.texto, t );
	assert.equal( r.sinais.length, 1 );
} );

test( 'categorias: repetida sai e a chave de ordenação fica', async () => {
	const AP = motor();
	const r = await rodar( AP, '[[Categoria:A]]\n[[Categoria:B]]\n[[categoria:A|z]]\n[[Category:B]]\n[[Categoria:C|x]] [[Categoria:C|y]]', 'categorias' );

	assert.equal( r.texto, '[[Categoria:A|z]]\n[[Categoria:B]]\n[[Categoria:C|x]] [[Categoria:C|y]]' );
	assert.equal( r.sinais.length, 1 );
} );

test( 'opcoes-imagem: vazias, repetidas, px; contradições sinalizadas', async () => {
	const AP = motor();
	const t = '[[Ficheiro:A.jpg|thumb|thumb||250 px|legenda]] [[Imagem:B.png|miniatura|thumb|300pxpx|direita|left|x]] [[File:C.svg|center|200px|alt=a|legenda [[ligada]]]]';
	const r = await rodar( AP, t, 'opcoes-imagem' );

	assert.equal( r.texto, '[[Ficheiro:A.jpg|thumb|250px|legenda]] [[Imagem:B.png|miniatura|300px|direita|left|x]] [[File:C.svg|center|200px|alt=a|legenda [[ligada]]]]' );
	assert.equal( r.sinais.length, 1 );
} );

test( 'parametros-duplicados: iguais e vazios saem; diferentes são sinalizados', async () => {
	const AP = motor();
	const t = '{{Info/X\n| nome = A\n| imagem =\n| nome = A\n| imagem = B.jpg\n}} {{c|a=1|a=2}} {{d|x=|x=}}';
	const r = await rodar( AP, t, 'parametros-duplicados' );

	assert.equal( r.texto, '{{Info/X\n| nome = A\n| imagem = B.jpg\n}} {{c|a=1|a=2}} {{d|x=}}' );
	assert.equal( r.sinais.length, 1 );
} );

/* ---------- manutenção ---------- */

test( 'multiplas-marcas: três no topo viram {{Múltiplos problemas}}; menos de três, nada', async () => {
	let AP = motor();
	const t = '{{Sem fontes|data=maio de 2020}}\n{{Wikificação|data=junho de 2021}}\n{{Revisão|data=julho de 2021}}\n{{Info/Pessoa}}\nTexto';
	let r = await rodar( AP, t, 'multiplas-marcas' );

	assert.equal( r.texto, '{{Múltiplos problemas|\n{{Sem fontes|data=maio de 2020}}\n{{Wikificação|data=junho de 2021}}\n{{Revisão|data=julho de 2021}}\n}}\n{{Info/Pessoa}}\nTexto' );

	r = await rodar( AP, '{{Sem fontes}}\n{{Revisão}}\nTexto', 'multiplas-marcas' );
	assert.equal( r.texto, '{{Sem fontes}}\n{{Revisão}}\nTexto' );

	AP = motor();
	AP.config.formatoMarcas = 'multitag';
	r = await rodar( AP, t, 'multiplas-marcas' );
	assert.match( r.texto, /^\{\{Multitag\|sfontes\|wkf\|rev\|data=maio de 2020\}\}\n/ );
} );

test( 'multiplas-marcas: marca fora do invólucro existente entra nele', async () => {
	const AP = motor();
	const r = await rodar( AP, '{{Múltiplos problemas|\n{{Sem fontes}}\n{{Revisão}}\n}}\n{{Wikificação}}\nTexto', 'multiplas-marcas' );

	assert.equal( r.texto, '{{Múltiplos problemas|\n{{Sem fontes}}\n{{Revisão}}\n{{Wikificação}}\n}}\nTexto' );
} );

test( 'multiplas-marcas: marcas reconhecidas pela categoria (API)', async () => {
	const AP = motor( { api: async () => ( { query: { pages: [ { title: 'Predefinição:Nova marca', categories: [ { title: 'Categoria:!Avisos para artigos com problemas' } ] } ] } } ) } );
	const r = await rodar( AP, '{{Nova marca}}\n{{Sem fontes}}\n{{Revisão}}\nTexto', 'multiplas-marcas' );

	assert.match( r.texto, /^\{\{Múltiplos problemas\|\n\{\{Nova marca\}\}/ );
} );

test( 'esboco: sinaliza acima do limite de prosa', async () => {
	const AP = motor();

	AP.config.limiteEsboco = 100;
	let r = await rodar( AP, 'Texto curto.\n{{Esboço-biografia}}', 'esboco' );

	assert.equal( r.sinais.length, 0 );
	r = await rodar( AP, 'Palavra '.repeat( 40 ) + '<ref>' + 'x'.repeat( 500 ) + '</ref>\n{{Esboço-biografia}}', 'esboco' );
	assert.equal( r.sinais.length, 1 );
	assert.equal( r.texto, 'Palavra '.repeat( 40 ) + '<ref>' + 'x'.repeat( 500 ) + '</ref>\n{{Esboço-biografia}}' );
} );

test( 'imagem-wikidata: sinaliza com ação; a ação preenche a infocaixa', async () => {
	const AP = motor( { p18: async () => 'Foto de teste.jpg' } );
	const t = '{{Info/Pessoa\n| nome = A\n| imagem =\n}}\nTexto';
	const r = await rodar( AP, t, 'imagem-wikidata', { itemWikidata: 'Q5' } );

	assert.equal( r.sinais.length, 1 );
	assert.equal( r.sinais[ 0 ].acao, 'inserir-imagem' );
	assert.equal( AP.inserirImagemNaInfocaixa( t, r.sinais[ 0 ].arquivo ), '{{Info/Pessoa\n| nome = A\n| imagem = Foto de teste.jpg\n}}\nTexto' );

	const r2 = await rodar( AP, '{{Info/Pessoa\n| imagem = X.jpg\n}}', 'imagem-wikidata', { itemWikidata: 'Q5' } );

	assert.equal( r2.sinais.length, 0 );
} );

/* ---------- sinalizações de fontes ---------- */

test( 'fnf: lê a tabela de WP:FNF e aponta os domínios (também dentro de arquivos)', async () => {
	const AP = motor();
	const lista = AP.lerListaFnf( require( './ambiente.js' ).FNF );

	assert.ok( lista.length > 100 );
	assert.ok( lista.some( ( f ) => f.dominios.indexOf( 'transfermarkt.com.br' ) !== -1 ) );
	const r = await rodar( AP, '<ref>https://www.transfermarkt.com.br/a</ref> <ref>https://transfermarkt.pt/b</ref> ' +
		'<ref>{{citar web|url=https://x.com|arquivourl=https://web.archive.org/web/2020/https://brasilescola.uol.com.br/y}}</ref> <ref>https://uol.com.br/z</ref>', 'fnf' );

	assert.equal( r.sinais.length, 2 );
	assert.match( r.sinais[ 0 ].mensagem, /Transfermarkt.*2 ocorrência/ );
	assert.match( r.sinais[ 1 ].mensagem, /Brasil Escola/ );
	assert.equal( r.alteracoes.length, 0 );
} );

test( 'wikipedia-fonte e tipos-fonte', async () => {
	const AP = motor();
	const t = '<ref>https://en.wikipedia.org/wiki/X</ref><ref>https://www.wikiwand.com/pt/X</ref>' +
		'<ref>{{citar livro|título=X|editora=Books LLC}}</ref><ref>https://fulano.blogspot.com/a</ref>' +
		'<ref>https://www.instagram.com/p/1</ref><ref>https://www.prnewswire.com/a</ref><ref>https://www.imdb.com/name/nm1</ref>';
	const r1 = await rodar( AP, t, 'wikipedia-fonte' );
	const r2 = await rodar( AP, t, 'tipos-fonte' );

	assert.equal( r1.sinais.length, 3 );
	assert.equal( r2.sinais.length, 4 );
	assert.deepEqual( simples( r2.sinais.map( ( s ) => s.mensagem.split( ' ' )[ 0 ] ) ), [ 'Site', 'Rede', 'Comunicado', 'Conteúdo' ] );
} );

test( 'rastro-ia: utm de IA, artefatos, ISBN inválido e DOI inexistente', async () => {
	const AP = motor( { doi: async ( d ) => ( d === '10.1000/falso' ? { existe: false } : { existe: true, titulo: 'Completely different paper about frogs' } ) } );
	const t = 'Texto.<ref>https://x.com/a?utm_source=chatgpt.com</ref> Outro :contentReference[oaicite:0]{index=0}\n' +
		'{{citar livro|título=A|isbn=978-85-359-0277-0}} {{citar livro|título=B|isbn=978-0-306-40615-7}}\n' +
		'{{citar periódico|título=Estudo sobre sapos|doi=10.1000/falso}} {{citar periódico|título=Climate change in cities|doi=10.2000/outro}}';
	const r = await rodar( AP, t, 'rastro-ia' );
	const m = r.sinais.map( ( s ) => s.mensagem );

	assert.ok( m.some( ( x ) => /utm_source=chatgpt\.com/.test( x ) ) );
	assert.ok( m.some( ( x ) => /oaicite/.test( x ) ) );
	assert.ok( m.some( ( x ) => /ISBN 978-85-359-0277-0/.test( x ) ) );
	assert.ok( !m.some( ( x ) => /ISBN 978-0-306-40615-7/.test( x ) ) );
	assert.ok( m.some( ( x ) => /10\.1000\/falso não existe/.test( x ) ) );
	assert.ok( m.some( ( x ) => /10\.2000\/outro é de outro trabalho/.test( x ) ) );
	assert.equal( r.texto, t );
} );

test( 'rastro-ia roda sobre o original: a marca é vista mesmo com os rastreadores ligados', async () => {
	const AP = motor();
	const r = await rodar( AP, '<ref>https://x.com/a?utm_source=chatgpt.com</ref>', [ 'rastreadores', 'rastro-ia' ] );

	assert.equal( r.texto, '<ref>https://x.com/a</ref>' );
	assert.equal( r.sinais.length, 1 );
} );

test( 'DOI pelo doi.org (permitido pela CSP) e título pelo verificador', async () => {
	const pedidos = [];
	const AP = motor( { doi: undefined, json: async ( u ) => {
		pedidos.push( u );
		if ( /doi\.org\/api\/handles\/10\.1000%2Fnao/.test( u ) ) {
			return { responseCode: 100 };
		}
		if ( /doi\.org\/api\/handles/.test( u ) ) {
			return { responseCode: 1 };
		}
		if ( /\/crossref\?doi=/.test( u ) ) {
			return { message: { title: [ 'Outro trabalho sobre rãs' ] } };
		}
		throw new Error( 'x' );
	} } );

	assert.deepEqual( simples( await AP.rede.doi( '10.1000/nao' ) ), { existe: false } );
	assert.deepEqual( simples( await AP.rede.doi( '10.1000/sim' ) ), { existe: true } );
	AP.config.verificador = 'https://ajustesplus.toolforge.org';
	assert.deepEqual( simples( await AP.rede.doi( '10.1000/sim' ) ), { existe: true, titulo: 'Outro trabalho sobre rãs' } );
	assert.ok( !pedidos.some( ( u ) => /api\.crossref\.org/.test( u ) ) );
} );

test( 'isbnValido', () => {
	const AP = motor();

	assert.ok( AP.isbnValido( '978-0-306-40615-7' ) );
	assert.ok( AP.isbnValido( '0-306-40615-2' ) );
	assert.ok( AP.isbnValido( '080442957X' ) );
	assert.ok( !AP.isbnValido( '978-0-306-40615-8' ) );
} );

test( 'datas-incoerentes', async () => {
	const AP = motor();
	const t = '{{citar web|url=a|data=5 de março de 2020|acessodata=1 de março de 2020}} {{citar web|url=b|acessodata=1 de janeiro de 2030}} ' +
		'{{citar web|url=c|data=2019|arquivodata=2018-05-01}} {{citar web|url=d|acessodata=1990}} {{citar web|url=e|data=2020|acessodata=maio de 2020}}';
	const r = await rodar( AP, t, 'datas-incoerentes' );

	assert.equal( r.sinais.length, 4 );
} );

/* ---------- execução ---------- */

test( 'zonas protegidas não mudam e um ajuste com erro não para os demais', async () => {
	const AP = motor();

	AP.registrar( { id: 'quebrado', grupo: 'refs', ordem: 0, executar: () => {
		throw new Error( 'pane' );
	} } );
	const t = '<!-- [[Foo|Foo]] https://x.com/?utm_source=a --> <nowiki>[[Foo|Foo]]</nowiki> [[Foo|Foo]]';
	const r = await AP.executar( t, { somente: [ 'quebrado', 'ligacoes', 'rastreadores' ], titulo: 'X' } );

	assert.equal( r.texto, '<!-- [[Foo|Foo]] https://x.com/?utm_source=a --> <nowiki>[[Foo|Foo]]</nowiki> [[Foo]]' );
	assert.equal( r.avisos.length, 1 );
	assert.match( r.avisos[ 0 ].mensagem, /pane/ );
} );

test( 'desligados nas preferências não rodam', async () => {
	const AP = motor();
	const r = await AP.executar( '[[Foo|Foo]] https://x.com/?fbclid=1', { desligados: [ 'ligacoes' ], somente: [ 'ligacoes', 'rastreadores' ] } );

	assert.equal( r.texto, '[[Foo|Foo]] https://x.com/' );
} );
