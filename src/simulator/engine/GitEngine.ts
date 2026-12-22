import type { Commit, CommandResult, RepositoryState } from "../../core/types";

export interface GitCommandAdapter {
  execute(repository: RepositoryState, command: string): CommandResult;
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeId(): string {
  return Math.random().toString(16).slice(2, 9);
}

function headId(repo: RepositoryState): string | undefined {
  return repo.headDetached ?? repo.branches[repo.currentBranch];
}

function findCommit(repo: RepositoryState, id?: string): Commit | undefined {
  if (!id) return undefined;
  return repo.commits.find((commit) => commit.id === id || commit.id.startsWith(id));
}

function headCommit(repo: RepositoryState): Commit | undefined {
  return findCommit(repo, headId(repo));
}

export function getFileChanges(repo: RepositoryState) {
  const snapshot = headCommit(repo)?.snapshot ?? {};
  const paths = new Set([...Object.keys(snapshot), ...Object.keys(repo.files)]);
  const added: string[] = [];
  const modified: string[] = [];
  const deleted: string[] = [];
  const untracked: string[] = [];
  for (const path of paths) {
    const inHead = Object.prototype.hasOwnProperty.call(snapshot, path);
    const inWorktree = Object.prototype.hasOwnProperty.call(repo.files, path);
    if (inWorktree && !inHead) {
      untracked.push(path);
    } else if (!inWorktree && inHead) {
      deleted.push(path);
    } else if (inHead && inWorktree && snapshot[path] !== repo.files[path]) {
      modified.push(path);
    }
  }
  return { added, modified, deleted, untracked };
}

function hasOwn(record: Record<string, unknown>, path: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, path);
}

function samePathValue(left: Record<string, string | null>, right: Record<string, string>, path: string): boolean {
  const leftExists = hasOwn(left, path) && left[path] !== null;
  const rightExists = hasOwn(right, path);
  return leftExists === rightExists && (!leftExists || left[path] === right[path]);
}

function syncStaging(repo: RepositoryState): void {
  const head = headCommit(repo)?.snapshot ?? {};
  const paths = new Set([...Object.keys(head), ...Object.keys(repo.index)]);
  repo.staging = [...paths].filter((path) => !samePathValue(repo.index, head, path));
}

function commitSnapshot(repo: RepositoryState): Record<string, string> {
  const snapshot = { ...(headCommit(repo)?.snapshot ?? {}) };
  for (const [path, content] of Object.entries(repo.index)) {
    if (content === null) delete snapshot[path];
    else snapshot[path] = content;
  }
  return snapshot;
}

function stagePath(repo: RepositoryState, path: string): void {
  repo.index[path] = Object.prototype.hasOwnProperty.call(repo.files, path) ? repo.files[path] : null;
  syncStaging(repo);
}

function dirty(repo: RepositoryState): boolean {
  const changes = getFileChanges(repo);
  const worktreeDiffersFromIndex = [...new Set([...Object.keys(repo.index), ...Object.keys(repo.files)])].some((path) => {
    const inIndex = hasOwn(repo.index, path) && repo.index[path] !== null;
    const inWorktree = hasOwn(repo.files, path);
    return inIndex !== inWorktree || (inIndex && repo.index[path] !== repo.files[path]);
  });
  return Boolean(changes.modified.length || changes.deleted.length || changes.untracked.length || repo.staging.length || repo.conflicts.length || worktreeDiffersFromIndex);
}

function describeStatus(repo: RepositoryState): string[] {
  const head = headCommit(repo)?.snapshot ?? {};
  const lines = [`On branch ${repo.headDetached ? "(detached HEAD)" : repo.currentBranch}`];
  if (repo.pendingMerge) lines.push(`You are merging ${repo.pendingMerge}. Resolve conflicts and commit when ready.`);
  if (repo.conflicts.length) {
    lines.push("\nUnmerged paths:");
    repo.conflicts.forEach((path) => lines.push(`  both modified:   ${path}`));
  }
  const staged = repo.staging.filter((path) => !repo.conflicts.includes(path));
  if (staged.length) {
    lines.push("\nChanges to be committed:");
    staged.forEach((path) => {
      const inHead = hasOwn(head, path);
      const inIndex = hasOwn(repo.index, path) && repo.index[path] !== null;
      const change = !inIndex ? "deleted" : !inHead ? "new file" : "modified";
      lines.push(`  ${change}:   ${path}`);
    });
  }
  const paths = new Set([...Object.keys(repo.index), ...Object.keys(repo.files)]);
  const unstaged = [...paths].filter((path) => {
    const inIndex = hasOwn(repo.index, path) && repo.index[path] !== null;
    const inWorktree = hasOwn(repo.files, path);
    return inIndex && inWorktree && repo.index[path] !== repo.files[path];
  });
  const unstagedDeleted = [...paths].filter((path) => hasOwn(repo.index, path) && repo.index[path] !== null && !hasOwn(repo.files, path));
  const untracked = [...paths].filter((path) => !hasOwn(head, path) && !repo.staging.includes(path) && hasOwn(repo.files, path) && !hasOwn(repo.index, path));
  const unstagedPaths = [...new Set([...unstaged, ...unstagedDeleted])];
  if (unstagedPaths.length) {
    lines.push("\nChanges not staged for commit:");
    unstagedPaths.forEach((path) => lines.push(`  ${hasOwn(repo.files, path) ? "modified" : "deleted"}:   ${path}`));
  }
  if (untracked.length) {
    lines.push("\nUntracked files:");
    untracked.forEach((path) => lines.push(`  ${path}`));
  }
  if (!staged.length && !unstagedPaths.length && !untracked.length && !repo.conflicts.length) lines.push("\nnothing to commit, working tree clean");
  return lines;
}

function addReflog(repo: RepositoryState, description: string): void {
  const id = headId(repo) ?? "0000000";
  repo.reflog.unshift(`${id} HEAD@{0}: ${description}`);
  repo.reflog = repo.reflog.slice(0, 30);
}

function addCommit(repo: RepositoryState, message: string, parents: string[]): Commit {
  return addCommitWithSnapshot(repo, message, parents, repo.files);
}

function addCommitWithSnapshot(repo: RepositoryState, message: string, parents: string[], snapshot: Record<string, string>): Commit {
  const commit: Commit = {
    id: makeId(), message, parentIds: parents, snapshot: { ...snapshot },
    author: repo.username || "Academy learner", timestamp: new Date().toISOString(),
  };
  repo.commits.push(commit);
  if (repo.headDetached) repo.headDetached = commit.id;
  else repo.branches[repo.currentBranch] = commit.id;
  addReflog(repo, `commit: ${message}`);
  return commit;
}

function isAncestor(repo: RepositoryState, ancestor: string, descendant: string): boolean {
  const queue = [descendant];
  const visited = new Set<string>();
  while (queue.length) {
    const id = queue.pop()!;
    if (id === ancestor) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    const commit = findCommit(repo, id);
    if (commit) queue.push(...commit.parentIds);
  }
  return false;
}

function commonAncestor(repo: RepositoryState, left: string, right: string): Commit | undefined {
  const leftAncestors = new Set<string>();
  const queue = [left];
  while (queue.length) {
    const id = queue.pop()!;
    if (leftAncestors.has(id)) continue;
    leftAncestors.add(id);
    const commit = findCommit(repo, id);
    if (commit) queue.push(...commit.parentIds);
  }
  const rightQueue = [right];
  const seen = new Set<string>();
  while (rightQueue.length) {
    const id = rightQueue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    if (leftAncestors.has(id)) return findCommit(repo, id);
    const commit = findCommit(repo, id);
    if (commit) rightQueue.push(...commit.parentIds);
  }
  return undefined;
}

function mergeSnapshots(repo: RepositoryState, oursId: string, theirsId: string, theirsName: string): { conflicts: string[]; files: Record<string, string> } {
  const ours = findCommit(repo, oursId)?.snapshot ?? {};
  const theirs = findCommit(repo, theirsId)?.snapshot ?? {};
  const base = commonAncestor(repo, oursId, theirsId)?.snapshot ?? {};
  const result = { ...ours };
  const paths = new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)]);
  const conflicts: string[] = [];
  for (const path of paths) {
    const baseText = base[path];
    const ourText = ours[path];
    const theirText = theirs[path];
    const oursChanged = ourText !== baseText;
    const theirsChanged = theirText !== baseText;
    if (oursChanged && theirsChanged && ourText !== theirText) {
      result[path] = `<<<<<<< HEAD\n${ourText ?? ""}=======\n${theirText ?? ""}>>>>>>> ${theirsName}\n`;
      conflicts.push(path);
    } else if (!oursChanged && theirsChanged) {
      if (typeof theirText === "undefined") delete result[path];
      else result[path] = theirText;
    }
  }
  return { conflicts, files: result };
}

export function mergeBranch(repository: RepositoryState, sourceBranch: string): CommandResult {
  const repo = copy(repository);
  if (dirty(repo)) return { repository: repo, ok: false, output: ["error: Your local changes would be overwritten by merge."], hint: "Commit or stash your work before merging." };
  const sourceId = repo.branches[sourceBranch] ?? repo.remoteBranches[sourceBranch];
  const oursId = headId(repo);
  if (!sourceId || !oursId) return { repository: repo, ok: false, output: [`merge: ${sourceBranch} - not a valid branch name.`], hint: "Check the branch name with git branch -a." };
  if (sourceId === oursId || isAncestor(repo, sourceId, oursId)) return { repository: repo, ok: true, output: ["Already up to date."] };
  if (isAncestor(repo, oursId, sourceId)) {
    repo.files = { ...(findCommit(repo, sourceId)?.snapshot ?? {}) };
    repo.index = { ...repo.files };
    if (repo.headDetached) repo.headDetached = sourceId;
    else repo.branches[repo.currentBranch] = sourceId;
    addReflog(repo, `merge ${sourceBranch}: fast-forward`);
    return { repository: repo, ok: true, output: [`Updating ${oursId.slice(0, 7)}..${sourceId.slice(0, 7)}`, `Fast-forward (${Object.keys(repo.files).length} files)`] };
  }
  const result = mergeSnapshots(repo, oursId, sourceId, sourceBranch);
  repo.files = result.files;
  if (result.conflicts.length) {
    repo.conflicts = result.conflicts;
    repo.pendingMerge = sourceBranch;
    repo.index = { ...result.files };
    return { repository: repo, ok: false, output: [`Auto-merging ${result.conflicts.join(", ")}`, "CONFLICT (content): Merge conflict in " + result.conflicts.join(", "), "Automatic merge failed; fix conflicts and then commit the result."], hint: "Open each conflicted file, remove the conflict markers, keep the content you want, then stage and commit." };
  }
  const commit = addCommitWithSnapshot(repo, `Merge branch '${sourceBranch}' into ${repo.currentBranch}`, [oursId, sourceId], result.files);
  repo.index = { ...result.files };
  repo.staging = [];
  return { repository: repo, ok: true, output: [`Merge made by the academy simulator.`, ` [${repo.currentBranch} ${commit.id.slice(0, 7)}] ${commit.message}`] };
}

function resolveHeadReference(repo: RepositoryState, ref: string): string | undefined {
  if (ref === "HEAD") return headId(repo);
  const relative = ref.match(/^HEAD~(\d*)$/);
  if (relative) {
    let id = headId(repo);
    const steps = Math.max(1, Number(relative[1] || 1));
    for (let index = 0; index < steps; index += 1) {
      id = findCommit(repo, id)?.parentIds[0];
      if (!id) return undefined;
    }
    return id;
  }
  return findCommit(repo, ref)?.id ?? repo.branches[ref] ?? repo.remoteBranches[ref] ?? repo.tags[ref];
}

function diffLines(before: string | undefined, after: string | undefined): string[] {
  const oldLines = (before ?? "").split("\n");
  const newLines = (after ?? "").split("\n");
  const lines: string[] = [];
  const max = Math.max(oldLines.length, newLines.length);
  for (let index = 0; index < max; index += 1) {
    if (oldLines[index] === newLines[index]) continue;
    if (typeof oldLines[index] !== "undefined") lines.push(`-${oldLines[index]}`);
    if (typeof newLines[index] !== "undefined") lines.push(`+${newLines[index]}`);
  }
  return lines;
}

function commandError(repo: RepositoryState, line: string, hint: string): CommandResult {
  return { repository: repo, ok: false, output: [line], hint };
}

function commandMessage(raw: string): string {
  return raw.match(/-m\s+(["'])(.*?)\1/)?.[2] ?? raw.match(/-m\s+(.+)$/)?.[1] ?? "Update project";
}

function execute(repository: RepositoryState, rawCommand: string): CommandResult {
  const repo = copy(repository);
  const raw = rawCommand.trim();
  if (!raw) return { repository: repo, ok: true, output: [] };
  if (raw === "clear" || raw === "cls") return { repository: repo, ok: true, output: [], clear: true };
  if (raw === "pwd") return { repository: repo, ok: true, output: ["/workspace/" + repo.name] };
  if (raw === "ls" || raw === "ls -la") return { repository: repo, ok: true, output: [Object.keys(repo.files).sort().join("   ") || "(empty directory)"] };
  if (raw.startsWith("cd ")) return { repository: repo, ok: true, output: ["The academy keeps you in the simulated /workspace/" + repo.name + " directory."] };
  if (raw.startsWith("touch ")) {
    const path = raw.slice(6).trim();
    if (!path) return commandError(repo, "touch: missing file operand", "Try touch filename.txt.");
    if (!(path in repo.files)) repo.files[path] = "";
    return { repository: repo, ok: true, output: [`Created ${path} in the simulated working directory.`] };
  }
  if (raw.startsWith("cat ")) {
    const path = raw.slice(4).trim();
    return path in repo.files ? { repository: repo, ok: true, output: repo.files[path].split("\n") } : commandError(repo, `cat: ${path}: No such file`, "List workspace files with ls, or create one with touch.");
  }
  if (raw.startsWith("rm ")) {
    const path = raw.slice(3).trim();
    if (!(path in repo.files)) return commandError(repo, `rm: ${path}: No such file`, "Check the exact file path with ls.");
    delete repo.files[path];
    return { repository: repo, ok: true, output: [`Removed ${path} from the simulated working directory.`] };
  }
  if (raw === "help" || raw === "git help") return { repository: repo, ok: true, output: ["Try: git status, git add ., git commit -m \"message\", git log, git branch, git switch, git merge, git diff, git push, git pull", "File tools: ls, pwd, cat <file>, touch <file>, rm <file>", "All commands operate only on this learning sandbox."] };
  if (!raw.startsWith("git ")) return commandError(repo, `command not found: ${raw.split(/\s+/)[0]}`, "This terminal simulates Git plus a few file-navigation commands. Try help.");

  const command = raw.slice(4).trim();
  if (command === "init") {
    if (repo.initialized) return { repository: repo, ok: true, output: [`Reinitialized existing Git repository in /workspace/${repo.name}/.git/`] };
    repo.initialized = true;
    return { repository: repo, ok: true, output: [`Initialized empty Git repository in /workspace/${repo.name}/.git/`] };
  }
  if (!repo.initialized) return commandError(repo, "fatal: not a git repository (or any of the parent directories): .git", "Run git init to create a repository in this simulated workspace.");
  if (command === "status" || command.startsWith("status ")) return { repository: repo, ok: true, output: describeStatus(repo) };
  if (command.startsWith("config ")) {
    const config = command.match(/config\s+(?:--global\s+)?user\.(name|email)\s+(.+)/);
    if (!config) return commandError(repo, "error: usage: git config [--global] user.name|user.email <value>", "Set a commit identity with git config --global user.name \"Your Name\".");
    const value = config[2].replace(/^['"]|['"]$/g, "");
    if (config[1] === "name") repo.username = value;
    else repo.email = value;
    return { repository: repo, ok: true, output: [`Configured ${config[1]} for this simulated workspace.`] };
  }
  if (command.startsWith("restore ")) {
    const stagedOnly = command.startsWith("restore --staged ");
    const path = command.replace(/^restore\s+(--staged\s+)?/, "").trim();
    const snapshot = headCommit(repo)?.snapshot ?? {};
    if (!path || path.startsWith("--")) return commandError(repo, "error: pathspec is required", "Use git restore <file> or git restore --staged <file>.");
    if (stagedOnly) {
      if (hasOwn(snapshot, path)) repo.index[path] = snapshot[path];
      else delete repo.index[path];
      syncStaging(repo);
      return { repository: repo, ok: true, output: [`Unstaged changes for ${path}. Working-tree content was kept.`] };
    }
    if (hasOwn(snapshot, path)) repo.files[path] = snapshot[path];
    else delete repo.files[path];
    return { repository: repo, ok: true, output: [`Restored ${path} from HEAD.`], hint: "This discards unstaged edits to that path." };
  }
  if (command.startsWith("rm ")) {
    const path = command.slice(3).trim();
    if (!(path in repo.files)) return commandError(repo, `fatal: pathspec '${path}' did not match any files`, "Check the exact file path with ls.");
    delete repo.files[path];
    stagePath(repo, path);
    return { repository: repo, ok: true, output: [`Removed and staged ${path}.`] };
  }
  if (command === "add ." || command === "add -A" || command === "add --all") {
    const changes = getFileChanges(repo);
    const changedPaths = [...changes.untracked, ...changes.modified, ...changes.deleted];
    const unresolved = repo.conflicts.filter((path) => (repo.files[path] ?? "").includes("<<<<<<<") || (repo.files[path] ?? "").includes(">>>>>>>"));
    const resolved = repo.conflicts.filter((path) => !unresolved.includes(path));
    changedPaths.filter((path) => !unresolved.includes(path)).forEach((path) => stagePath(repo, path));
    repo.conflicts = unresolved;
    return { repository: repo, ok: true, output: changedPaths.length ? [`Staged ${changedPaths.length} changed path${changedPaths.length === 1 ? "" : "s"}.`, ...resolved.map((path) => `Resolved: ${path}`)] : ["No changed files to stage."] };
  }
  if (command.startsWith("add ")) {
    const path = command.slice(4).trim().replace(/^['"]|['"]$/g, "");
    const changes = getFileChanges(repo);
    if (![...changes.untracked, ...changes.modified, ...changes.deleted].includes(path) && !repo.conflicts.includes(path) && !repo.staging.includes(path)) return commandError(repo, `The path '${path}' has no changes to stage.`, "Edit or create a file first, then run git add <file>.");
    if ((repo.files[path] ?? "").includes("<<<<<<<") || (repo.files[path] ?? "").includes(">>>>>>>")) return commandError(repo, `Unresolved conflict markers remain in ${path}.`, "Edit the file in the Visual Repository to remove conflict markers, then stage it again.");
    stagePath(repo, path);
    repo.conflicts = repo.conflicts.filter((item) => item !== path);
    return { repository: repo, ok: true, output: [`Staged ${path}.`] };
  }
  if (command.startsWith("commit --amend")) {
    const current = headCommit(repo);
    if (!current) return commandError(repo, "fatal: nothing to amend", "Create a commit before amending it.");
    const amended: Commit = { ...current, id: makeId(), message: commandMessage(command), snapshot: { ...repo.files }, timestamp: new Date().toISOString() };
    repo.commits.push(amended);
    if (repo.headDetached) repo.headDetached = amended.id;
    else repo.branches[repo.currentBranch] = amended.id;
    repo.index = { ...amended.snapshot };
    repo.staging = [];
    addReflog(repo, `commit (amend): ${amended.message}`);
    return { repository: repo, ok: true, output: [`[${repo.currentBranch} ${amended.id.slice(0, 7)}] ${amended.message}`, "The previous tip remains recoverable from the simulated reflog."] };
  }
  if (command.startsWith("commit")) {
    if (!repo.staging.length && !repo.pendingMerge) return commandError(repo, "nothing to commit, working tree clean", "Make a change, stage it with git add, then commit with a descriptive message.");
    if (repo.conflicts.length) return commandError(repo, "error: Committing is not possible because you have unmerged files.", "Resolve and stage every conflicted file first.");
    const parents = [headId(repo)].filter(Boolean) as string[];
    if (repo.pendingMerge && repo.branches[repo.pendingMerge]) parents.push(repo.branches[repo.pendingMerge]);
    const snapshot = repo.pendingMerge ? { ...repo.files } : commitSnapshot(repo);
    const commit = addCommitWithSnapshot(repo, commandMessage(command), parents, snapshot);
    repo.index = { ...commit.snapshot };
    repo.staging = [];
    repo.pendingMerge = null;
    return { repository: repo, ok: true, output: [`[${repo.currentBranch} ${commit.id.slice(0, 7)}] ${commit.message}`, `${Object.keys(commit.snapshot).length} files tracked in this simulated commit.`] };
  }
  if (command === "log" || command.startsWith("log ")) {
    const commits = [...repo.commits].reverse().slice(0, 12);
    return { repository: repo, ok: true, output: commits.flatMap((commit) => [`* ${commit.id.slice(0, 7)}${commit.parentIds.length > 1 ? " (merge)" : ""} ${commit.message}`, `  Author: ${commit.author} <${repo.email}>`]) };
  }
  if (command === "diff" || command === "diff --staged" || command === "diff --cached") {
    const headFiles = headCommit(repo)?.snapshot ?? {};
    const stagedMode = command !== "diff";
    const paths = stagedMode ? repo.staging : [...new Set([...Object.keys(repo.index), ...Object.keys(repo.files)])].filter((path) => {
      const inIndex = hasOwn(repo.index, path) && repo.index[path] !== null;
      const inWorktree = hasOwn(repo.files, path);
      return inIndex !== inWorktree || (inIndex && inWorktree && repo.index[path] !== repo.files[path]);
    });
    const result: string[] = [];
    paths.forEach((path) => {
      result.push(`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`);
      const before = stagedMode ? headFiles[path] : repo.index[path] ?? undefined;
      const after = stagedMode ? repo.index[path] ?? undefined : repo.files[path];
      result.push(...diffLines(before, after));
    });
    return { repository: repo, ok: true, output: result.length ? result : ["No differences found."] };
  }
  if (command === "branch" || command.startsWith("branch ")) {
    const args = command.slice(6).trim();
    if (!args) return { repository: repo, ok: true, output: Object.keys(repo.branches).sort().map((branch) => `${branch === repo.currentBranch && !repo.headDetached ? "*" : " "} ${branch}`) };
    if (args.startsWith("-d ") || args.startsWith("-D ")) {
      const branch = args.slice(3).trim();
      if (branch === repo.currentBranch) return commandError(repo, `error: Cannot delete branch '${branch}' checked out at '/workspace/${repo.name}'`, "Switch to another branch before deleting this one.");
      if (!repo.branches[branch]) return commandError(repo, `error: branch '${branch}' not found.`, "List local branches with git branch.");
      delete repo.branches[branch];
      return { repository: repo, ok: true, output: [`Deleted branch ${branch}.`] };
    }
    if (repo.branches[args]) return commandError(repo, `fatal: a branch named '${args}' already exists`, "Choose a different branch name, or switch to the existing branch.");
    repo.branches[args] = headId(repo) ?? "";
    return { repository: repo, ok: true, output: [`Created branch ${args} at ${(headId(repo) ?? "").slice(0, 7)}.`] };
  }
  if (command.startsWith("switch ") || command.startsWith("checkout ")) {
    const args = command.replace(/^(switch|checkout)\s+/, "");
    const create = args.startsWith("-c ") || args.startsWith("-b ");
    const branch = create ? args.slice(3).trim() : args.trim();
    if (dirty(repo)) return commandError(repo, "error: Your local changes would be overwritten by checkout.", "Commit or stash changes before switching branches.");
    if (create) {
      if (repo.branches[branch]) return commandError(repo, `fatal: a branch named '${branch}' already exists`, "Use git switch to move to that branch.");
      repo.branches[branch] = headId(repo) ?? "";
      addReflog(repo, `checkout: moving from ${repo.currentBranch} to ${branch}`);
    } else if (!repo.branches[branch]) {
      return commandError(repo, `fatal: invalid reference: ${branch}`, "Create it with git switch -c <branch-name> or check the name with git branch.");
    }
    repo.currentBranch = branch;
    repo.headDetached = null;
    repo.files = { ...(headCommit(repo)?.snapshot ?? {}) };
    repo.index = { ...repo.files };
    repo.staging = [];
    return { repository: repo, ok: true, output: [create ? `Switched to a new branch '${branch}'` : `Switched to branch '${branch}'`] };
  }
  if (command.startsWith("merge --abort")) {
    if (!repo.pendingMerge) return commandError(repo, "There is no merge to abort.", "Start a merge before using --abort.");
    repo.files = { ...(headCommit(repo)?.snapshot ?? {}) };
    repo.index = { ...repo.files };
    repo.conflicts = [];
    repo.staging = [];
    repo.pendingMerge = null;
    return { repository: repo, ok: true, output: ["Merge aborted. Working tree restored to the current branch."] };
  }
  if (command.startsWith("merge ")) return mergeBranch(repo, command.slice(6).trim().split(/\s+/)[0]);
  if (command === "stash" || command.startsWith("stash push")) {
    if (!dirty(repo)) return { repository: repo, ok: true, output: ["No local changes to save."] };
    const currentFiles = headCommit(repo)?.snapshot ?? {};
    repo.stash.unshift({ branch: repo.currentBranch, files: { ...repo.files }, index: { ...repo.index }, staged: [...repo.staging], message: command.includes("-m") ? commandMessage(command) : "WIP on " + repo.currentBranch });
    repo.files = { ...currentFiles };
    repo.index = { ...currentFiles };
    repo.staging = [];
    repo.conflicts = [];
    return { repository: repo, ok: true, output: [`Saved working directory and index state ${repo.stash[0].message}`] };
  }
  if (command.startsWith("stash list")) return { repository: repo, ok: true, output: repo.stash.length ? repo.stash.map((entry, index) => `stash@{${index}}: ${entry.message}`) : ["No stashes found."] };
  if (command.startsWith("stash pop")) {
    const entry = repo.stash.shift();
    if (!entry) return commandError(repo, "No stash entries found.", "Save work first with git stash.");
    repo.files = { ...entry.files };
    repo.index = { ...entry.index };
    repo.staging = [...entry.staged];
    return { repository: repo, ok: true, output: [`On branch ${repo.currentBranch}`, "Applied and removed the latest stash from the simulated stash list."] };
  }
  if (command.startsWith("reset")) {
    const hard = command.includes("--hard");
    const soft = command.includes("--soft");
    const args = command.split(/\s+/).slice(1);
    const targetParts = args.filter((part) => !part.startsWith("--"));
    if (targetParts.length > 1 && targetParts[0] === "HEAD" && !hard && !soft) {
      const path = targetParts.slice(1).join(" ");
      const snapshot = headCommit(repo)?.snapshot ?? {};
      if (hasOwn(snapshot, path)) repo.index[path] = snapshot[path];
      else delete repo.index[path];
      syncStaging(repo);
      return { repository: repo, ok: true, output: [`Unstaged changes for ${path}.`] };
    }
    const ref = targetParts[0] ?? "HEAD";
    const targetId = resolveHeadReference(repo, ref);
    if (!targetId) return commandError(repo, `fatal: ambiguous argument '${ref}'`, "Use HEAD, HEAD~1, a branch name, or a visible commit ID.");
    if (!repo.headDetached) repo.branches[repo.currentBranch] = targetId;
    else repo.headDetached = targetId;
    if (hard) {
      repo.files = { ...(findCommit(repo, targetId)?.snapshot ?? {}) };
      repo.index = { ...repo.files };
      repo.conflicts = [];
      repo.pendingMerge = null;
    } else if (!soft) {
      repo.index = { ...(findCommit(repo, targetId)?.snapshot ?? {}) };
      repo.conflicts = [];
    }
    syncStaging(repo);
    addReflog(repo, `reset: moving to ${ref}`);
    const warning = hard ? " WARNING: --hard discarded working-tree changes in this simulation; use git reflog to inspect previous tips." : "";
    return { repository: repo, ok: true, output: [`HEAD is now at ${targetId.slice(0, 7)} ${findCommit(repo, targetId)?.message ?? ""}${warning}`], hint: hard ? "Destructive command: the old commit remains in the simulator's reflog for practice." : undefined };
  }
  if (command.startsWith("revert ")) {
    const ref = command.slice(7).trim() || "HEAD";
    const targetId = resolveHeadReference(repo, ref);
    const target = findCommit(repo, targetId);
    if (!target?.parentIds[0]) return commandError(repo, "error: cannot revert the initial commit in this simulator.", "Choose a later commit with git log.");
    repo.files = { ...(findCommit(repo, target.parentIds[0])?.snapshot ?? {}) };
    repo.index = { ...repo.files };
    const commit = addCommit(repo, `Revert "${target.message}"`, [headId(repo)!]);
    repo.index = { ...commit.snapshot };
    return { repository: repo, ok: true, output: [`[${repo.currentBranch} ${commit.id.slice(0, 7)}] ${commit.message}`, "A new commit safely applies the inverse snapshot; history was preserved."] };
  }
  if (command === "reflog" || command.startsWith("reflog ")) return { repository: repo, ok: true, output: repo.reflog.slice(0, 12).length ? repo.reflog.slice(0, 12) : ["No reflog entries."] };
  if (command.startsWith("rebase -i")) return { repository: repo, ok: true, output: ["Interactive rebase practice mode.", "In a real editor, mark commits as pick, reword, squash, or drop.", "This simulator keeps history unchanged; use git commit --amend or merge to practice state-changing operations."] };
  if (command.startsWith("rebase ")) {
    const targetName = command.slice(7).trim();
    const targetId = repo.branches[targetName];
    const currentId = headId(repo);
    if (!targetId || !currentId) return commandError(repo, `fatal: invalid upstream '${targetName}'`, "Choose an existing branch with git branch.");
    if (isAncestor(repo, targetId, currentId)) return { repository: repo, ok: true, output: ["Current branch is up to date."] };
    if (isAncestor(repo, currentId, targetId)) {
      repo.files = { ...(findCommit(repo, targetId)?.snapshot ?? {}) };
      repo.index = { ...repo.files };
      repo.branches[repo.currentBranch] = targetId;
      addReflog(repo, `rebase ${targetName}: fast-forward`);
      return { repository: repo, ok: true, output: [`Successfully rebased and updated ${repo.currentBranch} (fast-forward).`] };
    }
    const base = commonAncestor(repo, currentId, targetId);
    const replay: Commit[] = [];
    let cursor = findCommit(repo, currentId);
    while (cursor && cursor.id !== base?.id) {
      replay.unshift(cursor);
      cursor = findCommit(repo, cursor.parentIds[0]);
    }
    let parent = targetId;
    replay.forEach((old) => {
      const rewritten: Commit = { ...old, id: makeId(), parentIds: [parent], timestamp: new Date().toISOString() };
      repo.commits.push(rewritten);
      parent = rewritten.id;
    });
    repo.branches[repo.currentBranch] = parent;
    repo.files = { ...(findCommit(repo, parent)?.snapshot ?? {}) };
    repo.index = { ...repo.files };
    addReflog(repo, `rebase ${targetName}`);
    return { repository: repo, ok: true, output: [`Successfully rebased ${replay.length} commit(s) onto ${targetName}.`, "Rewritten commit IDs are new; shared branches should usually prefer merge or coordinate before rebasing."] };
  }
  if (command.startsWith("cherry-pick ")) {
    const ref = command.slice(12).trim();
    const source = findCommit(repo, resolveHeadReference(repo, ref));
    if (!source) return commandError(repo, `fatal: bad revision '${ref}'`, "Use a short commit ID shown by git log.");
    repo.files = { ...source.snapshot };
    repo.index = { ...repo.files };
    const commit = addCommit(repo, source.message, [headId(repo)!]);
    repo.index = { ...commit.snapshot };
    return { repository: repo, ok: true, output: [`[${repo.currentBranch} ${commit.id.slice(0, 7)}] ${commit.message}`, `Applied ${source.id.slice(0, 7)} as a new commit.`] };
  }
  if (command.startsWith("tag")) {
    const args = command.slice(3).trim();
    if (!args) return { repository: repo, ok: true, output: Object.keys(repo.tags).length ? Object.keys(repo.tags).sort().map((tag) => `${tag} -> ${repo.tags[tag].slice(0, 7)}`) : ["No tags yet."] };
    const tag = args.replace(/^-a\s+/, "").split(/\s+/)[0];
    repo.tags[tag] = headId(repo) ?? "";
    return { repository: repo, ok: true, output: [`Created tag ${tag} at ${(headId(repo) ?? "").slice(0, 7)}.`] };
  }
  if (command.startsWith("remote add ")) {
    const [, , name, ...urlParts] = command.split(/\s+/);
    if (!name || !urlParts.length) return commandError(repo, "usage: git remote add <name> <url>", "Example: git remote add origin https://github.com/you/project.git");
    repo.remotes[name] = urlParts.join(" ");
    return { repository: repo, ok: true, output: [`Added remote ${name} (${repo.remotes[name]}).`, "This URL is stored only in the simulator; no network connection was made."] };
  }
  if (command === "remote -v" || command === "remote") return { repository: repo, ok: true, output: Object.entries(repo.remotes).flatMap(([name, url]) => [`${name}\t${url} (fetch)`, `${name}\t${url} (push)`]) };
  if (command.startsWith("push")) {
    const args = command.replace("push", "").trim().split(/\s+/).filter(Boolean);
    const remote = args.find((item) => !item.startsWith("-")) ?? "origin";
    if (!repo.remotes[remote]) return commandError(repo, `fatal: '${remote}' does not appear to be a git repository`, "Add a simulated remote with git remote add origin <url>.");
    const branch = args.find((item) => item !== remote && !item.startsWith("-")) ?? repo.currentBranch;
    const id = repo.branches[branch];
    if (!id) return commandError(repo, `error: src refspec ${branch} does not match any`, "Create or switch to a local branch before pushing.");
    const remoteTip = repo.remoteBranches[`${remote}/${branch}`];
    if (remoteTip === id) return { repository: repo, ok: true, output: ["Everything up-to-date."] };
    if (branch === "main" && repo.github.settings.protectMain) return commandError(repo, "remote: protected branch update rejected for main", "Open a pull request, complete review, and merge through the simulated GitHub workspace.");
    repo.remoteBranches[`${remote}/${branch}`] = id;
    return { repository: repo, ok: true, output: [`Enumerating objects: ${repo.commits.length}, done.`, `To ${repo.remotes[remote]}`, `   ${id.slice(0, 7)}  ${branch} -> ${branch}`, `Simulated push complete. No external service was contacted.`] };
  }
  if (command.startsWith("fetch")) {
    const remote = command.split(/\s+/)[1] || "origin";
    if (!repo.remotes[remote]) return commandError(repo, `fatal: '${remote}' does not appear to be a git repository`, "Add a remote before fetching.");
    return { repository: repo, ok: true, output: [`Fetching ${remote}`, ...Object.keys(repo.remoteBranches).filter((name) => name.startsWith(`${remote}/`)).map((name) => ` * [up to date] ${name.slice(remote.length + 1)}`), "Remote data is simulated locally; no network request was made."] };
  }
  if (command.startsWith("pull")) {
    const args = command.split(/\s+/).slice(1);
    const remote = args[0] || "origin";
    const branch = args[1] || repo.currentBranch;
    const remoteId = repo.remoteBranches[`${remote}/${branch}`];
    if (!repo.remotes[remote] || !remoteId) return commandError(repo, `fatal: couldn't find remote ref ${branch}`, "Push a branch to the simulated remote first, or check the remote branch name.");
    const current = headId(repo)!;
    if (isAncestor(repo, remoteId, current)) return { repository: repo, ok: true, output: ["Already up to date."] };
    if (isAncestor(repo, current, remoteId)) {
      repo.branches[repo.currentBranch] = remoteId;
      repo.files = { ...(findCommit(repo, remoteId)?.snapshot ?? {}) };
      repo.index = { ...repo.files };
      addReflog(repo, `pull ${remote}/${branch}: fast-forward`);
      return { repository: repo, ok: true, output: [`Updating ${current.slice(0, 7)}..${remoteId.slice(0, 7)}`, "Fast-forward. Pulled simulated remote changes."] };
    }
    const merged = mergeSnapshots(repo, current, remoteId, `${remote}/${branch}`);
    repo.files = merged.files;
    if (merged.conflicts.length) {
      repo.conflicts = merged.conflicts;
      repo.pendingMerge = `${remote}/${branch}`;
      repo.index = { ...merged.files };
      return { repository: repo, ok: false, output: [`CONFLICT (content): ${merged.conflicts.join(", ")}`, "Resolve the files, stage them, then commit the merge."], hint: "Use the Visual Repository editor to resolve the conflict markers." };
    }
    const commit = addCommit(repo, `Merge ${remote}/${branch} into ${repo.currentBranch}`, [current, remoteId]);
    repo.index = { ...commit.snapshot };
    repo.staging = [];
    return { repository: repo, ok: true, output: [`Merge made by the academy simulator: ${commit.id.slice(0, 7)}`] };
  }
  if (command.startsWith("clone ")) return { repository: repo, ok: true, output: ["This workspace already represents a cloned starter repository.", "In a real shell, git clone downloads from a remote. Here, no network or operating-system files are accessed."] };
  if (command === "show" || command.startsWith("show ")) {
    const commit = findCommit(repo, resolveHeadReference(repo, command.slice(4).trim() || "HEAD"));
    if (!commit) return commandError(repo, "fatal: bad revision", "Choose a commit ID shown by git log.");
    return { repository: repo, ok: true, output: [`commit ${commit.id}`, `Author: ${commit.author}`, `    ${commit.message}`, ...Object.keys(commit.snapshot).map((path) => `    ${path}`)] };
  }
  return commandError(repo, `git: '${command.split(/\s+/)[0]}' is not a simulated git command.`, "Try git status, git add, git commit, git branch, git switch, git merge, git log, or help.");
}

export const gitCommandAdapter: GitCommandAdapter = { execute };

export function createPullRequest(repository: RepositoryState, title: string, body: string): RepositoryState {
  const repo = copy(repository);
  const nextId = Math.max(0, ...repo.github.pullRequests.map((item) => item.id)) + 1;
  repo.github.pullRequests.unshift({ id: nextId, title, body, source: repo.currentBranch, target: "main", state: "open", review: "pending" });
  return repo;
}

export function updatePullRequest(repository: RepositoryState, id: number, action: "approve" | "request-changes" | "close"): RepositoryState {
  const repo = copy(repository);
  const pull = repo.github.pullRequests.find((item) => item.id === id);
  if (!pull) return repo;
  if (action === "approve") pull.review = "approved";
  if (action === "request-changes") pull.review = "changes-requested";
  if (action === "close") pull.state = "closed";
  return repo;
}

export function mergePullRequest(repository: RepositoryState, id: number): CommandResult {
  const repo = copy(repository);
  const pull = repo.github.pullRequests.find((item) => item.id === id);
  if (!pull || pull.state !== "open") return { repository: repo, ok: false, output: ["This pull request is not open."] };
  if (repo.github.settings.requireReview && pull.review !== "approved") return { repository: repo, ok: false, output: ["A pull request needs an approved review before merging in this workspace."], hint: "Submit an approval in the Code Review panel first, or change the simulated repository policy." };
  const sourceId = repo.branches[pull.source];
  const targetId = repo.branches[pull.target];
  if (!sourceId || !targetId) return { repository: repo, ok: false, output: ["The source or target branch no longer exists."] };
  const mergedFiles = mergeSnapshots(repo, targetId, sourceId, pull.source);
  if (mergedFiles.conflicts.length) return { repository: repo, ok: false, output: [`Merge conflict in ${mergedFiles.conflicts.join(", ")}. Resolve it in the Terminal or Visual Repository first.`] };
  const mergeCommit: Commit = {
    id: makeId(), message: `Merge pull request #${pull.id} from ${pull.source}`, parentIds: [targetId, sourceId],
    snapshot: mergedFiles.files, author: repo.username, timestamp: new Date().toISOString(),
  };
  repo.commits.push(mergeCommit);
  repo.branches[pull.target] = mergeCommit.id;
  if (repo.currentBranch === pull.target) {
    repo.files = { ...mergeCommit.snapshot };
    repo.index = { ...mergeCommit.snapshot };
    repo.staging = [];
  }
  repo.remoteBranches[`origin/${pull.target}`] = mergeCommit.id;
  pull.state = "merged";
  return { repository: repo, ok: true, output: [`Merged pull request #${pull.id} into ${pull.target}.`, `Created merge commit ${mergeCommit.id.slice(0, 7)}.`] };
}