# Histórico de versões

O AjustesPlus segue o [versionamento semântico](https://semver.org/lang/pt-BR/), como o Ronda e o EADtools: `MAIOR.MENOR.CORREÇÃO`. Uma versão nova de ajuste ou de interface sobe o MENOR; uma correção sobe a CORREÇÃO.

## 0.1.1 — 04/12/2026

- O verificador de ligações agora está no Toolforge, em [ajustesplus-ptwiki.toolforge.org](https://ajustesplus-ptwiki.toolforge.org), e vem configurado por padrão. Quem quiser desligá-lo apaga o endereço nas preferências.

## 0.1.0 — 29/11/2026

Primeira versão. Inspirada no [Ajustes.js](https://pt.wikipedia.org/wiki/Usu%C3%A1rio:Dbastro/Ajustes.js) de Dbastro e Luizdl.

- **Botão "Ajustar"**:
  - Fica ao lado de "Mostrar alterações", na barra do editor e no menu "Mais".
  - Nada é feito sem o clique.
  - O painel mostra cada ajuste, com o antes e o depois, e as sinalizações, com "ir" para o trecho.
  - No painel dá para desmarcar um ajuste e reaplicar, ou desfazer tudo.
  - O resumo de edição é preenchido sozinho.
- **Editor visual e editor de 2017**: o texto ajustado abre na tela "Mostrar alterações" do editor clássico.
- **Fontes mortas e arquivamento**:
  - Arquivo para URL morta pelo Wayback Machine e, com o verificador, pelo Arquivo.pt, consultado primeiro para domínios `.pt`. A captura é a mais próxima da data de acesso.
  - Arquivo preventivo com capturas existentes, e pedido de captura nova como opção (com o verificador).
  - Correção de `urlmorta`: yes, no, live, dead e `url-status` viram sim/não. Com o verificador, também conforme a ligação responde.
- **Sinalizações sobre as fontes** (só apontam, nada muda):
  - Fontes não confiáveis: a lista de [WP:FNF](https://pt.wikipedia.org/wiki/Wikip%C3%A9dia:Fontes_n%C3%A3o_confi%C3%A1veis) é lida ao vivo.
  - A Wikipédia e seus espelhos usados como fonte.
  - Conteúdo gerado por usuários, sites autopublicados, comunicados de imprensa, redes sociais e lojas.
  - Rastro de IA: `utm_source=chatgpt.com`, `oaicite`, `turn0search`, frases de assistente, Markdown, DOI inexistente (e, com o verificador, de outro trabalho) e ISBN com dígito verificador errado.
  - Datas incoerentes.
- **URLs**:
  - Encurtadores são expandidos pelo verificador; sem ele, são sinalizados.
  - Remoção de rastreadores: utm, fbclid, gclid, igshid, `si=`, `#:~:text=` e outros.
  - Google Books reduzido a id e página.
  - Identificadores dentro da URL (DOI, PMID, PMC, arXiv, JSTOR, HDL, OCLC) viram parâmetros.
- **Referências**:
  - Refs nuas viram citação completa pelo Citoid.
  - Refs idênticas viram uma com nome, do site e sequencial (`g1-1`, `folha-3`).
  - `[1][1]` vira `[1]`.
  - Sai o espaço antes de `<ref>`.
  - `[3][1]` vira `[1][3]`.
  - Domínio no campo obra/publicado vira o nome do veículo, com ligação só na primeira ocorrência.
- **Ligações e wikitexto**:
  - Ligações redundantes, %-codificadas, com caixa ou acento errados, e sobreligação.
  - Cabeçalhos.
  - Interwikis locais.
  - Categorias duplicadas.
  - Opções de imagem inválidas.
  - Parâmetros duplicados em qualquer predefinição.
- **Manutenção**:
  - Três ou mais marcas no topo viram `{{Múltiplos problemas}}` ou `{{Multitag}}`.
  - `{{Esboço}}` em artigo grande e infocaixa sem imagem quando o Wikidata tem P18 são sinalizados; a imagem tem botão para inserir.
- **Preferências** gravadas na conta: ligar e desligar cada ajuste, limites, formato das marcas e endereço do verificador.
- **Verificador de ligações** opcional para o Toolforge (`servicos/verificador`), em Python sem dependências e com proteção contra endereços internos. Ele também leva ao Arquivo.pt, ao Crossref e ao pedido de captura do Internet Archive, que a política de segurança (CSP) da pt.wikipedia não deixa o navegador acessar.
- **Ferramentas**:
  - Verificação, geração das páginas da wiki e pacote para o console.
  - Publicação opcional por senha de robô.
  - 74 testes em JavaScript (motor, cada ajuste, interface e um artigo completo, com idempotência) e 13 em Python.
  - Teste num Chromium de verdade, sobre uma página da pt.wikipedia com os módulos reais do MediaWiki.
