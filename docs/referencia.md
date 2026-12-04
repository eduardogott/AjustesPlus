# AjustesPlus — referência

A API interna, para quem escreve ajustes ou integra o AjustesPlus a outro script. Tudo fica em `window.ajustesplus` (abreviado `AP` no código).

## Execução

### `AP.executar( texto, opcoes ) → Promise<resultado>`

Roda os ajustes registrados, em ordem, sobre `texto`. Não toca no editor.

| Opção | Tipo | Uso |
|---|---|---|
| `titulo` | texto | Título da página (para ligações para a própria página e para o item do Wikidata) |
| `itemWikidata` | texto | Item da página (`Q…`); `''` = sem item; ausente = consulta a API |
| `desligados` | lista de ids | Não rodam (padrão: `AP.config.desligados`) |
| `somente` | lista de ids | Só esses rodam (útil em testes e integrações) |
| `progresso` | função | `progresso( mensagem, idDoAjuste )` |

O resultado:

| Campo | Conteúdo |
|---|---|
| `texto` | Texto ajustado |
| `original` | Texto recebido |
| `alteracoes` | `[ { ajuste, antes, depois, detalhe } ]` |
| `sinais` | `[ { ajuste, mensagem, trecho, url?, urls?, acao?, arquivo?, rotuloAcao? } ]` |
| `avisos` | `[ { ajuste, mensagem } ]` (consultas que falharam, limite atingido, ajuste com erro) |
| `duracao` | Milissegundos |

Os ajustes com `original: true` (hoje, o rastro de IA) rodam antes de todos, sobre o texto ainda intocado.

### `AP.ajustar()`

O que o botão faz: lê o editor, roda `AP.executar`, troca o texto, preenche o resumo e abre o painel. Dispara o evento jQuery `ajustesplus.feito` no `document`, com o resultado.

### `AP.resumo( resultado )` e `AP.juntarResumo( existente, novo )`

O resumo de edição (`[[Usuário:Hyperxzy/AjustesPlus|AjustesPlus]]: rastreadores (3), …`) e a junção com o que a pessoa escreveu (trocando o de uma execução anterior).

## Registro

### `AP.registrar( definicao )`

| Campo | Uso |
|---|---|
| `id` | Identificador; também as mensagens `ajuste-<id>`, `ajuste-<id>-desc` e `resumo-<id>` |
| `grupo` | `arquivo`, `fontes`, `urls`, `refs`, `wikitexto` ou `manutencao` |
| `tipo` | `ajuste` (padrão) ou `sinal` |
| `ordem` | Número; menor roda antes |
| `rede` | `true` se consulta a rede |
| `original` | `true` para rodar antes de todos, sobre o texto original |
| `executar( ctx )` | Faz o trabalho; pode devolver uma promessa |

O contexto `ctx` tem `texto`, `titulo`, `itemWikidata`, `config`, `cache` e as funções `alterar`, `sinalizar`, `aviso` e `progresso`.

### Ordem atual

| Ordem | Ajuste | Tipo | Rede |
|---|---|---|---|
| 1 | `rastro-ia` | sinal (texto original) | doi.org; Crossref pelo verificador |
| 5 | `parametros-duplicados` | ajuste | |
| 10 | `encurtadores` | ajuste | verificador |
| 11 | `rastreadores` | ajuste | |
| 12 | `google-books` | ajuste | |
| 13 | `refs-nuas` | ajuste | Citoid |
| 14 | `identificadores` | ajuste | |
| 15 | `obra` | ajuste | API (artigos existem?) |
| 16 | `urlmorta` | ajuste | verificador (opcional) |
| 17 | `buscar-arquivo` | ajuste | Wayback Machine; Arquivo.pt pelo verificador |
| 18 | `arquivar` | ajuste | Wayback Machine; Arquivo.pt e capturas novas pelo verificador |
| 30 | `ligacoes-codificadas` | ajuste | |
| 31 | `ligacoes` | ajuste | |
| 32 | `ligacoes-caixa` | ajuste | API (busca) |
| 34 | `sobreligacao` | ajuste | |
| 35 | `cabecalhos` | ajuste | |
| 36 | `interwikis` | ajuste | API (item do Wikidata) |
| 37 | `categorias` | ajuste | |
| 38 | `opcoes-imagem` | ajuste | API (palavras mágicas) |
| 50 | `refs-repetidas` | ajuste | |
| 51 | `ref-repetida-frase` | ajuste | |
| 52 | `espaco-ref` | ajuste | |
| 53 | `ordenar-refs` | ajuste | |
| 60 | `multiplas-marcas` | ajuste | API (categoria das marcas) |
| 80 | `fnf` | sinal | lista de WP:FNF |
| 81 | `wikipedia-fonte` | sinal | |
| 82 | `tipos-fonte` | sinal | |
| 83 | `datas-incoerentes` | sinal | |
| 85 | `esboco` | sinal | |
| 86 | `imagem-wikidata` | sinal | Wikidata |

A ordem importa: as URLs são limpas antes do Citoid, as citações ganham arquivo depois de criadas, e as refs são juntadas e ordenadas no fim, depois de todas as mudanças no conteúdo delas.

## Leitor de wikitexto (`AP.wt`)

| Função | Uso |
|---|---|
| `mascarar( texto )` | `{ texto, desmascarar( s ) }`: troca comentários, `<nowiki>`, `<pre>`, `<syntaxhighlight>`, `<math>`… por marcadores |
| `acharPredefinicoes( texto )` | Posições das predefinições de primeiro nível |
| `mapearPredefinicoes( texto, fn )` | `fn( Predefinicao, { profundidade } )` para cada predefinição, das internas para as externas; o retorno em texto substitui. Funções do analisador (`{{#if:}}`) e palavras mágicas ficam de fora |
| `listarPredefinicoes( texto )` | `[ { pred, profundidade } ]` |
| `Predefinicao` | `nome()`, `valor( nomes )`, `preenchido( nomes )`, `parte( nomes )`, `definir( nomes, valor )`, `remover( nomes ou parte )`, `renomear( parte, nome )`, `toString()`. `definir` imita o espaçamento de quem escreveu |
| `ehCitacao( nome )` | Citar web, Cite news, Citation… (não `{{Citação}}`) |
| `P` | Aliases dos parâmetros de citação, do [Módulo:Citação/CS1/Configuração](https://pt.wikipedia.org/wiki/M%C3%B3dulo:Cita%C3%A7%C3%A3o/CS1/Configura%C3%A7%C3%A3o) |
| `refs( texto )` | `[ { inicio, fim, bruto, nome, grupo, conteudo, lista } ]` |
| `montarRef( nome, grupo, conteudo )` | `<ref name="…">…</ref>` ou `<ref name="…" />` |
| `ligacoes( texto )` | Ligações `[[…]]` de primeiro nível, com `alvo`, `texto` e `partes` |
| `nsDe( alvo, linguas )` | `principal`, `arquivo`, `categoria`, `interlingua` ou `outro` |
| `cabecalhos( texto )` | Linhas de título de seção |
| `urls( texto )` | URLs, sem a pontuação final |
| `partesUrl`, `montarUrl`, `servidor`, `servidorEh`, `ehArquivo`, `urlDentroDoArquivo` | URLs |
| `substituirTrechos( texto, trocas )` | Troca vários trechos por posição de uma vez |

## Rede (`AP.rede`)

Tudo o que sai do navegador passa por aqui; os testes trocam cada função por respostas fixas.

A política de segurança (CSP) da pt.wikipedia limita os sites que um script pode consultar. Entre os permitidos estão a própria wiki, `*.wikidata.org`, `archive.org`, `doi.org` e `*.toolforge.org`. O `arquivo.pt`, o `api.crossref.org` e o `web.archive.org` ficam de fora. Por isso o Arquivo.pt, o Crossref e o pedido de captura vão pelo verificador; sem ele, o AjustesPlus nem tenta, para não encher o console de erros.

| Função | Padrão |
|---|---|
| `api( params )` | `mw.Api#get` na própria wiki, com nova tentativa após limite de acessos |
| `json( url )` | `fetch` de outro site (CORS), sem credenciais; 404 vira `{ _status: 404 }`; aceita JSON por linha (CDX) |
| `texto( titulo )` | `action=raw` de uma página da wiki |
| `citoid( url )` | `/api/rest_v1/data/citation/mediawiki/<url>` da própria wiki |
| `doi( doi )` | Existência pela API de handles do doi.org; título pelo Crossref, via verificador |
| `p18( item )` | `wbgetclaims` do Wikidata |

`AP.cota( ctx, n )` divide o `limiteConsultas` entre os ajustes. `AP.cache` guarda as respostas entre execuções na mesma página, então "Reaplicar" não refaz as consultas.

## Configuração

`AP.config` = padrões < `window.ajustesplusConfig` (common.js) < preferências gravadas pelo painel (opção `userjs-ajustesplus` da conta).

| Chave | Padrão | Uso |
|---|---|---|
| `desligados` | `[]` | Ajustes que não rodam |
| `verificador` | `https://ajustesplus-ptwiki.toolforge.org` | Endereço do verificador no Toolforge |
| `pedirCaptura` | `false` | Arquivo preventivo pede capturas novas (pelo verificador) |
| `diasCaptura` | `365` | Distância máxima entre a captura e a acessodata |
| `limiteConsultas` | `80` | Consultas externas por execução |
| `paralelo` | `4` | Consultas ao mesmo tempo |
| `tempoLimite` | `15000` | Milissegundos por consulta |
| `formatoMarcas` | `multiplos` | `multiplos` ou `multitag` |
| `minimoMarcas` | `3` | Marcas no topo para juntar |
| `limiteEsboco` | `5000` | Caracteres de prosa para sinalizar `{{Esboço}}` |
| `paginaFnf` | `Wikipédia:Fontes não confiáveis/Lista` | Lista de fontes não confiáveis |
| `paginaVeiculos` | `''` | Página JSON com veículos extras |
| `veiculos` | — | Veículos extras: `[ { nome, artigo, dominios } ]` |
| `paginaDoc` | `Usuário:Hyperxzy/AjustesPlus` | Ligação no resumo de edição |
