# Serves the forked sim (sim-fork/) on http://127.0.0.1:8765 with caching off, so edits show on reload.
import http.server, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
os.chdir(ROOT)
FRAMES = os.path.join(os.getcwd(), 'compare', 'frames')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm': 'application/wasm', '.js': 'text/javascript', '.mjs': 'text/javascript'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_POST(self):
        # POST /capture/<name>.jpg: the flythrough's frames (sim-fork/src/flythrough.js), written under compare/frames/.
        m = re.fullmatch(r'/capture/([A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}\.jpg)', self.path.split('?', 1)[0])
        try: n = int(self.headers.get('Content-Length') or -1)
        except ValueError: n = -1
        if not m or n < 0 or n > 32 * 1024 * 1024:
            self.send_response(400 if m else 404); self.send_header('Content-Length', '0'); self.end_headers(); return
        body = self.rfile.read(n)
        os.makedirs(FRAMES, exist_ok=True)
        tmp = os.path.join(FRAMES, '.' + m.group(1) + '.part')
        with open(tmp, 'wb') as f: f.write(body)
        os.replace(tmp, os.path.join(FRAMES, m.group(1)))
        self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
    def log_message(self, fmt, *a):
        if a and str(a[1]) not in ('200', '304', '206'): super().log_message(fmt, *a)
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
