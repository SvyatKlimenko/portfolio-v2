#!/usr/bin/env python3
import json
import os
from pathlib import Path
import signal
import stat
import subprocess
from datetime import datetime, timezone

QUEUE = Path(os.environ.get('SVIAT_PUBLISH_DIR', '/var/lib/sviat-publisher'))
REPO = Path(__file__).resolve().parent.parent
BUILD_TIMEOUT = 25 * 60  # shorter than the unit's TimeoutStartSec so we record the failure ourselves

def status(stage, message=''):
    value={'stage':stage,'message':message,'updatedAt':datetime.now(timezone.utc).isoformat()}
    temp=QUEUE/'status.tmp'
    # The queue directory is group-writable by WordPress: never follow a planted symlink.
    temp.unlink(missing_ok=True)
    fd=os.open(temp,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o660)
    with os.fdopen(fd,'w') as handle:
        os.fchmod(handle.fileno(),0o660)
        handle.write(json.dumps(value))
    temp.replace(QUEUE/'status.json')

def regular(path):
    try: return stat.S_ISREG(os.lstat(path).st_mode)
    except FileNotFoundError: return False

def discard(path):
    # Anything that is not a plain file (symlink, directory, fifo) is not a valid queue entry.
    try: path.unlink()
    except IsADirectoryError:
        try: path.rmdir()
        except OSError: pass
    except FileNotFoundError: pass

def _terminated(signum, frame):
    raise SystemExit(128 + signum)

def run():
    pending, running = QUEUE/'pending.json', QUEUE/'running.json'
    for entry in (pending, running):
        if os.path.lexists(entry) and not regular(entry):
            discard(entry)
            status('error','Invalid queue entry was removed. Retry the publication.')
            return
    # A surviving running marker is retried after a crash/reboot.
    if pending.exists(): pending.replace(running)
    if not running.exists(): return
    signal.signal(signal.SIGTERM,_terminated)
    try:
        status('dependencies')
        env={**os.environ,'SVIAT_STAGE_REPORT':'1','SVIAT_PUBLISH_DIR':str(QUEUE)}
        result=subprocess.run(['/bin/bash',str(REPO/'deploy/publish.sh')],cwd=REPO,env=env,check=False,timeout=BUILD_TIMEOUT)
        if result.returncode==75:
            status('error','Another publication is running. Wait for it to finish, then retry.')
        elif result.returncode:
            status('error','Build or validation failed. The previous website remains live. Check the server journal, then retry.')
        else: status('success')
    except subprocess.TimeoutExpired:
        status('error','The build timed out. The previous website remains live. Check the server journal, then retry.')
    except BaseException:
        # Includes SIGTERM from systemd (stop/timeout/shutdown): record it instead of leaving a stale "building" state.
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
