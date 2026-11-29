# AjustesPlus — desenvolvimento

Como o repositório está organizado e como gerar, testar e publicar o AjustesPlus. Para a API interna, veja [referencia.md](referencia.md); para a lista dos ajustes com exemplos, [ajustes.wiki](ajustes.wiki).

## Estrutura

| Pasta ou arquivo | Conteúdo |
|---|---|
| `src/AjustesPlus-loader.js` | Carregador para uso como script de usuário. Na edição, carrega tudo; na leitura, só põe "Ajustar" no menu "Mais" |
| `src/AjustesPlus-mensagens.js` | Todos os textos da interface, por chave. Roda antes do núcleo |
| `src/AjustesPlus-core.js` | Versão, configuração, mensagens, registro dos ajustes, execução em sequência (`AP.executar`), rede (`AP.rede`), limite de consultas, datas e resumo de edição |
| `src/AjustesPlus-wikitexto.js` | Leitor de wikitexto: zonas protegidas (`mascarar`), predefinições aninhadas (`mapearPredefinicoes`, `Predefinicao`), refs, ligações, cabeçalhos e URLs |
| `src/AjustesPlus-urls.js` | Rastreadores, Google Books, encurtadores e identificadores |
| `src/AjustesPlus-veiculos.js` | Veículos de imprensa e instituições (domínio → nome e artigo), para o campo obra/publicado |
| `src/AjustesPlus-referencias.js` | Refs nuas (Citoid), obra/publicado, refs repetidas, [1][1], espaço antes de `<ref>`, ordem das refs |
| `src/AjustesPlus-arquivo.js` | urlmorta, arquivo para URL morta (Wayback Machine e Arquivo.pt) e arquivo preventivo |
| `src/AjustesPlus-ligacoes.js` | Ligações, caixa e acento, sobreligação, cabeçalhos, interwikis, categorias e opções de imagem |
| `src/AjustesPlus-predefinicoes.js` | Parâmetros duplicados, marcas no topo, esboço e imagem do Wikidata |
| `src/AjustesPlus-fontes.js` | Sinalizações: WP:FNF, Wikipédia como fonte, tipos de fonte, rastro de IA, datas incoerentes |
| `src/AjustesPlus-interface.js` | Botão "Ajustar", painel, preferências e o adaptador dos editores (clássico e visual) |
| `src/AjustesPlus.css` | Estilo do painel (com as variáveis de cor do MediaWiki, para o modo escuro) |
| `servicos/verificador/` | Verificador de ligações para o Toolforge (Python, sem dependências) e os testes dele |
| `ferramentas/` | Lista dos arquivos (`arquivos.js`), verificação, geração das páginas da wiki, pacote de console, carregamento pelo console e publicação |
| `tests/` | Testes em Node (`node:test`) e jsdom; `tests/fixtures/` tem a lista de WP:FNF de novembro de 2026 e um artigo de exemplo |
| `wiki/`, `dist/` | **Gerados.** Páginas da wiki (sem comentários, com cabeçalho) e o pacote de console |

Edite só `src/`, `ferramentas/`, `tests/`, `docs/` e `servicos/`. A ordem dos arquivos fica em `ferramentas/arquivos.js`; o carregador tem a sua cópia, e o `npm run verificar` confere se as duas batem.

## Preparar e comandos

Precisa do [Node.js](https://nodejs.org/) 18 ou mais novo (e do Python 3 para os testes do verificador).

```sh
npm install
```

| Comando | O que faz |
|---|---|
| `npm test` | Testes do motor, de cada ajuste, da interface e do artigo de exemplo (nada sai para a rede) |
| `npm run test:servico` | Testes do verificador (Python) |
| `npm run verificar` | Sintaxe, versão igual no `package.json`, no núcleo e no topo do `CHANGELOG.md`; toda mensagem usada existe; todo ajuste tem nome, descrição e resumo; a lista de arquivos bate |
| `npm run wiki` | Gera `wiki/` |
| `npm run console` | Gera `dist/AjustesPlus-console.js` |
| `npm run construir` | `verificar`, `test`, `wiki` e `console`, nessa ordem |
| `npm run publicar` | Publica na wiki as páginas de `wiki/` que mudaram (veja [Publicar](#publicar-na-wiki)) |

## Testes

| Arquivo | O que cobre |
|---|---|
| `tests/wikitexto.test.js` | Máscara das zonas protegidas, predefinições aninhadas e espaçamento, refs, ligações, URLs, datas, resumo de edição |
| `tests/ajustes.test.js` | Cada ajuste e cada sinalização, inclusive os casos que **não** devem mudar, com a rede simulada |
| `tests/interface.test.js` | Botão, painel, desfazer, reaplicar sem os desmarcados, ação "Inserir imagem", "ir", preferências, execução vinda do menu, escape do HTML |
| `tests/regressao.test.js` | Um artigo inteiro com todos os ajustes juntos; **idempotência** (rodar de novo não muda nada); texto já limpo fica idêntico |

## Testar na wiki sem criar páginas

Os ajustes só mudam o texto da caixa de edição; nada é gravado sem você clicar em "Publicar alterações".

**A. Pacote único.** Rode `npm run console`, abra a edição de uma página, abra o console (F12), cole o conteúdo inteiro de `dist/AjustesPlus-console.js` e pressione Enter. O botão "Ajustar" aparece ao lado de "Mostrar alterações".

**B. Arquivos do seu computador.** Na pasta `src/`, rode `python3 -m http.server 8000` e cole `ferramentas/carregar-no-console.js` no console. A cada alteração, basta colar o trecho de novo.

## Escrever um ajuste

```js
AP.registrar( {
	id: 'meu-ajuste',          // também as mensagens ajuste-meu-ajuste, ajuste-meu-ajuste-desc, resumo-meu-ajuste
	grupo: 'wikitexto',        // arquivo | fontes | urls | refs | wikitexto | manutencao
	tipo: 'ajuste',            // ou 'sinal' (só aponta)
	ordem: 40,                 // menor roda antes
	rede: false,               // true se consulta a rede (aparece nas preferências)
	executar: function ( ctx ) {
		ctx.texto = AP.wt.mapearPredefinicoes( ctx.texto, function ( p ) {
			if ( p.nome() !== 'Exemplo' ) {
				return;
			}
			var antes = p.toString();

			p.definir( 'x', '1' );
			ctx.alterar( 'meu-ajuste', antes, p.toString() );
			return p.toString();
		} );
	}
} );
```

- `ctx.texto` já vem com as zonas protegidas mascaradas; o resultado é desmascarado no fim.
- Registre cada mudança com `ctx.alterar( id, antes, depois, detalhe )`, para o painel e o resumo. O que precisa de decisão humana vai em `ctx.sinalizar( id, mensagem, trecho, extra )`.
- Consultas à rede passam por `AP.rede.*` e por `AP.cota( ctx, n )`. Um erro só gera um aviso: os outros ajustes continuam.
- Escreva o teste antes, com o caso que deve mudar e os parecidos que não devem.

## Versões

1. Suba o número em `AP.version` (`src/AjustesPlus-core.js`) e no `package.json`.
2. Acrescente a entrada no **topo** do [CHANGELOG.md](../CHANGELOG.md) e atualize a versão no topo do [README](../README.md). A versão da infobox da documentação é preenchida na geração.
3. Para marcar uma versão: `git tag v0.1.0 && git push --tags`. O Actions anexa os arquivos gerados à versão no GitHub.

Esquema, como no Ronda e no EADtools: `0.MENOR.CORREÇÃO` até a 1.0. MENOR sobe com ajuste novo ou mudança de comportamento; CORREÇÃO, com correções.

## Integração contínua

O workflow [`.github/workflows/construir.yml`](../.github/workflows/construir.yml) roda `npm run construir` e os testes do verificador:

| Quando | O que faz |
|---|---|
| Pull request | Verifica, testa e gera; os arquivos ficam para download na aba *Actions* |
| Push no `main` que mexa em `src/`, `ferramentas/`, `servicos/`, `package*.json`, `CHANGELOG.md` ou `docs/*.wiki` | Verifica, testa, gera e grava `wiki/` e `dist/` num commit do robô. Publica na wiki só se a variável `PUBLICAR_NA_WIKI` valer `sim` |
| *Run workflow* | O mesmo, sob demanda; com **Publicar na wiki** marcado, publica; com **Só simular**, mostra o que mudaria |
| Tag `v*` | Anexa os arquivos gerados à versão |

## Publicar na wiki

**A publicação é opcional**: por padrão, nada vai para a wiki. Para publicar a cada push, crie a variável `PUBLICAR_NA_WIKI` = `sim` (*Settings › Secrets and variables › Actions › Variables*); para publicar uma vez, use *Run workflow* com **Publicar na wiki**. Recomenda-se criar o ambiente `wiki` com **Required reviewers**, para aprovar cada publicação.

| Origem | Página |
|---|---|
| `wiki/AjustesPlus-*.js`, `wiki/AjustesPlus.css` | `Usuário:Hyperxzy/Scripts/<arquivo>` (o carregador por último) |
| [CHANGELOG.md](../CHANGELOG.md) | `Usuário:Hyperxzy/AjustesPlus/Changelog` |
| [docs/ajustes.wiki](ajustes.wiki) | `Usuário:Hyperxzy/AjustesPlus/Ajustes` |
| [docs/apresentacao.wiki](apresentacao.wiki) | `Usuário:Hyperxzy/AjustesPlus/Apresentação` |
| [docs/documentacao.wiki](documentacao.wiki) | `Usuário:Hyperxzy/AjustesPlus` |

As páginas de documentação só são substituídas se a última edição foi da própria publicação; se alguém editou na wiki, a página é pulada com um aviso.

1. Em [Especial:BotPasswords](https://pt.wikipedia.org/wiki/Especial:BotPasswords), crie uma senha de robô (ex.: `AjustesPlus`) com **Editar páginas existentes**, **Criar, editar e mover páginas** e **Editar o seu CSS/JSON/JavaScript de usuário**.
2. Crie os segredos `WIKI_BOT_USER` (ex.: `Hyperxzy@AjustesPlus`) e `WIKI_BOT_PASSWORD`.

No computador: `WIKI_BOT_USER=… WIKI_BOT_PASSWORD=… npm run publicar` (com `DRY_RUN=true` para simular).

## Como gadget

1. Crie as páginas `MediaWiki:Gadget-<arquivo>` com o conteúdo de cada arquivo de `wiki/` (exceto o carregador).
2. Em `MediaWiki:Gadgets-definition`, nesta ordem:

   ```
   * AjustesPlus[ResourceLoader|dependencies=jquery.ui,jquery.textSelection,mediawiki.api,mediawiki.util,mediawiki.user,mediawiki.storage,mediawiki.notification|actions=edit,submit]|AjustesPlus-mensagens.js|AjustesPlus-core.js|AjustesPlus-wikitexto.js|AjustesPlus-urls.js|AjustesPlus-veiculos.js|AjustesPlus-referencias.js|AjustesPlus-arquivo.js|AjustesPlus-ligacoes.js|AjustesPlus-predefinicoes.js|AjustesPlus-fontes.js|AjustesPlus-interface.js|AjustesPlus.css
   ```

3. Crie `MediaWiki:Gadget-AjustesPlus` com a descrição exibida nas preferências.
