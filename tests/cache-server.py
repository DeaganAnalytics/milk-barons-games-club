"""Test server emulating long-lived browser caching of JS deployments."""
import http.server, functools, sys
class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'public, max-age=31536000, immutable' if self.path.split('?')[0].endswith(('.mjs','.js')) else 'no-store')
        super().end_headers()
http.server.test(HandlerClass=functools.partial(Handler,directory=sys.argv[2]), port=int(sys.argv[1]), bind='127.0.0.1')
