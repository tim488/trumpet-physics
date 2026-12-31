"""Local server that makes the browser ask for changes on every reload."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


print("http://localhost:8080")
ThreadingHTTPServer(("127.0.0.1", 8080), Handler).serve_forever()
