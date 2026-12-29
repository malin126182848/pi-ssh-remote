import test from "node:test";
import assert from "node:assert/strict";
import { LOCAL_BG_PREFIX, routeBgCommand, wrapBgCommandForRemote } from "../src/bg-routing.js";

const remote = { remoteRouting: true, sshCommand: "ssh dev146", remoteCwd: "/home/malin" };

test("wraps a plain command for the remote cwd", () => {
  assert.equal(
    wrapBgCommandForRemote("npm test", "ssh dev146", "/home/malin"),
    "ssh -T dev146 'cd -- /home/malin && npm test'",
  );
});

test("inserts -T after ssh even when options follow", () => {
  assert.equal(
    wrapBgCommandForRemote("hostname", "ssh -i ~/.ssh/id_ed25519 -p 22 user@host", "/srv/app"),
    "ssh -T -i ~/.ssh/id_ed25519 -p 22 user@host 'cd -- /srv/app && hostname'",
  );
});

test("quotes a remote cwd containing a single quote", () => {
  assert.equal(
    wrapBgCommandForRemote("pwd", "ssh dev146", "/home/o'brien"),
    `ssh -T dev146 'cd -- '"'"'/home/o'"'"'"'"'"'"'"'"'brien'"'"' && pwd'`, 
  );
});

test("routes bg_run commands while routing is active", () => {
  assert.equal(
    routeBgCommand({ command: "npm test", isAgent: false }, remote),
    "ssh -T dev146 'cd -- /home/malin && npm test'",
  );
});

test("agent tasks stay local", () => {
  assert.equal(routeBgCommand({ command: "pi -p hello", isAgent: true }, remote), undefined);
});

test("@local prefix keeps the command local and is stripped", () => {
  assert.equal(
    routeBgCommand({ command: `${LOCAL_BG_PREFIX}npm test`, isAgent: false }, remote),
    "npm test",
  );
});

test("no routing leaves the command untouched", () => {
  assert.equal(
    routeBgCommand({ command: "npm test", isAgent: false }, { ...remote, remoteRouting: false }),
    undefined,
  );
});

test("empty or missing commands are left untouched", () => {
  assert.equal(routeBgCommand({ command: "  ", isAgent: false }, remote), undefined);
  assert.equal(routeBgCommand({}, remote), undefined);
  assert.equal(routeBgCommand(null, remote), undefined);
});
