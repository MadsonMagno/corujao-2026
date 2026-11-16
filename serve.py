import http.server
import os
import socketserver
import threading
import webbrowser

PASTA = os.path.dirname(os.path.abspath(__file__))
PORTA = 8080


def abrir():
    webbrowser.open(f"http://localhost:{PORTA}")


os.chdir(PASTA)
threading.Timer(1.0, abrir).start()
with socketserver.TCPServer(("", PORTA), http.server.SimpleHTTPRequestHandler) as servidor:
    servidor.serve_forever()
