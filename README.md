# Devin CLI Pinokio Plugin

A Pinokio plugin that installs and launches [Devin CLI](https://devin.ai/cli) in any app or workspace folder.

Devin CLI is Cognition's local coding agent: it runs in your terminal, works with the repository, shell, and credentials already on your machine, supports every frontier model (Anthropic, OpenAI, Google, Cognition, and open-weight models), and can hand a session off to Devin Cloud with `/handoff`.

## What it does

- **Install** downloads and installs the latest `devin` binary with the official installer.
- **Run / Open in** starts the interactive Devin terminal UI inside the folder you launched it from.
- **Update** pulls the launcher and re-runs the official installer to get the latest build.
- **Uninstall** removes the plugin folder. The CLI itself and its data (credentials, session history) are left in place.

## Installation

| Platform | Install command |
| - | - |
| macOS / Linux / WSL | `curl -fsSL https://cli.devin.ai/install.sh | bash` |
| Windows | `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "irm https://static.devin.ai/cli/setup.ps1 | iex"` |

Both are Cognition's official installers. On Windows, `irm`/`iex` only exist in PowerShell (the docs explicitly warn they fail in CMD/Git Bash), so the plugin launches the PowerShell installer through `powershell.exe`.

Both installers finish with `devin setup`. The plugin ends the step as soon as setup settles, because the binary and PATH entry are already installed at that point. This keeps installation unattended and covers both endings:

- **New user:** setup shows the interactive login wizard (`How would you like to log in?`).
- **Existing Devin user (already authenticated):** setup skips the wizard, prints `Logged in.` / `You're all set.` and exits.

Authenticate on first use with `/login` inside Devin (or `devin auth login` in any terminal) if you skipped the wizard.

Install locations used by the plugin's launcher fallback:

- macOS / Linux: `~/.local/bin/devin` (the symlink created by `install.sh`)
- Windows: `%LOCALAPPDATA%\devin\cli\bin\devin.exe`

## Usage

1. Open the plugin from Pinokio's plugin list, or use **Open in** on an app/workspace.
2. Click **Install** the first time.
3. Click **Run**. Devin starts in that folder.
4. On first use, run `/login` inside Devin to authenticate with your Devin account.

When you send a request to the plugin from Pinokio (the message box on the plugin page), the request is passed to Devin as its first message, so the session opens with the work already described instead of empty.

Useful commands inside a session:

```
/model            # pick any model, effort level, or Fusion pairing
/plan             # agree on an approach before editing
/accept-edits     # auto-approve edits in the workspace
/handoff          # continue the session in Devin Cloud
/resume           # pick up a previous session
```

## Programmatic access

Devin CLI is a terminal application, so it has no HTTP server or REST endpoint. The programmatic surface is its single-turn mode, which prints the answer to stdout and exits:

```bash
devin -p "summarize the failing tests in this repo"
```

Use `--` before the prompt when it could be mistaken for a subcommand:

```bash
devin -p -- "check out this code and suggest a feasible feature"
```

### JavaScript

```javascript
const { spawnSync } = require("node:child_process");

const run = spawnSync("devin", ["-p", "list the endpoints this service exposes"], {
  cwd: process.cwd(),
  encoding: "utf8",
});

if (run.error) throw run.error;
if (run.status !== 0) throw new Error(run.stderr);
process.stdout.write(run.stdout);
```

### Python

```python
import subprocess

result = subprocess.run(
    ["devin", "-p", "list the endpoints this service exposes"],
    capture_output=True,
    text=True,
    check=True,
)

print(result.stdout)
```

### Curl

There is no HTTP API to call. `curl` is only used to install the CLI:

```bash
curl -fsSL https://cli.devin.ai/install.sh | bash
```

For non-interactive automation, call the installed binary as shown above (`devin -p "..."`), or use Devin Cloud's own API instead.

## Notes

- The plugin runs Devin against `{{args.cwd}}`, the folder you launched it from, never the plugin folder itself.
- The plugin stops the install step at whichever setup ending appears (login wizard, or the `Logged in.` message when already authenticated). Authenticate inside Devin on first use (`/login`, or `devin auth login` in any terminal).
- If `devin` is not yet visible on PATH in the running Pinokio process, the plugin falls back to the official install location listed above.
