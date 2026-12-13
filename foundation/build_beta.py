#!/usr/bin/env python3
"""Build an isolated beta from the preserved source. No legacy database calls."""
import argparse, json, re, shutil
from pathlib import Path
from urllib.parse import urlsplit

LEGACY_HOST = "ftzlgvnrymvvynlgmooi.supabase.co"
CONFIG = re.compile(r"const SB=\{url:'https://[a-z0-9]+\.supabase\.co',key:'[^']+'\};")
ASSETS = ("icon-192.png", "icon-512.png", "apple-touch-icon.png", "manifest.webmanifest", "sw.js")

def configure(source, url, key, origin):
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", url) or LEGACY_HOST in url:
        raise ValueError("Supply a DIFFERENT Supabase project URL")
    if not re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]+", key):
        raise ValueError("Only sb_publishable_ keys are accepted")
    u = urlsplit(origin)
    if u.scheme not in ("http", "https") or not u.netloc or u.username or u.password or u.path or u.query or u.fragment:
        raise ValueError("Beta origin must be a dedicated origin, without a path")
    if u.scheme != "https" and u.hostname not in ("localhost", "127.0.0.1"):
        raise ValueError("Use HTTPS except local development")
    if (u.hostname or "").endswith(".github.io"):
        raise ValueError("Use a dedicated beta origin, not shared GitHub Pages storage")
    new_config = "const SB=" + json.dumps({"url":url,"key":key}) + ";"
    new_config += "if(location.origin!==" + json.dumps(origin) + "){throw new Error('Beta origin mismatch');}"
    output, n = CONFIG.subn(lambda _: new_config, source)
    if n != 1 or LEGACY_HOST in output:
        raise ValueError("Unexpected source configuration; audit before building")
    return output

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--url", required=True)
    p.add_argument("--publishable-key", required=True)
    p.add_argument("--origin", required=True)
    p.add_argument("--output", default="dist-independent")
    a=p.parse_args()
    root=Path(__file__).resolve().parent.parent
    out=Path(a.output).resolve()
    html=configure((root/"index.html").read_text(encoding="utf-8"),a.url,a.publishable_key,a.origin)
    if out.exists(): raise SystemExit("Output exists: choose a new directory")
    out.mkdir(parents=True)
    (out/"index.html").write_text(html,encoding="utf-8")
    for f in ASSETS:
        shutil.copy2(root/f,out/f)
    manifest=json.loads((out/"manifest.webmanifest").read_text(encoding="utf-8"))
    manifest.update(name="Monster Realms Beta",short_name="MR Beta")
    (out/"manifest.webmanifest").write_text(json.dumps(manifest,ensure_ascii=False),encoding="utf-8")
    # No legacy service worker/cache is shipped. Disable worker registration in beta until reviewed.
    (out/"sw.js").write_text("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));",encoding="utf-8")
    print("Independent beta files generated. Not deployed.")

if __name__=="__main__": main()
