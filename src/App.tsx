import { useEffect, useMemo, useRef, useState } from "react";
import { createInitialRepository } from "./core/defaults";
import type { AppData, LearningActivity, Lesson, PageKey, Profile, Preferences } from "./core/types";
import { allLessons, findLesson } from "./content/curriculum";
import { commands, glossary } from "./content/resources";
import { gitCommandAdapter } from "./simulator/engine/GitEngine";
import { loadAppData, saveAppData } from "./storage/StorageService";
import { translate, type MessageKey } from "./i18n/strings";
import { Icon, type IconName } from "./components/Icon";
import {
  CurriculumPage,
  DashboardPage,
  GitHubPage,
  LessonPage,
  RepositoryPage,
  SettingsPage,
  TerminalPage,
  ToolsPage,
  WelcomeSetup,
  type AcademyPageProps,
  type Translate,
} from "./components/AcademyPages";
import "./index.css";

interface NavigationItem {
  page: PageKey;
  label: MessageKey;
  icon: IconName;
}

interface SearchItem {
  label: string;
  detail: string;
  icon: IconName;
  page: PageKey;
  lessonId?: string;
  command?: string;
}

function createActivity(kind: LearningActivity["kind"], label: string): LearningActivity {
  return { id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, kind, label, timestamp: new Date().toISOString() };
}

function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

function mergeLearning(current: AppData["learning"], incoming: AppData["learning"]): AppData["learning"] {
  const results = new Map<string, AppData["learning"]["exerciseResults"][number]>();
  [...current.exerciseResults, ...incoming.exerciseResults].forEach((entry) => results.set(`${entry.id}:${entry.timestamp}`, entry));
  const mistakes = new Map<string, AppData["learning"]["mistakes"][number]>();
  [...current.mistakes, ...incoming.mistakes].forEach((entry) => mistakes.set(entry.id, entry));
  const activity = new Map<string, LearningActivity>();
  [...current.activity, ...incoming.activity].forEach((entry) => activity.set(entry.id, entry));
  return {
    completedLessons: [...new Set([...current.completedLessons, ...incoming.completedLessons])],
    bookmarks: [...new Set([...current.bookmarks, ...incoming.bookmarks])],
    xp: Math.max(current.xp, incoming.xp),
    achievements: [...new Set([...current.achievements, ...incoming.achievements])],
    commandCount: Math.max(current.commandCount, incoming.commandCount),
    exerciseResults: [...results.values()].sort((left, right) => left.timestamp.localeCompare(right.timestamp)).slice(-500),
    mistakes: [...mistakes.values()].sort((left, right) => left.timestamp.localeCompare(right.timestamp)).slice(-200),
    activity: [...activity.values()].sort((left, right) => left.timestamp.localeCompare(right.timestamp)).slice(-100),
  };
}

function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [entered, setEntered] = useState(false);
  const [page, setPage] = useState<PageKey>("overview");
  const [currentLesson, setCurrentLesson] = useState("git-vs-github");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storageStatus, setStorageStatus] = useState<"loading" | "saved" | "error">("loading");
  const [storageMessage, setStorageMessage] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);

  useEffect(() => {
    let active = true;
    loadAppData().then((saved) => {
      if (!active) return;
      setData(saved);
      setEntered(saved.profile.setupComplete);
      setStorageStatus("saved");
    }).catch((error: unknown) => {
      if (!active) return;
      setStorageStatus("error");
      setStorageMessage(error instanceof Error ? error.message : String(error));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!data) return;
    const timeout = window.setTimeout(() => {
      saveAppData(data).then(() => {
        setStorageStatus("saved");
        setStorageMessage("");
      }).catch((error: unknown) => {
        setStorageStatus("error");
        setStorageMessage(error instanceof Error ? error.message : String(error));
      });
    }, 320);
    return () => window.clearTimeout(timeout);
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const language = data.profile.language;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = `${data.profile.themeFamily}-${data.profile.themeMode}`;
    document.documentElement.style.setProperty("--fs", String(Math.min(1.3, Math.max(0.85, Number(data.preferences.fontScale) || 1))));
    document.documentElement.dataset.motion = data.preferences.reducedMotion ? "reduced" : "full";
    document.title = language === "fa" ? "گیت‌هاب از صفر تا حرفه‌ای | آکادمی تعاملی گیت" : "GitHub Zero to Pro | Interactive Git Academy";
  }, [data]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        document.getElementById("global-search")?.focus();
      }
      if (event.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const language = data?.profile.language ?? "en";
  const t: Translate = (key: MessageKey) => translate(language, key);

  function updateData(updater: (current: AppData) => AppData) {
    setData((current) => current ? updater(current) : current);
  }

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3000);
  }

  function playTone(kind: "success" | "error" | "reward" | "click") {
    if (!data || data.preferences.masterVolume <= 0) return;
    if (kind === "click" && !data.preferences.uiSounds) return;
    if ((kind === "success" || kind === "error") && !data.preferences.soundEffects) return;
    if (kind === "reward" && !data.preferences.achievementSounds) return;
    try {
      const context = audioContext.current ?? new AudioContext();
      audioContext.current = context;
      if (context.state === "suspended") void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      const base = kind === "error" ? 185 : kind === "reward" ? 640 : kind === "success" ? 460 : 330;
      oscillator.type = kind === "error" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(base, now);
      if (kind === "reward") oscillator.frequency.exponentialRampToValueAtTime(920, now + 0.16);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, data.preferences.masterVolume * 0.12), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "reward" ? 0.25 : 0.12));
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + (kind === "reward" ? 0.27 : 0.14));
    } catch (error) {
      console.info("Web Audio is unavailable in this browser context.", error);
    }
  }

  const onProfileChange = (patch: Partial<Profile>) => updateData((current) => ({ ...current, profile: { ...current.profile, ...patch } }));
  const onPreferenceChange = (patch: Partial<Preferences>) => updateData((current) => ({ ...current, preferences: { ...current.preferences, ...patch } }));

  function pushActivity(current: AppData, kind: LearningActivity["kind"], label: string): AppData {
    return { ...current, learning: { ...current.learning, activity: [createActivity(kind, label), ...current.learning.activity].slice(0, 100) } };
  }

  function addAchievement(current: AppData, id: string, label: string): AppData {
    if (current.learning.achievements.includes(id)) return current;
    const updated = { ...current, learning: { ...current.learning, achievements: [...current.learning.achievements, id] } };
    notify(`${language === "fa" ? "دستاورد آموزشی باز شد" : "Academy achievement unlocked"}: ${label}`);
    playTone("reward");
    return updated;
  }

  function onRun(command: string) {
    if (!data) return { repository: createInitialRepository(), output: [], ok: false };
    const result = gitCommandAdapter.execute(data.repository, command);
    const commandText = command.trim();
    let next: AppData = { ...data, repository: result.repository };
    if (commandText) {
      next = { ...next, learning: { ...next.learning, commandCount: next.learning.commandCount + 1 } };
      next = pushActivity(next, "command", `${commandText}`);
    }
    const isConflict = result.output.some((line) => line.includes("CONFLICT")) || Boolean(result.repository.conflicts.length && result.hint?.includes("Resolve"));
    if (!result.ok && !isConflict && !result.clear) {
      const mistakes = [{ id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, action: commandText, explanation: result.hint ?? result.output.join(" "), timestamp: new Date().toISOString() }, ...next.learning.mistakes].slice(0, 200);
      next = { ...next, learning: { ...next.learning, mistakes } };
      playTone("error");
    } else if (result.ok && commandText && !result.clear) {
      playTone("success");
    }
    setData(next);

    if (result.repository.branches && Object.keys(result.repository.branches).length > 1) {
      next = addAchievement(next, "branch-builder", language === "fa" ? "سازنده شاخه" : "Branch builder");
    }
    if (next.learning.commandCount >= 10) next = addAchievement(next, "terminal-native", language === "fa" ? "همراه ترمینال" : "Terminal native");
    if (/\b(reflog|revert|reset|stash)\b/.test(commandText) && result.ok) next = addAchievement(next, "rescue-apprentice", language === "fa" ? "شاگرد بازیابی" : "Rescue apprentice");
    if (next !== data) setData(next);
    return result;
  }

  function onCompleteLesson(lesson: Lesson, correct: boolean) {
    if (!data) return;
    const result = { id: lesson.id, correct, timestamp: new Date().toISOString() };
    let next: AppData = { ...data, learning: { ...data.learning, exerciseResults: [...data.learning.exerciseResults, result].slice(-500) } };
    if (!correct) {
      const mistake = { id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, action: `Quick check: ${lesson.title[language]}`, explanation: language === "fa" ? "پاسخ درست همراه توضیح در همین درس نمایش داده می‌شود؛ دوباره مرور و تلاش کنید." : "The explanation and correct choice are available in this lesson. Review them and try again.", timestamp: new Date().toISOString() };
      next = { ...next, learning: { ...next.learning, mistakes: [mistake, ...next.learning.mistakes].slice(0, 200) } };
      next = pushActivity(next, "mistake", `${language === "fa" ? "مرور لازم" : "Review needed"}: ${lesson.title[language]}`);
    } else {
      const wasComplete = data.learning.completedLessons.includes(lesson.id);
      if (!wasComplete) {
        next = { ...next, learning: { ...next.learning, completedLessons: [...next.learning.completedLessons, lesson.id], xp: next.learning.xp + 40 } };
        next = pushActivity(next, "lesson", `${language === "fa" ? "تکمیل درس" : "Completed lesson"}: ${lesson.title[language]}`);
        if (!next.learning.achievements.includes("first-lesson")) next = addAchievement(next, "first-lesson", language === "fa" ? "گام نخست" : "First steps");
        notify(`+40 XP · ${lesson.title[language]}`);
        playTone("success");
      }
    }
    setData(next);
  }

  function onRepositoryChange(repository: AppData["repository"], activity?: string) {
    if (!data) return;
    let next: AppData = { ...data, repository };
    if (activity) next = pushActivity(next, activity.toLowerCase().includes("pull") || activity.toLowerCase().includes("release") ? "github" : "command", activity);
    if (Object.keys(repository.branches).length > 1) next = addAchievement(next, "branch-builder", language === "fa" ? "سازنده شاخه" : "Branch builder");
    if (repository.github.pullRequests.some((pull) => pull.state === "merged")) next = addAchievement(next, "review-ready", language === "fa" ? "آماده بازبینی" : "Review ready");
    setData(next);
  }

  function onBookmark(key: string) {
    if (!data) return;
    const exists = data.learning.bookmarks.includes(key);
    const bookmarks = exists ? data.learning.bookmarks.filter((entry) => entry !== key) : [...data.learning.bookmarks, key];
    updateData((current) => ({ ...current, learning: { ...current.learning, bookmarks } }));
    playTone("click");
    notify(exists ? (language === "fa" ? "از نشانک‌ها حذف شد" : "Removed from bookmarks") : (language === "fa" ? "به نشانک‌ها افزوده شد" : "Saved to bookmarks"));
  }

  function onResetSandbox() {
    updateData((current) => pushActivity({ ...current, repository: createInitialRepository() }, "command", language === "fa" ? "محیط تمرینی بازنشانی شد" : "Sandbox reset to starter state"));
    notify(language === "fa" ? "مخزن تمرینی به نسخه آغازین برگشت." : "Practice repository reset to its starter state.");
  }

  function onExportBackup() {
    if (!data) return;
    downloadJson(`github-zero-to-pro-backup-${new Date().toISOString().slice(0, 10)}.json`, { schemaVersion: data.schemaVersion, appVersion: data.appVersion, exportedAt: new Date().toISOString(), data });
    notify(language === "fa" ? "پشتیبان JSON آماده شد." : "JSON backup exported.");
  }

  function onRestoreBackup(backup: AppData, mode: "overwrite" | "merge") {
    if (!data) return;
    if (mode === "overwrite") {
      downloadJson(`github-zero-to-pro-before-restore-${new Date().toISOString().slice(0, 10)}.json`, { schemaVersion: data.schemaVersion, appVersion: data.appVersion, exportedAt: new Date().toISOString(), data });
      const restored = { ...backup, schemaVersion: 1, appVersion: "1.0.0", profile: { ...backup.profile, setupComplete: true } };
      setData(restored);
      setEntered(true);
    } else {
      setData({
        ...data,
        learning: mergeLearning(data.learning, backup.learning),
        profile: { ...data.profile, displayName: data.profile.displayName || backup.profile.displayName },
      });
    }
    notify(language === "fa" ? "بازیابی پشتیبان انجام شد." : "Backup restore completed.");
  }

  function navigate(target: PageKey) {
    setPage(target);
    setSearchOpen(false);
    setSearch("");
    setMobileNavOpen(false);
    playTone("click");
  }

  function chooseLesson(id: string) {
    setCurrentLesson(id);
    navigate("lesson");
  }

  const navigationGroups: { title: string; items: NavigationItem[] }[] = [
    { title: language === "fa" ? "آکادمی" : "LEARN", items: [
      { page: "overview", label: "overview", icon: "grid" }, { page: "curriculum", label: "curriculum", icon: "bookOpen" }, { page: "roadmap", label: "roadmap", icon: "branch" }, { page: "revision", label: "revision", icon: "clock" },
    ] },
    { title: language === "fa" ? "فضای تمرین" : "PRACTICE", items: [
      { page: "terminal", label: "terminal", icon: "terminal" }, { page: "repository", label: "repository", icon: "layers" }, { page: "github", label: "github", icon: "github" },
    ] },
    { title: language === "fa" ? "جعبه ابزار" : "TOOLKIT", items: [
      { page: "glossary", label: "glossary", icon: "book" }, { page: "cheatsheet", label: "cheatSheet", icon: "code" }, { page: "scenarios", label: "scenarios", icon: "sparkles" }, { page: "rescue", label: "rescue", icon: "shield" }, { page: "real-github-guide", label: "realGithubGuide", icon: "globe" },
    ] },
  ];

  const searchItems = useMemo<SearchItem[]>(() => {
    if (!data) return [];
    const lang = data.profile.language;
    const lessonItems: SearchItem[] = allLessons.map((lesson) => ({ label: lesson.title[lang], detail: `${lesson.label} · ${lesson.summary[lang]}`, icon: "bookOpen", page: "lesson", lessonId: lesson.id }));
    const commandItems: SearchItem[] = commands.map((command) => ({ label: command.command, detail: command.explanation[lang], icon: "terminal", page: "cheatsheet", command: command.command }));
    const glossaryItems: SearchItem[] = glossary.map((item) => ({ label: item.term, detail: item.simple[lang], icon: "help", page: "glossary" }));
    const tools: SearchItem[] = [
      { label: translate(lang, "profileGuide"), detail: lang === "fa" ? "ساخت پروفایل حرفه‌ای گیت‌هاب" : "Build a professional GitHub profile", icon: "github", page: "profile-guide" },
      { label: translate(lang, "achievementsGuide"), detail: lang === "fa" ? "دستاوردهای واقعی گیت‌هاب" : "Real GitHub achievements guide", icon: "trophy", page: "achievements-guide" },
      { label: translate(lang, "docsWorkshop"), detail: lang === "fa" ? "کارگاه تعاملی README" : "Interactive README workshop", icon: "file", page: "docs-workshop" },
      { label: translate(lang, "realGithubGuide"), detail: lang === "fa" ? "آموزش اتصال پروژه واقعی به گیت‌هاب" : "Educational guide to connecting a real repository", icon: "globe", page: "real-github-guide" },
      { label: translate(lang, "decision"), detail: lang === "fa" ? "انتخاب فرمان مناسب" : "Pick the right Git command", icon: "filter", page: "decision" },
      { label: translate(lang, "settings"), detail: lang === "fa" ? "تنظیم زبان، ظاهر و داده‌ها" : "Language, theme, and local data", icon: "settings", page: "settings" },
    ];
    return [...lessonItems, ...commandItems, ...glossaryItems, ...tools];
  }, [data]);

  const filteredSearch = search.trim() ? searchItems.filter((item) => `${item.label} ${item.detail}`.toLowerCase().includes(search.toLowerCase())).slice(0, 8) : searchItems.filter((item) => ["git-vs-github", "repository-init", "staging-area", "merge-conflicts", "git reflog"].some((term) => item.label.includes(term) || item.lessonId === term || item.command === term)).slice(0, 5);

  if (!data) return <main className="loading-screen"><div className="loading-mark"><Icon name="branch" size={24} /></div><strong>GITHUB ZERO TO PRO</strong><span>{t("loading")}</span><i /></main>;

  if (!entered) return <WelcomeSetup data={data} onProfileChange={onProfileChange} onFinish={() => setEntered(true)} />;

  const props: AcademyPageProps = {
    data, t, onNavigate: navigate, onChooseLesson: chooseLesson, onRun, onRepositoryChange,
    onCompleteLesson, onRecordMistake: () => undefined, onBookmark, onProfileChange, onPreferenceChange,
    onResetSandbox, onExportBackup, onRestoreBackup, onSoundTest: () => playTone("reward"),
  };

  function chooseSearch(item: SearchItem) {
    if (item.command) onRun(item.command);
    if (item.lessonId) chooseLesson(item.lessonId);
    else navigate(item.page);
    setSearchOpen(false);
  }

  const pageTitle = ((): string => {
    if (page === "lesson") return findLesson(currentLesson)?.title[language] ?? t("curriculum");
    const item = navigationGroups.flatMap((group) => group.items).find((entry) => entry.page === page);
    if (item) return t(item.label);
    const labels: Partial<Record<PageKey, MessageKey>> = { "profile-guide": "profileGuide", "achievements-guide": "achievementsGuide", "docs-workshop": "docsWorkshop", "real-github-guide": "realGithubGuide", decision: "decision", settings: "settings" };
    return labels[page] ? t(labels[page]!) : "GITHUB ZERO TO PRO";
  })();

  return <div className={`academy-shell ${mobileNavOpen ? "mobile-nav-open" : ""}`}>
    {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    <aside className="academy-sidebar">
      <button className="sidebar-brand" onClick={() => navigate("overview")} aria-label="GitHub Zero to Pro home"><span className="brand-symbol"><Icon name="branch" size={21} /></span><span className="brand-words"><strong>GITHUB</strong><b>ZERO TO PRO</b></span><span className="brand-version">01</span></button>
      <div className="sidebar-workspace"><span className="workspace-avatar">{(data.profile.displayName || "L").slice(0, 1).toUpperCase()}</span><span><strong>{data.profile.displayName || "Learner"}</strong><small>{language === "fa" ? "فضای یادگیری شخصی" : "Personal learning space"}</small></span><button aria-label={t("settings")} onClick={() => navigate("settings")}><Icon name="settings" size={15} /></button></div>
      <nav className="sidebar-navigation" aria-label="Main navigation">
        {navigationGroups.map((group) => <div className="nav-group" key={group.title}><div className="nav-group-label">{group.title}</div>{group.items.map((item) => <button key={item.page} className={`nav-link ${page === item.page || (item.page === "curriculum" && page === "lesson") ? "active" : ""}`} onClick={() => navigate(item.page)} aria-current={page === item.page ? "page" : undefined}><Icon name={item.icon} size={17} /><span>{t(item.label)}</span>{item.page === "terminal" && <i className="nav-live-dot" />}</button>)}</div>)}
        <div className="nav-group nav-group-tools"><div className="nav-group-label">{t("tools")}</div>{([{ page: "decision", label: "decision", icon: "filter" }, { page: "profile-guide", label: "profileGuide", icon: "github" }, { page: "achievements-guide", label: "achievementsGuide", icon: "trophy" }, { page: "docs-workshop", label: "docsWorkshop", icon: "file" }, { page: "real-github-guide", label: "realGithubGuide", icon: "globe" }] as NavigationItem[]).map((item) => <button key={item.page} className={`nav-link ${page === item.page ? "active" : ""}`} onClick={() => navigate(item.page)}><Icon name={item.icon} size={17} /><span>{t(item.label)}</span></button>)}</div>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-progress-label"><span>{t("coreProgress")}</span><strong>{Math.round(data.learning.completedLessons.filter((id) => findLesson(id)?.label === "ESSENTIAL").length / Math.max(allLessons.filter((item) => item.label === "ESSENTIAL").length, 1) * 100)}%</strong></div><div className="sidebar-progress-track"><i style={{ width: `${Math.round(data.learning.completedLessons.filter((id) => findLesson(id)?.label === "ESSENTIAL").length / Math.max(allLessons.filter((item) => item.label === "ESSENTIAL").length, 1) * 100)}%` }} /></div><button className={`nav-link settings-link ${page === "settings" ? "active" : ""}`} onClick={() => navigate("settings")}><Icon name="settings" size={17} /><span>{t("settings")}</span><span className="sidebar-status"><i className={storageStatus === "error" ? "status-error" : ""} />{storageStatus === "error" ? "!" : "LOCAL"}</span></button><div className="sidebar-footnote">v1.0.0 <i /> OFFLINE-FIRST</div><div className="credit-line"><bdi className="credit" dir="ltr">Built and made by Arin</bdi></div></div>
    </aside>

    <div className="academy-main">
      <header className="topbar"><button className="mobile-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Icon name="menu" size={20} /></button><div className="topbar-breadcrumb"><span>ACADEMY</span><Icon name="chevron" size={13} /><strong>{pageTitle}</strong></div><div className="global-search-wrap"><div className={`global-search ${searchOpen ? "focused" : ""}`}><Icon name="search" size={16} /><input id="global-search" value={search} onFocus={() => setSearchOpen(true)} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && filteredSearch[0]) chooseSearch(filteredSearch[0]); }} placeholder={t("search")} aria-label={t("search")} /><kbd>⌘ K</kbd></div>{searchOpen && <><button className="search-dismiss" onClick={() => setSearchOpen(false)} aria-label="Close search" /><div className="search-dropdown"><div className="search-dropdown-head"><span>{search ? t("searchResults") : (language === "fa" ? "شروع سریع" : "QUICK START")}</span><kbd>ESC</kbd></div>{filteredSearch.map((item, index) => <button className="search-result" key={`${item.label}-${index}`} onClick={() => chooseSearch(item)}><span className="search-result-icon"><Icon name={item.icon} size={15} /></span><span><strong dir="auto">{item.label}</strong><small dir="auto">{item.detail}</small></span>{item.command && <kbd>RUN</kbd>}<Icon name="chevron" size={14} /></button>)}{!filteredSearch.length && <p className="search-empty">{t("noResults")}</p>}<div className="search-dropdown-footer">LESSONS <i /> COMMANDS <i /> TOOLS</div></div></>}</div><div className="topbar-actions"><span className={`storage-indicator ${storageStatus === "error" ? "storage-error" : ""}`} title={storageMessage || t("storageReady")}><i />{storageStatus === "error" ? (language === "fa" ? "ذخیره‌سازی" : "Storage issue") : t("storageReady")}</span><button className="xp-header" onClick={() => navigate("revision")}><span><Icon name="zap" size={13} /></span>{data.learning.xp} XP</button><button className="topbar-avatar" onClick={() => navigate("settings")} title={t("settings")}>{(data.profile.displayName || "L").slice(0, 1).toUpperCase()}</button></div></header>
      <main className="page-scroll" key={page}>
        {page === "overview" && <DashboardPage data={data} t={t} onNavigate={navigate} onChooseLesson={chooseLesson} />}
        {page === "curriculum" && <CurriculumPage data={data} t={t} onChooseLesson={chooseLesson} onNavigate={navigate} />}
        {page === "lesson" && <LessonPage {...props} lessonId={currentLesson} />}
        {page === "terminal" && <TerminalPage {...props} />}
        {page === "repository" && <RepositoryPage {...props} />}
        {page === "github" && <GitHubPage {...props} />}
        {(["glossary", "cheatsheet", "roadmap", "revision", "rescue", "decision", "profile-guide", "achievements-guide", "docs-workshop", "scenarios", "real-github-guide"] as PageKey[]).includes(page) && <ToolsPage {...props} page={page as ToolsPagePage} />}
        {page === "settings" && <SettingsPage {...props} />}
      </main>
      <footer className="main-footer"><span>GITHUB ZERO TO PRO <i />{language === "fa" ? "یادگیری تعاملی گیت و گیت‌هاب" : "INTERACTIVE GIT & GITHUB ACADEMY"} <i /><bdi className="credit" dir="ltr">Built and made by Arin</bdi></span><span>{language === "fa" ? "همه تغییرها در همین دستگاه می‌مانند." : "Your practice stays on this device."}<Icon name="shield" size={12} /></span></footer>
    </div>
    {toast && <div className="academy-toast" role="status"><span><Icon name="spark" size={17} /></span>{toast}<button aria-label={t("close")} onClick={() => setToast("")}><Icon name="close" size={14} /></button></div>}
  </div>;
}

type ToolsPagePage = Extract<PageKey, "glossary" | "cheatsheet" | "roadmap" | "revision" | "rescue" | "decision" | "profile-guide" | "achievements-guide" | "docs-workshop" | "scenarios" | "real-github-guide">;

export default App;