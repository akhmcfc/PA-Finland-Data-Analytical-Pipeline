"""Hands-off runs for Windows Task Scheduler. No window; everything is logged to logs/auto_*.log (counts only).
  update   Typeform -> database -> group totals -> public site. Pushes data files only, and only when they changed.
  mail     Typeform -> database, then the survey emails that are due.
Neither needs run_api.py to be running. A failed step stops the run, so the site keeps its last good data.
"""
import os, sys, time, json, shutil, tempfile, traceback
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIN_NEW = int(os.environ.get("PA_MIN_NEW", "2"))  # publishing one new reply on its own would show that person's answers
os.chdir(ROOT); sys.path[:0] = [ROOT, os.path.join(ROOT, "scripts")]

def read(folder):
    return {f: open(os.path.join(folder, f), encoding="utf-8").read() for f in os.listdir(folder)} if os.path.isdir(folder) else {}

def hold(old, new):
    """Reason to wait, or None. Survey answers go public only when at least MIN_NEW more people replied."""
    for n in (2, 3):
        f = "survey-%d.json" % n
        if f not in old: continue
        a, b = json.loads(old[f]), json.loads(new[f])
        more = (b.get("responses_count") or 0) - (a.get("responses_count") or 0)
        same_cohort = a.get("year", b.get("year")) == b.get("year")
        if same_cohort and more < MIN_NEW and (more or any(a.get(k) != b.get(k) for k in ("charts", "changes"))):
            return "survey %d: %d new, waiting for %d" % (n, more, MIN_NEW)

def update():
    import typeform_sync, publish
    typeform_sync.sync()
    from api import create_app
    client = create_app().test_client()
    def get(path):
        r = client.get(path)
        if r.status_code != 200: raise RuntimeError("%s answered %d" % (path, r.status_code))
        return r.get_json()
    site_data, tmp = publish.DATA, tempfile.mkdtemp(prefix="pa_export_")
    try:
        publish.get, publish.DATA = get, tmp
        publish.export_data()
        old, new = read(site_data), read(tmp)
        lost = set(old) - set(new)
        if lost: sys.exit("STOPPED: files would disappear from the site: %s" % sorted(lost))
        why = hold(old, new)
        if why: print("held back,", why); return
        changed = [f for f in new if new[f] != old.get(f)]
        for f in changed: shutil.copy(os.path.join(tmp, f), os.path.join(site_data, f))
    finally:
        publish.DATA = site_data; shutil.rmtree(tmp, ignore_errors=True)
    git = publish.git
    git("add", "--", "data", check=True)
    if git("diff", "--cached", "--quiet", "--", "data").returncode:
        git("commit", "-m", "Update data " + time.strftime("%Y-%m-%d %H:%M"), "--", "data", check=True)
    if git("rev-list", "--count", "@{u}..HEAD", check=True).stdout.strip() == "0":
        print("no changes to publish"); return
    git("push", check=True)   # also retries a push that failed last time
    print("published, files changed:", len(changed))

def mail():
    import typeform_sync, send_surveys as s, datetime as dt
    typeform_sync.sync()      # stops here if it fails, so nobody who already replied is reminded
    c = s.con(); s.init(c)
    outbox = None
    if s.due(c, dt.date.today()) and not s.paused(c) and s.SENDER is s.outlook_send:
        import win32com.client
        app = win32com.client.Dispatch("Outlook.Application")  # keep Outlook open until its Outbox is empty
        outbox = app.GetNamespace("MAPI").GetDefaultFolder(4)
    s.run(c, True, 60)
    if outbox is not None:
        for _ in range(60):
            if not outbox.Items.Count: break
            time.sleep(2)
        print("left in Outbox:", outbox.Items.Count)

if __name__ == "__main__":
    job = {"update": update, "mail": mail}.get(sys.argv[1] if len(sys.argv) > 1 else "")
    if not job: sys.exit(__doc__)
    os.environ.update(GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="never")  # never wait for a login nobody can see
    os.makedirs("logs", exist_ok=True)
    path = os.path.join("logs", "auto_%s.log" % sys.argv[1])
    if os.path.exists(path) and os.path.getsize(path) > 500_000: os.replace(path, path + ".old")
    log = sys.stdout = sys.stderr = open(path, "a", encoding="utf-8", buffering=1)
    print(time.strftime("\n[%Y-%m-%d %H:%M:%S]"), sys.argv[1])
    code = 0
    try: job()
    except SystemExit as e: print(e); code = 1
    except Exception: traceback.print_exc(file=sys.stdout); code = 1
    print("ok" if not code else "FAILED")
    sys.stdout.flush(); os._exit(code)
