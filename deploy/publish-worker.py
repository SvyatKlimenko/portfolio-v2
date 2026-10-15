#!/usr/bin/env python3
import json
import os
from pathlib import Path
import subprocess
from datetime import datetime, timezone

QUEUE = Path(os.environ.get('SVIAT_PUBLISH_DIR', '/var/lib/sviat-publisher'))
REPO = Path(__file__).resolve().parent.parent
def status(stage, message=''):
    value={'stage':stage,'message':message,'updatedAt':datetime.now(timezone.utc).isoformat()}
    temp=QUEUE/'status.tmp'
    temp.write_text(json.dumps(value))
    temp.chmod(0o660)
    temp.replace(QUEUE/'status.json')

def run():
    pending, running = QUEUE/'pending.json', QUEUE/'running.json'
    # A surviving running marker is retried after a crash/reboot.
    if pending.exists(): pending.replace(running)
    if not running.exists(): return
    try:
        status('dependencies')
        env={**os.environ,'SVIAT_STAGE_REPORT':'1','SVIAT_PUBLISH_DIR':str(QUEUE)}
        result=subprocess.run(['/bin/bash',str(REPO/'deploy/publish.sh')],cwd=REPO,env=env,check=False)
        if result.returncode:
            status('error','Build or validation failed. The previous website remains live. Check the server journal, then retry.')
        else: status('success')
    except Exception:
        status('error','Publisher could not complete the job. Check the server journal, then retry.')
        raise
    finally:
        running.unlink(missing_ok=True)

if __name__=='__main__':
    import sys
    if len(sys.argv)==2:
        if sys.argv[1] not in ('dependencies','build','check','publish'): raise ValueError('Unknown stage')
        status(sys.argv[1])
    else: run()
