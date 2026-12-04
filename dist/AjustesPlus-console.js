/**
 * AjustesPlus — pacote para o console (gerado por gerar-pacote-console.js).
 * Abra a edição de uma página, cole este arquivo inteiro no console e pressione Enter.
 * Inspirado no Ajustes.js de Dbastro e Luizdl.
 */
mw.loader.using( ["jquery.ui","jquery.textSelection","mediawiki.api","mediawiki.util","mediawiki.user","mediawiki.storage","mediawiki.notification"] ).then( function () {
// Permite colar de novo sem duplicar o botão
$( '#ap-ajustar, #ap-console-css' ).remove();
delete window.ajustesplus;
$( '<style id="ap-console-css"></style>' ).text( "/* AjustesPlus — estilo do painel e das preferências */\n\n.ap-dialogo {\n\tfont-size: 0.875rem;\n}\n\n.ap-dialogo .ui-dialog-content {\n\tline-height: 1.5;\n}\n\n.ap-painel h3,\n.ap-prefs legend {\n\tfont-size: 1em;\n\tfont-weight: bold;\n\tmargin: 0.8em 0 0.3em;\n\tpadding: 0;\n\tborder: 0;\n}\n\n.ap-sumario {\n\tmargin: 0 0 0.5em;\n}\n\n.ap-progresso {\n\tfont-style: italic;\n\tcolor: var( --color-subtle, #54595d );\n}\n\n.ap-progresso::before {\n\tcontent: '⏳ ';\n\tfont-style: normal;\n}\n\n.ap-ajustes,\n.ap-sinais,\n.ap-avisos {\n\tmargin: 0 0 0 1.2em;\n\tpadding: 0;\n}\n\n.ap-ajustes > li,\n.ap-sinais > li,\n.ap-avisos > li {\n\tmargin: 0.25em 0;\n}\n\n.ap-detalhes {\n\tmargin: 0.3em 0 0.6em 1.5em;\n\tfont-size: 0.92em;\n\tword-break: break-word;\n}\n\n.ap-detalhes del {\n\tcolor: var( --color-destructive, #bf3c2c );\n\tbackground: var( --background-color-destructive-subtle, #ffe9e5 );\n\ttext-decoration: line-through;\n}\n\n.ap-detalhes ins {\n\tcolor: var( --color-success, #177860 );\n\tbackground: var( --background-color-success-subtle, #dff2eb );\n\ttext-decoration: none;\n}\n\n.ap-detalhe,\n.ap-n,\n.ap-tipo {\n\tcolor: var( --color-subtle, #54595d );\n}\n\n.ap-etiqueta {\n\tdisplay: inline-block;\n\tpadding: 0 0.4em;\n\tborder-radius: 2px;\n\tbackground: var( --background-color-warning-subtle, #fdf2d5 );\n\tcolor: var( --color-base, #202122 );\n\tfont-size: 0.9em;\n}\n\n.ap-avisos .ap-etiqueta {\n\tbackground: var( --background-color-neutral, #eaecf0 );\n}\n\n.ap-ir,\n.ap-ver,\n.ap-acao {\n\tfont-size: 0.85em;\n\tpadding: 0 0.5em;\n\tmargin-left: 0.3em;\n\tcursor: pointer;\n}\n\n.ap-nota,\n.ap-creditos {\n\tmargin-top: 1em;\n\tfont-size: 0.9em;\n\tcolor: var( --color-subtle, #54595d );\n}\n\n.ap-prefs fieldset {\n\tmargin: 0 0 0.8em;\n\tpadding: 0.4em 0.8em;\n\tborder: 1px solid var( --border-color-subtle, #c8ccd1 );\n}\n\n.ap-pref {\n\tdisplay: block;\n\tmargin: 0.35em 0;\n}\n\n.ap-pref small {\n\tmargin-left: 1.6em;\n\tcolor: var( --color-subtle, #54595d );\n}\n\n.ap-largo {\n\twidth: 100%;\n\tmax-width: 30em;\n\tbox-sizing: border-box;\n}\n\n#ap-ajustar {\n\tmargin-left: 0.4em;\n}\n" ).appendTo( 'head' );

/* ===== AjustesPlus-mensagens.js ===== */
/**
 * AjustesPlus — mensagens de interface
 *
 * Chaves: ajuste-<id> (nome), ajuste-<id>-desc (o que faz), resumo-<id> (no resumo
 * de edição), sinal-* (sinalizações), ap-* e pref-* (painel e preferências).
 * $1, $2… são trocados pelos valores; [[Página|texto]] e [https://… texto] viram
 * ligações no painel.
 */
window.ajustesplusMensagens = {
	// Grupos
	'grupo-arquivo': 'Fontes mortas e arquivamento',
	'grupo-fontes': 'Fontes (só sinaliza)',
	'grupo-urls': 'URLs',
	'grupo-refs': 'Referências',
	'grupo-wikitexto': 'Ligações e wikitexto',
	'grupo-manutencao': 'Manutenção',

	// Ajustes: nome, descrição, resumo de edição
	'ajuste-rastro-ia': 'Rastro de IA',
	'ajuste-rastro-ia-desc': 'Aponta marcas de texto gerado por IA (utm_source=chatgpt.com, oaicite, turn0search, frases de assistente, Markdown), DOI inexistente (e, com o verificador, DOI de outro trabalho) e ISBN com dígito verificador errado.',
	'resumo-rastro-ia': 'rastro de IA',
	'ajuste-parametros-duplicados': 'Parâmetros duplicados',
	'ajuste-parametros-duplicados-desc': 'O mesmo parâmetro duas vezes em qualquer predefinição: se os valores forem iguais ou um estiver vazio, fica um só; valores diferentes são sinalizados.',
	'resumo-parametros-duplicados': 'parâmetros duplicados',
	'ajuste-encurtadores': 'Encurtadores',
	'ajuste-encurtadores-desc': 'Troca ligações encurtadas (bit.ly, t.co, goo.gl…) pelo endereço final. Precisa do verificador; sem ele, só sinaliza.',
	'resumo-encurtadores': 'URLs encurtadas expandidas',
	'ajuste-rastreadores': 'Rastreadores',
	'ajuste-rastreadores-desc': 'Tira parâmetros de rastreamento das URLs (utm_*, fbclid, gclid, igshid, si= do YouTube e do Spotify, #:~:text= e outros). URLs de arquivo não são tocadas.',
	'resumo-rastreadores': 'rastreadores',
	'ajuste-google-books': 'Google Books',
	'ajuste-google-books-desc': 'Reduz ligações do Google Books a id e página (mantém a busca dentro do livro) e converte o formato google.com/books/edition.',
	'resumo-google-books': 'Google Books',
	'ajuste-refs-nuas': 'Refs nuas → citação',
	'ajuste-refs-nuas-desc': '<ref>URL</ref> e <ref>[URL título]</ref> viram {{citar web}}, {{citar livro}} ou {{citar periódico}} preenchida pelo Citoid, o mesmo serviço do editor visual.',
	'resumo-refs-nuas': 'refs nuas → citação',
	'ajuste-identificadores': 'Identificadores da URL',
	'ajuste-identificadores-desc': 'DOI, PMID, PMC, arXiv, JSTOR, HDL e OCLC de dentro da URL viram parâmetros da citação; se a URL só leva ao identificador, ela sai.',
	'resumo-identificadores': 'identificadores',
	'ajuste-obra': 'Campo obra/publicado',
	'ajuste-obra-desc': 'Domínio no |obra= ou |publicado= ("folha.uol.com.br") vira o nome do veículo ("Folha de S.Paulo"), com ligação só na primeira ocorrência; citação web sem obra de veículo conhecido ganha o nome.',
	'resumo-obra': 'obra/publicado',
	'ajuste-urlmorta': 'Corrigir urlmorta',
	'ajuste-urlmorta-desc': 'Normaliza |urlmorta= (yes, no, live, dead, url-status → sim/não). Com o verificador, também troca sim ↔ não conforme a ligação responde.',
	'resumo-urlmorta': 'urlmorta',
	'ajuste-buscar-arquivo': 'Arquivo para URL morta',
	'ajuste-buscar-arquivo-desc': 'Para URL marcada como morta, procura a captura mais próxima da data de acesso no Wayback Machine (e, com o verificador, no Arquivo.pt) e preenche arquivourl, arquivodata e urlmorta=sim.',
	'resumo-buscar-arquivo': 'arquivo para ligação inativa',
	'ajuste-arquivar': 'Arquivo preventivo',
	'ajuste-arquivar-desc': 'Para URL viva sem arquivo, preenche uma captura já existente perto da data de acesso (com urlmorta=não). Com o verificador, pode também pedir capturas novas (preferências).',
	'resumo-arquivar': 'arquivo preventivo',
	'ajuste-ligacoes-codificadas': 'Ligações %-codificadas',
	'ajuste-ligacoes-codificadas-desc': '[[Fo%C3%A3o]] → [[Foão]].',
	'resumo-ligacoes-codificadas': 'ligações %-codificadas',
	'ajuste-ligacoes': 'Ligações',
	'ajuste-ligacoes-desc': '[[Foo|Foo]] → [[Foo]], [[Foo|Foos]] → [[Foo]]s, sublinhados e espaços no alvo, ligação externa para a pt.wikipedia → interna, ligação para a própria página → texto.',
	'resumo-ligacoes': 'ligações',
	'ajuste-ligacoes-caixa': 'Ligações com caixa ou acento errado',
	'ajuste-ligacoes-caixa-desc': 'Ligação vermelha cujo artigo existe com outra caixa ou acentuação ([[Sao Paulo]] → [[São Paulo]]).',
	'resumo-ligacoes-caixa': 'ligações com caixa/acento',
	'ajuste-sobreligacao': 'Sobreligação',
	'ajuste-sobreligacao-desc': 'O mesmo alvo ligado de novo na prosa vira texto; ficam a primeira ligação da introdução e a primeira do corpo. Infocaixas, tabelas, listas, legendas e refs não contam.',
	'resumo-sobreligacao': 'sobreligação',
	'ajuste-cabecalhos': 'Cabeçalhos',
	'ajuste-cabecalhos-desc': 'Tira negrito, dois-pontos final e ligações dos títulos de seção, iguala os "=" e remove a seção vazia repetida (ex.: dois "Referências").',
	'resumo-cabecalhos': 'cabeçalhos',
	'ajuste-interwikis': 'Interwikis locais',
	'ajuste-interwikis-desc': 'Remove [[en:…]] e afins quando a página já tem item no Wikidata; sem item, só sinaliza.',
	'resumo-interwikis': 'interwikis locais',
	'ajuste-categorias': 'Categorias duplicadas',
	'ajuste-categorias-desc': 'Categoria repetida sai (a chave de ordenação, se houver, fica).',
	'resumo-categorias': 'categorias duplicadas',
	'ajuste-opcoes-imagem': 'Opções de imagem',
	'ajuste-opcoes-imagem-desc': 'Em [[Ficheiro:…]]: tira opções vazias e repetidas, corrige "250 px" e "250pxpx"; opções que se contradizem são sinalizadas.',
	'resumo-opcoes-imagem': 'opções de imagem',
	'ajuste-refs-repetidas': 'Refs repetidas',
	'ajuste-refs-repetidas-desc': 'Refs idênticas viram uma só com nome (o site e um número: g1-1, folha-3); as outras reutilizam o nome.',
	'resumo-refs-repetidas': 'refs repetidas',
	'ajuste-ref-repetida-frase': '[1][1] na mesma frase',
	'ajuste-ref-repetida-frase-desc': 'A mesma ref duas vezes seguidas fica uma só; repetida na mesma frase, mas separada por texto, é sinalizada.',
	'resumo-ref-repetida-frase': 'ref repetida',
	'ajuste-espaco-ref': 'Espaço antes de <ref>',
	'ajuste-espaco-ref-desc': '"texto <ref>" → "texto<ref>".',
	'resumo-espaco-ref': 'espaço antes de ref',
	'ajuste-ordenar-refs': 'Ordenar refs',
	'ajuste-ordenar-refs-desc': '[3][1] → [1][3], na ordem da numeração.',
	'resumo-ordenar-refs': 'ordem das refs',
	'ajuste-multiplas-marcas': 'Três ou mais marcas no topo',
	'ajuste-multiplas-marcas-desc': 'Junta as marcas de manutenção do topo em {{Múltiplos problemas}} (ou {{Multitag}}, nas preferências), mantendo as datas.',
	'resumo-multiplas-marcas': 'marcas agrupadas',
	'ajuste-fnf': 'Fontes não confiáveis (WP:FNF)',
	'ajuste-fnf-desc': 'Aponta os domínios da lista de Wikipédia:Fontes não confiáveis, lida ao vivo.',
	'resumo-fnf': 'fontes não confiáveis',
	'ajuste-wikipedia-fonte': 'Wikipédia como fonte',
	'ajuste-wikipedia-fonte-desc': 'Aponta a Wikipédia e seus espelhos (Wikiwand, DBpedia…) usados como fonte, e livros que compilam artigos dela (Books LLC, Alphascript…).',
	'resumo-wikipedia-fonte': 'Wikipédia como fonte',
	'ajuste-tipos-fonte': 'Outros tipos de fonte',
	'ajuste-tipos-fonte-desc': 'Aponta conteúdo gerado por usuários, sites autopublicados, comunicados de imprensa, redes sociais e lojas.',
	'resumo-tipos-fonte': 'tipos de fonte',
	'ajuste-datas-incoerentes': 'Datas incoerentes',
	'ajuste-datas-incoerentes-desc': 'Aponta acessodata ou data no futuro, acesso ou arquivo antes da publicação e acessodata anterior a 1995.',
	'resumo-datas-incoerentes': 'datas',
	'ajuste-esboco': '{{Esboço}} em artigo grande',
	'ajuste-esboco-desc': 'Aponta {{Esboço}} em artigo com mais prosa que o limite das preferências.',
	'resumo-esboco': 'esboço',
	'ajuste-imagem-wikidata': 'Imagem do Wikidata',
	'ajuste-imagem-wikidata-desc': 'Infocaixa sem imagem quando o item do Wikidata tem imagem (P18): aponta, com um botão para inserir.',
	'resumo-imagem-wikidata': 'imagem do Wikidata na infocaixa',

	// Sinalizações e detalhes
	'sinal-encurtador-sem-verificador': 'Ligação encurtada: $1. Troque pelo endereço final (sem o verificador configurado, o AjustesPlus não consegue expandir).',
	'sinal-encurtador-falhou': 'Não foi possível expandir a ligação encurtada $1.',
	'sinal-identificador-diferente': 'A URL tem $1 $3, mas o parâmetro diz $2.',
	'sinal-urlmorta-conflito': 'urlmorta=$1 e url-status=$2 dizem coisas diferentes.',
	'detalhe-ligacao-voltou': 'a ligação voltou a responder',
	'detalhe-ligacao-morta': 'a ligação não responde',
	'sinal-sem-arquivo': 'Ligação inativa sem captura no Wayback Machine nem no Arquivo.pt: $1',
	'sinal-arquivo-ref-solta': 'Ligação inativa fora de predefinição ($1); há captura: $2',
	'sinal-capturas-pedidas': 'Captura pedida ao Internet Archive para $1 ligação(ões) sem arquivo próximo da data de acesso. Rode o Ajustar de novo daqui a alguns minutos para preencher.',
	'aviso-captura-sem-verificador': 'Para pedir capturas novas ao Internet Archive é preciso o verificador (a política de segurança da Wikipédia não deixa o navegador falar com o web.archive.org).',
	'aviso-captura-falhou': '$1 pedido(s) de captura não foram aceitos (o Internet Archive limita os pedidos; tente mais tarde).',
	'aviso-limite-consultas': 'Só $1 de $2 consultas foram feitas (limite das preferências). Rode de novo para continuar.',
	'sinal-ref-nua-sem-dados': 'Ref nua sem dados no Citoid (ou com título de página de erro): $1',
	'detalhe-refs-repetidas': '$1 refs iguais → name="$2"',
	'sinal-ref-mesma-frase': 'A mesma ref ($1) aparece mais de uma vez na frase.',
	'sinal-cabecalho-nivel1': 'Título de seção de nível 1 ("= $1 ="); use "==".',
	'detalhe-secao-vazia': 'seção vazia repetida',
	'sinal-secao-repetida': 'Há mais de uma seção "$1" com conteúdo.',
	'sinal-interwikis-sem-item': '$1 interwiki(s) local(is), mas a página não tem item no Wikidata; ligue a página a um item antes de removê-los.',
	'sinal-categoria-chaves': 'Categoria "$1" repetida com chaves de ordenação diferentes ($2 / $3).',
	'sinal-opcoes-imagem': 'Opções de imagem que se contradizem ou não existem em [[$1]].',
	'sinal-parametro-diferente': 'Parâmetro "$1" repetido em {{$2}} com valores diferentes: $3',
	'detalhe-marcas': '$1 marcas',
	'sinal-esboco': '{{$1}} num artigo com cerca de $2 caracteres de prosa; confira se ainda é esboço.',
	'sinal-imagem-wikidata': 'A infocaixa não tem imagem, mas o item [[d:$2|$2]] do Wikidata tem: [[c:File:$1|$1]]. Algumas infocaixas já mostram a imagem do Wikidata sozinhas; confira na prévia.',
	'acao-inserir-imagem': 'Inserir imagem',
	'sinal-fnf': 'Fonte não confiável: $1 ($2), $3 ocorrência(s). Ver [[$4|a discussão]].',
	'aviso-fnf-indisponivel': 'Não foi possível ler a lista de fontes não confiáveis.',
	'sinal-wikipedia-fonte': 'A Wikipédia (ou um espelho dela, $1) usada como fonte, $2 ocorrência(s). Ver [[WP:WIKIPÉDIA]].',
	'sinal-livro-espelho': 'Livro de editora que compila artigos da Wikipédia ($1).',
	'sinal-tipo-gerado': 'Conteúdo gerado por usuários ($1), $2 ocorrência(s).',
	'sinal-tipo-autopublicado': 'Site autopublicado ou blogue ($1), $2 ocorrência(s).',
	'sinal-tipo-imprensa': 'Comunicado de imprensa ($1), $2 ocorrência(s); não é fonte independente.',
	'sinal-tipo-social': 'Rede social ($1), $2 ocorrência(s); só serve como fonte primária sobre o próprio autor.',
	'sinal-tipo-loja': 'Loja on-line ($1), $2 ocorrência(s).',
	'sinal-ia-utm': 'URL com marca de ferramenta de IA (utm_source=$1), $2 ocorrência(s): o texto ou a fonte podem ter vindo de um assistente; confira se a fonte diz o que o texto afirma.',
	'sinal-ia-artefato': 'Resto de texto copiado de um assistente de IA ("$1"), $2 ocorrência(s).',
	'sinal-ia-frase': 'Frase típica de assistente de IA ("$1").',
	'sinal-ia-lacuna': 'Lacuna de modelo para preencher ("$1").',
	'sinal-ia-markdown': 'Formatação Markdown no wikitexto ("$1"), comum em texto colado de assistentes.',
	'sinal-isbn-invalido': 'ISBN $1 com dígito verificador errado (erro de digitação ou referência inventada).',
	'sinal-doi-inexistente': 'O DOI $1 não existe.',
	'sinal-doi-outro': 'O DOI $1 é de outro trabalho: «$2».',
	'sinal-data-acesso-futura': 'acessodata no futuro ($1).',
	'sinal-data-publicacao-futura': 'Data de publicação no futuro ($1).',
	'sinal-data-arquivo-futura': 'arquivodata no futuro ($1).',
	'sinal-acesso-antes-publicacao': 'Acesso ($1) antes da publicação ($2).',
	'sinal-arquivo-antes-publicacao': 'Captura ($1) antes da publicação ($2).',
	'sinal-acesso-antigo': 'acessodata anterior a 1995 ($1); provavelmente é a data de publicação.',

	// Painel
	'ap-botao': 'Ajustar',
	'ap-botao-titulo': 'Faz os ajustes de manutenção ligados nas preferências e mostra o que mudou (AjustesPlus)',
	'ap-titulo': 'AjustesPlus',
	'ap-trabalhando': 'Ajustando…',
	'ap-progresso': 'Ajustando: $1…',
	'ap-progresso-encurtadores': 'Expandindo $1 ligação(ões) encurtada(s)…',
	'ap-progresso-verificando': 'Verificando $1 ligação(ões)…',
	'ap-progresso-arquivos': 'Procurando capturas para $1 ligação(ões)…',
	'ap-progresso-citoid': 'Buscando dados de $1 ref(s) nua(s) no Citoid…',
	'ap-progresso-ligacoes': 'Conferindo $1 ligação(ões)…',
	'ap-progresso-doi': 'Conferindo $1 DOI(s)…',
	'ap-sumario': '$1 ajuste(s) e $2 sinalização(ões) em $3 s.',
	'ap-nada': 'Nada a ajustar nem a sinalizar.',
	'ap-feitos': 'Ajustes feitos',
	'ap-sinalizacoes': 'Sinalizações (nada foi alterado)',
	'ap-avisos': 'Avisos',
	'ap-ver': 'ver',
	'ap-ir': 'ir',
	'ap-ir-titulo': 'Selecionar o trecho no editor',
	'ap-trecho-nao-achado': 'Trecho não encontrado no texto atual.',
	'ap-desmarcado': '(desmarcado)',
	'ap-feito': 'feito',
	'ap-nota-visual': 'No editor visual, o texto não é trocado aqui: use "Abrir no editor clássico" para conferir as alterações e gravar.',
	'ap-creditos': 'AjustesPlus $1 · [[$2|documentação]] · inspirado no [[Usuário:Dbastro/Ajustes.js|Ajustes.js]] de [[Usuário:Dbastro|Dbastro]] e [[Usuário:Luizdl|Luizdl]].',
	'ap-b-diff': 'Mostrar alterações',
	'ap-b-abrir': 'Abrir no editor clássico',
	'ap-b-reaplicar': 'Reaplicar sem os desmarcados',
	'ap-b-desfazer': 'Desfazer tudo',
	'ap-b-preferencias': 'Preferências',
	'ap-b-fechar': 'Fechar',
	'ap-desfeito': 'Ajustes desfeitos.',
	'ap-sem-editor': 'AjustesPlus: abra a edição da página (editor de wikitexto ou visual) para ajustar.',
	'ap-erro': 'Erro: $1',
	'ap-erro-ajuste': 'falhou ($1); os demais ajustes continuaram',
	'ap-so-sinaliza': '(só sinaliza)',
	'ap-usa-rede': '(consulta a rede)',

	// Preferências
	'pref-titulo': 'Preferências do AjustesPlus',
	'pref-outras': 'Outras opções',
	'pref-pedir-captura': 'Arquivo preventivo: pedir captura ao Internet Archive quando não houver uma perto da data de acesso (precisa do verificador)',
	'pref-formato-marcas': 'Ao juntar marcas, usar',
	'pref-limite-esboco': '{{Esboço}}: sinalizar acima de (caracteres de prosa)',
	'pref-limite-consultas': 'Máximo de consultas externas por execução',
	'pref-dias-captura': 'Arquivo preventivo: aceitar capturas até (dias da data de acesso)',
	'pref-verificador': 'Verificador de ligações (opcional)',
	'pref-verificador-desc': 'Endereço do serviço do AjustesPlus no Toolforge. Ele confere se as ligações respondem, expande encurtadores e consulta o Arquivo.pt, o Crossref e o pedido de captura do Internet Archive, que a política de segurança da Wikipédia não deixa o navegador acessar. O padrão é o do projeto (ajustesplus-ptwiki); deixe vazio para não usar. Sem ele, o resto funciona. Ver [[Usuário:Hyperxzy/AjustesPlus#Verificador|a documentação]].',
	'pref-verificador-invalido': 'O endereço do verificador precisa começar com https://.',
	'pref-gravar': 'Gravar',
	'pref-padrao': 'Voltar ao padrão',
	'pref-gravadas': 'Preferências gravadas.'
};

/* ===== AjustesPlus-core.js ===== */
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

/* ===== AjustesPlus-wikitexto.js ===== */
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

/* ===== AjustesPlus-urls.js ===== */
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

/* ===== AjustesPlus-veiculos.js ===== */
/**
 * AjustesPlus — veículos de imprensa e instituições conhecidos
 *
 * Usado pelo ajuste "obra" para trocar um domínio no campo |obra= ou |publicado=
 * ("folha.uol.com.br") pelo nome do veículo ("Folha de S.Paulo"), com ligação para
 * o artigo na primeira ocorrência. Antes de ligar, o AjustesPlus confere na API
 * que o artigo existe e não é uma desambiguação; se não for o caso, usa só o nome.
 *
 * Cada entrada: { nome, artigo (opcional; padrão = nome), dominios: [ 'dominio' ou 'dominio/caminho' ] }.
 * O domínio mais específico vence (piaui.folha.uol.com.br antes de folha.uol.com.br).
 * Entradas extras podem vir de window.ajustesplusConfig.veiculos ou de uma página JSON
 * (ajustesplusConfig.paginaVeiculos), no mesmo formato.
 */
( function () {
'use strict';

var AP = window.ajustesplus;

AP.veiculos = [
	// Brasil
	{ nome: 'Folha de S.Paulo', dominios: [ 'folha.uol.com.br', 'folha.com.br', 'folha.com', 'folhaonline.com.br' ] },
	{ nome: 'piauí', artigo: 'Piauí (revista)', dominios: [ 'piaui.folha.uol.com.br', 'revistapiaui.estadao.com.br' ] },
	{ nome: 'O Estado de S. Paulo', dominios: [ 'estadao.com.br' ] },
	{ nome: 'O Globo', dominios: [ 'oglobo.globo.com' ] },
	{ nome: 'G1', dominios: [ 'g1.globo.com' ] },
	{ nome: 'ge', artigo: 'Ge (portal)', dominios: [ 'ge.globo.com', 'globoesporte.globo.com' ] },
	{ nome: 'Valor Econômico', dominios: [ 'valor.globo.com', 'valor.com.br', 'valoreconomico.com.br' ] },
	{ nome: 'Época', artigo: 'Época (revista)', dominios: [ 'epoca.globo.com', 'epoca.oglobo.globo.com', 'revistaepoca.globo.com' ] },
	{ nome: 'Galileu', artigo: 'Galileu (revista)', dominios: [ 'revistagalileu.globo.com' ] },
	{ nome: 'Universo Online', dominios: [ 'uol.com.br' ] },
	{ nome: 'Veja', artigo: 'Veja (revista)', dominios: [ 'veja.abril.com.br', 'veja.com', 'veja.com.br' ] },
	{ nome: 'Exame', artigo: 'Exame (revista)', dominios: [ 'exame.com', 'exame.abril.com.br' ] },
	{ nome: 'Superinteressante', dominios: [ 'super.abril.com.br' ] },
	{ nome: 'IstoÉ', dominios: [ 'istoe.com.br' ] },
	{ nome: 'CartaCapital', dominios: [ 'cartacapital.com.br' ] },
	{ nome: 'Correio Braziliense', dominios: [ 'correiobraziliense.com.br' ] },
	{ nome: 'Zero Hora', dominios: [ 'gauchazh.clicrbs.com.br', 'zh.clicrbs.com.br', 'zerohora.clicrbs.com.br' ] },
	{ nome: 'Gazeta do Povo', dominios: [ 'gazetadopovo.com.br' ] },
	{ nome: 'Estado de Minas', dominios: [ 'em.com.br' ] },
	{ nome: 'Jornal do Brasil', dominios: [ 'jb.com.br' ] },
	{ nome: 'Agência Brasil', dominios: [ 'agenciabrasil.ebc.com.br' ] },
	{ nome: 'CNN Brasil', dominios: [ 'cnnbrasil.com.br' ] },
	{ nome: 'BBC News Brasil', dominios: [ 'bbc.com/portuguese', 'bbc.co.uk/portuguese' ] },
	{ nome: 'R7', dominios: [ 'r7.com' ] },
	{ nome: 'Terra', artigo: 'Terra Networks', dominios: [ 'terra.com.br' ] },
	{ nome: 'Metrópoles', dominios: [ 'metropoles.com' ] },
	{ nome: 'Poder360', dominios: [ 'poder360.com.br' ] },
	{ nome: 'Nexo Jornal', dominios: [ 'nexojornal.com.br' ] },
	{ nome: 'TecMundo', dominios: [ 'tecmundo.com.br' ] },
	{ nome: 'InfoMoney', dominios: [ 'infomoney.com.br' ] },
	{ nome: 'Instituto Brasileiro de Geografia e Estatística', dominios: [ 'ibge.gov.br' ] },
	{ nome: 'Senado Federal', artigo: 'Senado Federal do Brasil', dominios: [ 'senado.leg.br', 'senado.gov.br' ] },
	{ nome: 'Câmara dos Deputados', artigo: 'Câmara dos Deputados do Brasil', dominios: [ 'camara.leg.br', 'camara.gov.br' ] },
	{ nome: 'Tribunal Superior Eleitoral', dominios: [ 'tse.jus.br' ] },
	{ nome: 'Supremo Tribunal Federal', dominios: [ 'stf.jus.br' ] },
	// Portugal
	{ nome: 'Público', artigo: 'Público (jornal)', dominios: [ 'publico.pt' ] },
	{ nome: 'Expresso', artigo: 'Expresso (jornal)', dominios: [ 'expresso.pt', 'expresso.sapo.pt' ] },
	{ nome: 'Diário de Notícias', dominios: [ 'dn.pt' ] },
	{ nome: 'Jornal de Notícias', dominios: [ 'jn.pt' ] },
	{ nome: 'Correio da Manhã', artigo: 'Correio da Manhã (Portugal)', dominios: [ 'cmjornal.pt', 'cmjornal.xl.pt' ] },
	{ nome: 'Observador', artigo: 'Observador (jornal)', dominios: [ 'observador.pt' ] },
	{ nome: 'SIC Notícias', dominios: [ 'sicnoticias.pt' ] },
	{ nome: 'RTP', artigo: 'Rádio e Televisão de Portugal', dominios: [ 'rtp.pt' ] },
	{ nome: 'TSF', artigo: 'TSF Rádio Notícias', dominios: [ 'tsf.pt' ] },
	{ nome: 'Agência Lusa', dominios: [ 'lusa.pt' ] },
	{ nome: 'Visão', artigo: 'Visão (revista)', dominios: [ 'visao.sapo.pt', 'visao.pt' ] },
	{ nome: 'Sábado', artigo: 'Sábado (revista)', dominios: [ 'sabado.pt' ] },
	{ nome: 'Jornal de Negócios', dominios: [ 'jornaldenegocios.pt' ] },
	{ nome: 'Record', artigo: 'Record (jornal)', dominios: [ 'record.pt', 'record.xl.pt' ] },
	{ nome: 'A Bola', dominios: [ 'abola.pt' ] },
	{ nome: 'O Jogo', dominios: [ 'ojogo.pt' ] },
	{ nome: 'Instituto Nacional de Estatística', artigo: 'Instituto Nacional de Estatística (Portugal)', dominios: [ 'ine.pt' ] },
	{ nome: 'Diário da República', dominios: [ 'dre.pt', 'diariodarepublica.pt' ] },
	// Outros países lusófonos
	{ nome: 'Jornal de Angola', dominios: [ 'jornaldeangola.ao', 'jornaldeangola.sapo.ao' ] },
	{ nome: 'ANGOP', artigo: 'Agência Angola Press', dominios: [ 'angop.ao', 'portalangop.co.ao' ] },
	// Internacionais
	{ nome: 'BBC', dominios: [ 'bbc.co.uk', 'bbc.com' ] },
	{ nome: 'The New York Times', dominios: [ 'nytimes.com' ] },
	{ nome: 'The Guardian', dominios: [ 'theguardian.com', 'guardian.co.uk' ] },
	{ nome: 'The Washington Post', dominios: [ 'washingtonpost.com' ] },
	{ nome: 'Reuters', dominios: [ 'reuters.com' ] },
	{ nome: 'Associated Press', dominios: [ 'apnews.com' ] },
	{ nome: 'Agence France-Presse', dominios: [ 'afp.com' ] },
	{ nome: 'CNN', dominios: [ 'cnn.com' ] },
	{ nome: 'El País', dominios: [ 'elpais.com' ] },
	{ nome: 'Le Monde', dominios: [ 'lemonde.fr' ] },
	{ nome: 'Deutsche Welle', dominios: [ 'dw.com' ] },
	{ nome: 'Al Jazeera', dominios: [ 'aljazeera.com', 'aljazeera.net' ] },
	{ nome: 'The Independent', dominios: [ 'independent.co.uk' ] },
	{ nome: 'The Daily Telegraph', dominios: [ 'telegraph.co.uk' ] },
	{ nome: 'Financial Times', dominios: [ 'ft.com' ] },
	{ nome: 'The Economist', dominios: [ 'economist.com' ] },
	{ nome: 'Time', artigo: 'Time (revista)', dominios: [ 'time.com' ] },
	{ nome: 'Forbes', dominios: [ 'forbes.com', 'forbes.com.br' ] },
	{ nome: 'Billboard', dominios: [ 'billboard.com' ] },
	{ nome: 'Variety', dominios: [ 'variety.com' ] },
	{ nome: 'The Hollywood Reporter', dominios: [ 'hollywoodreporter.com' ] },
	{ nome: 'Rolling Stone', dominios: [ 'rollingstone.com' ] },
	{ nome: 'NME', dominios: [ 'nme.com' ] },
	{ nome: 'ESPN', dominios: [ 'espn.com', 'espn.com.br', 'espn.co.uk' ] },
	{ nome: 'UEFA', artigo: 'União das Associações Europeias de Futebol', dominios: [ 'uefa.com' ] },
	{ nome: 'FIFA', artigo: 'Federação Internacional de Futebol', dominios: [ 'fifa.com' ] },
	{ nome: 'Nature', artigo: 'Nature (revista)', dominios: [ 'nature.com' ] },
	{ nome: 'Science', artigo: 'Science (revista)', dominios: [ 'science.org', 'sciencemag.org' ] },
	{ nome: 'National Geographic', artigo: 'National Geographic (revista)', dominios: [ 'nationalgeographic.com', 'nationalgeographicbrasil.com' ] },
	{ nome: 'Encyclopædia Britannica', dominios: [ 'britannica.com' ] },
	{ nome: 'AllMusic', dominios: [ 'allmusic.com' ] },
	{ nome: 'Box Office Mojo', dominios: [ 'boxofficemojo.com' ] },
	{ nome: 'Rotten Tomatoes', dominios: [ 'rottentomatoes.com' ] },
	{ nome: 'Metacritic', dominios: [ 'metacritic.com' ] },
	{ nome: 'NASA', dominios: [ 'nasa.gov' ] },
	{ nome: 'Organização das Nações Unidas', dominios: [ 'un.org', 'news.un.org' ] },
	{ nome: 'Organização Mundial da Saúde', dominios: [ 'who.int' ] }
];

/** Junta entradas extras (config ou página JSON) às da lista */
AP.acrescentarVeiculos = function ( lista ) {
	( lista || [] ).forEach( function ( v ) {
		if ( v && v.nome && Array.isArray( v.dominios ) ) {
			AP.veiculos.unshift( v );
		}
	} );
};
AP.acrescentarVeiculos( ( window.ajustesplusConfig || {} ).veiculos );

/** Veículo de uma URL ou domínio: o de domínio (e caminho) mais longo que casa */
AP.veiculoDe = function ( urlOuDominio ) {
	var s = String( urlOuDominio ).trim().replace( /^\[\[|\]\]$/g, '' ),
		url = /^https?:\/\//i.test( s ) ? s : 'http://' + s,
		servidor = AP.wt.servidor( url ),
		caminho = ( AP.wt.partesUrl( url ).base.replace( /^https?:\/\/[^/]+/i, '' ) || '/' ).toLowerCase(),
		melhor = null,
		tamanho = 0;

	AP.veiculos.forEach( function ( v ) {
		v.dominios.forEach( function ( d ) {
			var i = d.indexOf( '/' ),
				dom = i === -1 ? d : d.slice( 0, i ),
				cam = i === -1 ? '' : d.slice( i );

			if ( AP.wt.servidorEh( servidor, dom ) && ( !cam || caminho.indexOf( cam ) === 0 ) && d.length > tamanho ) {
				melhor = v;
				tamanho = d.length;
			}
		} );
	} );
	return melhor;
};

}() );

/* ===== AjustesPlus-referencias.js ===== */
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

/* ===== AjustesPlus-arquivo.js ===== */
/**
 * AjustesPlus — fontes mortas e arquivamento
 *
 * - urlmorta: normaliza |urlmorta= (yes/no/live/dead/url-status → sim/não) e, com o
 *   verificador configurado, corrige sim ↔ não conforme a ligação responde.
 * - buscar-arquivo: para URL morta sem arquivo, procura a captura mais próxima da
 *   data de acesso no Wayback Machine e no Arquivo.pt e preenche arquivourl,
 *   arquivodata e urlmorta=sim.
 * - arquivar: arquivo preventivo — para URL viva sem arquivo, preenche uma captura
 *   existente perto da data de acesso (com urlmorta=não); se pedido nas
 *   preferências, solicita uma captura nova ao Internet Archive.
 *
 * A política de segurança (CSP) da pt.wikipedia só deixa os scripts falarem com
 * alguns sites. archive.org (a API de disponibilidade do Wayback) está entre eles;
 * arquivo.pt e web.archive.org/save não estão, e por isso passam pelo verificador
 * (*.toolforge.org, permitido).
 *
 * Como o Módulo:Citação/CS1 da pt.wiki trata |urlmorta=:
 *   ausente → "não" (viva); "não"/"no" → viva; qualquer outro valor, inclusive
 *   vazio e "live", → morta. Por isso "live" e "false" precisam virar "não".
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt,
	P = wt.P;

var MORTA = /^(?:sim|s|yes|y|true|dead|morta|morto|inativa|inactiva|1)$/i,
	VIVA = /^(?:não|nao|no|n|false|live|viva|vivo|ativa|activa|0)$/i;

/** 'morta', 'viva' ou '' (sem parâmetro) a partir das partes da citação */
function situacao( p ) {
	var v = p.valor( P.urlmorta );

	if ( v === null ) {
		return '';
	}
	return /^(?:não|no)$/i.test( v.trim() ) ? 'viva' : 'morta';
}
AP.situacaoUrl = situacao;

/** Valor de urlmorta normalizado, ou null se não for um dos conhecidos */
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

/** Formato de data para arquivodata: o mesmo da acessodata da citação */
function formatoIso( p ) {
	return /^\d{4}-\d{2}-\d{2}$/.test( ( p.valor( P.acessodata ) || '' ).trim() );
}

/** Data de referência da citação: acessodata, senão data, senão hoje */
function dataAlvo( p ) {
	return AP.lerData( p.valor( P.acessodata ) ) || AP.lerData( p.valor( P.data ) ) ||
		AP.lerData( p.valor( P.ano ) ) || AP.hoje();
}

/* ---------- consultas ---------- */

function viaVerificador( caminho ) {
	return AP.config.verificador ? AP.rede.json( AP.config.verificador.replace( /\/$/, '' ) + caminho ) : Promise.reject( new Error( 'sem verificador' ) );
}

/** Captura mais próxima no Wayback: { url, carimbo, fonte } ou null */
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

/**
 * Captura mais próxima no Arquivo.pt (CDX): { url, carimbo, fonte } ou null.
 * A política de segurança (CSP) da Wikipédia não deixa o navegador falar com o
 * arquivo.pt; a consulta vai pelo verificador. Sem ele, o Arquivo.pt fica de fora.
 */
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

/**
 * Pede uma captura nova ao Internet Archive (Save Page Now). Também pelo
 * verificador: a CSP da Wikipédia não permite web.archive.org. Devolve true se o
 * pedido foi aceito.
 */
AP.pedirCaptura = function ( url ) {
	return viaVerificador( '/capturar?url=' + encodeURIComponent( url ) ).then( function ( r ) {
		return !!( r && r.ok );
	}, function () {
		return false;
	} );
};

/**
 * Procura uma captura em todos os arquivos, na ordem de preferência
 * (Arquivo.pt primeiro para domínios .pt). Resultados ficam em cache.
 */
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

/** Situação da URL pelo verificador: 'viva', 'morta' ou 'incerta' */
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
	// Uma consulta por URL
	return lista.filter( function ( x, i ) {
		return lista.findIndex( function ( y ) {
			return y.url === x.url;
		} ) === i;
	} );
}

/* ---------- urlmorta ---------- */

AP.registrar( {
	id: 'urlmorta',
	grupo: 'arquivo',
	ordem: 16,
	executar: function ( ctx ) {
		// 1. Normalização (sem rede)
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

		// 2. Verificação das ligações (só com o verificador)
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

/* ---------- buscar arquivo para URL morta ---------- */

var LIGACAO_INATIVA = /\{\{\s*(?:ligação inativa|ligação inactiva|dead link|link morto|ligação quebrada|link quebrado|ligacao inativa)\s*(?:\|[^{}]*)?\}\}/i;

AP.registrar( {
	id: 'buscar-arquivo',
	grupo: 'arquivo',
	ordem: 17,
	rede: true,
	executar: function ( ctx ) {
		// URLs marcadas como mortas dentro de uma ref com {{Ligação inativa}}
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
					// Ref sem predefinição: só aponta, com a captura achada
					ctx.sinalizar( 'buscar-arquivo', a ? AP.msg( 'sinal-arquivo-ref-solta', x.url, a.url ) : AP.msg( 'sinal-sem-arquivo', x.url ), x.solta, a ? { url: a.url } : { url: x.url } );
				} else if ( a ) {
					mapa[ x.url ] = a;
				} else {
					ctx.sinalizar( 'buscar-arquivo', AP.msg( 'sinal-sem-arquivo', x.url ), x.url, { url: x.url } );
				}
			} );
			// Preenche as citações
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
			// Tira o {{Ligação inativa}} das refs cuja citação ganhou arquivo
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

/* ---------- arquivo preventivo ---------- */

// URLs que não faz sentido arquivar (resolvedores de identificadores, buscas)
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
		// Critério de cada URL: perto da acessodata; sem ela, depois da data de publicação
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

/* ===== AjustesPlus-ligacoes.js ===== */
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

/* ===== AjustesPlus-predefinicoes.js ===== */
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

/* ===== AjustesPlus-fontes.js ===== */
/**
 * AjustesPlus — sinalizações sobre as fontes (nada é alterado)
 *
 * - fnf: domínios da lista de fontes não confiáveis (WP:FNF), lida ao vivo de
 *   Wikipédia:Fontes não confiáveis/Lista
 * - wikipedia-fonte: a Wikipédia (ou um espelho dela) usada como fonte
 * - tipos-fonte: conteúdo gerado por usuários, autopublicado, comunicados de imprensa,
 *   redes sociais, lojas
 * - rastro-ia: marcas de texto gerado por ferramentas de IA (utm_source=chatgpt.com,
 *   oaicite, turn0search…), DOI inexistente (e, com o verificador, DOI de outro
 *   trabalho) e ISBN com dígito verificador errado
 * - datas-incoerentes: acessodata no futuro, acesso antes da publicação etc.
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	wt = AP.wt,
	P = wt.P;

/**
 * URLs das referências e das ligações externas, com a URL original das capturas
 * de arquivo: [ { url, original, trecho } ] (uma entrada por URL)
 */
function urlsDasFontes( texto ) {
	var vistas = {},
		res = [];

	wt.urls( texto ).forEach( function ( u ) {
		var original = wt.ehArquivo( u.url ) ? wt.urlDentroDoArquivo( u.url ) : u.url;

		if ( original && !vistas[ original ] ) {
			vistas[ original ] = true;
			res.push( { url: u.url, original: original, servidor: wt.servidor( original ), inicio: u.inicio } );
		}
	} );
	return res;
}
AP.urlsDasFontes = urlsDasFontes;

/** Agrupa por chave e sinaliza uma vez por grupo, com o número de ocorrências */
function sinalizarAgrupado( ctx, id, itens, chave, mensagem ) {
	var grupos = {},
		ordem = [];

	itens.forEach( function ( i ) {
		var k = chave( i );

		if ( !grupos[ k ] ) {
			grupos[ k ] = [];
			ordem.push( k );
		}
		grupos[ k ].push( i );
	} );
	ordem.forEach( function ( k ) {
		var g = grupos[ k ];

		ctx.sinalizar( id, mensagem( g[ 0 ], g.length ), g[ 0 ].url, { url: g[ 0 ].url, ocorrencias: g.length } );
	} );
}

/* ---------- WP:FNF ---------- */

/**
 * Lê a tabela de Wikipédia:Fontes não confiáveis/Lista:
 * [ { nome, area, discussao, dominios: [ … ], listaNegra: [ … ] } ]
 */
AP.lerListaFnf = function ( wikitexto ) {
	var linhas = String( wikitexto ).split( /\n\|-\s*\n/ ),
		res = [];

	linhas.forEach( function ( bloco ) {
		var celulas = bloco.split( '\n' ).filter( function ( l ) {
				return /^\|(?![-}+])/.test( l );
			} ).map( function ( l ) {
				return l.replace( /^\|\s*/, '' );
			} ),
			m, m2, dominios = [], negra = [], re;

		if ( celulas.length < 4 ) {
			return;
		}
		m = /\[\[([^\]|]+)\|([^\]]+)\]\]/.exec( celulas[ 0 ] ) || /\[\[([^\]|]+)\]\]/.exec( celulas[ 0 ] );
		re = /('''\s*)?<nowiki>\s*([^<\s]+)\s*<\/nowiki>/g;
		while ( ( m2 = re.exec( celulas[ 3 ] ) ) ) {
			dominios.push( m2[ 2 ].toLowerCase().replace( /^www\./, '' ) );
			if ( m2[ 1 ] ) {
				negra.push( m2[ 2 ].toLowerCase() );
			}
		}
		if ( !dominios.length ) {
			return;
		}
		res.push( {
			nome: m ? ( m[ 2 ] || m[ 1 ] ).trim() : celulas[ 0 ].replace( /<[^>]+>/g, '' ).trim(),
			discussao: m ? m[ 1 ].trim() : '',
			area: celulas[ 1 ].trim(),
			dominios: dominios,
			listaNegra: negra
		} );
	} );
	return res;
};

/** Lista de WP:FNF, guardada por um dia no navegador */
AP.obterListaFnf = function () {
	var chave = 'ajustesplus-fnf',
		guardada;

	if ( AP.cache.fnf ) {
		return Promise.resolve( AP.cache.fnf );
	}
	try {
		guardada = window.mw && mw.storage && JSON.parse( mw.storage.get( chave ) || 'null' );
	} catch ( e ) {
		guardada = null;
	}
	if ( guardada && guardada.ate > Date.now() && Array.isArray( guardada.lista ) ) {
		AP.cache.fnf = guardada.lista;
		return Promise.resolve( guardada.lista );
	}
	return AP.rede.texto( AP.config.paginaFnf ).then( function ( t ) {
		var lista = AP.lerListaFnf( t );

		AP.cache.fnf = lista;
		try {
			if ( window.mw && mw.storage && lista.length ) {
				mw.storage.set( chave, JSON.stringify( { ate: Date.now() + 86400000, lista: lista } ) );
			}
		} catch ( e ) {}
		return lista;
	} );
};

AP.registrar( {
	id: 'fnf',
	grupo: 'fontes',
	tipo: 'sinal',
	rede: true,
	ordem: 80,
	executar: function ( ctx ) {
		var urls = urlsDasFontes( ctx.texto );

		if ( !urls.length ) {
			return;
		}
		return AP.obterListaFnf().then( function ( lista ) {
			var achados = [];

			urls.forEach( function ( u ) {
				lista.some( function ( f ) {
					var dom = f.dominios.filter( function ( d ) {
						return wt.servidorEh( u.servidor, d.split( '/' )[ 0 ] ) && ( d.indexOf( '/' ) === -1 || u.original.toLowerCase().indexOf( d.slice( d.indexOf( '/' ) ) ) !== -1 );
					} )[ 0 ];

					if ( dom ) {
						achados.push( AP.estender( {}, u, { fonte: f } ) );
						return true;
					}
					return false;
				} );
			} );
			sinalizarAgrupado( ctx, 'fnf', achados, function ( a ) {
				return a.fonte.nome;
			}, function ( a, n ) {
				return AP.msg( 'sinal-fnf', a.fonte.nome, a.fonte.area, n, a.fonte.discussao || AP.config.paginaFnf );
			} );
		}, function () {
			ctx.aviso( 'fnf', AP.msg( 'aviso-fnf-indisponivel' ) );
		} );
	}
} );

/* ---------- Wikipédia como fonte ---------- */

var ESPELHOS = [ 'wikipedia.org', 'wikiwand.com', 'dbpedia.org', 'wiki2.org', 'wikizero.com', 'wikimili.com', 'infogalactic.com',
	'everybodywiki.com', 'justapedia.org', 'wikibrief.org', 'wikimonde.com', 'wikiital.com', 'wiki.edu.vn', 'thereaderwiki.com',
	'en-academic.com', 'pt-academic.com', 'academic-accelerator.com', 'alchetron.com', 'wikiwix.com/index.php', 'wikitia.com',
	'm.wikipedia.org', 'wikipedia.com', 'wikiqube.net', 'jsonpedia', 'encyclopedia.thefreedictionary.com', 'wiki.alquds.edu',
	'wikiredia.com', 'wikimedia.org' ];
// Editoras de livros que são compilações de artigos da Wikipédia
var EDITORAS_ESPELHO = /\b(?:books llc|alphascript|betascript|fastbook|vdm publishing|general books|hephaestus books|webster'?s digital services|icon group international|crypt publishing|duc|lambert academic publishing|morebooks)\b/i;

AP.registrar( {
	id: 'wikipedia-fonte',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 81,
	executar: function ( ctx ) {
		var refs = wt.refs( ctx.texto ).filter( function ( r ) {
				return r.conteudo;
			} ),
			achados = [];

		refs.forEach( function ( r ) {
			urlsDasFontes( r.conteudo ).forEach( function ( u ) {
				var espelho = ESPELHOS.filter( function ( d ) {
					var dom = d.split( '/' )[ 0 ];

					return wt.servidorEh( u.servidor, dom ) && ( d.indexOf( '/' ) === -1 || u.original.indexOf( d.slice( d.indexOf( '/' ) ) ) !== -1 );
				} )[ 0 ];

				// Commons e Wikidata têm sinalização própria em "tipos de fonte"; aqui só a enciclopédia e os espelhos
				if ( espelho && !/^(?:commons|upload|meta|species|www)\.wikimedia\.org$/.test( u.servidor ) ) {
					achados.push( AP.estender( {}, u, { espelho: u.servidor } ) );
				}
			} );
			wt.listarPredefinicoes( r.conteudo ).forEach( function ( item ) {
				var p = item.pred,
					obra = wt.semMarcadores( p.preenchido( P.obra ) + ' ' + p.preenchido( P.publicado ) );

				if ( !wt.ehCitacao( p.nome() ) ) {
					return;
				}
				if ( /\bwikip[eé]dia\b/i.test( obra ) ) {
					achados.push( { url: r.bruto, espelho: 'Wikipédia', original: r.bruto } );
				} else if ( EDITORAS_ESPELHO.test( obra ) ) {
					ctx.sinalizar( 'wikipedia-fonte', AP.msg( 'sinal-livro-espelho', obra.trim() ), r.bruto );
				}
			} );
		} );
		sinalizarAgrupado( ctx, 'wikipedia-fonte', achados, function ( a ) {
			return a.espelho;
		}, function ( a, n ) {
			return AP.msg( 'sinal-wikipedia-fonte', a.espelho, n );
		} );
	}
} );

/* ---------- outros tipos de fonte ---------- */

AP.TIPOS_FONTE = [
	{ tipo: 'gerado', dominios: [ 'fandom.com', 'wikia.com', 'wikia.org', 'wikidot.com', 'quora.com', 'reddit.com', 'answers.yahoo.com',
		'br.answers.yahoo.com', 'brainly.com.br', 'brainly.com', 'imdb.com', 'discogs.com', 'genius.com', 'letras.mus.br', 'vagalume.com.br',
		'azlyrics.com', 'lyrics.com', 'musixmatch.com', 'findagrave.com', 'geni.com', 'familysearch.org', 'ancestry.com', 'goodreads.com',
		'rateyourmusic.com', 'setlist.fm', 'tvtropes.org', 'wikidata.org', 'wikitree.com', 'everipedia.org', 'scribd.com', 'slideshare.net',
		'academia.edu', 'researchgate.net', 'stackexchange.com', 'stackoverflow.com', 'webcache.googleusercontent.com' ] },
	{ tipo: 'autopublicado', dominios: [ 'blogspot.com', 'blogspot.com.br', 'blogspot.pt', 'blogger.com', 'wordpress.com', 'medium.com',
		'substack.com', 'tumblr.com', 'wixsite.com', 'weebly.com', 'webnode.com', 'webnode.com.br', 'webnode.pt', 'jimdo.com',
		'jimdofree.com', 'sites.google.com', 'blogs.sapo.pt', 'recantodasletras.com.br', 'overblog.com', 'livejournal.com', 'linktr.ee',
		'carrd.co', 'github.io', 'neocities.org', 'angelfire.com', 'tripod.com', 'geocities.com', 'geocities.ws', 'free.fr' ] },
	{ tipo: 'imprensa', dominios: [ 'prnewswire.com', 'prnewswire.com.br', 'businesswire.com', 'globenewswire.com', 'einpresswire.com',
		'accesswire.com', 'prweb.com', 'newswire.com', 'openpr.com', 'dino.com.br', 'prlog.org', 'marketwatch.com/press-release',
		'issuewire.com', 'newsfilecorp.com' ] },
	{ tipo: 'social', dominios: [ 'facebook.com', 'fb.com', 'fb.watch', 'instagram.com', 'twitter.com', 'x.com', 'tiktok.com', 'threads.net',
		'linkedin.com', 'kwai.com', 'pinterest.com', 'snapchat.com', 'vk.com', 'bsky.app', 'mastodon.social', 't.me', 'whatsapp.com' ] },
	{ tipo: 'loja', dominios: [ 'amazon.com', 'amazon.com.br', 'amazon.co.uk', 'amazon.de', 'amazon.es', 'amazon.fr', 'amazon.it',
		'mercadolivre.com.br', 'mercadolibre.com', 'americanas.com.br', 'submarino.com.br', 'magazineluiza.com.br', 'ebay.com', 'aliexpress.com',
		'shopee.com.br', 'estantevirtual.com.br', 'saraiva.com.br', 'fnac.pt', 'wook.pt', 'bertrand.pt', 'olx.com.br', 'olx.pt', 'etsy.com' ] }
];

AP.registrar( {
	id: 'tipos-fonte',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 82,
	executar: function ( ctx ) {
		var achados = [];

		wt.refs( ctx.texto ).forEach( function ( r ) {
			if ( !r.conteudo ) {
				return;
			}
			urlsDasFontes( r.conteudo ).forEach( function ( u ) {
				AP.TIPOS_FONTE.some( function ( t ) {
					var d = t.dominios.filter( function ( dom ) {
						var base = dom.split( '/' )[ 0 ];

						return wt.servidorEh( u.servidor, base ) && ( dom.indexOf( '/' ) === -1 || u.original.indexOf( dom.slice( dom.indexOf( '/' ) ) ) !== -1 );
					} )[ 0 ];

					if ( d ) {
						achados.push( AP.estender( {}, u, { tipo: t.tipo, dominio: d.split( '/' )[ 0 ] } ) );
						return true;
					}
					return false;
				} );
			} );
		} );
		sinalizarAgrupado( ctx, 'tipos-fonte', achados, function ( a ) {
			return a.tipo + '|' + a.dominio;
		}, function ( a, n ) {
			return AP.msg( 'sinal-tipo-' + a.tipo, a.dominio, n );
		} );
	}
} );

/* ---------- rastro de IA ---------- */

var MARCAS_IA = [
	{ re: /[?&]utm_source=(chatgpt\.com|openai|perplexity(?:\.ai)?|copilot\.microsoft\.com|gemini\.google\.com|claude\.ai|bard\.google\.com|you\.com|phind)/i, msg: 'sinal-ia-utm' },
	{ re: /:?contentReference\[oaicite:\d+\]|\boaicite\b/i, msg: 'sinal-ia-artefato' },
	{ re: /\bcite(?:turn\d+(?:search|news|view|fetch)\d+)+|\bturn\d+(?:search|news|view|fetch)\d+\b/i, msg: 'sinal-ia-artefato' },
	{ re: /【\d+(?::\d+)?†[^】]*】/, msg: 'sinal-ia-artefato' },
	{ re: /\b(?:como (?:um )?modelo de (?:linguagem|IA)|as an AI language model|como uma IA|sou uma inteligência artificial|minha (?:última )?atualização de conhecimento|até a minha data de corte|my knowledge cutoff|as of my last (?:knowledge )?update)\b/i, msg: 'sinal-ia-frase' },
	{ re: /^(?:Claro!|Certamente!|Com certeza!|Aqui está (?:um|o|a) |Espero que (?:isso|isto) (?:ajude|tenha ajudado)|Sure! Here)/im, msg: 'sinal-ia-frase' },
	{ re: /\[(?:inserir|insira|adicione|adicionar) [^\]]{3,40}\]/i, msg: 'sinal-ia-lacuna' },
	// Markdown: negrito numa linha só ("**Título**") e ligação [texto](url); "##" não, que é lista numerada no wikitexto
	{ re: /^\*\*\S[^*\n]*\S\*\*\s*$|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)/m, msg: 'sinal-ia-markdown' }
];

/** ISBN-10 ou ISBN-13 com dígito verificador certo */
AP.isbnValido = function ( isbn ) {
	var s = String( isbn ).replace( /[\s-]/g, '' ).toUpperCase(),
		soma = 0,
		i;

	if ( /^\d{9}[\dX]$/.test( s ) ) {
		for ( i = 0; i < 10; i++ ) {
			soma += ( s.charAt( i ) === 'X' ? 10 : +s.charAt( i ) ) * ( 10 - i );
		}
		return soma % 11 === 0;
	}
	if ( /^\d{13}$/.test( s ) ) {
		for ( i = 0; i < 13; i++ ) {
			soma += +s.charAt( i ) * ( i % 2 ? 3 : 1 );
		}
		return soma % 10 === 0;
	}
	return false;
};

if ( !AP.rede.doi ) {
	/**
	 * { existe: true|false, titulo }. A existência vem da API de handles do doi.org
	 * (permitida pela CSP da Wikipédia); o título, do Crossref pelo verificador,
	 * quando configurado (o api.crossref.org não é permitido pela CSP).
	 */
	AP.rede.doi = function ( doi ) {
		return AP.rede.json( 'https://doi.org/api/handles/' + encodeURIComponent( doi ) + '?type=URL' ).then( function ( h ) {
			if ( h && ( h._status === 404 || h.responseCode === 100 ) ) {
				return { existe: false };
			}
			if ( !AP.config.verificador ) {
				return { existe: true };
			}
			return AP.rede.json( AP.config.verificador.replace( /\/$/, '' ) + '/crossref?doi=' + encodeURIComponent( doi ) ).then( function ( r ) {
				var t = r && r.message && r.message.title && r.message.title[ 0 ];

				return { existe: true, titulo: t || '' };
			}, function () {
				return { existe: true };
			} );
		} );
	};
}

/** Semelhança grosseira entre dois títulos (palavras em comum), de 0 a 1 */
function semelhanca( a, b ) {
	function palavras( s ) {
		return AP.semAcentos( String( s ).toLowerCase() ).replace( /<[^>]+>|''+/g, '' ).split( /[^a-z0-9]+/ ).filter( function ( w ) {
			return w.length > 2;
		} );
	}
	var pa = palavras( a ),
		pb = palavras( b ),
		comuns = pa.filter( function ( w ) {
			return pb.indexOf( w ) !== -1;
		} ).length;

	return pa.length && pb.length ? comuns / Math.min( pa.length, pb.length ) : 1;
}

AP.registrar( {
	id: 'rastro-ia',
	grupo: 'fontes',
	tipo: 'sinal',
	original: true,
	rede: true,
	ordem: 1,
	executar: function ( ctx ) {
		var texto = ctx.texto,
			vistas = {};

		MARCAS_IA.forEach( function ( m ) {
			var re = new RegExp( m.re.source, m.re.flags.indexOf( 'g' ) === -1 ? m.re.flags + 'g' : m.re.flags ),
				r,
				n = 0,
				primeiro = null;

			while ( ( r = re.exec( texto ) ) && n < 50 ) {
				n++;
				primeiro = primeiro || r;
				if ( !r[ 0 ] ) {
					re.lastIndex++;
				}
			}
			if ( primeiro && !vistas[ m.msg + primeiro[ 0 ] ] ) {
				vistas[ m.msg + primeiro[ 0 ] ] = true;
				var ini = Math.max( 0, texto.lastIndexOf( '\n', primeiro.index ) + 1 ),
					fim = texto.indexOf( '\n', primeiro.index );

				ctx.sinalizar( 'rastro-ia', AP.msg( m.msg, primeiro[ 1 ] || primeiro[ 0 ].trim(), n ),
					texto.slice( Math.max( ini, primeiro.index - 60 ), fim === -1 ? Math.min( texto.length, primeiro.index + 120 ) : Math.min( fim, primeiro.index + 120 ) ) );
			}
		} );

		// ISBN e DOI das citações
		var dois = [];

		wt.listarPredefinicoes( texto ).forEach( function ( item ) {
			var p = item.pred,
				isbn, doi;

			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			isbn = wt.semMarcadores( p.preenchido( P.isbn ) ).trim();
			if ( isbn && /^[\d\sX-]+$/i.test( isbn ) && !AP.isbnValido( isbn ) ) {
				ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-isbn-invalido', isbn ), p.toString() );
			}
			doi = wt.semMarcadores( p.preenchido( P.doi ) ).trim();
			if ( /^10\.\d{4,9}\/\S+$/.test( doi ) ) {
				dois.push( { doi: doi, titulo: wt.semMarcadores( p.preenchido( P.titulo ) ), trecho: p.toString() } );
			}
		} );
		dois = dois.filter( function ( d, i ) {
			return dois.findIndex( function ( e ) {
				return e.doi === d.doi;
			} ) === i;
		} );
		var cabe = AP.cota( ctx, dois.length );

		dois = dois.slice( 0, Math.min( cabe, 30 ) );
		if ( !dois.length ) {
			return;
		}
		ctx.progresso( AP.msg( 'ap-progresso-doi', dois.length ) );
		return AP.emParalelo( dois, ctx.config.paralelo, function ( d ) {
			return AP.rede.doi( d.doi );
		} ).then( function ( res ) {
			dois.forEach( function ( d, i ) {
				var r = res[ i ];

				if ( !r || r.erro ) {
					return;
				}
				if ( r.existe === false ) {
					ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-doi-inexistente', d.doi ), d.trecho );
				} else if ( r.titulo && d.titulo && semelhanca( r.titulo, d.titulo ) < 0.3 ) {
					ctx.sinalizar( 'rastro-ia', AP.msg( 'sinal-doi-outro', d.doi, AP.resumirTrecho( r.titulo, 90 ) ), d.trecho );
				}
			} );
		} );
	}
} );

/* ---------- datas incoerentes ---------- */

AP.registrar( {
	id: 'datas-incoerentes',
	grupo: 'fontes',
	tipo: 'sinal',
	ordem: 83,
	executar: function ( ctx ) {
		var hoje = AP.hoje(),
			amanha = { ano: hoje.ano, mes: hoje.mes, dia: hoje.dia + 1 };

		wt.listarPredefinicoes( ctx.texto ).forEach( function ( item ) {
			var p = item.pred;

			if ( !wt.ehCitacao( p.nome() ) ) {
				return;
			}
			var tPub = p.preenchido( P.data ) || p.preenchido( P.ano ) || p.preenchido( P.datapub ),
				tAcesso = p.preenchido( P.acessodata ),
				tArq = p.preenchido( P.arquivodata ),
				pub = AP.lerData( wt.semMarcadores( tPub ) ),
				acesso = AP.lerData( wt.semMarcadores( tAcesso ) ),
				arq = AP.lerData( wt.semMarcadores( tArq ) ),
				trecho = p.toString(),
				problemas = [];

			if ( acesso && AP.compararDatas( acesso, amanha ) > 0 ) {
				problemas.push( AP.msg( 'sinal-data-acesso-futura', tAcesso ) );
			}
			if ( pub && AP.compararDatas( pub, amanha ) > 0 && !/^citar (?:evento|episódio)/i.test( p.nome() ) ) {
				problemas.push( AP.msg( 'sinal-data-publicacao-futura', tPub ) );
			}
			if ( arq && AP.compararDatas( arq, amanha ) > 0 ) {
				problemas.push( AP.msg( 'sinal-data-arquivo-futura', tArq ) );
			}
			if ( acesso && pub && AP.compararDatas( acesso, pub ) < 0 ) {
				problemas.push( AP.msg( 'sinal-acesso-antes-publicacao', tAcesso, tPub ) );
			}
			if ( arq && pub && AP.compararDatas( arq, pub ) < 0 ) {
				problemas.push( AP.msg( 'sinal-arquivo-antes-publicacao', tArq, tPub ) );
			}
			if ( acesso && acesso.ano < 1995 && p.preenchido( P.url ) ) {
				problemas.push( AP.msg( 'sinal-acesso-antigo', tAcesso ) );
			}
			problemas.forEach( function ( m ) {
				ctx.sinalizar( 'datas-incoerentes', m, trecho );
			} );
		} );
	}
} );

}() );

/* ===== AjustesPlus-interface.js ===== */
/**
 * AjustesPlus — interface
 *
 * - Botão "Ajustar" ao lado de "Mostrar alterações" (editor clássico), na barra do
 *   WikiEditor e no menu "Mais" (também com o editor visual aberto).
 * - Nada acontece sem o clique: o botão roda os ajustes ligados nas preferências,
 *   troca o texto do editor e mostra o painel com o que mudou e o que foi sinalizado.
 * - No painel: desmarcar um ajuste e "Reaplicar" refaz tudo a partir do texto
 *   original sem ele; "Desfazer tudo" volta ao texto de antes; "Ir" seleciona o
 *   trecho no editor.
 * - Com o editor visual (ou o de 2017), o texto ajustado abre na tela "Mostrar
 *   alterações" do editor clássico, para conferir e gravar ali — técnica adaptada
 *   do Ajustes.js de Dbastro e Luizdl.
 */
( function () {
'use strict';

var AP = window.ajustesplus,
	msg = AP.msg;

/* ---------- preferências ---------- */

var CHAVE_PREFS = 'userjs-ajustesplus';
var CAMPOS_PREFS = [ 'desligados', 'verificador', 'pedirCaptura', 'formatoMarcas', 'limiteEsboco', 'limiteConsultas', 'diasCaptura' ];

AP.lerPreferencias = function () {
	var bruto = null;

	try {
		bruto = mw.user.options.get( CHAVE_PREFS ) || mw.storage.get( CHAVE_PREFS );
		return bruto ? JSON.parse( bruto ) : {};
	} catch ( e ) {
		return {};
	}
};

AP.gravarPreferencias = function ( prefs ) {
	var json = JSON.stringify( prefs );

	try {
		mw.storage.set( CHAVE_PREFS, json );
	} catch ( e ) {}
	if ( mw.user.isAnon() ) {
		return Promise.resolve();
	}
	mw.user.options.set( CHAVE_PREFS, json );
	return Promise.resolve( new mw.Api().saveOption( CHAVE_PREFS, json ) ).catch( function () {} );
};

/** Padrões < ajustesplusConfig (common.js) < preferências gravadas pelo painel */
AP.aplicarPreferencias = function () {
	var prefs = AP.lerPreferencias();

	AP.config = AP.estender( {}, AP.padroes, window.ajustesplusConfig || {} );
	CAMPOS_PREFS.forEach( function ( k ) {
		if ( prefs[ k ] !== undefined ) {
			AP.config[ k ] = prefs[ k ];
		}
	} );
};

/* ---------- editores ---------- */

function editorVisualAtivo() {
	return !!( window.ve && ve.init && ve.init.target && ve.init.target.getSurface && ve.init.target.getSurface() &&
		$( 'html' ).hasClass( 've-activated' ) );
}

/**
 * Adaptador do editor em uso:
 *   obter() → Promise<texto>, definir( texto ) (só no clássico), resumo() / resumo( texto ),
 *   selecionar( inicio, fim ), mostrarAlteracoes(), tipo: 'classico' | 'visual'
 */
AP.editor = function () {
	var $t = $( '#wpTextbox1' );

	if ( editorVisualAtivo() ) {
		var alvo = ve.init.target,
			sup = alvo.getSurface(),
			resumoVisual = '';

		return {
			tipo: 'visual',
			obter: function () {
				if ( sup.getMode() === 'source' ) {
					return Promise.resolve( sup.getModel().getDocument().data.getSourceText() );
				}
				return Promise.resolve( alvo.getWikitextFragment( sup.getModel().getDocument(), true ) );
			},
			resumo: function ( v ) {
				if ( v === undefined ) {
					return resumoVisual || alvo.editSummaryValue || '';
				}
				resumoVisual = v;
			},
			selecionar: function () {},
			definir: null
		};
	}
	if ( !$t.length ) {
		return null;
	}
	function $resumo() {
		return $( '#wpSummary' ).length ? $( '#wpSummary' ) : $( 'input[name="wpSummary"]' );
	}
	return {
		tipo: 'classico',
		obter: function () {
			return Promise.resolve( $t.textSelection( 'getContents' ) );
		},
		definir: function ( texto ) {
			$t.textSelection( 'setContents', texto );
			$t.trigger( 'input' ).trigger( 'change' );
		},
		resumo: function ( v ) {
			if ( v === undefined ) {
				return $resumo().val() || '';
			}
			$resumo().val( v ).trigger( 'change' );
		},
		selecionar: function ( inicio, fim ) {
			$t.trigger( 'focus' );
			$t.textSelection( 'setSelection', { start: inicio, end: fim } );
			$t.textSelection( 'scrollToCaretPosition' );
		},
		mostrarAlteracoes: function () {
			var $b = $( '#wpDiff' );

			if ( $b.length ) {
				$b.trigger( 'click' );
			}
		}
	};
};

/**
 * Abre o texto na tela "Mostrar alterações" do editor clássico (para o editor
 * visual): um formulário com o texto ajustado enviado para action=submit.
 */
AP.abrirNoEditorClassico = function ( texto, resumo ) {
	var campos = {
			wpTextbox1: texto,
			wpSummary: resumo || '',
			wpDiff: '1',
			wpStarttime: new Date().toISOString().replace( /\D/g, '' ).slice( 0, 14 ),
			wpEdittime: '',
			editRevId: mw.config.get( 'wgCurRevisionId' ),
			parentRevId: mw.config.get( 'wgCurRevisionId' ),
			baseRevId: mw.config.get( 'wgCurRevisionId' ),
			wpEditToken: mw.user.tokens.get( 'csrfToken' ),
			wpUltimateParam: '1',
			model: 'wikitext',
			format: 'text/x-wiki',
			mode: 'diff'
		},
		$f = $( '<form>' ).attr( {
			method: 'post',
			action: mw.util.getUrl( mw.config.get( 'wgPageName' ), { action: 'submit' } )
		} ).hide();

	Object.keys( campos ).forEach( function ( k ) {
		$( k === 'wpTextbox1' ? '<textarea>' : '<input>' ).attr( 'name', k ).val( campos[ k ] ).appendTo( $f );
	} );
	$f.appendTo( document.body );
	window.onbeforeunload = null;
	$( window ).off( 'beforeunload' );
	$f.trigger( 'submit' );
};

/* ---------- painel ---------- */

var estado = null; // { editor, original, resumoOriginal, resultado, $dlg }

function rotulo( id ) {
	return msg( 'ajuste-' + id );
}

function botaoIr( trecho ) {
	return $( '<button type="button" class="ap-ir">' ).text( msg( 'ap-ir' ) ).attr( 'title', msg( 'ap-ir-titulo' ) ).on( 'click', function () {
		if ( !estado || !estado.editor || estado.editor.tipo !== 'classico' ) {
			return;
		}
		estado.editor.obter().then( function ( texto ) {
			var t = String( trecho || '' ),
				i = t ? texto.indexOf( t ) : -1;

			if ( i === -1 && t.length > 40 ) {
				t = t.slice( 0, 40 );
				i = texto.indexOf( t );
			}
			if ( i !== -1 ) {
				estado.editor.selecionar( i, i + t.length );
			} else {
				mw.notify( msg( 'ap-trecho-nao-achado' ), { type: 'warn' } );
			}
		} );
	} );
}

function ligacaoUrl( url ) {
	return /^https?:\/\//.test( url || '' ) ? $( '<a target="_blank" rel="noopener noreferrer">' ).attr( 'href', url ).text( AP.resumirTrecho( url, 70 ) ) : null;
}

/** Wikitexto curto da mensagem → HTML seguro ([[ligação|texto]] e [url texto]) */
function mensagemHtml( m ) {
	return AP.escaparHtml( m )
		.replace( /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function ( x, alvo, txt ) {
			return '<a target="_blank" href="' + AP.escaparHtml( mw.util.getUrl( alvo.replace( /&amp;/g, '&' ) ) ) + '">' + ( txt || alvo ) + '</a>';
		} )
		.replace( /\[(https?:\/\/[^\s\]]+)\s+([^\]]+)\]/g, '<a target="_blank" rel="noopener noreferrer" href="$1">$2</a>' );
}
AP.mensagemHtml = mensagemHtml;

function desenharResultado( r ) {
	var $c = $( '<div class="ap-resultado">' ),
		contagem = AP.contar( r ),
		ids = AP.ajustes.filter( function ( a ) {
			return contagem[ a.id ] || r.desligados.indexOf( a.id ) !== -1 && estado.desmarcados[ a.id ];
		} ),
		total = r.alteracoes.length;

	$c.append( $( '<p class="ap-sumario">' ).text( total || r.sinais.length ?
		msg( 'ap-sumario', total, r.sinais.length, ( r.duracao / 1000 ).toFixed( 1 ) ) : msg( 'ap-nada' ) ) );

	if ( ids.length ) {
		var $lista = $( '<ul class="ap-ajustes">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-feitos' ) ) );
		ids.forEach( function ( a ) {
			var $li = $( '<li>' ),
				$cb = $( '<input type="checkbox">' ).prop( 'checked', !estado.desmarcados[ a.id ] ).attr( 'data-ajuste', a.id ),
				itens = r.alteracoes.filter( function ( x ) {
					return x.ajuste === a.id;
				} ),
				$det = $( '<ol class="ap-detalhes">' ).hide();

			$cb.on( 'change', function () {
				estado.desmarcados[ a.id ] = !this.checked;
				atualizarBotoes();
			} );
			itens.slice( 0, 200 ).forEach( function ( x ) {
				var $i = $( '<li>' );

				$i.append( $( '<del>' ).text( AP.resumirTrecho( x.antes, 160 ) ) );
				if ( x.depois ) {
					$i.append( ' → ', $( '<ins>' ).text( AP.resumirTrecho( x.depois, 160 ) ) );
				}
				if ( x.detalhe ) {
					$i.append( ' ', $( '<span class="ap-detalhe">' ).text( '(' + x.detalhe + ')' ) );
				}
				if ( x.depois ) {
					$i.append( ' ', botaoIr( x.depois ) );
				}
				$det.append( $i );
			} );
			$li.append(
				$( '<label>' ).append( $cb, ' ', $( '<strong>' ).text( rotulo( a.id ) ), ' ', $( '<span class="ap-n">' ).text( itens.length ? '(' + itens.length + ')' : msg( 'ap-desmarcado' ) ) ),
				itens.length ? $( '<button type="button" class="ap-ver">' ).text( msg( 'ap-ver' ) ).on( 'click', function () {
					$det.toggle();
				} ) : null,
				$det
			);
			$lista.append( $li );
		} );
		$c.append( $lista );
	}
	if ( r.sinais.length ) {
		var $s = $( '<ul class="ap-sinais">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-sinalizacoes' ) ) );
		r.sinais.forEach( function ( s ) {
			var $li = $( '<li>' ).append(
				$( '<span class="ap-etiqueta">' ).text( rotulo( s.ajuste ) ), ' ',
				$( '<span>' ).html( mensagemHtml( s.mensagem ) )
			);

			if ( s.url && s.mensagem.indexOf( s.url ) === -1 ) {
				$li.append( ' ', ligacaoUrl( s.url ) );
			}
			if ( s.urls ) {
				$li.append( ' ', $( '<span class="ap-detalhe">' ).text( s.urls.slice( 0, 5 ).join( ' · ' ) + ( s.urls.length > 5 ? ' …' : '' ) ) );
			}
			if ( s.trecho ) {
				$li.append( ' ', botaoIr( s.trecho ) );
			}
			if ( s.acao === 'inserir-imagem' && estado.editor.tipo === 'classico' ) {
				$li.append( ' ', $( '<button type="button" class="ap-acao">' ).text( s.rotuloAcao ).on( 'click', function () {
					var $b = $( this );

					estado.editor.obter().then( function ( texto ) {
						var novo = AP.inserirImagemNaInfocaixa( texto, s.arquivo );

						if ( novo !== texto ) {
							estado.editor.definir( novo );
							estado.resultado.alteracoes.push( { ajuste: 'imagem-wikidata', antes: '', depois: s.arquivo, detalhe: '' } );
							estado.editor.resumo( AP.juntarResumo( estado.editor.resumo(), AP.resumo( estado.resultado ) ) );
							$b.prop( 'disabled', true ).text( msg( 'ap-feito' ) );
						}
					} );
				} ) );
			}
			$s.append( $li );
		} );
		$c.append( $s );
	}
	if ( r.avisos.length ) {
		var $a = $( '<ul class="ap-avisos">' );

		$c.append( $( '<h3>' ).text( msg( 'ap-avisos' ) ) );
		r.avisos.forEach( function ( x ) {
			$a.append( $( '<li>' ).append( $( '<span class="ap-etiqueta">' ).text( rotulo( x.ajuste ) ), ' ', $( '<span>' ).text( x.mensagem ) ) );
		} );
		$c.append( $a );
	}
	if ( estado.editor.tipo === 'visual' && total ) {
		$c.append( $( '<p class="ap-nota">' ).text( msg( 'ap-nota-visual' ) ) );
	}
	$c.append( $( '<p class="ap-creditos">' ).html( mensagemHtml( msg( 'ap-creditos', AP.version, AP.config.paginaDoc ) ) ) );
	return $c;
}

function atualizarBotoes() {
	if ( !estado || !estado.$dlg ) {
		return;
	}
	var algum = Object.keys( estado.desmarcados ).some( function ( k ) {
			return estado.desmarcados[ k ];
		} ),
		$p = estado.$dlg.closest( '.ui-dialog' );

	$p.find( '.ap-b-reaplicar' ).prop( 'disabled', !algum && !estado.reaplicado );
}

function mostrarProgresso( texto ) {
	if ( estado && estado.$dlg ) {
		estado.$dlg.find( '.ap-progresso' ).text( texto );
	}
}

function executarEMostrar() {
	var desligados = ( AP.config.desligados || [] ).concat( Object.keys( estado.desmarcados ).filter( function ( k ) {
		return estado.desmarcados[ k ];
	} ) );

	estado.$dlg.empty().append( $( '<p class="ap-progresso">' ).text( msg( 'ap-trabalhando' ) ) );
	estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', true );

	return AP.executar( estado.original, {
		titulo: mw.config.get( 'wgPageName' ).replace( /_/g, ' ' ),
		itemWikidata: mw.config.get( 'wgWikibaseItemId' ) || undefined,
		desligados: desligados,
		progresso: mostrarProgresso
	} ).then( function ( r ) {
		estado.resultado = r;
		if ( estado.editor.tipo === 'classico' ) {
			estado.editor.definir( r.texto );
			estado.editor.resumo( AP.juntarResumo( estado.resumoOriginal, AP.resumo( r ) ) );
		}
		estado.$dlg.empty().append( desenharResultado( r ) );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', false );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-abrir' ).toggle( estado.editor.tipo === 'visual' && r.texto !== r.original );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-diff' ).toggle( estado.editor.tipo === 'classico' && r.texto !== r.original );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ap-b-desfazer' ).toggle( estado.editor.tipo === 'classico' );
		atualizarBotoes();
		$( document ).trigger( 'ajustesplus.feito', [ r ] );
		return r;
	}, function ( e ) {
		estado.$dlg.empty().append( $( '<p class="error">' ).text( msg( 'ap-erro', String( e && e.message || e ) ) ) );
		estado.$dlg.closest( '.ui-dialog' ).find( '.ui-dialog-buttonpane button' ).prop( 'disabled', false );
	} );
}

/** O botão "Ajustar": lê o texto, roda os ajustes e abre o painel */
AP.ajustar = function () {
	var editor = AP.editor();

	if ( !editor ) {
		mw.notify( msg( 'ap-sem-editor' ), { type: 'error' } );
		return Promise.resolve( null );
	}
	if ( estado && estado.$dlg ) {
		estado.$dlg.dialog( 'close' );
	}
	AP.aplicarPreferencias();
	return editor.obter().then( function ( texto ) {
		estado = {
			editor: editor,
			original: texto,
			resumoOriginal: editor.resumo(),
			desmarcados: {},
			$dlg: $( '<div class="ap-painel">' )
		};
		estado.$dlg.dialog( {
			title: msg( 'ap-titulo' ),
			width: Math.min( 760, $( window ).width() - 20 ),
			maxHeight: Math.max( 300, $( window ).height() - 80 ),
			dialogClass: 'ap-dialogo',
			close: function () {
				$( this ).dialog( 'destroy' ).remove();
				if ( estado && estado.$dlg && estado.$dlg[ 0 ] === this ) {
					estado.$dlg = null;
				}
			},
			buttons: [
				{ text: msg( 'ap-b-diff' ), 'class': 'ap-b-diff', click: function () {
					estado.editor.mostrarAlteracoes();
				} },
				{ text: msg( 'ap-b-abrir' ), 'class': 'ap-b-abrir', click: function () {
					AP.abrirNoEditorClassico( estado.resultado.texto, AP.juntarResumo( estado.resumoOriginal, AP.resumo( estado.resultado ) ) );
				} },
				{ text: msg( 'ap-b-reaplicar' ), 'class': 'ap-b-reaplicar', click: function () {
					estado.reaplicado = true;
					executarEMostrar();
				} },
				{ text: msg( 'ap-b-desfazer' ), 'class': 'ap-b-desfazer', click: function () {
					estado.editor.definir( estado.original );
					estado.editor.resumo( estado.resumoOriginal );
					$( this ).dialog( 'close' );
					mw.notify( msg( 'ap-desfeito' ) );
				} },
				{ text: msg( 'ap-b-preferencias' ), 'class': 'ap-b-preferencias', click: AP.abrirPreferencias },
				{ text: msg( 'ap-b-fechar' ), 'class': 'ap-b-fechar', click: function () {
					$( this ).dialog( 'close' );
				} }
			]
		} );
		return executarEMostrar();
	} );
};

/* ---------- preferências (diálogo) ---------- */

AP.abrirPreferencias = function () {
	AP.aplicarPreferencias();

	var prefs = AP.lerPreferencias(),
		desligados = AP.config.desligados || [],
		$d = $( '<div class="ap-prefs">' );

	AP.GRUPOS.forEach( function ( g ) {
		var lista = AP.ajustes.filter( function ( a ) {
			return a.grupo === g;
		} );

		if ( !lista.length ) {
			return;
		}
		var $fs = $( '<fieldset>' ).append( $( '<legend>' ).text( msg( 'grupo-' + g ) ) );

		lista.forEach( function ( a ) {
			$fs.append( $( '<label class="ap-pref">' ).append(
				$( '<input type="checkbox" name="ajuste">' ).val( a.id ).prop( 'checked', desligados.indexOf( a.id ) === -1 ),
				' ', $( '<strong>' ).text( rotulo( a.id ) ),
				a.tipo === 'sinal' ? $( '<span class="ap-tipo">' ).text( ' ' + msg( 'ap-so-sinaliza' ) ) : null,
				a.rede ? $( '<span class="ap-tipo">' ).text( ' ' + msg( 'ap-usa-rede' ) ) : null,
				$( '<br>' ), $( '<small>' ).text( msg( 'ajuste-' + a.id + '-desc' ) )
			) );
		} );
		$d.append( $fs );
	} );

	var $outros = $( '<fieldset>' ).append( $( '<legend>' ).text( msg( 'pref-outras' ) ) );

	$outros.append(
		$( '<label class="ap-pref">' ).append( $( '<input type="checkbox" name="pedirCaptura">' ).prop( 'checked', !!AP.config.pedirCaptura ), ' ', msg( 'pref-pedir-captura' ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-formato-marcas' ), ' ', $( '<select name="formatoMarcas">' ).append(
			$( '<option value="multiplos">' ).text( '{{Múltiplos problemas}}' ),
			$( '<option value="multitag">' ).text( '{{Multitag}}' )
		).val( AP.config.formatoMarcas ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-limite-esboco' ), ' ', $( '<input type="number" name="limiteEsboco" min="500" step="500">' ).val( AP.config.limiteEsboco ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-limite-consultas' ), ' ', $( '<input type="number" name="limiteConsultas" min="0" step="10">' ).val( AP.config.limiteConsultas ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-dias-captura' ), ' ', $( '<input type="number" name="diasCaptura" min="1" step="30">' ).val( AP.config.diasCaptura ) ),
		$( '<label class="ap-pref">' ).append( msg( 'pref-verificador' ), $( '<br>' ),
			$( '<input type="url" name="verificador" class="ap-largo" placeholder="https://ajustesplus-ptwiki.toolforge.org">' ).val( AP.config.verificador ),
			$( '<br>' ), $( '<small>' ).html( mensagemHtml( msg( 'pref-verificador-desc' ) ) ) )
	);
	$d.append( $outros );

	$d.dialog( {
		title: msg( 'pref-titulo' ),
		width: Math.min( 640, $( window ).width() - 20 ),
		maxHeight: Math.max( 300, $( window ).height() - 80 ),
		dialogClass: 'ap-dialogo',
		close: function () {
			$( this ).dialog( 'destroy' ).remove();
		},
		buttons: [
			{ text: msg( 'pref-gravar' ), click: function () {
				var novo = AP.estender( {}, prefs, {
						desligados: $d.find( 'input[name="ajuste"]' ).filter( function () {
							return !this.checked;
						} ).map( function () {
							return this.value;
						} ).get(),
						pedirCaptura: $d.find( 'input[name="pedirCaptura"]' ).prop( 'checked' ),
						formatoMarcas: $d.find( 'select[name="formatoMarcas"]' ).val(),
						limiteEsboco: +$d.find( 'input[name="limiteEsboco"]' ).val() || AP.padroes.limiteEsboco,
						limiteConsultas: Math.max( 0, +$d.find( 'input[name="limiteConsultas"]' ).val() || 0 ),
						diasCaptura: +$d.find( 'input[name="diasCaptura"]' ).val() || AP.padroes.diasCaptura,
						verificador: String( $d.find( 'input[name="verificador"]' ).val() || '' ).trim()
					} ),
					$dlg = $( this );

				if ( novo.verificador && !/^https:\/\/[^\s/]+\.[^\s]+$/.test( novo.verificador ) ) {
					mw.notify( msg( 'pref-verificador-invalido' ), { type: 'error' } );
					return;
				}
				AP.gravarPreferencias( novo ).then( function () {
					AP.aplicarPreferencias();
					mw.notify( msg( 'pref-gravadas' ) );
					$dlg.dialog( 'close' );
				} );
			} },
			{ text: msg( 'pref-padrao' ), click: function () {
				var $dlg = $( this );

				AP.gravarPreferencias( {} ).then( function () {
					AP.aplicarPreferencias();
					mw.notify( msg( 'pref-gravadas' ) );
					$dlg.dialog( 'close' );
				} );
			} },
			{ text: msg( 'ap-b-fechar' ), click: function () {
				$( this ).dialog( 'close' );
			} }
		]
	} );
};

/* ---------- botões ---------- */

function botaoNoFormulario() {
	if ( $( '#ap-ajustar' ).length || !$( '#wpTextbox1' ).length ) {
		return;
	}
	var $ancora = $( '#wpDiffWidget' ).length ? $( '#wpDiffWidget' ) : $( '#wpDiff' );

	if ( !$ancora.length ) {
		return;
	}
	var $b;

	if ( window.OO && OO.ui && OO.ui.ButtonWidget && $( '#wpDiffWidget' ).length ) {
		$b = new OO.ui.ButtonWidget( { label: msg( 'ap-botao' ), title: msg( 'ap-botao-titulo' ), icon: 'wand', id: 'ap-ajustar', accessKey: 'j' } );
		$b.on( 'click', AP.ajustar );
		$ancora.after( $b.$element );
		$b.$element.before( ' ' );
	} else {
		$ancora.after( $( '<input type="button" id="ap-ajustar" class="mw-ui-button">' ).val( msg( 'ap-botao' ) ).attr( 'title', msg( 'ap-botao-titulo' ) ).on( 'click', AP.ajustar ) ).after( ' ' );
	}
}

function botaoNaBarra() {
	mw.hook( 'wikiEditor.toolbarReady' ).add( function ( $textarea ) {
		if ( $textarea.attr( 'id' ) !== 'wpTextbox1' ) {
			return;
		}
		$textarea.wikiEditor( 'addToToolbar', {
			section: 'main',
			groups: {
				ajustesplus: {
					tools: {
						ajustar: {
							label: msg( 'ap-botao' ),
							type: 'button',
							oouiIcon: 'wand',
							action: { type: 'callback', execute: function () {
								AP.ajustar();
							} }
						}
					}
				}
			}
		} );
	} );
}

AP.iniciar = function () {
	AP.aplicarPreferencias();
	if ( AP.config.paginaVeiculos && AP.rede.texto ) {
		AP.rede.texto( AP.config.paginaVeiculos ).then( function ( t ) {
			AP.acrescentarVeiculos( JSON.parse( t ) );
		} ).catch( function () {} );
	}
	if ( /^(?:edit|submit)$/.test( mw.config.get( 'wgAction' ) ) ) {
		botaoNoFormulario();
		botaoNaBarra();
		// Vindo do menu "Ajustar" na leitura: roda assim que o editor carrega
		if ( mw.util.getParamValue( 'ajustesplus' ) === '1' && $( '#wpTextbox1' ).length && !AP._autoExecutado ) {
			AP._autoExecutado = true;
			setTimeout( AP.ajustar, 300 );
		}
	}
};

AP.iniciar();

}() );

console.log( '[AjustesPlus] carregado', window.ajustesplus );
} );
