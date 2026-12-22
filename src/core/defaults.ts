import type { AppData, Commit, RepositoryState } from "./types";

const starterFiles: Record<string, string> = {
  "README.md": "# tiny-notes\n\nA small notes app for learning Git workflows.\n\n## Run locally\n\nOpen `index.html` in a browser.\n",
  "index.html": "<!doctype html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>Tiny Notes</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main class=\"app\">\n    <h1>Tiny Notes</h1>\n    <form id=\"note-form\"><input id=\"note-input\" placeholder=\"Write a note\"><button>Add note</button></form>\n    <ul id=\"notes\"></ul>\n  </main>\n  <script src=\"app.js\"></script>\n</body>\n</html>\n",
  "style.css": "* { box-sizing: border-box; }\nbody { margin: 0; font: 16px system-ui; background: #f3f5fb; color: #20253a; }\n.app { max-width: 680px; margin: 10vh auto; padding: 2rem; background: white; border-radius: 18px; }\ninput { padding: .75rem; border: 1px solid #d5d9e6; border-radius: 8px; }\nbutton { padding: .75rem 1rem; border: 0; border-radius: 8px; background: #6656d9; color: white; }\n",
  "app.js": "const form = document.querySelector('#note-form');\nconst input = document.querySelector('#note-input');\nconst list = document.querySelector('#notes');\nform.addEventListener('submit', (event) => {\n  event.preventDefault();\n  if (!input.value.trim()) return;\n  const item = document.createElement('li');\n  item.textContent = input.value.trim();\n  list.append(item);\n  input.value = '';\n});\n",
  ".gitignore": "# Local editor and operating-system files\n.DS_Store\n.vscode/\nnode_modules/\n",
};

function starterCommit(): Commit {
  return {
    id: "c7a1d30",
    message: "Create tiny-notes starter project",
    parentIds: [],
    snapshot: { ...starterFiles },
    author: "Academy learner",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  };
}

export function createInitialRepository(): RepositoryState {
  const first = starterCommit();
  return {
    name: "tiny-notes",
    description: "A tiny notes app for practicing real Git workflows.",
    initialized: true,
    files: { ...starterFiles },
    index: { ...starterFiles },
    staging: [],
    conflicts: [],
    pendingMerge: null,
    commits: [first],
    branches: { main: first.id },
    currentBranch: "main",
    headDetached: null,
    remotes: { origin: "https://github.com/you/tiny-notes.git" },
    remoteBranches: { "origin/main": first.id },
    tags: {},
    stash: [],
    reflog: [`${first.id} HEAD@{0}: clone: from starter workspace`],
    username: "Academy learner",
    email: "learner@example.test",
    github: {
      issues: [
        { id: 1, title: "Add a delete action for notes", body: "Let readers remove notes they no longer need.", labels: ["good first issue"], milestone: "v1.0", state: "open" },
      ],
      discussions: [{ id: 1, title: "Welcome to tiny-notes", body: "What small feature would make this practice project more useful?", replies: 1 }],
      milestones: [{ id: 1, title: "v1.0" }],
      pullRequests: [],
      releases: [],
      collaborators: ["you"],
      projectTasks: ["Write project documentation", "Add note deletion", "Prepare v1.0 release"],
      settings: { visibility: "public", requireReview: true, protectMain: true, allowIssues: true },
    },
  };
}

export function createInitialData(): AppData {
  return {
    schemaVersion: 1,
    appVersion: "1.0.0",
    profile: {
      displayName: "",
      language: "en",
      themeFamily: "midnight",
      themeMode: "dark",
      learningGoal: "Build confidence with Git",
      dailyGoalMinutes: 20,
      setupComplete: false,
    },
    preferences: {
      reducedMotion: false,
      masterVolume: 0.35,
      soundEffects: false,
      uiSounds: false,
      achievementSounds: true,
    },
    learning: {
      completedLessons: [],
      bookmarks: [],
      xp: 0,
      achievements: [],
      commandCount: 0,
      exerciseResults: [],
      mistakes: [],
      activity: [],
    },
    repository: createInitialRepository(),
  };
}