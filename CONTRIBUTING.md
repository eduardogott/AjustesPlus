# Como contribuir

Obrigado pelo interesse no AjustesPlus! Toda ajuda é bem-vinda: relatos de erro, falsos positivos, sugestões de ajustes, revisão de textos e código.

## Relatar um erro ou um falso positivo

- Pelo GitHub: abra uma *issue* com a página em que aconteceu, o trecho do wikitexto antes e o que o ajuste fez (o painel mostra o antes e o depois). Se possível, inclua o que apareceu no console do navegador (F12).
- Pela wiki: deixe uma mensagem em [Usuário Discussão:Hyperxzy/AjustesPlus](https://pt.wikipedia.org/wiki/Usuário_Discussão:Hyperxzy/AjustesPlus).

Um falso positivo vira um teste: o trecho entra em `tests/ajustes.test.js` com o resultado certo, e só depois o ajuste é corrigido.

## Propor um ajuste novo

Um ajuste do AjustesPlus precisa ser **incontroverso**: alguém que conhece o Livro de estilo não deve ter motivo para desfazê-lo. Na dúvida, ele entra como **sinalização**, que só aponta e não muda nada. Diga também:

- o que muda, com um exemplo de antes e depois;
- o que não pode mudar (os casos parecidos que devem ficar como estão);
- qual política, recomendação ou consenso o apoia, se houver.

## Enviar alterações

1. Leia [docs/desenvolvimento.md](docs/desenvolvimento.md) e rode `npm install`.
2. Crie um branch a partir do `main`. Altere só `src/`, `ferramentas/`, `tests/`, `docs/` e `servicos/`; `wiki/` e `dist/` são gerados.
3. Teste no console da wiki (`npm run console` e o pacote `dist/AjustesPlus-console.js`).
4. Rode `npm run verificar`, `npm test` e, se mexeu no verificador, `npm run test:servico`.
5. No pull request, descreva a mudança e como testou.

## Convenções

- **Nada automático:** todo ajuste roda só quando a pessoa clica em "Ajustar". Nenhum ajuste grava a página; eles só mudam o texto da caixa de edição.
- **Zonas protegidas:** comentários, `<nowiki>`, `<pre>`, `<syntaxhighlight>`, `<math>` e afins ficam mascarados durante os ajustes (`AP.wt.mascarar`). URLs de arquivo (Wayback, Arquivo.pt…) nunca são reescritas.
- **Use o leitor de wikitexto:** predefinições, refs e ligações são lidas com `AP.wt` (`mapearPredefinicoes`, `Predefinicao`, `refs`, `ligacoes`), que entende aninhamento e preserva o espaçamento de quem escreveu. Evite expressões regulares sobre predefinições inteiras.
- **Idempotência:** rodar o Ajustar duas vezes não pode mudar nada na segunda (há teste para isso em `tests/regressao.test.js`).
- **Rede:** toda consulta passa por `AP.rede` (os testes trocam por respostas fixas), respeita `AP.cota` (limite por execução) e falha sem quebrar os outros ajustes.
- **Textos:** todo texto da interface vai em `src/AjustesPlus-mensagens.js` e é usado com `AP.msg( 'chave' )`. Cada ajuste tem `ajuste-<id>`, `ajuste-<id>-desc` e `resumo-<id>`.
- **Texto vindo da página é texto:** trechos, URLs e títulos entram no painel por `.text()` ou escapados (`AP.mensagemHtml`).
- **Interface:** jQuery UI do MediaWiki (`dialog`), como no Ronda e no EADtools.
- **Idioma:** português, em textos, comentários e mensagens de commit.
- **Estilo:** tabulação para indentar e espaços dentro de parênteses e colchetes, como no código do MediaWiki.
- **Versão e histórico:** toda mudança visível ganha uma entrada no [CHANGELOG.md](CHANGELOG.md).

## Licença

Ao contribuir, você concorda em licenciar o código sob a [MIT](LICENSE) e os textos sob a CC BY-SA 4.0, como descrito em [CREDITOS.md](CREDITOS.md).
