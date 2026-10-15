#!/usr/bin/env python3
"""One polling cycle, called by systemd; no HTTP listener or CMS credentials."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
import urllib.request

REPO = Path(__file__).resolve().parent.parent

def fingerprint(origin):
    payload = []
    for endpoint in ('home', 'projects'):
        request = urllib.request.Request(
            origin.rstrip('/') + '/wp-json/sviat/v1/' + endpoint,
            headers={'Cache-Control': 'no-cache', 'User-Agent': 'Sviat-Publisher/1.0'})
        with urllib.request.urlopen(request, timeout=15) as response:
            raw = response.read(2_000_001)
        if len(raw) > 2_000_000:
            raise ValueError('CMS response exceeds limit')
        value = json.loads(raw)
        if not isinstance(value, dict if endpoint == 'home' else list):
            raise ValueError('Invalid CMS response shape')
        payload.append(value)
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(',', ':')).encode()).hexdigest()

def cycle(state, digest, now, publish):
    if digest == state.get('applied'):
        return {'applied': digest}
    if digest != state.get('pending'):
        return {**state, 'pending': digest, 'since': now, 'failures': 0, 'retry_at': 0}
    if now - state['since'] < 25 or now < state.get('retry_at', 0):
        return state
    if publish() == 0:
        print('Published updated WordPress content', flush=True)
        return {'applied': digest}
    failures = state.get('failures', 0) + 1
    delay = min(900, 60 * 2 ** min(failures - 1, 4))
    print(f'Publication failed; previous release retained. Retry in {delay}s.', flush=True)
    return {**state, 'failures': failures, 'retry_at': now + delay}

def main():
    state_file = Path(os.environ.get('STATE_DIRECTORY', '/var/lib/sviat-publisher')) / 'state.json'
    state = json.loads(state_file.read_text()) if state_file.exists() else {}
    digest = fingerprint(os.environ['WORDPRESS_URL'])
    def publish():
        # Fixed command: content never becomes a shell argument or executable code.
        return subprocess.run(['/bin/bash', str(REPO / 'deploy/publish.sh')], cwd=REPO, check=False).returncode
    updated = cycle(state, digest, time.time(), publish)
    state_file.parent.mkdir(parents=True, exist_ok=True)
    temporary = state_file.with_suffix('.tmp')
    temporary.write_text(json.dumps(updated))
    temporary.replace(state_file)

if __name__ == '__main__':
    main()
