#!/usr/bin/env python3
"""Serve the bundled local website and open it in the default browser."""
from errno import EADDRINUSE
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser


DIST = Path(__file__).resolve().parents[1] / "dist"
HOST = "127.0.0.1"
PORT = 17491


class WebsiteHandler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code != 404 or not (DIST / "404.html").is_file():
            return super().send_error(code, message, explain)
        content = (DIST / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)


def main():
    if not (DIST / "index.html").is_file():
        sys.exit("The production website is missing. Run npm run build first.")
    try:
        handler = partial(WebsiteHandler, directory=str(DIST))
        try:
            server = ThreadingHTTPServer((HOST, PORT), handler)
        except OSError as error:
            if error.errno != EADDRINUSE:
                raise
            server = ThreadingHTTPServer((HOST, 0), handler)
    except OSError as error:
        sys.exit(f"Unable to start the local website: {error}")
    with server:
        url = f"http://{HOST}:{server.server_address[1]}/"
        print(f"Kohima Tourism is open at {url}\nKeep this window open while browsing.", flush=True)
        if "--no-open" not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nKohima Tourism is closed.")


if __name__ == "__main__":
    main()
