import http.server
import os
import socketserver
import threading
import webbrowser

PASTA = os.path.dirname(os.path.abspath(__file__))
PORTA_PREFERIDA = 8080


def abrir(porta):
    webbrowser.open(f"http://localhost:{porta}")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def criar_servidor(porta):
    socketserver.TCPServer.allow_reuse_address = True
    return http.server.ThreadingHTTPServer(("", porta), Handler)


os.chdir(PASTA)
servidor = None
porta = PORTA_PREFERIDA
for tentativa in range(PORTA_PREFERIDA, PORTA_PREFERIDA + 10):
    try:
        servidor = criar_servidor(tentativa)
        porta = tentativa
        break
    except OSError:
        servidor = None

if servidor is None:
    print("Nenhuma porta livre entre 8080 e 8089.")
    raise SystemExit(1)

threading.Timer(1.0, abrir, args=(porta,)).start()
print(f"Corujao 2026 em http://localhost:{porta}")
with servidor:
    servidor.serve_forever()
