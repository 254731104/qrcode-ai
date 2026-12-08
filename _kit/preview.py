#!/usr/bin/env python
"""Local preview server for site/.

Why this exists: every internal link is root-absolute (/features.html), the way
Cloudflare Pages expects. Opened straight from disk as file:///D:/.../index.html,
"/features.html" resolves to the root of the D: drive, and the browser reports
ERR_FILE_NOT_FOUND. The site is not broken; it simply needs an HTTP origin, the
same as production. Run this and preview at http://127.0.0.1:8765/ instead.
"""
import argparse
import functools
import http.server
import os
import socketserver
import sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "site")


class Handler(http.server.SimpleHTTPRequestHandler):
    # Never let the browser keep a stale stylesheet between edits.
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def send_head(self):
        path = self.path.split("?")[0].split("#")[0]
        # /foo -> /foo.html when that file exists (clean URLs in sitemap)
        if not path.endswith("/") and "." not in os.path.basename(path):
            if os.path.isfile(os.path.join(ROOT, path.lstrip("/")) + ".html"):
                self.path = path + ".html"
        return super().send_head()

    def send_error(self, code, message=None, explain=None):
        if code == 404:
            page = os.path.join(ROOT, "404.html")
            if os.path.isfile(page):
                with open(page, "rb") as f:
                    body = f.read()
                self.send_response(404)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        super().send_error(code, message, explain)

    def log_message(self, fmt, *args):
        sys.stdout.write("  %s\n" % (fmt % args))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    args = ap.parse_args()

    if not os.path.isdir(ROOT):
        print("site/ not found at %s" % ROOT)
        return 2

    # 单线程 TCPServer 会让浏览器的并发脚本请求排队，偶发造成某个 JS 迟到，
    # 表现为「全局对象 undefined」的假缺陷。必须用 ThreadingMixIn 消除噪声。
    class ThreadingHTTPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
        daemon_threads = True

    ThreadingHTTPServer.allow_reuse_address = True
    handler = functools.partial(Handler, directory=ROOT)
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as httpd:
        print("Serving %s" % ROOT)
        print("Open  http://127.0.0.1:%d/   (Ctrl+C to stop)" % args.port)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nstopped")
    return 0


if __name__ == "__main__":
    sys.exit(main())
