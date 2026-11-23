const fs = require("fs")
const os = require("os")
const path = require("path")

// Where the official installers put the binary when `devin` is not on the PATH
// of the already-running Pinokio process. Resolved here, at load time, so the
// command can be passed as a plain argv entry and still starts from an absolute
// path (`%LOCALAPPDATA%` / `$HOME` would not be expanded by every shell).
const fallbackDevin = process.platform === "win32"
  ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "devin", "cli", "bin", "devin.exe")
  : path.join(os.homedir(), ".local", "bin", "devin")

// Both official installers finish by launching Devin's interactive login
// wizard. End the step as soon as the setup has settled: the binary and PATH
// entry are already in place by then, and login happens on the first run
// (`/login`) instead of blocking an unattended install.
//
// There are two endings, so the handler needs both:
// - a fresh user gets the login wizard, which waits for a key press forever
// - an existing Devin user is already authenticated, so `devin setup` skips
//   the wizard, prints `Logged in.` / `You're all set.` and exits
// Matching only the wizard makes the second case wait for a screen that never
// appears, which is why install appeared to fail for existing users.
const finishSetup = [{
  event: "/(How would you like to log in|esc cancel)/",
  kill: true
}, {
  event: "/(Logged in\\.|You're all set)/",
  kill: true
}]

module.exports = {
  version: "7.0",

  // Plugin launchers keep their metadata in the root `pinokio.js`.
  // This is a standalone global plugin, installed under PINOKIO_HOME/plugin/Devin.
  title: "Devin CLI",
  icon: "icon.png",
  description: "Devin, the AI software engineer, in your terminal.",
  link: "https://devin.ai/cli",
  path: "plugin",
  launch_type: "terminal",

  // Install with the platform's default shell. On Windows the curl | bash
  // pipeline is handed to PowerShell's installer directly, because Pinokio's
  // `shell: "bash"` override starts a shell that never executes the command.
  // Both installers are Cognition's official ones and end with `devin setup`.
  install: [{
    when: "{{platform === 'win32'}}",
    method: "shell.run",
    params: {
      message: "powershell.exe -NoProfile -ExecutionPolicy Bypass -Command \"irm https://static.devin.ai/cli/setup.ps1 | iex\"",
      // Keyboard access is the fallback if neither setup ending is detected.
      input: true,
      on: finishSetup
    }
  }, {
    when: "{{platform !== 'win32'}}",
    method: "shell.run",
    params: {
      message: "curl -fsSL https://cli.devin.ai/install.sh | bash",
      input: true,
      on: finishSetup
    }
  }, {
    method: "fs.write",
    params: {
      path: "{{dirname}}/.installed",
      text: "ok"
    }
  }],

  // Pinokio checks this before the first run and offers to install when false.
  // Use the plugin folder directly: Pinokio does not pass `ctx` to this check.
  installed: async () => {
    return fs.existsSync(path.join(__dirname, ".installed"))
  },

  // Devin keeps credentials and session history in its own data folder, so
  // uninstall only removes the plugin and leaves the CLI data untouched.
  uninstall: [{
    method: "fs.rm",
    params: {
      path: "."
    }
  }],

  // Pull the launcher, then re-run the official installer for the latest build.
  update: [{
    method: "shell.run",
    params: {
      message: "git pull"
    }
  }, {
    when: "{{platform === 'win32'}}",
    method: "shell.run",
    params: {
      message: "powershell.exe -NoProfile -ExecutionPolicy Bypass -Command \"irm https://static.devin.ai/cli/setup.ps1 | iex\"",
      input: true,
      on: finishSetup
    }
  }, {
    when: "{{platform !== 'win32'}}",
    method: "shell.run",
    params: {
      message: "curl -fsSL https://cli.devin.ai/install.sh | bash",
      input: true,
      on: finishSetup
    }
  }],

  // Run inside the caller's folder so Devin works on the user's project.
  // The installer puts `devin` in ~/.local/bin on Unix, or on the Windows user
  // PATH, which the already-running Pinokio process may not see yet, so fall
  // back to the installer's own entry point when `devin` is not on PATH.
  // Keep the default shells here; `shell: "bash"` produces an empty terminal.
  //
  // A request from the agent bar arrives as `args.prompt`, one line pointing at
  // the message file. Devin reads a positional prompt only after `--` and starts
  // an interactive session with it; `devin --` without one opens an empty
  // session, so the flag is always safe. The structured `message` form escapes
  // the line for us, and leaves it out when there is no request.
  run: [{
    when: "{{which('devin')}}",
    id: "run",
    method: "shell.run",
    params: {
      message: {
        _: ["devin", "--", "{{args.prompt || undefined}}"]
      },
      path: "{{args.cwd}}",
      // Keep stdin attached for the interactive terminal interface.
      input: true
    }
  }, {
    when: "{{platform === 'win32' && !which('devin')}}",
    id: "run",
    method: "shell.run",
    params: {
      message: {
        _: [fallbackDevin, "--", "{{args.prompt || undefined}}"]
      },
      path: "{{args.cwd}}",
      input: true
    }
  }, {
    when: "{{platform !== 'win32' && !which('devin')}}",
    id: "run",
    method: "shell.run",
    params: {
      message: {
        _: [fallbackDevin, "--", "{{args.prompt || undefined}}"]
      },
      path: "{{args.cwd}}",
      input: true
    }
  }]
}
