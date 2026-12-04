# Verificador de ligações (Toolforge)

Serviço opcional do AjustesPlus. Ele resolve duas limitações do navegador:

- Por causa do CORS, o navegador não consegue saber se uma ligação de outro site responde nem para onde um encurtador leva.
- A política de segurança (CSP) da Wikipédia só deixa os scripts falarem com alguns sites. O arquivo.pt, o api.crossref.org e o web.archive.org/save ficam de fora; o *.toolforge.org é permitido.

O verificador faz essas consultas e devolve só o resultado.

| Caminho | Resposta |
|---|---|
| `GET /estado?url=…` | `{ "url", "estado": "viva" \| "morta" \| "incerta", "codigo", "final" }` |
| `GET /expandir?url=…` | `{ "url", "final" }` |
| `GET /wayback?url=…&timestamp=AAAAMMDD` | A resposta de `archive.org/wayback/available` (para quando o navegador não alcança) |
| `GET /arquivopt?url=…&…` | A resposta do CDX do Arquivo.pt |
| `GET /crossref?doi=…` | A resposta de `api.crossref.org/works/<doi>` (para conferir se o DOI é do trabalho citado) |
| `GET /capturar?url=…` | Pede uma captura ao Internet Archive (Save Page Now): `{ "ok", "status" }`, com no máximo 6 pedidos por minuto |

**Como decide:**

| Resposta da ligação | Estado |
|---|---|
| 2xx | `viva` |
| 2xx, mas uma página interna que redireciona para a raiz do site | `incerta`; provavelmente a página foi removida |
| 404 ou 410 | `morta` |
| Domínio que não existe | `morta` |
| Outros códigos, tempo esgotado ou recusa | `incerta` |

O AjustesPlus só troca `urlmorta` com `viva` ou `morta`.

**Segurança:**
- Aceita só http/https nas portas 80 e 443, sem usuário e senha na URL.
- Recusa endereços privados, de loopback, link-local e reservados, também depois de cada redirecionamento.
- Segue no máximo 5 redirecionamentos, com tempo limite de 10 s, e lê só o começo da resposta.
- Guarda as respostas em cache em memória por 6 horas.
- Só responde com CORS para os sites da Wikimedia.
- Não guarda nada de quem pediu.

## Rodar localmente

```sh
python3 servicos/verificador/app.py
# http://localhost:8001/estado?url=https://example.com
```

Testes: `npm run test:servico` (ou `python3 -m unittest discover -s servicos/verificador -p 'test_*.py'`).

## No Toolforge

1. Crie a ferramenta (ex.: `ajustesplus-ptwiki`) em [toolsadmin](https://toolsadmin.wikimedia.org/) e entre nela: `become ajustesplus-ptwiki`.
2. Copie o `app.py` para `~/www/python/src/app.py`.
3. Inicie: `webservice python3.11 start`.
4. Teste: `https://ajustesplus-ptwiki.toolforge.org/estado?url=https://example.com`.
5. No AjustesPlus, em **Preferências → Verificador de ligações**, ponha `https://ajustesplus-ptwiki.toolforge.org`.

Só usa a biblioteca padrão do Python; não há `requirements.txt` para instalar.
