#!/usr/bin/env python3
import os
import shutil
import subprocess
import sys
import tempfile
import time

try:
    from SCons.Script import Import  # type: ignore
except ImportError:
    env = None
else:
    Import("env")  # type: ignore

if env:
    HERE = os.path.join(env.subst("$PROJECT_DIR"), "tools", "config-app-builder")  # type: ignore
else:
    HERE = os.path.dirname(os.path.abspath(__file__))

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(HERE, "scripts"))
from html_to_header import write_header  # noqa: E402

FIRMWARE_DIR = os.path.dirname(os.path.dirname(HERE))  # <repo>/firmware
ROOT = os.path.dirname(FIRMWARE_DIR)  # <repo>
APP_DIR = os.path.join(ROOT, "configApp")
HEADER = os.path.join(FIRMWARE_DIR, "include", "webserver", "index.h")
MAX_PAGE_BYTES = 32768  # gzip-compressed page, as stored in flash

COLOR = not os.environ.get("NO_COLOR") and os.environ.get("TERM") != "dumb"


def paint(text, code):
    return f"\033[{code}m{text}\033[0m" if COLOR else text


def bold(t): return paint(t, "1")
def dim(t): return paint(t, "2")
def green(t): return paint(t, "32")
def red(t): return paint(t, "31")
def cyan(t): return paint(t, "36")


class BuildError(Exception):
    def __init__(self, step, message, hint=None, log=None):
        super().__init__(message)
        self.step, self.hint, self.log = step, hint, log


def ok(step, text):
    print(f"  {green('✓')} {step:<8} {text}")


def fail(err):
    if err.log:
        print()
        for line in err.log.strip().splitlines()[-40:]:
            print(f"    {dim(line)}")
        print()
    print(f"  {red('✗')} {err.step:<8} {red(str(err))}")
    if err.hint:
        print(f"    {'':<8} {dim(err.hint)}")
    print()


def rel(path):
    return os.path.relpath(path, ROOT)


def kb(n):
    return f"{n / 1000:.1f} kB"


def check_docker():
    if shutil.which("docker") is None:
        raise BuildError("docker", "docker CLI not found", "install Docker: https://docs.docker.com/get-docker/")
    info = subprocess.run(["docker", "version", "--format", "{{.Server.Version}}"], capture_output=True, text=True)
    if info.returncode != 0:
        raise BuildError("docker", "daemon is not running", "start Docker and try again")
    ok("docker", f"{info.stdout.strip()} {dim('daemon running')}")


def node_version():
    with open(os.path.join(APP_DIR, ".node-version")) as f:
        return f.read().strip()


def build_html(out_dir):
    started = time.monotonic()
    result = subprocess.run(
        [
            "docker", "build",
            "--file", os.path.join(HERE, "Dockerfile"),
            "--build-arg", f"NODE_VERSION={node_version()}",
            "--output", f"type=local,dest={out_dir}",
            "--progress", "plain",
            APP_DIR,
        ],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise BuildError("build", "docker build failed", log=result.stderr)

    ok("build", f"{rel(APP_DIR)} → index.html  {dim(f'{time.monotonic() - started:.1f}s')}")
    return os.path.join(out_dir, "index.html")


def build_header(html):
    os.makedirs(os.path.dirname(HEADER), exist_ok=True)
    try:
        size = write_header(html, HEADER)
    except (OSError, ValueError) as e:
        raise BuildError("header", str(e))

    if size > MAX_PAGE_BYTES:
        raise BuildError("size", f"compressed page is {kb(size)}, limit is {kb(MAX_PAGE_BYTES)}",
                         "reduce the configApp bundle size")
    ok("header", f"{cyan(rel(HEADER))}  {kb(size)} / {kb(MAX_PAGE_BYTES)} gzip")


def run():
    started = time.monotonic()
    print(f"\n{bold('config-app-builder')} {dim(f'{rel(APP_DIR)} → {rel(HEADER)}')}\n")
    try:
        check_docker()
        with tempfile.TemporaryDirectory() as out_dir:
            build_header(build_html(out_dir))
    except BuildError as err:
        fail(err)
        return False
    print(f"\n  {dim(f'done in {time.monotonic() - started:.1f}s')}\n")
    return True


if env:
    if not env.IsIntegrationDump() and not run():  # type: ignore
        env.Exit(1)  # type: ignore
elif __name__ == "__main__":
    sys.exit(0 if run() else 1)
