export type Language = "en" | "fa";
export type ThemeFamily = "midnight" | "forest" | "cyberpunk" | "aurora" | "ember" | "monochrome";
export type ThemeMode = "dark" | "light";
export type LessonLabel = "ESSENTIAL" | "RECOMMENDED" | "OPTIONAL" | "ADVANCED";
export type PageKey =
  | "overview" | "curriculum" | "lesson" | "terminal" | "repository" | "github" | "glossary" | "cheatsheet"
  | "roadmap" | "revision" | "rescue" | "decision" | "profile-guide" | "achievements-guide" | "docs-workshop"
  | "scenarios" | "real-github-guide" | "settings";

export interface Profile {
  displayName: string;
  language: Language;
  themeFamily: ThemeFamily;
  themeMode: ThemeMode;
  learningGoal: string;
  dailyGoalMinutes: number;
  setupComplete: boolean;
}

export interface Preferences {
  fontScale?: number;
  reducedMotion: boolean;
  masterVolume: number;
  soundEffects: boolean;
  uiSounds: boolean;
  achievementSounds: boolean;
}

export interface Commit {
  id: string;
  message: string;
  parentIds: string[];
  snapshot: Record<string, string>;
  author: string;
  timestamp: string;
}

export interface Issue {
  id: number;
  title: string;
  body: string;
  labels: string[];
  milestone?: string;
  state: "open" | "closed";
}

export interface Discussion {
  id: number;
  title: string;
  body: string;
  replies: number;
}

export interface Milestone {
  id: number;
  title: string;
  dueDate?: string;
}

export interface PullRequest {
  id: number;
  title: string;
  body: string;
  source: string;
  target: string;
  state: "open" | "merged" | "closed";
  review: "pending" | "approved" | "changes-requested";
  reviewComment?: string;
}

export interface Release {
  tag: string;
  title: string;
  notes: string;
  date: string;
}

export interface StashEntry {
  branch: string;
  files: Record<string, string>;
  index: Record<string, string | null>;
  staged: string[];
  message: string;
}

export interface RepositoryState {
  name: string;
  description: string;
  initialized: boolean;
  files: Record<string, string>;
  index: Record<string, string | null>;
  staging: string[];
  conflicts: string[];
  pendingMerge: string | null;
  commits: Commit[];
  branches: Record<string, string>;
  currentBranch: string;
  headDetached: string | null;
  remotes: Record<string, string>;
  remoteBranches: Record<string, string>;
  tags: Record<string, string>;
  stash: StashEntry[];
  reflog: string[];
  username: string;
  email: string;
  github: {
    issues: Issue[];
    discussions: Discussion[];
    milestones: Milestone[];
    pullRequests: PullRequest[];
    releases: Release[];
    collaborators: string[];
    projectTasks: string[];
    settings: {
      visibility: "public" | "private";
      requireReview: boolean;
      protectMain: boolean;
      allowIssues: boolean;
    };
  };
}

export interface LearningActivity {
  id: string;
  kind: "lesson" | "command" | "exercise" | "mistake" | "github";
  label: string;
  timestamp: string;
}

export interface MistakeRecord {
  id: string;
  action: string;
  explanation: string;
  timestamp: string;
}

export interface LearningState {
  completedLessons: string[];
  bookmarks: string[];
  xp: number;
  achievements: string[];
  commandCount: number;
  exerciseResults: { id: string; correct: boolean; timestamp: string }[];
  mistakes: MistakeRecord[];
  activity: LearningActivity[];
}

export interface AppData {
  schemaVersion: number;
  appVersion: string;
  profile: Profile;
  preferences: Preferences;
  learning: LearningState;
  repository: RepositoryState;
}

export interface CommandResult {
  repository: RepositoryState;
  output: string[];
  ok: boolean;
  hint?: string;
  clear?: boolean;
}

export interface LocalizedText {
  en: string;
  fa: string;
}

export interface Lesson {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  explanation: LocalizedText;
  label: LessonLabel;
  command?: string;
  question: LocalizedText;
  answers: LocalizedText[];
  answerIndex: number;
}

export interface CourseModule {
  id: string;
  title: LocalizedText;
  lessons: Lesson[];
}

export interface CourseLevel {
  id: number;
  title: LocalizedText;
  subtitle: LocalizedText;
  color: string;
  modules: CourseModule[];
}