"""Read-only comparison of a PR preview with a clean production build of its commit."""
import argparse
import hashlib
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.request import build_opener, HTTPRedirectHandler

ROUTES = ["/", "/demo", "/login", "/pricing", "/owner", "/onboarding", "/dashboard/presence", "/dashboard/reach", "/dashboard/settings"]


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("Unexpected redirect from the preview")


def check_preview(origin, dist):
    if not re.fullmatch(r"https://pr-[0-9]+-[a-z0-9]+--growbhaya-b9nwrd[.]amplify[.]app", origin):
        raise ValueError("Use the exact Growbhaya Amplify PR origin with no path")
    assets = sorted(p for p in (dist / "assets").iterdir() if p.is_file())
    if not assets:
        raise ValueError("No assets. Build the checked-out commit first.")
    checks = [(path, dist / "index.html") for path in ROUTES]
    checks.extend(("/assets/" + p.name, p) for p in assets)
    checks.append(("/growth/merchant.webp", dist / "growth/merchant.webp"))

    def compare(item):
        path, file = item
        expected = file.read_bytes()
        for attempt in range(3):
            try:
                with build_opener(DirectOnly).open(origin + path, timeout=20) as response:
                    if response.status != 200 or response.read(len(expected) + 1) != expected:
                        raise ValueError(f"Build mismatch at {path}")
                return
            except (URLError, TimeoutError) as exc:
                if attempt == 2 or (isinstance(exc, HTTPError) and exc.code < 500):
                    raise
                sleep(attempt + 1)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(compare, checks))
    digest = hashlib.sha256((dist / "index.html").read_bytes()).hexdigest()
    print(f"PASS {len(ROUTES)} HTML routes, {len(assets)} assets and merchant image. Index SHA-256 {digest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("--dist", type=Path, default=Path(__file__).resolve().parents[1] / "dist")
    args = parser.parse_args()
    check_preview(args.origin, args.dist)
