import test from "node:test";
import assert from "node:assert/strict";
import { shouldRouteReadRemote } from "../src/local-skill-routing.js";

const cwd = "/home/malin/project";
const registeredSkills = ["/home/malin/.agents/skills/review/SKILL.md"];
const remote = true;
const notMemory = false;

test("connection mode keeps an actually registered local skill on the local read path", () => {
  assert.equal(shouldRouteReadRemote(registeredSkills[0], cwd, registeredSkills, remote, notMemory), false);
});

test("same pathname on both machines still reads a registered skill locally", () => {
  assert.equal(shouldRouteReadRemote("/home/malin/project/.agents/skills/task/SKILL.md", cwd, ["/home/malin/project/.agents/skills/task/SKILL.md"], remote, notMemory), false);
});

test("ordinary remote files continue to route remotely", () => {
  assert.equal(shouldRouteReadRemote("src/index.ts", cwd, registeredSkills, remote, notMemory), true);
});

test("nearby but unregistered paths continue to route remotely", () => {
  assert.equal(shouldRouteReadRemote("/home/malin/.agents/skills/review/README.md", cwd, registeredSkills, remote, notMemory), true);
});

test("the existing local server-memory exception remains local", () => {
  assert.equal(shouldRouteReadRemote("/tmp/server-memory.json", cwd, registeredSkills, remote, true), false);
});

test("without remote routing, reads remain local", () => {
  assert.equal(shouldRouteReadRemote("src/index.ts", cwd, registeredSkills, false, notMemory), false);
});
