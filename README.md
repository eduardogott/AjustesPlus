# AjustesPlus

**Ajustes de manutenção com um clique para a Wikipédia em português.** Você abre a edição, clica em **Ajustar**, e o AjustesPlus arruma o que é incontroverso e aponta o que precisa de olho humano. Ele busca arquivo para fonte morta, tira rastreadores das URLs, transforma refs nuas em citações, junta refs repetidas, conserta ligações e cabeçalhos e sinaliza fontes não confiáveis e rastros de IA. Nada acontece sem o clique, e nada é gravado sem você conferir.

Inspirado no **[Ajustes.js](https://pt.wikipedia.org/wiki/Usu%C3%A1rio:Dbastro/Ajustes.js), de [Dbastro](https://pt.wikipedia.org/wiki/Usu%C3%A1rio:Dbastro) e [Luizdl](https://pt.wikipedia.org/wiki/Usu%C3%A1rio:Luizdl)**. Veja [CREDITOS.md](CREDITOS.md).

- **Versão:** 0.1.1 ([histórico](CHANGELOG.md))
- **Estado:** beta
- **Documentação na wiki:** [Usuário:Hyperxzy/AjustesPlus](https://pt.wikipedia.org/wiki/Usu%C3%A1rio:Hyperxzy/AjustesPlus) (gerada de [docs/documentacao.wiki](docs/documentacao.wiki))
- **Lista dos ajustes, com exemplos:** [docs/ajustes.wiki](docs/ajustes.wiki)

## Instalação

No seu [common.js](https://pt.wikipedia.org/wiki/Especial:MyPage/common.js):

```js
importScript( 'Usuário:Hyperxzy/Scripts/AjustesPlus-loader.js' );
```

Para experimentar sem instalar, gere o pacote (`npm run console`), abra a edição de qualquer página e cole `dist/AjustesPlus-console.js` no console do navegador (F12).

## Como funciona

1. Na edição em wikitexto, o botão **Ajustar** fica ao lado de "Mostrar alterações". Ele também aparece na barra do editor e no menu **Mais**, que funciona inclusive com o editor visual aberto.
2. O clique roda os ajustes ligados nas preferências e troca o texto da caixa de edição.
3. O painel mostra:
   - cada ajuste feito, com o antes e o depois e o botão **ir** para o trecho;
   - as **sinalizações**, que não alteram nada;
   - os avisos.
4. No painel você pode desmarcar um ajuste e **Reaplicar sem os desmarcados**, **Desfazer tudo** ou **Mostrar alterações**. O resumo de edição já vem preenchido.
5. No editor visual, o texto ajustado abre na tela "Mostrar alterações" do editor clássico.

## O que ele faz

| Grupo | Ajustes | Sinalizações (só apontam) |
|---|---|---|
| Fontes mortas e arquivamento | Arquivo para URL morta (Wayback Machine e, com o verificador, Arquivo.pt), arquivo preventivo, correção de `urlmorta` sim/não | Ligação morta sem captura |
| Fontes | — | Fontes não confiáveis ([WP:FNF](https://pt.wikipedia.org/wiki/Wikip%C3%A9dia:Fontes_n%C3%A3o_confi%C3%A1veis), lida ao vivo), Wikipédia como fonte, conteúdo gerado por usuários, autopublicado, comunicados de imprensa, redes sociais, lojas, rastro de IA, datas incoerentes |
| URLs | Encurtadores, rastreadores, Google Books, identificadores dentro da URL (DOI, PMID…) | Encurtadores, quando não há verificador |
| Referências | Refs nuas → citação (Citoid), refs repetidas com nome (`g1-1`, `folha-3`), `[1][1]` → `[1]`, espaço antes de `<ref>`, `[3][1]` → `[1][3]`, campo obra/publicado | Mesma ref repetida na frase |
| Ligações e wikitexto | Ligações redundantes, %-codificadas, com caixa ou acento errado, sobreligação, cabeçalhos, interwikis locais, categorias duplicadas, opções de imagem, parâmetros duplicados | Valores diferentes no mesmo parâmetro, opções de imagem contraditórias |
| Manutenção | Três ou mais marcas no topo → `{{Múltiplos problemas}}` | `{{Esboço}}` em artigo grande, infocaixa sem imagem quando o Wikidata tem uma (com botão para inserir) |

Cada ajuste pode ser desligado nas **Preferências** do painel, que ficam gravadas na sua conta.

## Verificador de ligações (opcional)

O navegador tem dois limites:

- Por causa do CORS, ele não consegue saber se uma ligação de outro site responde nem para onde um encurtador leva.
- A política de segurança (CSP) da pt.wikipedia só deixa os scripts falarem com alguns sites. O archive.org, o Wikidata, o doi.org e o Toolforge estão entre eles; o Arquivo.pt, o Crossref e o pedido de captura do Internet Archive não.

O [verificador](servicos/verificador) é um serviço pequeno, em Python e sem dependências, para rodar no Toolforge. Ele está em https://ajustesplus-ptwiki.toolforge.org e vem configurado por padrão (para desligar, apague o endereço nas preferências). Com ele:

- "Corrigir urlmorta" também troca sim ↔ não conforme a ligação responde;
- os encurtadores são expandidos;
- o Arquivo.pt entra na busca de capturas;
- o arquivo preventivo pode pedir capturas novas;
- o rastro de IA confere se o DOI é do trabalho citado.

Sem ele, o resto funciona igual.

## Estrutura

```
src/            código (um arquivo por grupo de ajustes, mais núcleo, leitor de wikitexto e interface)
tests/          testes (node:test + jsdom) e textos de exemplo
docs/           documentação e apresentação em wikitexto, referência e guia de desenvolvimento
servicos/       verificador de ligações para o Toolforge (Python)
ferramentas/    verificação, geração das páginas da wiki, pacote para o console e publicação
wiki/, dist/    gerados (não editar à mão)
```

Mais em [docs/desenvolvimento.md](docs/desenvolvimento.md), [docs/referencia.md](docs/referencia.md) e [docs/roteiro.md](docs/roteiro.md).

## Licença

Código sob a [licença MIT](LICENSE). Veja [CREDITOS.md](CREDITOS.md).
