#!/usr/bin/env python3
"""Runs Public Ground on this computer and relays Oklahoma parcel owner lookups.

OKMaps (Oklahoma Office of Geographic Information) publishes statewide parcels for
public viewing but doesn't let other websites read them from a browser. This server
serves the app and forwards one-point lookups to OKMaps, nothing else.
"""
import http.server, json, subprocess, sys, urllib.parse, urllib.request

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
WMS = "https://ogidev.okmaps.org/geoserver/wms"
LAYER = "ogi_wms:current_statewide_parcels"


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        if url.path.endswith("/api/parcel"):
            return self.parcel(urllib.parse.parse_qs(url.query))
        return super().do_GET()

    def parcel(self, q):
        try:
            lat, lon = float(q["lat"][0]), float(q["lon"][0])
            if not (33.6 <= lat <= 37.1 and -103.1 <= lon <= -94.4):
                raise ValueError("outside Oklahoma")
        except (KeyError, ValueError, IndexError) as e:
            return self.reply(400, {"error": str(e)})
        d = 0.0005
        params = {
            "SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetFeatureInfo", "LAYERS": LAYER, "QUERY_LAYERS": LAYER,
            "STYLES": "", "SRS": "EPSG:4326", "BBOX": f"{lon-d},{lat-d},{lon+d},{lat+d}", "WIDTH": 11, "HEIGHT": 11,
            "X": 5, "Y": 5, "INFO_FORMAT": "application/json", "FEATURE_COUNT": 1,
        }
        full = WMS + "?" + urllib.parse.urlencode(params)
        try:
            req = urllib.request.Request(full, headers={"User-Agent": "PublicGround/1.0 (personal map)"})
            with urllib.request.urlopen(req, timeout=12) as r:
                body = r.read()
            json.loads(body)
        except Exception:
            # Some Python installs on macOS lack SSL certificates; the system curl always has them.
            try:
                body = subprocess.run(["curl", "-sf", "--max-time", "12", full], capture_output=True, check=True).stdout
                json.loads(body)
            except Exception as e:
                return self.reply(502, {"error": f"OKMaps lookup failed: {e}"})
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def reply(self, code, obj):
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(obj).encode())

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print(f"Public Ground is running at http://localhost:{PORT}  (close this window to stop it)")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
