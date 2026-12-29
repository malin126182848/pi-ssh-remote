/**
 * Route `bg_run` (pi-background-tasks) commands into the active SSH workspace.
 *
 * The background-tasks plugin spawns commands directly with the local shell,
 * bypassing Pi's `bash` tool that this extension rewrites. Instead of
 * intercepting the spawn, the `tool_call` event rewrites the `bg_run` input
 * before execution: the local background process becomes an `ssh` client
 * whose remote shell runs the original command in the remote cwd. The
 * background plugin's status, logs, kill and completion-notification
 * lifecycle then works unchanged on that local ssh process.
 */

export const LOCAL_BG_PREFIX = "@local ";

/** Single-quote a value for a POSIX shell (mirrors src/shell.ts `quote`). */
function quote(value) {
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

/**
 * Wrap a shell command for execution on the remote host.
 *
 * `sshCommand` is the endpoint's original ssh invocation (e.g. `ssh dev146`
 * or `ssh -i ~/.ssh/id_ed25519 -p 22 user@host`). The remote script runs in
 * the remote cwd, and is passed to ssh as a single quoted argument so the
 * remote login shell parses it. `-T` is inserted after the leading `ssh`
 * word so the background process never allocates a remote tty.
 */
export function wrapBgCommandForRemote(command, sshCommand, remoteCwd) {
  // Quote the cwd only when it can be misparsed by the remote shell; the
  // whole remote script is single-quoted for the local shell below.
  const cwdArg = /^[A-Za-z0-9_@%+=:,./-]+$/.test(remoteCwd) ? remoteCwd : quote(remoteCwd);
  const remoteScript = `cd -- ${cwdArg} && ${command}`;
  const withNoTty = /^ssh(?=\s)/.test(sshCommand)
    ? sshCommand.replace(/^ssh(?=\s)/, "ssh -T")
    : `${sshCommand} -T`;
  return `${withNoTty} ${quote(remoteScript)}`;
}

/**
 * Decide what a `bg_run` call should execute.
 *
 * Returns the command to run, or `undefined` to leave the input untouched:
 * - no remote routing, an agent task (`isAgent`), or an empty command stay local;
 * - a command prefixed with `@local ` is explicitly local (prefix stripped).
 */
export function routeBgCommand(input, { remoteRouting, sshCommand, remoteCwd }) {
  if (!remoteRouting || !input || typeof input.command !== "string") return undefined;
  const command = input.command.trim();
  if (!command || input.isAgent === true) return undefined;
  if (command.startsWith(LOCAL_BG_PREFIX)) {
    const localCommand = command.slice(LOCAL_BG_PREFIX.length).trim();
    return localCommand || undefined;
  }
  if (!sshCommand || !remoteCwd) return undefined;
  return wrapBgCommandForRemote(command, sshCommand, remoteCwd);
}
