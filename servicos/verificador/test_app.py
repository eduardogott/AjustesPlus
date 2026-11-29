"""Testes do verificador (sem rede: os pedidos são simulados)."""

import json
import sys
import unittest
from unittest import mock

sys.path.insert(0, __file__.rsplit("/", 1)[0])
import app  # noqa: E402


def chamar(caminho, consulta="", origem="https://pt.wikipedia.org"):
    capturado = {}

    def start_response(codigo, cabecalhos):
        capturado["codigo"] = codigo
        capturado["cabecalhos"] = dict(cabecalhos)

    corpo = b"".join(app.app({"PATH_INFO": caminho, "QUERY_STRING": consulta, "REQUEST_METHOD": "GET", "HTTP_ORIGIN": origem}, start_response))
    return capturado["codigo"], capturado["cabecalhos"], corpo.decode("utf-8")


def publico(host):
    return {"privado.local": False, "nao-existe.invalid": None}.get(host, True)


class Testes(unittest.TestCase):
    def setUp(self):
        app._cache.clear()

    def test_recusa_esquema_e_porta(self):
        for url in ("ftp://x.com/a", "http://x.com:8080/a", "http://u:s@x.com/"):
            codigo, _, _ = chamar("/estado", "url=" + url)
            self.assertTrue(codigo.startswith("400"), url)

    def test_recusa_endereco_privado(self):
        with mock.patch.object(app, "endereco_publico", publico):
            codigo, _, corpo = chamar("/estado", "url=http://privado.local/x")
        self.assertTrue(codigo.startswith("400"))
        self.assertIn("não público", corpo)

    def test_viva_morta_incerta(self):
        respostas = {
            "https://viva.com/a": (200, None),
            "https://morta.com/a": (404, None),
            "https://erro.com/a": (500, None),
        }
        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app, "pedir", lambda u, m="HEAD": respostas[u]):
            self.assertEqual(json.loads(chamar("/estado", "url=https://viva.com/a")[2])["estado"], "viva")
            self.assertEqual(json.loads(chamar("/estado", "url=https://morta.com/a")[2])["estado"], "morta")
            self.assertEqual(json.loads(chamar("/estado", "url=https://erro.com/a")[2])["estado"], "incerta")

    def test_nome_que_nao_resolve_e_morta(self):
        with mock.patch.object(app, "endereco_publico", publico):
            r = json.loads(chamar("/estado", "url=https://nao-existe.invalid/x")[2])
        self.assertEqual(r["estado"], "morta")

    def test_redirecionamento_para_raiz_e_incerto(self):
        respostas = {"https://site.com/noticia": (301, "/"), "https://site.com/": (200, None)}
        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app, "pedir", lambda u, m="HEAD": respostas[u]):
            r = json.loads(chamar("/estado", "url=https://site.com/noticia")[2])
        self.assertEqual(r["estado"], "incerta")

    def test_expandir_segue_redirecionamentos(self):
        respostas = {"https://bit.ly/x": (301, "https://exemplo.com/a?utm_source=y"), "https://exemplo.com/a?utm_source=y": (200, None)}
        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app, "pedir", lambda u, m="HEAD": respostas[u]):
            r = json.loads(chamar("/expandir", "url=https://bit.ly/x")[2])
        self.assertEqual(r["final"], "https://exemplo.com/a?utm_source=y")

    def test_redirecionamento_para_privado_e_recusado(self):
        respostas = {"https://bit.ly/y": (302, "http://privado.local/admin")}
        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app, "pedir", lambda u, m="HEAD": respostas[u]):
            codigo, _, _ = chamar("/expandir", "url=https://bit.ly/y")
        self.assertTrue(codigo.startswith("400"))

    def test_cors_so_para_wikis(self):
        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app, "pedir", lambda u, m="HEAD": (200, None)):
            _, cab, _ = chamar("/estado", "url=https://viva.com/b")
            self.assertEqual(cab.get("Access-Control-Allow-Origin"), "https://pt.wikipedia.org")
            _, cab2, _ = chamar("/estado", "url=https://viva.com/c", origem="https://malicioso.example")
            self.assertNotIn("Access-Control-Allow-Origin", cab2)

    def test_repasse_dos_arquivos(self):
        with mock.patch.object(app, "repassar", lambda base, q: json.dumps({"base": base})):
            codigo, _, corpo = chamar("/wayback", "url=https://x.com&timestamp=20200101")
        self.assertTrue(codigo.startswith("200"))
        self.assertEqual(json.loads(corpo)["base"], "https://archive.org/wayback/available")

    def test_crossref(self):
        with mock.patch.object(app, "crossref", lambda doi: json.dumps({"message": {"title": ["T " + doi]}})):
            codigo, _, corpo = chamar("/crossref", "doi=10.1000/xyz")
        self.assertTrue(codigo.startswith("200"))
        self.assertEqual(json.loads(corpo)["message"]["title"][0], "T 10.1000/xyz")
        self.assertTrue(chamar("/crossref", "doi=abc")[0].startswith("400"))

    def test_capturar_com_limite(self):
        app._capturas.clear()
        chamadas = []

        class Resp:
            status = 200

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

        def abrir(req, timeout=None):
            chamadas.append(req.full_url)
            return Resp()

        with mock.patch.object(app, "endereco_publico", publico), mock.patch.object(app.urllib.request, "urlopen", abrir):
            r = json.loads(chamar("/capturar", "url=https://x.com/a")[2])
            self.assertTrue(r["ok"])
            self.assertEqual(chamadas[0], "https://web.archive.org/save/https://x.com/a")
            for _ in range(app.CAPTURAS_POR_MINUTO):
                chamar("/capturar", "url=https://x.com/b")
            r2 = json.loads(chamar("/capturar", "url=https://x.com/c")[2])
        self.assertFalse(r2["ok"])
        self.assertEqual(r2["status"], "limite")

    def test_capturar_recusa_privado(self):
        with mock.patch.object(app, "endereco_publico", publico):
            self.assertTrue(chamar("/capturar", "url=http://privado.local/x")[0].startswith("400"))

    def test_caminho_desconhecido(self):
        self.assertTrue(chamar("/qualquer")[0].startswith("404"))


if __name__ == "__main__":
    unittest.main()
