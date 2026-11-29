# AjustesPlus — roteiro

## Feito na 0.1

Os 30 ajustes e sinalizações escolhidos para a primeira versão (ver [ajustes.wiki](ajustes.wiki)), o painel com desfazer e reaplicar, as preferências na conta, o editor visual pela tela de diferenças do editor clássico e o verificador opcional para o Toolforge.

## Decisões

- **Política de segurança da Wikipédia (CSP).** O teste num Chromium de verdade mostrou que a pt.wikipedia bloqueia, para scripts, o arquivo.pt, o api.crossref.org e o web.archive.org. O archive.org, o Wikidata, o doi.org e o *.toolforge.org são permitidos. O AjustesPlus usa direto o que é permitido e manda o resto pelo verificador.
- **Nada automático.** O AjustesPlus não roda ao abrir a edição, a menos que a pessoa tenha clicado em "Mais → Ajustar". Ele nunca grava a página.
- **Sinalizar na dúvida.** Fontes não confiáveis, Wikipédia como fonte, rastro de IA, datas incoerentes, esboço grande e imagem do Wikidata só apontam. A repetição da mesma ref na frase, quando separada por texto, também.
- **Sem lista fixa de fontes não confiáveis.** A lista vem da página da comunidade, a cada dia, com a ligação para a discussão.
- **`{{Múltiplos problemas}}` por padrão**, porque mantém a data de cada marca; `{{Multitag}}` fica como opção.
- **Nomes de refs pelo site** (`g1-1`, `folha-3`), como pedido, nunca repetindo um nome que já existe no artigo.
- **Sobreligação:** fica a primeira ligação da introdução e a primeira do corpo, como no Livro de estilo; infocaixas, tabelas, listas e legendas não contam.
- **Não repetir o Ajustes.js:** tradução de citações e uniformização de datas continuam com ele.

## A fazer

- Hospedar o verificador no Toolforge e pôr o endereço como padrão, se a comunidade quiser.
- Captura nova com resultado na mesma execução: pedir ao Internet Archive e esperar a captura, com barra de progresso, em vez de pedir para rodar de novo.
- archive.today como terceira fonte de capturas (não tem API pública; talvez pelo verificador).
- Lista de veículos numa página da wiki editável pela comunidade (o código já lê `paginaVeiculos`).
- Parâmetros redundantes por alias (`título` e `title` na mesma citação).
- Galerias (`<gallery>`) nas opções de imagem.
- Botão no editor de 2017 (hoje é pelo menu "Mais").
- Modo "só o que mudou nesta edição", para não mexer no resto do artigo.
- Botão "falso positivo" no painel, que leva o trecho para uma página de relatos.

## Ideias para depois

- Ajustes a pedido de projetos (pacotes temáticos: municípios, biografias, taxonomia).
- Integração com o EADtools: a checklist de WP:OQAD poderia rodar as sinalizações de fontes do AjustesPlus como indícios.
