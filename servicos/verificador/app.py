"""
AjustesPlus — verificador de ligações (Toolforge)

Serviço opcional que faz o que o navegador não consegue por causa do CORS:

  GET /estado?url=…      → {"url", "estado": "viva"|"morta"|"incerta", "codigo", "final"}
  GET /expandir?url=…    → {"url", "final"}  (segue os redirecionamentos de um encurtador)
  GET /wayback?url=…&timestamp=AAAAMMDD   → repassa a resposta de archive.org/wayback/available
  GET /arquivopt?url=…&…                  → repassa a resposta do CDX do Arquivo.pt
  GET /crossref?doi=…    → repassa a resposta de api.crossref.org/works/<doi>
  GET /capturar?url=…    → pede uma captura ao Internet Archive (Save Page Now): {"ok", "status"}
  GET /                  → página curta de apresentação

A política de segurança (CSP) da Wikipédia não deixa os scripts falarem com o
arquivo.pt, o api.crossref.org nem o web.archive.org; *.toolforge.org é permitido,
e por isso essas consultas passam por aqui.

Só biblioteca padrão do Python (sem Flask). No Toolforge:

  webservice python3.11 start      (com este arquivo em ~/www/python/src/app.py)

Proteções: só http/https nas portas padrão; recusa endereços privados, de loopback
e reservados (inclusive depois de cada redirecionamento); tempo limite curto; no
máximo 5 redirecionamentos; lê só o começo da resposta; cache em memória; CORS só
para *.wikipedia.org e afins. Nenhum dado da pessoa é guardado.
"""

import ipaddress
import json
import socket
import time
import urllib.error
import urllib.parse
import urllib.request

VERSAO = "0.1.0"
UA = "AjustesPlus-verificador/" + VERSAO + " (https://github.com/eduardogott/AjustesPlus)"
TEMPO = 10
MAX_REDIRECIONAMENTOS = 5
CACHE_SEGUNDOS = 6 * 3600
ORIGENS = (".wikipedia.org", ".wikimedia.org", ".wikidata.org", ".wikibooks.org", ".wikisource.org", ".wikiversity.org", ".wiktionary.org", ".wikinews.org", ".wikiquote.org", ".wikivoyage.org", ".mediawiki.org")
ARQUIVOS = {
    "/wayback": "https://archive.org/wayback/available",
    "/arquivopt": "https://arquivo.pt/wayback/cdx",
}
CAPTURAS_POR_MINUTO = 6

_capturas = []

_cache = {}


class Recusada(Exception):
    pass


def endereco_publico(host):
    """Todos os IPs do nome são públicos (sem rede interna, loopback, link-local…)."""
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        return None  # nome não resolve: a ligação está morta
    for info in infos:
        ip = ipaddress.ip_address(info[4][0].split("%")[0])
        if not ip.is_global or ip.is_multicast:
            return False
    return True


def conferir_url(url):
    p = urllib.parse.urlsplit(url)
    if p.scheme not in ("http", "https") or not p.hostname:
        raise Recusada("só http e https")
    if p.port not in (None, 80, 443):
        raise Recusada("porta não permitida")
    if p.username or p.password:
        raise Recusada("URL com usuário/senha")
    return p


class SemRedirecionar(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


_abridor = urllib.request.build_opener(SemRedirecionar)


def pedir(url, metodo="HEAD"):
    """Um pedido sem seguir redirecionamentos: (código, Location ou None)."""
    req = urllib.request.Request(url, method=metodo, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with _abridor.open(req, timeout=TEMPO) as r:
            if metodo == "GET":
                r.read(2048)
            return r.status, None
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location")


def seguir(url):
    """Segue os redirecionamentos conferindo cada destino: (código final, URL final)."""
    atual = url
    for _ in range(MAX_REDIRECIONAMENTOS + 1):
        p = conferir_url(atual)
        publico = endereco_publico(p.hostname)
        if publico is None:
            return None, atual
        if not publico:
            raise Recusada("endereço não público")
        codigo, destino = pedir(atual, "HEAD")
        # Muitos sites não aceitam HEAD: tenta GET
        if codigo in (400, 403, 405, 406, 429, 500, 501, 503):
            codigo, destino = pedir(atual, "GET")
        if codigo in (301, 302, 303, 307, 308) and destino:
            atual = urllib.parse.urljoin(atual, destino)
            continue
        return codigo, atual
    return None, atual


def estado(url):
    try:
        codigo, final = seguir(url)
    except (urllib.error.URLError, socket.timeout, ConnectionError, OSError):
        return {"url": url, "estado": "incerta", "codigo": None, "final": url}
    if codigo is None:
        # Nome que não resolve
        return {"url": url, "estado": "morta", "codigo": None, "final": final}
    if 200 <= codigo < 300:
        # Página interna que redireciona para a raiz do site: provável página removida
        if urllib.parse.urlsplit(url).path not in ("", "/") and urllib.parse.urlsplit(final).path in ("", "/"):
            return {"url": url, "estado": "incerta", "codigo": codigo, "final": final}
        return {"url": url, "estado": "viva", "codigo": codigo, "final": final}
    if codigo in (404, 410):
        return {"url": url, "estado": "morta", "codigo": codigo, "final": final}
    return {"url": url, "estado": "incerta", "codigo": codigo, "final": final}


def expandir(url):
    try:
        _, final = seguir(url)
    except (urllib.error.URLError, socket.timeout, ConnectionError, OSError):
        final = None
    return {"url": url, "final": final}


def repassar(base, consulta):
    alvo = base + "?" + consulta
    req = urllib.request.Request(alvo, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=TEMPO) as r:
        return r.read(200000).decode("utf-8", "replace")


def crossref(doi):
    alvo = "https://api.crossref.org/works/" + urllib.parse.quote(doi, safe="/")
    req = urllib.request.Request(alvo, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=TEMPO) as r:
            return r.read(500000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return json.dumps({"status": "not-found"})
        raise


def capturar(url):
    """Pede ao Save Page Now; limita os pedidos por minuto (o Internet Archive também limita)."""
    agora = time.time()
    while _capturas and agora - _capturas[0] > 60:
        _capturas.pop(0)
    if len(_capturas) >= CAPTURAS_POR_MINUTO:
        return {"url": url, "ok": False, "status": "limite"}
    _capturas.append(agora)
    req = urllib.request.Request("https://web.archive.org/save/" + url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return {"url": url, "ok": 200 <= r.status < 400, "status": r.status}
    except urllib.error.HTTPError as e:
        return {"url": url, "ok": False, "status": e.code}
    except (urllib.error.URLError, socket.timeout, OSError):
        return {"url": url, "ok": False, "status": None}


def com_cache(chave, funcao):
    agora = time.time()
    if chave in _cache and agora - _cache[chave][0] < CACHE_SEGUNDOS:
        return _cache[chave][1]
    valor = funcao()
    if len(_cache) > 5000:
        _cache.clear()
    _cache[chave] = (agora, valor)
    return valor


def cabecalhos_cors(environ):
    origem = environ.get("HTTP_ORIGIN", "")
    host = urllib.parse.urlsplit(origem).hostname or ""
    if origem.startswith("https://") and host.endswith(ORIGENS):
        return [("Access-Control-Allow-Origin", origem), ("Vary", "Origin")]
    return []


def app(environ, start_response):
    caminho = environ.get("PATH_INFO", "/").rstrip("/") or "/"
    consulta = environ.get("QUERY_STRING", "")
    params = urllib.parse.parse_qs(consulta)
    url = (params.get("url") or [""])[0].strip()
    cors = cabecalhos_cors(environ)

    def responder(codigo, corpo, tipo="application/json; charset=utf-8"):
        dados = corpo if isinstance(corpo, bytes) else (corpo if isinstance(corpo, str) else json.dumps(corpo, ensure_ascii=False)).encode("utf-8")
        start_response(codigo, [("Content-Type", tipo), ("Cache-Control", "public, max-age=3600")] + cors)
        return [dados]

    if environ.get("REQUEST_METHOD", "GET") not in ("GET", "HEAD"):
        return responder("405 Method Not Allowed", {"erro": "só GET"})
    if caminho == "/":
        return responder("200 OK", "AjustesPlus — verificador de ligações " + VERSAO + ". Ver https://github.com/eduardogott/AjustesPlus", "text/plain; charset=utf-8")
    if caminho in ARQUIVOS:
        if not url:
            return responder("400 Bad Request", {"erro": "falta url"})
        try:
            texto = com_cache(caminho + "?" + consulta, lambda: repassar(ARQUIVOS[caminho], consulta))
        except Exception:
            return responder("502 Bad Gateway", {"erro": "arquivo indisponível"})
        return responder("200 OK", texto)
    if caminho == "/crossref":
        doi = (params.get("doi") or [""])[0].strip()
        if not doi.startswith("10.") or len(doi) > 300:
            return responder("400 Bad Request", {"erro": "DOI inválido"})
        try:
            texto = com_cache("c:" + doi, lambda: crossref(doi))
        except Exception:
            return responder("502 Bad Gateway", {"erro": "Crossref indisponível"})
        return responder("200 OK", texto)
    if caminho not in ("/estado", "/expandir", "/capturar"):
        return responder("404 Not Found", {"erro": "caminho desconhecido"})
    if not url or len(url) > 2000:
        return responder("400 Bad Request", {"erro": "url ausente ou longa demais"})
    try:
        conferir_url(url)
        if caminho == "/estado":
            r = com_cache("e:" + url, lambda: estado(url))
        elif caminho == "/capturar":
            p = conferir_url(url)
            if not endereco_publico(p.hostname):
                raise Recusada("endereço não público")
            r = capturar(url)
        else:
            r = com_cache("x:" + url, lambda: expandir(url))
    except Recusada as e:
        return responder("400 Bad Request", {"erro": str(e)})
    return responder("200 OK", r)


if __name__ == "__main__":
    from wsgiref.simple_server import make_server

    print("Servindo em http://localhost:8001")
    make_server("", 8001, app).serve_forever()
