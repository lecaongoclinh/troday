"""VPS-side release controller. Only main push runs from troday.yml can supply code."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".cache/cd"
SERVICES = ("ai", "be", "web")
PROTECTED = (
    "BE/schema.sql", "BE/src/main/resources/api-support.sql", "deploy/migrations.sha256",
    "compose.production.yaml", ".dockerignore", "deploy/Caddyfile", "deploy/mysql.Dockerfile",
    "deploy/ai.Dockerfile", "deploy/be.Dockerfile", "deploy/web.Dockerfile",
    "deploy/dc.sh", "deploy/backup.sh", "deploy/update.py",
)
LIMIT = 64 * 1024 * 1024


def github(path, *, binary=False):
    credentials = Path(os.environ.get("CREDENTIALS_DIRECTORY", "/etc/troday"))
    token = (credentials / "github_token").read_text().strip()
    repo = os.environ.get("TRODAY_REPO", "lecaongoclinh/troday")
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", repo) or not token:
        raise ValueError("Missing token or invalid repository")
    request = Request(f"https://api.github.com/repos/{repo}/{path}", headers={
        "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "troday-vps",
    })
    # The download endpoint redirects to a signed URL on a storage host.
    request.add_unredirected_header("Authorization", f"Bearer {token}")
    with urlopen(request, timeout=45) as response:
        data = response.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError("GitHub response too large")
    return data if binary else json.loads(data)


def head():
    sha = github("branches/main")["commit"]["sha"]
    if not re.fullmatch("[0-9a-f]{40}", sha):
        raise ValueError("Invalid commit")
    return sha


def artifact_for(sha):
    runs = github("actions/workflows/troday.yml/runs?branch=main&event=push"
                  f"&head_sha={sha}&per_page=1")["workflow_runs"]
    if not runs:
        return None
    run = runs[0]
    if (run["head_sha"] != sha or run["head_branch"] != "main" or run["event"] != "push"
            or run["status"] != "completed" or run["conclusion"] != "success"
            or run["head_repository"]["id"] != run["repository"]["id"]):
        return None
    name = f"troday-{sha}-{run['run_attempt']}"
    artifacts = github(f"actions/runs/{run['id']}/artifacts?per_page=100")["artifacts"]
    return next((a for a in artifacts if a["name"] == name and not a["expired"]), None)


def unpack(artifact, destination):
    data = github(f"actions/artifacts/{artifact['id']}/zip", binary=True)
    if artifact.get("digest") != "sha256:" + hashlib.sha256(data).hexdigest():
        raise ValueError("Artifact checksum mismatch")
    with ZipFile(io.BytesIO(data)) as outer:
        if outer.namelist() != ["troday-deploy.zip"] or outer.infolist()[0].file_size > LIMIT:
            raise ValueError("Unexpected artifact layout")
        bundle = outer.read("troday-deploy.zip")
    with ZipFile(io.BytesIO(bundle)) as archive:
        files = archive.infolist()
        if sum(f.file_size for f in files) > 4 * LIMIT:
            raise ValueError("Unpacked release too large")
        for item in files:
            parts = item.filename.split("/")
            if (parts[0] != "troday" or len(parts) < 2 or "\\" in item.filename
                    or any(p in ("", ".", "..", ".env", ".cache") or ":" in p for p in parts)):
                raise ValueError("Unsafe release path")
            target = destination.joinpath(*parts[1:])
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as output:
                output.write(archive.read(item))


def check_base(source):
    for name in PROTECTED:
        if (source / name).read_bytes().replace(b"\r\n", b"\n") != (
                ROOT / name).read_bytes().replace(b"\r\n", b"\n"):
            raise RuntimeError(f"Review server or database changes first ({name})")


def stage(artifact, sha):
    releases = STATE / "releases"
    releases.mkdir(exist_ok=True)
    release = releases / sha
    if not release.exists():
        with tempfile.TemporaryDirectory(dir=STATE) as tmp:
            source = Path(tmp) / "source"
            unpack(artifact, source)
            check_base(source)
            overlay = {"services": {
                service: {"image": f"troday-{service}:{sha}",
                          "build": {"context": f"./.cache/cd/releases/{sha}"}}
                for service in SERVICES
            }}
            (source / "images.json").write_text(json.dumps(overlay))
            source.rename(release)
    check_base(release)


def read(name, default=""):
    path = STATE / name
    return path.read_text().strip() if path.is_file() else default


def write(name, value):
    tmp = STATE / (name + ".tmp")
    tmp.write_text(value + "\n")
    tmp.replace(STATE / name)


def dc(*args, version=""):
    subprocess.run(["bash", "deploy/dc.sh", *args], cwd=ROOT, check=True,
                   env={**os.environ, "TRODAY_CANDIDATE": version})


def smoke():
    domain = next(line.split("=", 1)[1].strip() for line in
                  (ROOT / "deploy/.env").read_text().splitlines() if line.startswith("APP_DOMAIN="))
    if not re.fullmatch(r"[a-z0-9.-]+", domain):
        raise ValueError("Invalid APP_DOMAIN")

    def get(path):
        return subprocess.check_output(["curl", "-fsS", "--max-time", "10", "--noproxy", "*",
                                        "--resolve", f"{domain}:443:127.0.0.1", f"https://{domain}{path}"])

    for attempt in range(10):
        try:
            if b"<html" in get("/") and isinstance(
                    json.loads(get("/api/v1/posts?pageSize=1"))["data"]["items"], list):
                return
        except (subprocess.CalledProcessError, KeyError, TypeError, ValueError):
            pass
        if attempt < 9:
            time.sleep(3)
    raise RuntimeError("HTTPS web or API smoke test failed")


def start(version):
    dc("up", "-d", "--no-build", "--pull", "never", "--no-deps",
       "--wait", "--wait-timeout", "900", *SERVICES, version=version)
    smoke()


def recover():
    # Also covers a process interruption or a reboot during the changeover.
    pending = json.loads(read("pending"))
    print("Restoring", pending["old"], flush=True)
    write("blocked", pending["new"])
    start(pending["old"])
    write("current", pending["old"])
    write("previous", pending["previous"])
    (STATE / "pending").unlink()


def switch(old, new):
    print(f"Switching {old} -> {new}", flush=True)
    write("pending", json.dumps({"old": old, "new": new, "previous": read("previous")}))
    try:
        start(new)
        write("previous", old)
        write("current", new)
        (STATE / "pending").unlink()
    except Exception:
        recover()
        raise
    print("Healthy release", new, flush=True)


def backup():
    subprocess.run(["bash", "deploy/backup.sh"], cwd=ROOT, check=True)


def update(rollback=False, retry=False):
    if read("pending"):
        recover()
        return
    current = read("current", "bootstrap")
    if rollback:
        previous = read("previous")
        if not previous or previous == current:
            raise RuntimeError("No previous release")
        if previous != "bootstrap":
            check_base(STATE / "releases" / previous)
        backup()
        switch(current, previous)
        write("blocked", current)
        return

    sha = head()
    if sha == current or (sha == read("blocked") and not retry):
        return
    artifact = artifact_for(sha)
    if not artifact:
        return
    print("Preparing", sha, flush=True)
    try:
        stage(artifact, sha)
        dc("config", "--quiet", version=sha)
        for service in SERVICES:
            dc("build", service, version=sha)
        if head() != sha:
            print("main has moved. Skipping this release.")
            return
        backup()
        if head() != sha:
            print("main has moved during backup. Skipping this release.")
            return
        switch(current, sha)
        write("blocked", "")
    except Exception:
        write("blocked", sha)
        raise


def main():
    import fcntl  # Linux VPS only
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--update", action="store_true", help="apply an eligible release (default)")
    options.add_argument("--check", action="store_true", help="inspect GitHub and HTTPS without deploying")
    options.add_argument("--rollback", action="store_true", help="restore the previous application images")
    options.add_argument("--retry", action="store_true", help="retry the current main commit once")
    args = parser.parse_args()
    os.umask(0o077)
    os.environ.pop("TRODAY_CANDIDATE", None)
    if args.check:
        sha = head()
        print("Current:", read("current", "bootstrap"), "Main:", sha, "Blocked:", read("blocked") or "-")
        artifact = artifact_for(sha)
        if artifact:
            with tempfile.TemporaryDirectory() as tmp:
                unpack(artifact, Path(tmp))
                check_base(Path(tmp))
            print("Verified bundle", artifact["name"])
        else:
            print("No eligible bundle for main yet")
        smoke()
        print("HTTPS web and API healthy")
        return
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        update(args.rollback, args.retry)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)
