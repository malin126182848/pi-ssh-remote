import { resolve } from "node:path";

/**
 * Return true only when the requested path resolves to a skill registered in Pi's prompt options.
 * @param {unknown} path
 * @param {string} localCwd
 * @param {readonly string[]} skillPaths
 */
export function isRegisteredLocalSkillPath(path, localCwd, skillPaths) {
  if (typeof path !== "string") return false;
  const localPath = resolve(localCwd, path.replace(/^@/, ""));
  return skillPaths.some((skillPath) => resolve(localCwd, skillPath) === localPath);
}

/**
 * Decide read routing before any local-to-remote workspace path rewriting occurs.
 * @param {unknown} path
 * @param {string} localCwd
 * @param {readonly string[]} skillPaths
 * @param {boolean} remoteRouting
 * @param {boolean} targetsLocalServerMemory
 */
export function shouldRouteReadRemote(path, localCwd, skillPaths, remoteRouting, targetsLocalServerMemory) {
  return remoteRouting && !targetsLocalServerMemory && !isRegisteredLocalSkillPath(path, localCwd, skillPaths);
}
