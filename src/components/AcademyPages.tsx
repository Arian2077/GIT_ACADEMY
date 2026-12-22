import { useMemo, useState, type FormEvent } from "react";
import type { AppData, Language, Lesson, PageKey, Profile, Preferences, RepositoryState, ThemeFamily, ThemeMode } from "../core/types";
import { course, findLesson, labelClass, lessonLabelText } from "../content/curriculum";
import { achievementsGuide, commands, decisionGuides, glossary, rescueScenarios, versionNotes } from "../content/resources";
import { createPullRequest, getFileChanges, mergePullRequest, updatePullRequest } from "../simulator/engine/GitEngine";
import { translate, type MessageKey } from "../i18n/strings";
import { Icon, type IconName } from "./Icon";

export type Translate = (key: MessageKey) => string;

export interface AcademyPageProps {
  data: AppData;
  t: Translate;
  onNavigate: (page: PageKey) => void;
  onChooseLesson: (id: string) => void;
  onRun: (command: string) => ReturnType<typeof import("../simulator/engine/GitEngine").gitCommandAdapter.execute>;
  onRepositoryChange: (repository: RepositoryState, activity?: string) => void;
  onCompleteLesson: (lesson: Lesson, correct: boolean) => void;
  onRecordMistake: (action: string, explanation: string) => void;
  onBookmark: (key: string) => void;
  onProfileChange: (patch: Partial<Profile>) => void;
  onPreferenceChange: (patch: Partial<Preferences>) => void;
  onResetSandbox: () => void;
  onExportBackup: () => void;
  onRestoreBackup: (backup: AppData, mode: "overwrite" | "merge") => void;
  onSoundTest: () => void;
}

const localized = (value: { en: string; fa: string }, language: Language) => value[language] || value.en;
const themeNames: Record<ThemeFamily, { en: string; fa: string; colors: string[] }> = {
  midnight: { en: "Midnight", fa: "نیمه‌شب", colors: ["#0d1020", "#8b7cff", "#48c9e8"] },
  forest: { en: "Forest", fa: "جنگل", colors: ["#0b1715", "#58c99c", "#b6d7a3"] },
  cyberpunk: { en: "Cyberpunk", fa: "سایبرپانک", colors: ["#171116", "#ff746c", "#ffbf62"] },
  aurora: { en: "Aurora", fa: "شفق", colors: ["#f4f5fa", "#6d6ae8", "#2fbca8"] },
  ember: { en: "Ember", fa: "اخگر", colors: ["#1d1217", "#ee8b5a", "#e5c17d"] },
  monochrome: { en: "Monochrome", fa: "تک‌رنگ", colors: ["#17191c", "#d5d7da", "#858b92"] },
};

function PageHeading({ eyebrow, title, description, icon }: { eyebrow?: string; title: string; description?: string; icon?: IconName }) {
  return <header className="page-heading">
    {eyebrow && <div className="eyebrow">{eyebrow}</div>}
    <h1>{icon && <span className="heading-icon"><Icon name={icon} size={21} /></span>}{title}</h1>
    {description && <p>{description}</p>}
  </header>;
}

function LabelBadge({ label, language }: { label: Lesson["label"]; language: Language }) {
  return <span className={`label-badge ${labelClass(label)}`}>{lessonLabelText(label, language)}</span>;
}

function LearnProgress({ value, label, detail }: { value: number; label: string; detail: string }) {
  return <div className="learn-progress">
    <div className="learn-progress-copy"><span>{label}</span><strong>{value}%</strong></div>
    <div className="progress-track"><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
    <small>{detail}</small>
  </div>;
}

export function WelcomeSetup({ data, onProfileChange, onFinish }: Pick<AcademyPageProps, "data" | "onProfileChange"> & { onFinish: () => void }) {
  const [name, setName] = useState(data.profile.displayName);
  const [language, setLanguage] = useState<Language>(data.profile.language);
  const [family, setFamily] = useState<ThemeFamily>(data.profile.themeFamily);
  const [mode, setMode] = useState<ThemeMode>(data.profile.themeMode);
  const [goal, setGoal] = useState(data.profile.learningGoal || "Build confidence with Git");
  const [minutes, setMinutes] = useState(data.profile.dailyGoalMinutes || 20);
  const localT = (key: MessageKey) => translate(language, key);

  function start() {
    onProfileChange({ displayName: name.trim() || (language === "fa" ? "دوست گرامی" : "Learner"), language, themeFamily: family, themeMode: mode, learningGoal: goal, dailyGoalMinutes: minutes, setupComplete: true });
    onFinish();
  }

  return <main className="welcome-screen" dir={language === "fa" ? "rtl" : "ltr"}>
    <div className="welcome-grid-glow" />
    <div className="welcome-visual">
      <div className="welcome-mark"><Icon name="branch" size={25} /></div>
      <div className="welcome-brand"><span>GITHUB</span><strong>ZERO TO PRO</strong></div>
      <div className="welcome-branch-art" aria-hidden="true">
        <svg viewBox="0 0 440 370" fill="none">
          <path d="M87 42v218c0 34 28 62 62 62h196" className="art-line art-line-main" />
          <path d="M87 131h88c35 0 62 28 62 62v35c0 35 28 63 62 63h46" className="art-line art-line-branch" />
          <path d="M87 214h72" className="art-line art-line-soft" />
          <circle cx="87" cy="42" r="11" className="art-node art-node-one" /><circle cx="87" cy="131" r="11" className="art-node art-node-two" />
          <circle cx="87" cy="214" r="11" className="art-node art-node-three" /><circle cx="345" cy="322" r="11" className="art-node art-node-four" />
          <circle cx="345" cy="291" r="11" className="art-node art-node-two" />
        </svg>
        <div className="welcome-art-caption"><span>01</span><i /><span>BUILD A BETTER HISTORY</span></div>
      </div>
      <p className="welcome-quote">"Small, clear changes make a strong history."</p>
      <div className="welcome-offline"><span className="online-dot" />{localT("offline")}</div>
    </div>
    <section className="welcome-form-side">
      <div className="welcome-mobile-brand"><div className="welcome-mark"><Icon name="branch" size={23} /></div><strong>GITHUB ZERO TO PRO</strong></div>
      <div className="welcome-step">A PERSONAL LEARNING SPACE <span>01 / 01</span></div>
      <h1>{localT("welcome")}</h1>
      <p className="welcome-copy">{localT("welcomeBody")}</p>

      <div className="setup-group">
        <label htmlFor="display-name">{localT("displayName")}</label>
        <input id="display-name" className="text-input" value={name} onChange={(event) => setName(event.target.value)} placeholder={language === "fa" ? "مثلاً نازنین" : "For example, Alex"} maxLength={36} />
      </div>

      <div className="setup-two-col">
        <div className="setup-group">
          <label>{localT("language")}</label>
          <div className="segmented-control">
            <button className={language === "en" ? "selected" : ""} onClick={() => setLanguage("en")}>{localT("english")}</button>
            <button className={language === "fa" ? "selected" : ""} onClick={() => setLanguage("fa")}>{localT("persian")}</button>
          </div>
        </div>
        <div className="setup-group">
          <label>{localT("dailyTime")}</label>
          <div className="segmented-control time-control">
            {[10, 20, 30].map((value) => <button key={value} className={minutes === value ? "selected" : ""} onClick={() => setMinutes(value)}>{value}<small>m</small></button>)}
          </div>
        </div>
      </div>

      <div className="setup-group">
        <label>{localT("goal")}</label>
        <select className="text-input select-input" value={goal} onChange={(event) => setGoal(event.target.value)}>
          <option value="Build confidence with Git">{language === "fa" ? "با اطمینان از گیت استفاده کنم" : "Build confidence with Git"}</option>
          <option value="Collaborate on a team">{language === "fa" ? "در یک تیم همکاری کنم" : "Collaborate on a team"}</option>
          <option value="Contribute to open source">{language === "fa" ? "در متن‌باز مشارکت کنم" : "Contribute to open source"}</option>
          <option value="Prepare for a developer role">{language === "fa" ? "برای نقش توسعه‌دهنده آماده شوم" : "Prepare for a developer role"}</option>
        </select>
      </div>

      <div className="setup-group">
        <div className="theme-label-line"><label>{localT("theme")}</label><div className="mode-switch"><button className={mode === "dark" ? "active" : ""} onClick={() => setMode("dark")} aria-label="Dark mode"><Icon name="moon" size={14} /></button><button className={mode === "light" ? "active" : ""} onClick={() => setMode("light")} aria-label="Light mode"><Icon name="sun" size={14} /></button></div></div>
        <div className="theme-picker">
          {(Object.keys(themeNames) as ThemeFamily[]).map((key) => <button key={key} aria-label={themeNames[key][language]} title={themeNames[key][language]} className={`theme-swatch ${family === key ? "selected" : ""}`} onClick={() => setFamily(key)} style={{ "--swatch-bg": themeNames[key].colors[0], "--swatch-accent": themeNames[key].colors[1], "--swatch-secondary": themeNames[key].colors[2] } as React.CSSProperties}><span /><span /><span /></button>)}
        </div>
        <div className="theme-name-line">{themeNames[family][language]}</div>
      </div>

      <button className="button button-primary welcome-submit" onClick={start}>{localT("start")}<Icon name={language === "fa" ? "arrow" : "arrow"} size={18} /></button>
      <div className="welcome-privacy"><Icon name="shield" size={14} />Your profile and progress stay on this device. No account required.</div>
      <div className="credit-line"><bdi className="credit" dir="ltr">Built and made by Arin</bdi></div>
    </section>
  </main>;
}

export function DashboardPage({ data, t, onNavigate, onChooseLesson }: Pick<AcademyPageProps, "data" | "t" | "onNavigate" | "onChooseLesson">) {
  const language = data.profile.language;
  const essentialLessons = course.flatMap((level) => level.modules.flatMap((module) => module.lessons)).filter((item) => item.label === "ESSENTIAL");
  const completedCore = essentialLessons.filter((item) => data.learning.completedLessons.includes(item.id)).length;
  const core = Math.round((completedCore / essentialLessons.length) * 100);
  const extraLessons = course.flatMap((level) => level.modules.flatMap((module) => module.lessons)).filter((item) => item.label !== "ESSENTIAL");
  const completedExtra = extraLessons.filter((item) => data.learning.completedLessons.includes(item.id)).length;
  const extra = Math.round((completedExtra / Math.max(extraLessons.length, 1)) * 100);
  const next = essentialLessons.find((item) => !data.learning.completedLessons.includes(item.id)) ?? essentialLessons[essentialLessons.length - 1];
  const achieved = data.learning.achievements;
  const activity = [...data.learning.activity].slice(0, 4);
  const levelOneDone = essentialLessons.filter((item) => item.id.startsWith("git-vs-") || item.id.startsWith("terminal-") || item.id.startsWith("git-identity") || item.id.startsWith("repository-") || item.id.startsWith("staging-") || item.id.startsWith("commit-") || item.id.startsWith("git-diff") || item.id.startsWith("branches-first") || item.id.startsWith("remote-") || item.id.startsWith("beginner-")).every((item) => data.learning.completedLessons.includes(item.id));

  return <div className="page-body dashboard-page">
    <section className="dashboard-hero">
      <div className="dashboard-hero-copy">
        <div className="hero-kicker"><span className="kicker-mark"><Icon name="spark" size={14} /></span>GITHUB ZERO TO PRO <span className="kicker-divider">/</span> LEARN BY DOING</div>
        <h1>{t("greeting")}, <span>{data.profile.displayName || (language === "fa" ? "دوست گرامی" : "Learner")}</span><br /><em>Make every change make sense.</em></h1>
        <p>From your first commit to workflows trusted by a team. Practice safely in one connected Git workspace.</p>
        <div className="hero-actions"><button className="button button-primary" onClick={() => onChooseLesson(next.id)}>{t("continue")}<Icon name="arrow" size={17} /></button><button className="button button-quiet" onClick={() => onNavigate("curriculum")}>{t("allLevels")}<Icon name="chevron" size={16} /></button></div>
        <div className="hero-trust-line"><span className="online-dot" />Offline-first <i /> No account <i /> Safe Git simulator</div>
      </div>
      <div className="hero-art" aria-label="A branching commit graph illustration">
        <svg viewBox="0 0 440 340" fill="none" role="img">
          <defs><linearGradient id="heroLine" x1="50" y1="90" x2="400" y2="280" gradientUnits="userSpaceOnUse"><stop stopColor="var(--accent)" /><stop offset="1" stopColor="var(--accent-2)" /></linearGradient></defs>
          <path d="M82 42v210c0 29 24 53 53 53h224" stroke="var(--line)" strokeWidth="3" />
          <path d="M82 117h98c30 0 54 24 54 54v38c0 30 24 54 54 54h71" stroke="url(#heroLine)" strokeWidth="3" className="branch-draw" />
          <path d="M82 190h67" stroke="var(--line)" strokeWidth="3" />
          <circle cx="82" cy="42" r="10" fill="var(--accent)" className="graph-pulse" /><circle cx="82" cy="117" r="10" fill="var(--accent-2)" />
          <circle cx="82" cy="190" r="10" fill="var(--surface-2)" stroke="var(--muted)" strokeWidth="2" /><circle cx="82" cy="252" r="10" fill="var(--surface-2)" stroke="var(--muted)" strokeWidth="2" />
          <circle cx="361" cy="263" r="10" fill="var(--accent)" /><circle cx="361" cy="305" r="10" fill="var(--accent-2)" />
          <circle cx="234" cy="171" r="4" fill="var(--accent-2)" /><circle cx="288" cy="263" r="4" fill="var(--accent)" />
        </svg>
        <div className="hero-art-label label-commit"><span className="mono">c7a1d30</span><i /> starter commit</div>
        <div className="hero-art-label label-branch"><Icon name="branch" size={13} /> feature-work</div>
        <div className="hero-art-caption">A HISTORY YOU CAN FOLLOW</div>
      </div>
    </section>

    <section className="progress-overview" aria-label="Learning progress">
      <div className="progress-section-title"><div><span className="eyebrow">YOUR LEARNING</span><h2>Small steps. Real fluency.</h2></div><button className="text-action" onClick={() => onNavigate("roadmap")}>{t("roadmap")}<Icon name="arrow" size={15} /></button></div>
      <div className="progress-columns">
        <LearnProgress value={core} label={t("coreProgress")} detail={`${completedCore} / ${essentialLessons.length} ${t("lessons")} · Essential knowledge and skills`} />
        <LearnProgress value={extra} label={t("extraProgress")} detail={`${completedExtra} / ${extraLessons.length} ${t("lessons")} · Deep dives and optional workflows`} />
        <div className="xp-progress"><div className="xp-orb"><Icon name="zap" size={19} /></div><div><strong>{data.learning.xp}</strong><span>{t("xp")}</span><small>Earn XP as you practice</small></div></div>
      </div>
    </section>

    <section className="dashboard-lower">
      <div className="roadmap-preview">
        <div className="section-heading-inline"><div><span className="eyebrow">FIVE LEVELS</span><h2>{t("yourPath")}</h2></div><span className="level-count">05</span></div>
        <div className="level-rail">
          {course.map((level) => {
            const items = level.modules.flatMap((module) => module.lessons);
            const done = items.filter((item) => data.learning.completedLessons.includes(item.id)).length;
            const levelActive = done > 0 || level.id === 1;
            return <button className={`level-rail-row ${levelActive ? "level-current" : ""}`} key={level.id} onClick={() => onNavigate("curriculum")}>
              <span className="level-number" style={{ "--level-color": level.color } as React.CSSProperties}>{done === items.length && done > 0 ? <Icon name="check" size={16} /> : `0${level.id}`}</span>
              <span className="level-row-name"><strong>{localized(level.title, language)}</strong><small>{localized(level.subtitle, language)}</small></span>
              <span className="level-row-completion">{done ? `${done}/${items.length}` : localized({ en: "Start here", fa: "شروع کنید" }, language)}</span><Icon name="chevron" size={16} className="row-chevron" />
            </button>;
          })}
        </div>
        {levelOneDone && <div className="milestone-note"><span className="milestone-icon"><Icon name="checkCircle" size={17} /></span><p><strong>{language === "fa" ? "دانش پایه را دارید." : "You have the essentials."}</strong> {t("levelOneNote")}</p></div>}
      </div>
      <aside className="activity-panel">
        <div className="section-heading-inline"><div><span className="eyebrow">YOUR PRACTICE</span><h2>{t("thisWeek")}</h2></div><span className="activity-icon"><Icon name="activity" size={18} /></span></div>
        <div className="activity-metrics"><div><strong>{data.learning.completedLessons.length}</strong><span>{t("completed")} {t("lessons")}</span></div><div><strong>{data.learning.commandCount}</strong><span>Commands tried</span></div></div>
        <div className="activity-list">
          {activity.length ? activity.map((item) => <div className="activity-item" key={item.id}><span className={`activity-dot activity-${item.kind}`} /><div><span>{item.label}</span><small>{new Intl.DateTimeFormat(language === "fa" ? "fa-IR" : "en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(item.timestamp))}</small></div></div>) : <p className="empty-copy">{t("noActivity")}</p>}
        </div>
        <button className="text-action" onClick={() => onNavigate("revision")}>{t("revision")}<Icon name="arrow" size={15} /></button>
        <div className="achievements-peek"><div><Icon name="trophy" size={17} /><strong>{t("achievements")}</strong></div><span>{achieved.length} / 5</span></div>
      </aside>
    </section>
  </div>;
}

export function CurriculumPage({ data, t, onChooseLesson, onNavigate }: Pick<AcademyPageProps, "data" | "t" | "onChooseLesson" | "onNavigate">) {
  const language = data.profile.language;
  const all = course.flatMap((level) => level.modules.flatMap((module) => module.lessons));
  const essential = all.filter((item) => item.label === "ESSENTIAL");
  const coreDone = essential.filter((item) => data.learning.completedLessons.includes(item.id)).length;
  const [expanded, setExpanded] = useState<number>(course.find((level) => level.modules.some((module) => module.lessons.some((item) => !data.learning.completedLessons.includes(item.id))))?.id ?? 1);

  return <div className="page-body curriculum-page">
    <PageHeading eyebrow={language === "fa" ? "مسیر یادگیری" : "THE ACADEMY"} title={t("curriculum")} description={language === "fa" ? "از نخستین کامیت تا گردش‌کار حرفه‌ای، هر گام با تمرین و بازخورد همراه است." : "From your first commit to a professional workflow, every step pairs a concept with practice."} icon="bookOpen" />
    <div className="curriculum-summary"><div className="curriculum-summary-copy"><span className="eyebrow">CORE CURRICULUM</span><h2>{coreDone} <small>/ {essential.length}</small> {language === "fa" ? "درس ضروری تکمیل‌شده" : "essential lessons completed"}</h2><p>{language === "fa" ? "محتوای اختیاری را بدون مسدودشدن پیشرفت اصلی رد کنید." : "Skip optional deep dives without blocking your core progress."}</p></div><LearnProgress value={Math.round(coreDone / essential.length * 100)} label={t("coreProgress")} detail={`${coreDone} / ${essential.length}`} /></div>
    <div className="level-list">
      {course.map((level) => {
        const lessons = level.modules.flatMap((module) => module.lessons);
        const completed = lessons.filter((item) => data.learning.completedLessons.includes(item.id)).length;
        const isExpanded = expanded === level.id;
        return <section className={`level-block ${isExpanded ? "expanded" : ""}`} key={level.id}>
          <button className="level-block-head" onClick={() => setExpanded(isExpanded ? 0 : level.id)} aria-expanded={isExpanded}>
            <span className="level-big-number" style={{ "--level-color": level.color } as React.CSSProperties}>0{level.id}</span>
            <span className="level-title-group"><span className="eyebrow">LEVEL 0{level.id} <i /> {completed}/{lessons.length} {t("lessons")}</span><strong>{localized(level.title, language)}</strong><small>{localized(level.subtitle, language)}</small></span>
            <span className="level-progress-mini"><i style={{ width: `${lessons.length ? completed / lessons.length * 100 : 0}%`, background: level.color }} /></span><Icon name="chevron" size={18} className={isExpanded ? "rotate-chevron" : ""} />
          </button>
          {isExpanded && <div className="module-list">
            {level.modules.map((module) => <div className="module-block" key={module.id}>
              <h3>{localized(module.title, language)}</h3>
              {module.lessons.map((item, index) => {
                const done = data.learning.completedLessons.includes(item.id);
                return <button className={`lesson-row ${done ? "is-done" : ""}`} key={item.id} onClick={() => onChooseLesson(item.id)}>
                  <span className="lesson-index">{done ? <Icon name="check" size={14} /> : String(index + 1).padStart(2, "0")}</span>
                  <span className="lesson-row-copy"><strong>{localized(item.title, language)}</strong><small>{localized(item.summary, language)}</small></span>
                  <LabelBadge label={item.label} language={language} />
                  <Icon name="chevron" size={16} className="row-chevron" />
                </button>;
              })}
            </div>)}
            {level.id === 1 && <div className="level-completion-note"><Icon name="sparkles" size={18} /><div><strong>{language === "fa" ? "پایان سطح مقدماتی" : "Level 1 is enough to begin."}</strong><p>{t("levelOneNote")}</p></div></div>}
          </div>}
        </section>;
      })}
    </div>
    <div className="capstone-link-row"><div><span className="eyebrow">PRACTICE ACROSS THE ACADEMY</span><strong>{language === "fa" ? "همه‌چیز را در یک فضای کاری مشترک به‌کار بگیرید." : "Bring every skill into one shared workspace."}</strong></div><button className="button button-secondary" onClick={() => onNavigate("terminal")}>{t("tryIt")}<Icon name="arrow" size={16} /></button></div>
  </div>;
}

export function LessonPage({ data, t, lessonId, onChooseLesson, onNavigate, onCompleteLesson, onBookmark, onRun }: Pick<AcademyPageProps, "data" | "t" | "onChooseLesson" | "onNavigate" | "onCompleteLesson" | "onBookmark" | "onRun"> & { lessonId: string }) {
  const language = data.profile.language;
  const item = findLesson(lessonId) ?? course[0].modules[0].lessons[0];
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [hint, setHint] = useState(false);
  const complete = data.learning.completedLessons.includes(item.id);
  const all = course.flatMap((level) => level.modules.flatMap((module) => module.lessons));
  const currentIndex = all.findIndex((lessonItem) => lessonItem.id === item.id);
  const nextLesson = all[currentIndex + 1];
  const title = localized(item.title, language);
  const correct = submitted && selected === item.answerIndex;
  const bookmarked = data.learning.bookmarks.includes(`lesson:${item.id}`);
  const segments = item.explanation[language].split(/(?<=\.)\s+/);

  return <div className="page-body lesson-page">
    <div className="lesson-topbar"><button className="back-link" onClick={() => onNavigate("curriculum")}><Icon name="arrow" size={15} className="back-arrow" />{t("back")}</button><button className={`icon-button bookmark-control ${bookmarked ? "saved" : ""}`} aria-label={bookmarked ? t("bookmarked") : t("bookmark")} onClick={() => onBookmark(`lesson:${item.id}`)}><Icon name="bookmark" size={17} /><span>{bookmarked ? t("bookmarked") : t("bookmark")}</span></button></div>
    <div className="lesson-layout">
      <article className="lesson-main-content">
        <div className="lesson-meta"><span className="lesson-level-mark">LEVEL {String(course.find((level) => level.modules.some((module) => module.lessons.some((entry) => entry.id === item.id)))?.id ?? 1).padStart(2, "0")}</span><LabelBadge label={item.label} language={language} /><span className="lesson-time"><Icon name="clock" size={13} /> 5 MIN</span></div>
        <h1>{title}</h1>
        <p className="lesson-deck">{localized(item.summary, language)}</p>
        <div className="lesson-explanation">
          <div className="lesson-section-marker"><span>01</span><i /></div>
          <div className="lesson-copy"><h2>{language === "fa" ? "مفهوم اصلی" : "The idea"}</h2>
            {segments.map((paragraph, index) => <p key={`${item.id}-${index}`}>{paragraph.split(/(`[^`]+`)/g).map((part, partIndex) => part.startsWith("`") && part.endsWith("`") ? <code key={partIndex} dir="ltr">{part.slice(1, -1)}</code> : <span key={partIndex}>{part}</span>)}</p>)}
          </div>
        </div>
        {item.command && <div className="lesson-command-example"><div><span className="eyebrow">TRY IT YOURSELF</span><p>{language === "fa" ? "این فرمان فقط در شبیه‌ساز داخلی اجرا می‌شود." : "This command runs only inside the built-in simulator."}</p></div><button className="command-snippet" onClick={() => onRun(item.command!)} dir="ltr"><code>{item.command}</code><Icon name="play" size={14} /></button></div>}
        <section className="knowledge-check">
          <div className="quiz-title"><span className="quiz-index">02</span><div><span className="eyebrow">QUICK CHECK</span><h2>{t("check")}</h2></div><Icon name="sparkles" size={20} /></div>
          <p className="quiz-question">{localized(item.question, language)}</p>
          <div className="quiz-options">
            {item.answers.map((answer, index) => <button key={index} className={`quiz-option ${selected === index ? "selected" : ""} ${submitted && index === item.answerIndex ? "answer-correct" : ""} ${submitted && selected === index && index !== item.answerIndex ? "answer-wrong" : ""}`} onClick={() => { setSelected(index); setSubmitted(false); }}><span className="answer-index">{String.fromCharCode(65 + index)}</span><span>{localized(answer, language)}</span>{submitted && index === item.answerIndex && <Icon name="checkCircle" size={17} />}</button>)}
          </div>
          {submitted && <div className={`quiz-feedback ${correct ? "feedback-correct" : "feedback-wrong"}`}><Icon name={correct ? "checkCircle" : "help"} size={17} />{correct ? t("correct") : t("incorrect")}</div>}
          <div className="quiz-actions">
            {!submitted || !correct ? <button className="button button-primary" disabled={selected === null} onClick={() => { setSubmitted(true); onCompleteLesson(item, selected === item.answerIndex); }}>{language === "fa" ? "بررسی پاسخ" : "Check answer"}<Icon name="arrow" size={15} /></button> : <button className="button button-primary" onClick={() => onCompleteLesson(item, true)}>{complete ? t("completed") : t("markComplete")}<Icon name="check" size={16} /></button>}
            {!hint ? <button className="text-action subtle-action" onClick={() => setHint(true)}><Icon name="help" size={15} />{t("showHint")}</button> : <p className="hint-copy"><Icon name="spark" size={15} />{language === "fa" ? "به این فکر کنید که این مفهوم کدام بخش از تاریخچه یا فایل‌ها را تغییر می‌دهد." : "Think about which part of your history or files this concept changes."}</p>}
          </div>
          {correct && !complete && <div className="lesson-xp-toast"><span className="xp-mini"><Icon name="zap" size={15} /></span>+40 XP <span>{language === "fa" ? "برای یادگیری ماندگار" : "for a concept that sticks"}</span></div>}
        </section>
        {nextLesson && <button className="next-lesson-row" onClick={() => onChooseLesson(nextLesson.id)}><span><small>{t("next")}</small><strong>{localized(nextLesson.title, language)}</strong></span><span className="next-icon"><Icon name="arrow" size={17} /></span></button>}
      </article>
      <aside className="lesson-aside">
        <div className="lesson-aside-line"><span className="eyebrow">YOUR NOTES</span><span className="aside-spark"><Icon name="spark" size={16} /></span></div>
        <h3>{language === "fa" ? "یک ایده را با خود ببرید." : "One idea to carry with you."}</h3>
        <p>{localized(item.summary, language)}</p>
        <div className="aside-divider" />
        <span className="eyebrow">CONNECTED TO</span>
        <button className="aside-tool-link" onClick={() => onNavigate("repository")}><Icon name="layers" size={16} />{t("repository")}<Icon name="chevron" size={15} /></button>
        <button className="aside-tool-link" onClick={() => onNavigate("github")}><Icon name="github" size={16} />{t("github")}<Icon name="chevron" size={15} /></button>
      </aside>
    </div>
  </div>;
}

interface TerminalLine {
  id: string;
  command?: string;
  output: string[];
  ok: boolean;
  hint?: string;
  system?: string;
}

const quickCommands = ["git status", "git add .", "git commit -m \"Describe change\"", "git log --oneline", "git branch", "git diff"];

export function TerminalPage({ data, t, onRun, onResetSandbox, onNavigate }: Pick<AcademyPageProps, "data" | "t" | "onRun" | "onResetSandbox" | "onNavigate">) {
  const language = data.profile.language;
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<TerminalLine[]>([
    { id: "intro", ok: true, output: [], system: language === "fa" ? "به محیط تمرینی tiny-notes خوش آمدید. این ترمینال شبیه‌سازی‌شده است؛ فرمان‌ها هرگز روی سیستم‌عامل شما اجرا نمی‌شوند." : "Welcome to the tiny-notes practice workspace. This terminal is simulated; commands never run on your operating system." },
    { id: "status", command: "git status", ok: true, output: ["On branch main", "nothing to commit, working tree clean"] },
  ]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showHints, setShowHints] = useState(true);
  const [showPractice, setShowPractice] = useState(false);
  const [challengeDone, setChallengeDone] = useState(false);
  const root = useMemo(() => lines.length, [lines]);

  function execute(command = input) {
    const normalized = command.trim();
    if (!normalized) return;
    const result = onRun(normalized);
    if (result.clear) {
      setLines([]);
      setInput("");
      return;
    }
    setLines((current) => [...current, { id: `${Date.now()}-${Math.random()}`, command: normalized, output: result.output, ok: result.ok, hint: result.hint }]);
    setCommandHistory((current) => [normalized, ...current]);
    setHistoryIndex(-1);
    setInput("");
    const currentBranch = result.repository.currentBranch;
    if (currentBranch.includes("feature") && normalized.startsWith("git switch") && !result.ok) setChallengeDone(false);
    if (normalized.includes("feature") && normalized.startsWith("git switch -c") && result.ok) setChallengeDone(true);
  }

  function clearOutput() {
    setLines([]);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    execute();
  }

  const currentChanges = getFileChanges(data.repository);

  return <div className="page-body terminal-page">
    <PageHeading eyebrow="PRACTICE SPACE / 01" title={t("terminal")} description={language === "fa" ? "فرمان‌ها را در یک محیط امن اجرا کنید؛ نتیجه در مخزن تصویری و محیط گیت‌هاب هم دیده می‌شود." : "Try commands in a safe sandbox. Results appear in the visual repository and GitHub workspace too."} icon="terminal" />
    <div className="simulator-connection"><span className="connection-node"><Icon name="terminal" size={15} /></span><i /><span className="connection-node"><Icon name="layers" size={15} /></span><i /><span className="connection-node"><Icon name="github" size={15} /></span><span className="connection-copy">{language === "fa" ? "وضعیت مشترک: ترمینال ← مخزن ← گیت‌هاب" : "One shared state: terminal ↔ repository ↔ GitHub"}</span><span className="connected-status"><i />{language === "fa" ? "همگام" : "SYNCED"}</span></div>
    <div className="terminal-layout">
      <section className="terminal-window" aria-label="Simulated Git terminal">
        <div className="terminal-titlebar"><div className="terminal-window-dots"><i /><i /><i /></div><span className="terminal-title"><Icon name="terminal" size={14} /> learner@academy: /workspace/{data.repository.name}</span><button className="terminal-small-action" onClick={clearOutput}>{t("clear")}</button><button className="terminal-small-action danger-small" onClick={() => { if (window.confirm(language === "fa" ? "وضعیت مشترک مخزن را به نسخه آغازین برگردانم؟" : "Reset the shared repository to its starter state?")) onResetSandbox(); }}>{t("reset")}</button></div>
        <div className="terminal-screen" key={root}>
          {lines.map((line) => <div className="terminal-output-block" key={line.id}>
            {line.system ? <div className="terminal-system-line"><span className="terminal-info-dot">i</span>{line.system}</div> : <>
              {line.command && <div className="terminal-command-row" dir="ltr"><span className="terminal-prompt">❯</span><span className="terminal-command-text">{line.command}</span></div>}
              {line.output.length > 0 && <pre className={`terminal-result ${line.ok ? "" : "terminal-error"}`} dir="ltr">{line.output.join("\n")}</pre>}
              {line.hint && <div className="terminal-hint"><Icon name="spark" size={13} /><span>{line.hint}</span></div>}
            </>}
          </div>)}
        </div>
        <form className="terminal-input-row" onSubmit={handleSubmit} dir="ltr">
          <span className="terminal-prompt">❯</span><input autoComplete="off" spellCheck={false} value={input} onChange={(event) => setInput(event.target.value)} placeholder={t("commandPlaceholder")} aria-label={t("commandPlaceholder")} onKeyDown={(event) => {
            if (event.key === "ArrowUp") { event.preventDefault(); const next = Math.min(commandHistory.length - 1, historyIndex + 1); setHistoryIndex(next); setInput(commandHistory[next] ?? input); }
            if (event.key === "ArrowDown") { event.preventDefault(); const next = Math.max(-1, historyIndex - 1); setHistoryIndex(next); setInput(next < 0 ? "" : commandHistory[next]); }
          }} /><button type="submit" className="terminal-submit" aria-label={t("run")}><Icon name="arrow" size={16} /></button>
        </form>
        <div className="terminal-footnote"><Icon name="shield" size={13} />{t("terminalNotice")}<span>{data.repository.currentBranch}</span></div>
      </section>
      <aside className="terminal-guide">
        <div className="guide-panel-head"><div><span className="eyebrow">YOUR WORKSPACE</span><h3>{data.repository.name}</h3></div><button className={`mini-toggle ${showHints ? "on" : ""}`} aria-label="Toggle hints" onClick={() => setShowHints((value) => !value)}><span /></button></div>
        <div className="guide-branch-status"><span className="branch-chip"><Icon name="branch" size={13} />{data.repository.currentBranch}</span><span>{data.repository.commits.length} commits</span></div>
        <div className="guide-file-status">
          <div><span className="file-status-icon"><Icon name="file" size={14} /></span><strong>{Object.keys(data.repository.files).length}</strong><small>{t("files")}</small></div>
          <div><span className="file-status-icon staged-icon"><Icon name="check" size={14} /></span><strong>{data.repository.staging.length}</strong><small>{t("staging")}</small></div>
          <div><span className="file-status-icon dirty-icon"><Icon name="edit" size={14} /></span><strong>{currentChanges.modified.length + currentChanges.untracked.length + currentChanges.deleted.length}</strong><small>{t("workingTree")}</small></div>
        </div>
        {showHints && <div className="practice-callout"><span className="callout-icon"><Icon name="spark" size={16} /></span><div><strong>{language === "fa" ? "تمرین هدایت‌شده" : "Guided practice"}</strong><p>{language === "fa" ? "یک شاخه جدید بسازید تا تغییر را جدا از main نگه دارید." : "Create a feature branch to keep your next change separate from main."}</p><button className="callout-command" onClick={() => execute("git switch -c feature/note-delete")} dir="ltr"><code>git switch -c feature/note-delete</code><Icon name="arrow" size={13} /></button>{challengeDone && <small className="challenge-success"><Icon name="checkCircle" size={13} />{language === "fa" ? "شاخه ساخته شد؛ عالی!" : "Branch created. Nice work."}</small>}</div></div>}
        <button className="guide-expand" onClick={() => setShowPractice((value) => !value)}><span><Icon name="help" size={15} />{language === "fa" ? "تمرین مستقل" : "Independent challenge"}</span><Icon name={showPractice ? "close" : "plus"} size={15} /></button>
        {showPractice && <div className="independent-challenge"><span className="eyebrow">YOUR CHALLENGE</span><p>{language === "fa" ? "یک فایل را ویرایش کنید، فقط همان فایل را آماده کنید و کامیتی با پیام روشن بسازید." : "Edit one file, stage only that file, and create a commit with a clear message."}</p><button className="text-action" onClick={() => onNavigate("repository")}>{language === "fa" ? "رفتن به ویرایشگر فایل" : "Open the file editor"}<Icon name="arrow" size={14} /></button></div>}
        <div className="quick-command-list"><span className="eyebrow">QUICK COMMANDS</span>{quickCommands.map((command) => <button key={command} dir="ltr" onClick={() => execute(command)}><code>{command}</code><Icon name="arrow" size={13} /></button>)}</div>
        <div className="terminal-history-help"><Icon name="clock" size={14} /><span>{language === "fa" ? "برای مرور تاریخچه فرمان‌ها از کلیدهای بالا و پایین استفاده کنید." : "Use the up and down arrow keys to recall command history."}</span></div>
      </aside>
    </div>
  </div>;
}

function CommitGraph({ repository, language }: { repository: RepositoryState; language: Language }) {
  const commits = [...repository.commits].reverse().slice(0, 8);
  const visibleIds = new Set(commits.map((commit) => commit.id));
  const positions = new Map(commits.map((commit, index) => [commit.id, { x: commit.parentIds.length > 1 ? 80 : 48, y: 32 + index * 48 }]));
  return <div className="commit-graph-wrap">
    <svg className="commit-graph-lines" width="260" height={Math.max(80, commits.length * 48 + 12)} viewBox={`0 0 260 ${Math.max(80, commits.length * 48 + 12)}`} aria-hidden="true">
      {commits.flatMap((commit) => {
        const from = positions.get(commit.id)!;
        return commit.parentIds.filter((parent) => visibleIds.has(parent)).map((parent) => {
          const to = positions.get(parent)!;
          return <path key={`${commit.id}-${parent}`} d={`M${from.x} ${from.y} C${from.x} ${from.y + 18} ${to.x} ${to.y - 18} ${to.x} ${to.y}`} />;
        });
      })}
      {commits.map((commit) => { const point = positions.get(commit.id)!; return <circle key={commit.id} cx={point.x} cy={point.y} r="5.5" className={repository.branches[repository.currentBranch] === commit.id ? "current-commit-node" : "commit-node"} />; })}
    </svg>
    <div className="commit-graph-entries">
      {commits.map((commit) => {
        const refs = Object.entries(repository.branches).filter(([, id]) => id === commit.id).map(([name]) => name);
        const tagRefs = Object.entries(repository.tags).filter(([, id]) => id === commit.id).map(([name]) => name);
        return <div className="commit-graph-entry" key={commit.id}>
          <div className="commit-entry-main"><strong>{commit.message}</strong><small className="mono">{commit.id.slice(0, 7)} <i /> {new Date(commit.timestamp).toLocaleDateString(language === "fa" ? "fa-IR" : "en-US", { month: "short", day: "numeric" })}</small></div>
          <div className="commit-refs">{refs.map((name) => <span className={name === repository.currentBranch ? "branch-ref current-ref" : "branch-ref"} key={name}>{name === repository.currentBranch && <Icon name="branch" size={11} />}{name}</span>)}{tagRefs.map((name) => <span className="tag-ref" key={name}><Icon name="tag" size={10} />{name}</span>)}{commit.parentIds.length > 1 && <span className="merge-ref">MERGE</span>}</div>
        </div>;
      })}
    </div>
    {!commits.length && <p className="empty-copy">{language === "fa" ? "هنوز کامیتی وجود ندارد." : "No commits yet."}</p>}
  </div>;
}

export function RepositoryPage({ data, t, onRun, onRepositoryChange, onNavigate }: Pick<AcademyPageProps, "data" | "t" | "onRun" | "onRepositoryChange" | "onNavigate">) {
  const repo = data.repository;
  const language = data.profile.language;
  const [selectedFile, setSelectedFile] = useState(Object.keys(repo.files).includes("README.md") ? "README.md" : Object.keys(repo.files)[0] ?? "");
  const [draft, setDraft] = useState(repo.files[selectedFile] ?? "");
  const [newFileName, setNewFileName] = useState("");
  const [commitMessage, setCommitMessage] = useState("");
  const [showNewFile, setShowNewFile] = useState(false);
  const files = Object.keys(repo.files).sort();
  const changes = getFileChanges(repo);
  const isDirty = draft !== (repo.files[selectedFile] ?? "");

  function selectFile(path: string) {
    setSelectedFile(path);
    setDraft(repo.files[path] ?? "");
  }

  function saveFile() {
    if (!selectedFile) return;
    const next = { ...repo, files: { ...repo.files, [selectedFile]: draft } };
    onRepositoryChange(next, `Edited ${selectedFile}`);
  }

  function createFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const path = newFileName.trim().replace(/^\/+/, "");
    if (!path || path in repo.files) return;
    onRepositoryChange({ ...repo, files: { ...repo.files, [path]: "" } }, `Created ${path}`);
    setSelectedFile(path);
    setDraft("");
    setNewFileName("");
    setShowNewFile(false);
  }

  const statusFor = (path: string) => repo.conflicts.includes(path) ? "conflict" : repo.staging.includes(path) ? "staged" : changes.untracked.includes(path) ? "new" : changes.modified.includes(path) ? "modified" : "";

  return <div className="page-body repository-page">
    <PageHeading eyebrow="ONE SHARED REPOSITORY" title={t("repository")} description={language === "fa" ? "هر ویرایش، آماده‌سازی، کامیت و تغییر شاخه در همه شبیه‌سازها مشترک است." : "Every edit, staged change, commit, and branch switch is shared across all simulators."} icon="layers" />
    <div className="simulator-connection compact-connection"><span className="connection-node"><Icon name="terminal" size={14} /></span><i /><span className="connection-node"><Icon name="layers" size={14} /></span><i /><span className="connection-node"><Icon name="github" size={14} /></span><span className="connected-status"><i />{language === "fa" ? "یک مخزن مشترک" : "ONE REPOSITORY"}</span><button className="text-action" onClick={() => onNavigate("terminal")}>{language === "fa" ? "ترمینال" : "Open terminal"}<Icon name="arrow" size={14} /></button></div>
    <div className="repo-workspace">
      <aside className="repo-explorer">
        <div className="repo-explorer-head"><span className="eyebrow">{t("files").toUpperCase()}</span><button className="icon-button add-file-button" onClick={() => setShowNewFile((value) => !value)} aria-label={t("addFile")}><Icon name="plus" size={16} /></button></div>
        {showNewFile && <form className="new-file-form" onSubmit={createFile}><input autoFocus value={newFileName} onChange={(event) => setNewFileName(event.target.value)} placeholder="notes.txt" aria-label={t("addFile")} dir="ltr" /><button type="submit"><Icon name="check" size={14} /></button></form>}
        <div className="file-tree-root"><Icon name="chevron" size={13} className="expanded-chevron" />{repo.name}</div>
        <div className="file-tree-list">{files.map((path) => <button key={path} className={`file-tree-item ${path === selectedFile ? "selected" : ""}`} onClick={() => selectFile(path)}><Icon name={path.endsWith(".md") ? "book" : path.endsWith(".js") || path.endsWith(".css") ? "code" : "file"} size={15} /><span>{path}</span>{statusFor(path) && <i className={`file-change-mark mark-${statusFor(path)}`} />}</button>)}</div>
        <div className="repo-branch-picker"><span className="eyebrow">{t("branches").toUpperCase()}</span>{Object.keys(repo.branches).map((branch) => <button className={repo.currentBranch === branch ? "active-branch" : ""} key={branch} onClick={() => { onRun(`git switch ${branch}`); }}><Icon name="branch" size={14} />{branch}{repo.currentBranch === branch && <span className="branch-current-marker">CURRENT</span>}</button>)}
          <div className="create-branch-inline"><input id="new-branch-name" placeholder="feature/name" dir="ltr" /><button onClick={() => { const field = document.getElementById("new-branch-name") as HTMLInputElement | null; if (!field?.value.trim()) return; onRun(`git switch -c ${field.value.trim()}`); field.value = ""; }} aria-label={language === "fa" ? "ساخت شاخه" : "Create branch"}><Icon name="plus" size={15} /></button></div>
        </div>
      </aside>
      <div className="repo-main-column">
        <div className="repo-file-toolbar"><div><span className="eyebrow">WORKING TREE</span><strong dir="ltr">{selectedFile ? `${repo.name} / ${selectedFile}` : repo.name}</strong></div><div className="repo-file-toolbar-actions"><span className={`file-state-label ${statusFor(selectedFile) ? `state-${statusFor(selectedFile)}` : "state-clean"}`}>{statusFor(selectedFile) ? statusFor(selectedFile).toUpperCase() : t("clean").toUpperCase()}</span><button className="button button-small button-secondary" disabled={!isDirty} onClick={saveFile}>{t("save")}</button></div></div>
        {selectedFile ? <div className="editor-wrap"><div className="editor-gutter" aria-hidden="true">{draft.split("\n").map((_, index) => <span key={index}>{String(index + 1).padStart(2, "0")}</span>)}</div><textarea className="code-editor" dir="ltr" spellCheck={false} value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={`${t("edit")} ${selectedFile}`} /></div> : <div className="empty-editor"><Icon name="file" size={24} /><p>{language === "fa" ? "فایلی برای ویرایش انتخاب کنید." : "Select a file to begin editing."}</p></div>}
        <div className="repo-bottom-columns">
          <section className="staging-panel"><div className="repo-section-title"><div><span className="eyebrow">01 / INDEX</span><h3>{t("staging")}</h3></div><span className="count-badge">{repo.staging.length}</span></div>
            {repo.staging.length ? <div className="staged-list">{repo.staging.map((path) => <div className="staged-file" key={path}><span className="staged-check"><Icon name="check" size={13} /></span><code dir="ltr">{path}</code><button onClick={() => onRun(`git restore --staged ${path}`)} aria-label={`Unstage ${path}`}><Icon name="close" size={13} /></button></div>)}</div> : <p className="empty-copy">{language === "fa" ? "تغییری آماده نیست. از ترمینال git add را اجرا کنید." : "Nothing staged yet. Use git add in the terminal."}</p>}
            <button className="text-action" onClick={() => { onRun("git add ."); }}>{language === "fa" ? "آماده‌سازی همه تغییرها" : "Stage all changes"}<Icon name="arrow" size={14} /></button>
          </section>
          <section className="commit-create-panel"><div className="repo-section-title"><div><span className="eyebrow">02 / SAVE A SNAPSHOT</span><h3>{t("history")}</h3></div><span className="mono commit-current-id">{repo.branches[repo.currentBranch]?.slice(0, 7)}</span></div>
            <form onSubmit={(event) => { event.preventDefault(); if (!commitMessage.trim()) return; const result = onRun(`git commit -m "${commitMessage.replace(/"/g, "'")}"`); if (result.ok) setCommitMessage(""); }} className="commit-form"><input value={commitMessage} onChange={(event) => setCommitMessage(event.target.value)} placeholder={language === "fa" ? "پیام کوتاه و روشن بنویسید" : "Write a short, clear message"} /><button className="button button-primary button-small" type="submit" disabled={!repo.staging.length && !repo.pendingMerge}>{language === "fa" ? "کامیت" : "Commit"}<Icon name="arrow" size={14} /></button></form>
          </section>
        </div>
        <section className="repo-history-panel"><div className="repo-section-title"><div><span className="eyebrow">03 / BRANCHING STORY</span><h3>{language === "fa" ? "نقشه تاریخچه" : "Commit graph"}</h3></div><span className="history-caption">{Object.keys(repo.branches).length} {t("branches")} <i /> {repo.commits.length} commits</span></div><CommitGraph repository={repo} language={language} /></section>
      </div>
    </div>
  </div>;
}

type GitHubTab = "overview" | "code" | "branches" | "history" | "issues" | "milestones" | "discussions" | "pulls" | "releases" | "project" | "settings";

export function GitHubPage({ data, t, onRun, onRepositoryChange, onNavigate }: Pick<AcademyPageProps, "data" | "t" | "onRun" | "onRepositoryChange" | "onNavigate">) {
  const repo = data.repository;
  const language = data.profile.language;
  const [tab, setTab] = useState<GitHubTab>("overview");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueBody, setIssueBody] = useState("");
  const [issueMilestone, setIssueMilestone] = useState("");
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");
  const [discussionTitle, setDiscussionTitle] = useState("");
  const [discussionBody, setDiscussionBody] = useState("");
  const [pullTitle, setPullTitle] = useState("");
  const [pullBody, setPullBody] = useState("");
  const [pullSource, setPullSource] = useState(repo.currentBranch);
  const [showPullForm, setShowPullForm] = useState(false);
  const [selectedPull, setSelectedPull] = useState<number | null>(repo.github.pullRequests[0]?.id ?? null);
  const [reviewComment, setReviewComment] = useState("");
  const [releaseTitle, setReleaseTitle] = useState("");
  const [releaseTag, setReleaseTag] = useState("v1.0.0");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [collaborator, setCollaborator] = useState("");
  const [selectedCodeFile, setSelectedCodeFile] = useState("README.md");
  const tabs: { id: GitHubTab; label: string; icon: IconName; count?: number }[] = [
    { id: "overview", label: t("overviewTab"), icon: "home" }, { id: "code", label: t("codeTab"), icon: "code" },
    { id: "branches", label: t("branches"), icon: "branch", count: Object.keys(repo.branches).length },
    { id: "history", label: language === "fa" ? "تاریخچه" : "History", icon: "activity" },
    { id: "issues", label: t("issuesTab"), icon: "activity", count: repo.github.issues.filter((issue) => issue.state === "open").length },
    { id: "milestones", label: language === "fa" ? "نقاط عطف" : "Milestones", icon: "flag" },
    { id: "discussions", label: language === "fa" ? "گفتگوها" : "Discussions", icon: "bookOpen" },
    { id: "pulls", label: t("pullsTab"), icon: "merge", count: repo.github.pullRequests.filter((pull) => pull.state === "open").length },
    { id: "releases", label: language === "fa" ? "انتشارها" : "Releases", icon: "tag" },
    { id: "project", label: t("actionsTab"), icon: "layers" }, { id: "settings", label: t("settingsTab"), icon: "settings" },
  ];
  const selected = repo.github.pullRequests.find((pull) => pull.id === selectedPull) ?? repo.github.pullRequests[0];
  const markdown = repo.files["README.md"] ?? "# " + repo.name + "\n\nAdd your project notes here.";

  function update(next: RepositoryState, activity: string) {
    onRepositoryChange(next, activity);
  }

  function createIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!issueTitle.trim() || !repo.github.settings.allowIssues) return;
    const nextId = Math.max(0, ...repo.github.issues.map((issue) => issue.id)) + 1;
    update({ ...repo, github: { ...repo.github, issues: [{ id: nextId, title: issueTitle.trim(), body: issueBody.trim(), labels: ["triage"], milestone: issueMilestone || undefined, state: "open" }, ...repo.github.issues] } }, `Opened issue #${nextId}`);
    setIssueTitle(""); setIssueBody(""); setIssueMilestone(""); setShowIssueForm(false);
  }

  function createMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = milestoneTitle.trim();
    if (!title || repo.github.milestones.some((milestone) => milestone.title.toLowerCase() === title.toLowerCase())) return;
    const id = Math.max(0, ...repo.github.milestones.map((milestone) => milestone.id)) + 1;
    update({ ...repo, github: { ...repo.github, milestones: [...repo.github.milestones, { id, title, dueDate: milestoneDate || undefined }] } }, `Created milestone ${title}`);
    setMilestoneTitle(""); setMilestoneDate("");
  }

  function createDiscussion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!discussionTitle.trim()) return;
    const id = Math.max(0, ...repo.github.discussions.map((discussion) => discussion.id)) + 1;
    update({ ...repo, github: { ...repo.github, discussions: [{ id, title: discussionTitle.trim(), body: discussionBody.trim(), replies: 0 }, ...repo.github.discussions] } }, `Started discussion ${discussionTitle.trim()}`);
    setDiscussionTitle(""); setDiscussionBody("");
  }

  function createPull(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pullTitle.trim()) return;
    const next = createPullRequest(repo, pullTitle.trim(), pullBody.trim());
    next.github.pullRequests[0].source = pullSource;
    update(next, `Opened pull request #${next.github.pullRequests[0].id}`);
    setSelectedPull(next.github.pullRequests[0].id);
    setPullTitle(""); setPullBody(""); setShowPullForm(false);
  }

  function submitReview(action: "approve" | "request-changes") {
    if (!selected) return;
    const next = updatePullRequest(repo, selected.id, action);
    const pull = next.github.pullRequests.find((entry) => entry.id === selected.id);
    if (pull) pull.reviewComment = reviewComment.trim();
    update(next, action === "approve" ? `Approved pull request #${selected.id}` : `Requested changes on pull request #${selected.id}`);
  }

  function mergeSelected() {
    if (!selected) return;
    const result = mergePullRequest(repo, selected.id);
    if (result.ok) update(result.repository, `Merged pull request #${selected.id}`);
    else window.alert(result.output.join("\n"));
  }

  function createRelease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!releaseTag.trim() || !releaseTitle.trim()) return;
    const next = { ...repo, tags: { ...repo.tags, [releaseTag.trim()]: repo.branches[repo.currentBranch] }, github: { ...repo.github, releases: [{ tag: releaseTag.trim(), title: releaseTitle.trim(), notes: releaseNotes.trim(), date: new Date().toISOString() }, ...repo.github.releases] } };
    update(next, `Drafted release ${releaseTag.trim()}`);
    setReleaseTitle(""); setReleaseNotes("");
  }

  return <div className="page-body github-page">
    <PageHeading eyebrow="SIMULATED GITHUB WORKSPACE" title={t("github")} description={language === "fa" ? "نمایی تعاملی از همکاری گیت‌هاب که همان شاخه‌ها، فایل‌ها و کامیت‌های شبیه‌ساز را می‌خواند." : "An interactive collaboration workspace reading the same simulated files, branches, and commits."} icon="github" />
    <div className="github-sim-notice"><span><Icon name="shield" size={16} />{language === "fa" ? "محیط شبیه‌سازی‌شده؛ به حساب یا شبکه گیت‌هاب وصل نیست." : "Simulated workspace. No GitHub account or network connection."}</span><button onClick={() => onNavigate("real-github-guide")}>{language === "fa" ? "راهنمای اتصال واقعی" : "Real GitHub guide"}<Icon name="external" size={14} /></button></div>
    <section className="github-repo-header">
      <div className="github-repo-title"><span className="github-repo-icon"><Icon name="book" size={18} /></span><div><div className="repo-breadcrumb" dir="ltr"><span>{repo.github.collaborators[0] || "you"}</span><i>/</i><strong>{repo.name}</strong><span className="visibility-tag">{repo.github.settings.visibility}</span></div><p>{repo.description}</p></div></div>
      <div className="github-repo-actions"><span className="github-stats"><Icon name="star" size={14} /> 0 <small>stars</small></span><span className="github-stats"><Icon name="branch" size={14} /> {Object.keys(repo.branches).length} <small>{t("branches")}</small></span></div>
    </section>
    <nav className="github-tabs" aria-label="Repository sections">{tabs.map((item) => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><Icon name={item.icon} size={15} />{item.label}{typeof item.count === "number" && <span>{item.count}</span>}</button>)}</nav>
    <div className="github-content">
      {tab === "overview" && <div className="github-overview-grid">
        <div className="github-readme-column"><div className="github-section-head"><span><Icon name="bookOpen" size={15} />README.md</span><button className="text-action" onClick={() => onNavigate("docs-workshop")}>{language === "fa" ? "کارگاه مستندات" : "Documentation lab"}<Icon name="arrow" size={13} /></button></div><div className="readme-preview" dir="auto">{markdown.split("\n").map((line, index) => line.startsWith("# ") ? <h2 key={index}>{line.slice(2)}</h2> : line.startsWith("## ") ? <h3 key={index}>{line.slice(3)}</h3> : line.startsWith("- ") ? <p className="readme-list-item" key={index}>• {line.slice(2)}</p> : line ? <p key={index}>{line}</p> : <div className="readme-space" key={index} />)}</div></div>
        <aside className="github-about"><span className="eyebrow">ABOUT</span><p>{repo.description}</p><div className="about-link"><Icon name="link" size={14} />github.com/you/{repo.name}</div><div className="about-divider" /><div className="about-stats"><span><Icon name="branch" size={14} />{Object.keys(repo.branches).length} branches</span><span><Icon name="activity" size={14} />{repo.commits.length} commits</span><span><Icon name="tag" size={14} />{Object.keys(repo.tags).length} tags</span></div><div className="about-divider" /><span className="eyebrow">LATEST COMMIT</span><div className="latest-commit"><span className="commit-avatar">{(repo.username || "L").slice(0, 1)}</span><div><strong>{repo.commits[repo.commits.length - 1]?.author ?? "Learner"}</strong><small>{repo.commits[repo.commits.length - 1]?.message}</small></div></div></aside>
        <div className="github-files-preview"><div className="github-section-head"><span><Icon name="file" size={15} />{language === "fa" ? "فایل‌های مخزن" : "Repository files"}</span><button className="text-action" onClick={() => setTab("code")}>{language === "fa" ? "مشاهده کد" : "Browse code"}<Icon name="arrow" size={13} /></button></div>{Object.keys(repo.files).sort().map((path) => <button className="github-file-row" key={path} onClick={() => { setSelectedCodeFile(path); setTab("code"); }}><Icon name={path.endsWith(".md") ? "book" : "file"} size={14} /><code dir="ltr">{path}</code><span>{repo.commits[repo.commits.length - 1]?.message}</span><Icon name="chevron" size={14} /></button>)}</div>
      </div>}

      {tab === "code" && <div className="github-code-layout"><aside className="github-code-list"><span className="eyebrow">{repo.name.toUpperCase()}</span>{Object.keys(repo.files).sort().map((path) => <button key={path} className={path === selectedCodeFile ? "active" : ""} onClick={() => setSelectedCodeFile(path)}><Icon name="file" size={14} />{path}</button>)}</aside><div className="github-code-view"><div className="github-code-toolbar"><span dir="ltr">{repo.name} / {selectedCodeFile}</span><span className="branch-chip"><Icon name="branch" size={12} />{repo.currentBranch}</span></div><pre dir="ltr">{repo.files[selectedCodeFile] ?? language === "fa" ? (repo.files[selectedCodeFile] ?? "فایلی انتخاب نشده است.") : "Select a file."}</pre></div></div>}

      {tab === "branches" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">PARALLEL LINES OF WORK</span><h2>{t("branches")}</h2></div><span className="branch-chip"><Icon name="branch" size={13} />{repo.currentBranch}</span></div><div className="branch-policy-note"><Icon name="shield" size={15} /><span><strong>{repo.github.settings.protectMain ? (language === "fa" ? "شاخه اصلی محافظت می‌شود" : "Default branch protection is enabled") : (language === "fa" ? "قانون محافظت غیرفعال است" : "Branch protection is disabled")}</strong><small>{language === "fa" ? "برای تغییر main، تغییر را از راه Pull Request بازبینی‌شده ادغام کنید." : "Integrate reviewed work into main through a pull request."}</small></span></div><div className="github-branch-list">{Object.entries(repo.branches).map(([name, id]) => { const commit = repo.commits.find((entry) => entry.id === id); return <div className={`github-branch-row ${repo.currentBranch === name ? "active" : ""}`} key={name}><span className="github-branch-icon"><Icon name="branch" size={15} /></span><div><strong dir="ltr">{name}</strong><small>{commit?.message ?? (language === "fa" ? "بدون کامیت" : "No commit yet")}</small></div><span className="mono">{id.slice(0, 7)}</span>{name === "main" && repo.github.settings.protectMain && <span className="protected-label"><Icon name="shield" size={11} />PROTECTED</span>}{repo.currentBranch === name ? <span className="current-branch-label">{language === "fa" ? "فعال" : "CURRENT"}</span> : <button className="button button-secondary button-small" onClick={() => { const result = onRun(`git switch ${name}`); if (!result.ok) window.alert(result.output.join("\n")); }}>{language === "fa" ? "جابه‌جایی" : "Switch"}</button>}</div>; })}</div><div className="github-branch-footer"><p>{language === "fa" ? "برای ساخت شاخه ویژگی ویرایشگر مخزن یا ترمینال را باز کنید." : "Create a feature branch in the Visual Repository or simulated terminal."}</p><button className="text-action" onClick={() => onNavigate("repository")}>{language === "fa" ? "رفتن به مخزن تصویری" : "Open Visual Repository"}<Icon name="arrow" size={14} /></button></div></section>}

      {tab === "history" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">SHARED COMMIT HISTORY</span><h2>{language === "fa" ? "تاریخچه کامیت‌ها" : "Commit history"}</h2></div><span className="history-caption">{repo.commits.length} commits · {Object.keys(repo.branches).length} branches</span></div><CommitGraph repository={repo} language={language} /><div className="history-repository-link"><Icon name="layers" size={15} /><span>{language === "fa" ? "این تاریخچه از همان موتور شبیه‌سازی مشترک خوانده می‌شود." : "This history is rendered from the same shared simulation engine."}</span><button className="text-action" onClick={() => onNavigate("repository")}>{language === "fa" ? "مشاهده نقشه تصویری" : "Visualize repository"}<Icon name="arrow" size={13} /></button></div></section>}

      {tab === "issues" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">TRACKED WORK</span><h2>{t("issuesTab")}</h2></div><button className="button button-primary button-small" onClick={() => setShowIssueForm((value) => !value)}><Icon name="plus" size={15} />{t("createIssue")}</button></div>
        {showIssueForm && <form className="github-form" onSubmit={createIssue}><input autoFocus value={issueTitle} onChange={(event) => setIssueTitle(event.target.value)} placeholder={language === "fa" ? "عنوان کوتاه مسئله" : "Issue title"} required /><textarea value={issueBody} onChange={(event) => setIssueBody(event.target.value)} placeholder={language === "fa" ? "زمینه، هدف و نتیجه مورد انتظار" : "Context, objective, expected result"} rows={3} /><label className="issue-milestone-select">{language === "fa" ? "نقطه عطف" : "Milestone"}<select value={issueMilestone} onChange={(event) => setIssueMilestone(event.target.value)}><option value="">{language === "fa" ? "بدون نقطه عطف" : "No milestone"}</option>{repo.github.milestones.map((milestone) => <option key={milestone.id} value={milestone.title}>{milestone.title}</option>)}</select></label><button className="button button-primary button-small" disabled={!repo.github.settings.allowIssues}>{language === "fa" ? "ثبت مسئله" : "Submit issue"}</button></form>}
        {!repo.github.settings.allowIssues && <div className="branch-policy-note"><Icon name="shield" size={15} /><span><strong>{language === "fa" ? "پیگیری مسئله‌ها غیرفعال است." : "Issue tracker is disabled."}</strong><small>{language === "fa" ? "آن را در تنظیمات مخزن شبیه‌ساز فعال کنید." : "Enable it in simulated repository settings."}</small></span></div>}
        <div className="github-item-list">{repo.github.issues.map((issue) => <div className="github-issue-row" key={issue.id}><span className={`issue-state-dot ${issue.state}`}><Icon name={issue.state === "open" ? "activity" : "check"} size={14} /></span><div className="github-item-copy"><strong>{issue.title} <small>#{issue.id}</small></strong><p>{issue.body || (language === "fa" ? "بدون توضیح" : "No description provided.")}</p><div className="github-labels">{issue.labels.map((label) => <button key={label} title={language === "fa" ? "برای تغییر برچسب کلیک کنید" : "Click to cycle label"} onClick={() => { const options = ["triage", "bug", "good first issue", "documentation"]; const nextLabel = options[(options.indexOf(label) + 1) % options.length]; update({ ...repo, github: { ...repo.github, issues: repo.github.issues.map((entry) => entry.id === issue.id ? { ...entry, labels: [nextLabel] } : entry) } }, `Changed issue #${issue.id} label`); }}>{label}</button>)}{issue.milestone && <span className="milestone-chip"><Icon name="flag" size={10} />{issue.milestone}</span>}<small>{issue.state === "open" ? (language === "fa" ? "باز" : "Open") : (language === "fa" ? "بسته" : "Closed")}</small></div></div>{issue.state === "open" && <button className="text-action" onClick={() => update({ ...repo, github: { ...repo.github, issues: repo.github.issues.map((entry) => entry.id === issue.id ? { ...entry, state: "closed" } : entry) } }, `Closed issue #${issue.id}`)}>{language === "fa" ? "بستن" : "Close"}</button>}</div>)}{!repo.github.issues.length && <p className="empty-copy">{language === "fa" ? "هنوز مسئله‌ای وجود ندارد." : "No issues yet. Create one to plan a task."}</p>}</div>
      </section>}

      {tab === "milestones" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">GROUP WORK TOWARD A GOAL</span><h2>{language === "fa" ? "نقاط عطف" : "Milestones"}</h2></div><span className="count-badge">{repo.github.milestones.length}</span></div><form className="milestone-form" onSubmit={createMilestone}><label>{language === "fa" ? "عنوان" : "Milestone title"}<input value={milestoneTitle} onChange={(event) => setMilestoneTitle(event.target.value)} placeholder="v1.1" required /></label><label>{language === "fa" ? "تاریخ هدف (اختیاری)" : "Target date (optional)"}<input type="date" value={milestoneDate} onChange={(event) => setMilestoneDate(event.target.value)} /></label><button className="button button-primary button-small"><Icon name="plus" size={14} />{language === "fa" ? "ساخت نقطه عطف" : "Create milestone"}</button></form><div className="milestone-list">{repo.github.milestones.map((milestone) => { const issues = repo.github.issues.filter((issue) => issue.milestone === milestone.title); const closed = issues.filter((issue) => issue.state === "closed").length; return <article className="milestone-row" key={milestone.id}><span className="milestone-row-icon"><Icon name="flag" size={15} /></span><div><strong>{milestone.title}</strong><small>{milestone.dueDate ? `${language === "fa" ? "تاریخ هدف" : "Due"} ${milestone.dueDate}` : (language === "fa" ? "بدون تاریخ هدف" : "No target date")}</small><div className="milestone-progress"><i style={{ width: `${issues.length ? closed / issues.length * 100 : 0}%` }} /></div><small>{closed} / {issues.length} {language === "fa" ? "مسئله بسته" : "issues closed"}</small></div><button className="text-action" onClick={() => setTab("issues")}>{language === "fa" ? "دیدن مسئله‌ها" : "View issues"}<Icon name="arrow" size={13} /></button></article>; })}</div></section>}

      {tab === "discussions" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">COMMUNITY CONVERSATION</span><h2>{language === "fa" ? "گفتگوها" : "Discussions"}</h2></div></div><form className="github-form" onSubmit={createDiscussion}><input value={discussionTitle} onChange={(event) => setDiscussionTitle(event.target.value)} placeholder={language === "fa" ? "موضوع گفتگو" : "Discussion title"} required /><textarea value={discussionBody} onChange={(event) => setDiscussionBody(event.target.value)} rows={3} placeholder={language === "fa" ? "پرسش یا ایده‌ای برای گفتگو بنویسید." : "Share an open question or idea."} /><button className="button button-primary button-small"><Icon name="send" size={14} />{language === "fa" ? "شروع گفتگو" : "Start discussion"}</button></form><div className="discussion-list">{repo.github.discussions.map((discussion) => <article className="discussion-row" key={discussion.id}><span className="discussion-icon"><Icon name="bookOpen" size={16} /></span><div><strong>{discussion.title}</strong><p>{discussion.body}</p><small>{discussion.replies} {language === "fa" ? "پاسخ" : "replies"}</small></div><button className="text-action" onClick={() => update({ ...repo, github: { ...repo.github, discussions: repo.github.discussions.map((entry) => entry.id === discussion.id ? { ...entry, replies: entry.replies + 1 } : entry) } }, `Added a simulated reply to ${discussion.title}`)}>{language === "fa" ? "افزودن پاسخ" : "Add reply"}<Icon name="plus" size={13} /></button></article>)}</div></section>}

      {tab === "pulls" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">COLLABORATION LOOP</span><h2>{t("pullsTab")}</h2></div><button className="button button-primary button-small" onClick={() => setShowPullForm((value) => !value)}><Icon name="plus" size={15} />{t("createPull")}</button></div>
        {showPullForm && <form className="github-form" onSubmit={createPull}><input autoFocus value={pullTitle} onChange={(event) => setPullTitle(event.target.value)} placeholder={language === "fa" ? "عنوان پول‌ریکوئست" : "Pull request title"} required /><textarea value={pullBody} onChange={(event) => setPullBody(event.target.value)} placeholder={language === "fa" ? "تغییر، انگیزه و روش آزمون را توضیح دهید." : "Explain the change, motivation, and how it was tested."} rows={3} /><div className="form-row"><label>{language === "fa" ? "شاخه مبدا" : "Compare branch"}<select value={pullSource} onChange={(event) => setPullSource(event.target.value)}>{Object.keys(repo.branches).map((branch) => <option key={branch}>{branch}</option>)}</select></label><span className="pull-base-label"><Icon name="arrow" size={14} />main</span></div><button className="button button-primary button-small">{language === "fa" ? "ایجاد پیش‌نویس PR" : "Open draft pull request"}</button></form>}
        <div className="github-pull-layout"><div className="github-item-list pull-list">{repo.github.pullRequests.map((pull) => <button key={pull.id} className={`github-pull-row ${selected?.id === pull.id ? "selected" : ""}`} onClick={() => setSelectedPull(pull.id)}><span className={`pull-status-icon pull-${pull.state}`}><Icon name={pull.state === "merged" ? "merge" : "branch"} size={15} /></span><span><strong>{pull.title} <small>#{pull.id}</small></strong><small>{pull.source} → {pull.target} · {pull.state}</small></span><span className={`review-status review-${pull.review}`}>{pull.review}</span></button>)}{!repo.github.pullRequests.length && <p className="empty-copy">{language === "fa" ? "شاخه‌ای بسازید و یک PR تمرینی باز کنید." : "Create a branch, then open a practice pull request."}</p>}</div>
          {selected && <div className="pull-review-panel"><div className="pull-review-head"><span className="eyebrow">PULL REQUEST #{selected.id}</span><span className={`review-status review-${selected.review}`}>{selected.review}</span></div><h3>{selected.title}</h3><p>{selected.body || (language === "fa" ? "بدون توضیح." : "No description provided.")}</p><div className="pull-compare"><span dir="ltr">{selected.source}</span><Icon name="arrow" size={14} /><span dir="ltr">{selected.target}</span></div><div className="pull-changes-summary"><Icon name="code" size={14} />{Object.keys(repo.files).length} files in shared workspace <button className="text-action" onClick={() => onNavigate("repository")}>{language === "fa" ? "بازبینی فایل‌ها" : "Review files"}<Icon name="arrow" size={13} /></button></div>
            {selected.state === "open" && <><textarea className="review-comment" value={reviewComment || selected.reviewComment || ""} onChange={(event) => setReviewComment(event.target.value)} placeholder={language === "fa" ? "بازخورد مشخص و محترمانه بنویسید..." : "Write specific, respectful review feedback..."} rows={3} /><div className="review-actions"><button className="button button-secondary button-small" onClick={() => submitReview("request-changes")}>{language === "fa" ? "درخواست تغییر" : "Request changes"}</button><button className="button button-primary button-small" onClick={() => submitReview("approve")}><Icon name="check" size={14} />{t("approve")}</button></div><button className="button button-merge button-small" disabled={selected.review !== "approved"} onClick={mergeSelected}><Icon name="merge" size={14} />{t("merge")}</button></>}
            {selected.state === "merged" && <div className="merged-success"><Icon name="checkCircle" size={16} />{language === "fa" ? "این درخواست در تاریخچه مشترک ادغام شد." : "This pull request is merged into the shared history."}</div>}
          </div>}
        </div>
      </section>}

      {tab === "releases" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">VERSION YOUR WORK</span><h2>{language === "fa" ? "انتشارها" : "Releases"}</h2></div></div><form className="release-form" onSubmit={createRelease}><div className="release-form-title"><Icon name="tag" size={17} /><div><strong>{language === "fa" ? "ساخت انتشار شبیه‌سازی‌شده" : "Draft a simulated release"}</strong><small>{language === "fa" ? "تگ محلی و یادداشت انتشار به تاریخچه مشترک افزوده می‌شوند." : "A local tag and release notes are added to the shared workspace."}</small></div></div><div className="form-row"><label>{language === "fa" ? "تگ نسخه" : "Tag"}<input value={releaseTag} onChange={(event) => setReleaseTag(event.target.value)} dir="ltr" placeholder="v1.0.0" /></label><label>{language === "fa" ? "عنوان" : "Title"}<input value={releaseTitle} onChange={(event) => setReleaseTitle(event.target.value)} placeholder={language === "fa" ? "نسخه نخست" : "First stable release"} /></label></div><textarea value={releaseNotes} onChange={(event) => setReleaseNotes(event.target.value)} rows={4} placeholder={language === "fa" ? "تغییرها، محدودیت‌ها و نکته‌های ارتقا" : "Highlights, known limitations, upgrade notes"} /><button className="button button-primary button-small" type="submit">{t("createRelease")}<Icon name="arrow" size={14} /></button></form><div className="release-list">{repo.github.releases.map((release) => <article className="release-row" key={release.tag}><span className="release-icon"><Icon name="tag" size={16} /></span><div><strong>{release.title}</strong><p>{release.notes || (language === "fa" ? "یادداشتی ثبت نشده است." : "No release notes provided.")}</p><small><code dir="ltr">{release.tag}</code> · {new Date(release.date).toLocaleDateString(language === "fa" ? "fa-IR" : "en-US")}</small></div></article>)}{!repo.github.releases.length && <p className="empty-copy">{language === "fa" ? "انتشاری ثبت نشده است." : "No releases recorded yet."}</p>}</div></section>}

      {tab === "project" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">PLAN THE NEXT ITERATION</span><h2>{language === "fa" ? "تابلوی پروژه" : "Project board"}</h2></div><span className="board-tag"><Icon name="layers" size={14} />tiny-notes</span></div><div className="project-board"><div className="board-column"><div className="board-column-head"><span className="board-column-dot todo" />{language === "fa" ? "برای انجام" : "To do"}<span>{repo.github.projectTasks.filter((task) => !task.startsWith("[x]")).length}</span></div>{repo.github.projectTasks.map((task, index) => !task.startsWith("[x]") && <button className="board-task" key={`${task}-${index}`} onClick={() => update({ ...repo, github: { ...repo.github, projectTasks: repo.github.projectTasks.map((item) => item === task ? `[x] ${item}` : item) } }, `Completed project task: ${task}`)}><span className="task-check" /><strong>{task}</strong><small>Click to move to done</small></button>)}</div><div className="board-column"><div className="board-column-head"><span className="board-column-dot done" />{language === "fa" ? "انجام‌شده" : "Done"}<span>{repo.github.projectTasks.filter((task) => task.startsWith("[x]")).length}</span></div>{repo.github.projectTasks.map((task, index) => task.startsWith("[x]") && <button className="board-task task-done" key={`${task}-${index}`} onClick={() => update({ ...repo, github: { ...repo.github, projectTasks: repo.github.projectTasks.map((item) => item === task ? item.slice(4) : item) } }, `Reopened project task: ${task.slice(4)}`)}><span className="task-check"><Icon name="check" size={12} /></span><strong>{task.slice(4)}</strong><small>Click to reopen</small></button>)}</div></div><p className="simulated-caption"><Icon name="help" size={14} />{language === "fa" ? "این برد محلی است و با GitHub Projects واقعی همگام نمی‌شود." : "This local board is not synced with real GitHub Projects."}</p></section>}

      {tab === "settings" && <section className="github-list-section"><div className="github-list-heading"><div><span className="eyebrow">REPOSITORY CONTROLS</span><h2>{language === "fa" ? "تنظیمات و دسترسی" : "Settings & access"}</h2></div><span className="local-badge"><Icon name="shield" size={13} />SIMULATED</span></div><div className="repo-settings-list">
        <label className="repo-setting-row"><span><strong>{language === "fa" ? "نمایان‌بودن مخزن" : "Repository visibility"}<small>{language === "fa" ? "فقط در نمای شبیه‌ساز اثر دارد." : "Affects only this simulated view."}</small></strong><select value={repo.github.settings.visibility} onChange={(event) => update({ ...repo, github: { ...repo.github, settings: { ...repo.github.settings, visibility: event.target.value as "public" | "private" } } }, "Updated simulated repository visibility")}><option value="public">Public</option><option value="private">Private</option></select></span></label>
        {(["protectMain", "requireReview", "allowIssues"] as const).map((key) => <label className="repo-setting-row" key={key}><span><strong>{key === "protectMain" ? (language === "fa" ? "محافظت از main" : "Protect main branch") : key === "requireReview" ? (language === "fa" ? "الزام بازبینی پیش از ادغام" : "Require review before merge") : (language === "fa" ? "فعال‌بودن مسئله‌ها" : "Enable issue tracker")}<small>{key === "protectMain" ? "Branch protection ruleset" : key === "requireReview" ? "Pull request policy" : "Issue workflow"}</small></strong><input type="checkbox" className="toggle-input" checked={repo.github.settings[key]} onChange={(event) => update({ ...repo, github: { ...repo.github, settings: { ...repo.github.settings, [key]: event.target.checked } } }, `Changed repository setting: ${key}`)} /></span></label>)}
        <div className="collaborator-management"><div><strong>{language === "fa" ? "همکاران" : "Collaborators"}</strong><small>{language === "fa" ? "دعوت‌ها فقط در این محیط ثبت می‌شوند." : "Invitations are recorded only in this workspace."}</small></div><form onSubmit={(event) => { event.preventDefault(); const handle = collaborator.trim().replace(/^@/, ""); if (!handle || repo.github.collaborators.includes(handle)) return; update({ ...repo, github: { ...repo.github, collaborators: [...repo.github.collaborators, handle] } }, `Added simulated collaborator ${handle}`); setCollaborator(""); }}><input value={collaborator} onChange={(event) => setCollaborator(event.target.value)} placeholder="username" dir="ltr" /><button className="button button-secondary button-small"><Icon name="plus" size={14} />{language === "fa" ? "افزودن" : "Add"}</button></form><div className="collaborator-list">{repo.github.collaborators.map((name) => <span className="collaborator-chip" key={name}><span>{name.slice(0, 1).toUpperCase()}</span>{name}{name !== "you" && <button onClick={() => update({ ...repo, github: { ...repo.github, collaborators: repo.github.collaborators.filter((person) => person !== name) } }, `Removed simulated collaborator ${name}`)} aria-label={`Remove ${name}`}><Icon name="close" size={12} /></button>}</span>)}</div></div>
      </div><div className="real-feature-warning"><Icon name="globe" size={15} /><p>{language === "fa" ? "مجوز تیم، ruleset واقعی، محرمانه‌های Actions و سرویس‌های امنیتی به حساب و دسترسی واقعی گیت‌هاب نیاز دارند." : "Real team permissions, rulesets, Actions secrets, and security services require a GitHub account and suitable access."}</p></div></section>}
    </div>
  </div>;
}

interface ToolsPageProps extends Pick<AcademyPageProps, "data" | "t" | "onNavigate" | "onChooseLesson" | "onRun" | "onRepositoryChange" | "onBookmark" | "onRecordMistake"> {
  page: Extract<PageKey, "glossary" | "cheatsheet" | "roadmap" | "revision" | "rescue" | "decision" | "profile-guide" | "achievements-guide" | "docs-workshop" | "scenarios" | "real-github-guide">;
}

export function ToolsPage({ data, t, page, onNavigate, onChooseLesson, onRun, onRepositoryChange, onBookmark }: ToolsPageProps) {
  const language = data.profile.language;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  const [openRescue, setOpenRescue] = useState(0);
  const [selectedDecision, setSelectedDecision] = useState<number | null>(null);
  const [selectedScenario, setSelectedScenario] = useState(0);
  const [markdown, setMarkdown] = useState(data.repository.files["README.md"] ?? "# tiny-notes\n\nA small notes app for learning Git workflows.\n\n## Installation\n\nOpen `index.html` in a browser.\n\n## Usage\n\nAdd a note using the form.");
  const [showPreview, setShowPreview] = useState(true);
  const [savedDoc, setSavedDoc] = useState(false);
  const [scenarioOutput, setScenarioOutput] = useState("");

  const renderMarkdown = (source: string) => source.split("\n").map((line, index) => {
    if (line.startsWith("# ")) return <h2 key={index}>{line.slice(2)}</h2>;
    if (line.startsWith("## ")) return <h3 key={index}>{line.slice(3)}</h3>;
    if (line.startsWith("### ")) return <h4 key={index}>{line.slice(4)}</h4>;
    if (line.startsWith("- ")) return <p className="readme-list-item" key={index}>• {line.slice(2)}</p>;
    if (!line) return <div className="readme-space" key={index} />;
    return <p key={index}>{line.split(/(`[^`]+`)/g).map((part, partIndex) => part.startsWith("`") && part.endsWith("`") ? <code dir="ltr" key={partIndex}>{part.slice(1, -1)}</code> : <span key={partIndex}>{part}</span>)}</p>;
  });

  const toolMeta: Record<ToolsPageProps["page"], { eyebrow: string; title: string; description: string; icon: IconName }> = {
    glossary: { eyebrow: "REFERENCE / A–Z", title: t("glossary"), description: language === "fa" ? "مفهوم‌ها را با توضیح ساده، تعریف فنی، نمونه و پیوندهای مرتبط مرور کنید." : "Look up a concept with a plain-language definition, technical meaning, example, and related ideas.", icon: "bookOpen" },
    cheatsheet: { eyebrow: "REFERENCE / COMMANDS", title: t("cheatSheet"), description: language === "fa" ? "فرمان‌ها بر اساس کار دسته‌بندی شده‌اند؛ رفتار و هشدارها را پیش از اجرا بخوانید." : "Commands are grouped by intent, with expected behavior and warnings before you try them.", icon: "terminal" },
    roadmap: { eyebrow: "YOUR LEARNING MAP", title: t("roadmap"), description: language === "fa" ? "پیشرفت ضروری و تکمیلی جداگانه محاسبه می‌شود. سطح‌ها قفل نیستند." : "Core and extra progress are tracked separately. No level is locked.", icon: "branch" },
    revision: { eyebrow: "YOUR LEARNING MEMORY", title: t("revision"), description: language === "fa" ? "درس‌های تکمیل‌شده، تمرین‌ها و نکته‌هایی را که به مرور نیاز دارند دوباره ببینید." : "Revisit completed lessons, exercise results, and moments that deserve another look.", icon: "clock" },
    rescue: { eyebrow: "RECOVERY PLAYBOOK", title: t("rescue"), description: language === "fa" ? "پیش از هر فرمان بازیابی، وضعیت را ببینید و کار ارزشمند را حفظ کنید." : "Before any recovery command, inspect state and preserve work worth keeping.", icon: "shield" },
    decision: { eyebrow: "CHOOSE WITH INTENT", title: t("decision"), description: language === "fa" ? "سناریو را انتخاب کنید تا تفاوت فرمان‌ها و پیامدهایشان روشن شود." : "Choose a situation to compare commands and understand their consequences.", icon: "filter" },
    "profile-guide": { eyebrow: "GITHUB PROFILE MASTERCLASS", title: t("profileGuide"), description: language === "fa" ? "پروفایل حرفه‌ای با نمونه‌های روشن و پروژه‌های نگه‌داری‌شده ساخته می‌شود." : "A professional profile is built on clear evidence, maintained projects, and thoughtful presentation.", icon: "github" },
    "achievements-guide": { eyebrow: "REAL GITHUB / LAST REVIEWED MARCH 2026", title: t("achievementsGuide"), description: language === "fa" ? "راهنمای دستاوردهای حساب واقعی گیت‌هاب؛ شرایط را پیش از اقدام دوباره بررسی کنید." : "A guide to real account achievements. Re-check current requirements before acting.", icon: "trophy" },
    "docs-workshop": { eyebrow: "WRITE FOR PEOPLE", title: t("docsWorkshop"), description: language === "fa" ? "README را بنویسید، پیش‌نمایش Markdown را ببینید و آن را در مخزن تمرینی ذخیره کنید." : "Draft a README, preview Markdown, and save it into the shared practice repository.", icon: "file" },
    scenarios: { eyebrow: "REAL-WORLD PRACTICE", title: t("scenarios"), description: language === "fa" ? "سناریو را انتخاب کنید، هدف و ابزار را بخوانید و در شبیه‌ساز مشترک تمرین کنید." : "Choose a realistic situation, review the objective and tools, then practice in the shared sandbox.", icon: "sparkles" },
    "real-github-guide": { eyebrow: "EDUCATIONAL GUIDE / NO ACCOUNT CONNECTION", title: t("realGithubGuide"), description: language === "fa" ? "گام‌های اتصال یک پروژه واقعی به گیت‌هاب را یاد بگیرید؛ این صفحه به حساب شما وصل نمی‌شود." : "Learn the steps for connecting a real project. This guide never connects to your GitHub account.", icon: "globe" },
  };
  const meta = toolMeta[page];

  if (page === "glossary") {
    const terms = glossary.filter((item) => `${item.term} ${item.simple.en} ${item.simple.fa} ${item.technical.en} ${item.technical.fa}`.toLowerCase().includes(query.toLowerCase()));
    return <div className="page-body tool-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="tool-search"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={language === "fa" ? "جست‌وجوی واژه یا مفهوم..." : "Search a term or concept..."} /></div><div className="glossary-list">{terms.map((item) => <article className={`glossary-entry ${openTerm === item.term ? "open" : ""}`} key={item.term}><button className="glossary-entry-head" onClick={() => setOpenTerm(openTerm === item.term ? null : item.term)}><span className="glossary-term-mark">{item.term.slice(0, 1)}</span><span><strong>{item.term}</strong><small>{localized(item.simple, language)}</small></span><Icon name="chevron" size={16} className={openTerm === item.term ? "rotate-chevron" : ""} /></button>{openTerm === item.term && <div className="glossary-details"><div><span className="eyebrow">TECHNICAL</span><p>{localized(item.technical, language)}</p></div><div><span className="eyebrow">EXAMPLE</span><button className="command-snippet small-snippet" dir="ltr" onClick={() => onRun(item.example)}><code>{item.example}</code><Icon name="play" size={12} /></button></div><div className="related-concepts"><span className="eyebrow">RELATED</span><p>{item.related}</p></div></div>}</article>)}{!terms.length && <p className="empty-copy">{t("noResults")}</p>}</div></div>;
  }

  if (page === "cheatsheet") {
    const categories = ["All", "Basic", "Intermediate", "Advanced", "Recovery", "Collaboration"];
    const visible = commands.filter((item) => (category === "All" || item.category === category) && `${item.command} ${item.explanation.en} ${item.explanation.fa}`.toLowerCase().includes(query.toLowerCase()));
    return <div className="page-body tool-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="cheatsheet-toolbar"><div className="tool-search"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={language === "fa" ? "جست‌وجوی فرمان..." : "Find a command..."} /></div><button className="button button-secondary button-small print-button" onClick={() => window.print()}><Icon name="download" size={15} />{t("print")}</button></div><div className="filter-tabs">{categories.map((item) => <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>{language === "fa" ? ({ All: "همه", Basic: "پایه", Intermediate: "میانی", Advanced: "پیشرفته", Recovery: "بازیابی", Collaboration: "همکاری" } as Record<string, string>)[item] : item}</button>)}</div><div className="command-guide-list">{visible.map((item) => <article className="command-guide-row" key={item.command}><div className="command-guide-top"><button className="command-snippet" dir="ltr" onClick={() => onRun(item.command)}><code>{item.command}</code><Icon name="play" size={13} /></button><button className={`icon-button bookmark-command ${data.learning.bookmarks.includes(`command:${item.command}`) ? "saved" : ""}`} onClick={() => onBookmark(`command:${item.command}`)} aria-label={t("bookmark")}><Icon name="bookmark" size={15} /></button><span className={`command-category category-${item.category.toLowerCase()}`}>{item.category}</span></div><p>{localized(item.explanation, language)}</p><div className="command-behavior"><strong>{language === "fa" ? "رفتار مورد انتظار" : "Expected behavior"}</strong><span>{localized(item.behavior, language)}</span></div>{item.warning && <div className="command-warning"><Icon name="shield" size={14} /><p>{localized(item.warning, language)}</p></div>}</article>)}</div></div>;
  }

  if (page === "roadmap") {
    const all = course.flatMap((level) => level.modules.flatMap((module) => module.lessons));
    const core = all.filter((item) => item.label === "ESSENTIAL");
    const extra = all.filter((item) => item.label !== "ESSENTIAL");
    const coreDone = core.filter((item) => data.learning.completedLessons.includes(item.id)).length;
    const extraDone = extra.filter((item) => data.learning.completedLessons.includes(item.id)).length;
    return <div className="page-body tool-page roadmap-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="roadmap-progress-grid"><LearnProgress value={Math.round(coreDone / core.length * 100)} label={t("coreProgress")} detail={`${coreDone} / ${core.length} essential lessons`} /><LearnProgress value={Math.round(extraDone / Math.max(extra.length, 1) * 100)} label={t("extraProgress")} detail={`${extraDone} / ${extra.length} recommended, optional, advanced`} /><div className="roadmap-xp"><span className="xp-orb"><Icon name="zap" size={19} /></span><div><strong>{data.learning.xp} XP</strong><small>{data.learning.achievements.length} local achievements</small></div></div></div><div className="roadmap-stages">{course.map((level) => { const lessons = level.modules.flatMap((module) => module.lessons); const done = lessons.filter((item) => data.learning.completedLessons.includes(item.id)).length; const firstOpen = lessons.find((item) => !data.learning.completedLessons.includes(item.id)) ?? lessons[0]; return <section className="roadmap-stage" key={level.id}><div className="roadmap-stage-marker" style={{ "--level-color": level.color } as React.CSSProperties}><span>0{level.id}</span><i /></div><div className="roadmap-stage-copy"><div className="roadmap-stage-heading"><span className="eyebrow">LEVEL 0{level.id} / {done}/{lessons.length}</span><span className="roadmap-stage-pct">{Math.round(done / lessons.length * 100)}%</span></div><h2>{localized(level.title, language)}</h2><p>{localized(level.subtitle, language)}</p><div className="roadmap-mini-lessons">{lessons.slice(0, 4).map((item) => <button key={item.id} className={data.learning.completedLessons.includes(item.id) ? "done" : ""} onClick={() => onChooseLesson(item.id)}><span>{data.learning.completedLessons.includes(item.id) ? <Icon name="check" size={12} /> : <Icon name="chevron" size={12} />}</span>{localized(item.title, language)}<LabelBadge label={item.label} language={language} /></button>)}{lessons.length > 4 && <button className="more-lessons" onClick={() => onNavigate("curriculum")}>+ {lessons.length - 4} {language === "fa" ? "درس دیگر" : "more lessons"}</button>}</div>{firstOpen && <button className="text-action" onClick={() => onChooseLesson(firstOpen.id)}>{data.learning.completedLessons.includes(firstOpen.id) ? (language === "fa" ? "بازبینی این سطح" : "Review this level") : (language === "fa" ? "ادامه این سطح" : "Continue this level")}<Icon name="arrow" size={14} /></button>}</div></section>; })}</div><div className="roadmap-print-row"><p>{language === "fa" ? "نقشه راه را با گزینه چاپ مرورگر به PDF تبدیل کنید." : "Use your browser's print dialog to save this roadmap as PDF."}</p><button className="button button-secondary button-small" onClick={() => window.print()}><Icon name="download" size={15} />{t("print")}</button></div></div>;
  }

  if (page === "revision") {
    const completeItems = data.learning.completedLessons.map((id) => findLesson(id)).filter((item): item is Lesson => Boolean(item));
    const mistakes = [...data.learning.mistakes].reverse();
    const results = [...data.learning.exerciseResults].reverse().slice(0, 8);
    return <div className="page-body tool-page revision-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="revision-stats"><div><strong>{completeItems.length}</strong><span>{t("completed")} {t("lessons")}</span></div><div><strong>{results.filter((item) => item.correct).length}/{results.length}</strong><span>{language === "fa" ? "پاسخ درست اخیر" : "Recent checks correct"}</span></div><div><strong>{mistakes.length}</strong><span>{t("mistakes")}</span></div><div><strong>{data.learning.xp}</strong><span>{t("xp")}</span></div></div><div className="revision-columns"><section className="revision-list-section"><div className="tool-section-heading"><div><span className="eyebrow">YOUR LESSONS</span><h2>{language === "fa" ? "مرور درس‌های تکمیل‌شده" : "Completed lessons to revisit"}</h2></div><span className="count-badge">{completeItems.length}</span></div>{completeItems.length ? completeItems.map((item) => <button key={item.id} className="revision-lesson-row" onClick={() => onChooseLesson(item.id)}><span className="revision-check"><Icon name="check" size={14} /></span><span><strong>{localized(item.title, language)}</strong><small>{localized(item.summary, language)}</small></span><LabelBadge label={item.label} language={language} /></button>) : <p className="empty-copy">{language === "fa" ? "پس از تکمیل یک درس، آن را اینجا خواهید دید." : "Completed lessons will appear here."}</p>}</section><section className="revision-list-section"><div className="tool-section-heading"><div><span className="eyebrow">MISTAKES ARE SIGNALS</span><h2>{language === "fa" ? "نکته‌های ثبت‌شده" : "Learning moments"}</h2></div><span className="count-badge">{mistakes.length}</span></div>{mistakes.length ? mistakes.slice(0, 10).map((mistake) => <article className="mistake-row" key={mistake.id}><span className="mistake-symbol">!</span><div><strong>{mistake.action}</strong><p>{mistake.explanation}</p><small>{new Date(mistake.timestamp).toLocaleDateString(language === "fa" ? "fa-IR" : "en-US")}</small></div></article>) : <p className="empty-copy">{language === "fa" ? "فرمان ناموفق و پاسخ‌های نادرست ثبت می‌شوند تا بتوانید دلیل را مرور کنید." : "Invalid commands and incorrect answers are recorded here with a reason."}</p>}</section></div><section className="revision-results"><div className="tool-section-heading"><div><span className="eyebrow">PRACTICE HISTORY</span><h2>{language === "fa" ? "نتیجه تمرین‌ها" : "Exercise attempts"}</h2></div></div>{results.length ? results.map((result) => { const lessonItem = findLesson(result.id); return <div className="exercise-result-row" key={`${result.id}-${result.timestamp}`}><span className={result.correct ? "result-check success" : "result-check fail"}><Icon name={result.correct ? "check" : "close"} size={13} /></span><span>{lessonItem ? localized(lessonItem.title, language) : result.id}</span><small>{result.correct ? (language === "fa" ? "درست" : "Correct") : (language === "fa" ? "نیازمند مرور" : "Review needed")}</small><time>{new Date(result.timestamp).toLocaleTimeString(language === "fa" ? "fa-IR" : "en-US", { hour: "2-digit", minute: "2-digit" })}</time></div>; }) : <p className="empty-copy">{language === "fa" ? "پاسخ آزمون‌های کوتاه اینجا ثبت می‌شود." : "Your quick-check attempts will be listed here."}</p>}</section></div>;
  }

  if (page === "rescue") {
    const scenario = rescueScenarios[openRescue];
    return <div className="page-body tool-page rescue-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="rescue-layout"><nav className="rescue-scenario-list">{rescueScenarios.map((item, index) => <button className={openRescue === index ? "active" : ""} key={item.title.en} onClick={() => { setOpenRescue(index); setScenarioOutput(""); }}><span>{String(index + 1).padStart(2, "0")}</span><strong>{localized(item.title, language)}</strong><Icon name="chevron" size={15} /></button>)}</nav><article className="rescue-scenario-detail"><span className="eyebrow">RECOVERY SCENARIO 0{openRescue + 1}</span><h2>{localized(scenario.title, language)}</h2><div className="rescue-guidance"><span className="guidance-mark"><Icon name="shield" size={16} /></span><div><strong>{language === "fa" ? "قدم امن بعدی" : "A safer next step"}</strong><p>{localized(scenario.safe, language)}</p></div></div><div className="rescue-command"><span className="eyebrow">SIMULATION COMMAND</span><button className="command-snippet" dir="ltr" onClick={() => { const result = onRun(scenario.command); setScenarioOutput(result.output.join("\n")); }}><code>{scenario.command}</code><Icon name="play" size={13} /></button>{scenarioOutput && <pre className="rescue-output" dir="ltr">{scenarioOutput}</pre>}</div><div className="rescue-footnote"><Icon name="help" size={14} />{language === "fa" ? "دستورها در محیط تمرینی اجرا می‌شوند؛ این راهنما جایگزین پشتیبان‌گیری نیست." : "Commands run in the sandbox. This guide is not a substitute for backups."}</div></article></div><button className="text-action rescue-terminal-link" onClick={() => onNavigate("terminal")}>{language === "fa" ? "ادامه تمرین در ترمینال" : "Continue in the terminal"}<Icon name="arrow" size={14} /></button></div>;
  }

  if (page === "decision") {
    return <div className="page-body tool-page decision-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="decision-layout"><div className="decision-question-list">{decisionGuides.map((item, index) => <button key={index} className={selectedDecision === index ? "active" : ""} onClick={() => setSelectedDecision(index)}><span className="decision-number">0{index + 1}</span><strong>{localized(item.question, language)}</strong><Icon name="chevron" size={16} /></button>)}</div><div className="decision-answer">{selectedDecision === null ? <div className="decision-empty"><span className="decision-orbit"><Icon name="filter" size={22} /></span><h2>{language === "fa" ? "از موقعیت شروع کنید." : "Start with the situation."}</h2><p>{language === "fa" ? "یک پرسش را انتخاب کنید تا تفاوت و پیامدها را ببینید." : "Choose a question to see the trade-offs and safer choice."}</p></div> : <><span className="eyebrow">RECOMMENDED CHOICE</span><div className="decision-choice"><span><Icon name="check" size={17} /></span><strong>{decisionGuides[selectedDecision].choice}</strong></div><p>{localized(decisionGuides[selectedDecision].why, language)}</p><div className="decision-rule"><Icon name="spark" size={16} /><span>{language === "fa" ? "پیش از اجرا، دامنه اثر را با git status و پشتیبان بررسی کنید." : "Before acting, inspect scope with git status and preserve work."}</span></div></>}</div></div></div>;
  }

  if (page === "profile-guide") {
    const profileTemplate = `# Hi, I'm ${data.profile.displayName || "Your Name"}\n\nI build thoughtful web experiences and enjoy learning in the open.\n\n## Featured work\n- [Project name](https://github.com/username/project) — what it does and what you contributed\n\n## Skills in practice\nJavaScript · HTML · CSS · Git\n\n## Currently learning\nA concrete topic and a small project where you are applying it.`;
    const sections = language === "fa" ? ["README پروفایل", "معرفی کوتاه و دقیق", "دو یا سه پروژه منتخب با نقش و نتیجه", "مهارت‌های اثبات‌شده با نمونه کار", "راه ارتباطی و هدف یادگیری"] : ["Profile README", "A concise, specific introduction", "Two or three projects with your role and outcomes", "Skills supported by visible examples", "A way to connect and a current learning goal"];
    return <div className="page-body tool-page profile-masterclass"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="profile-master-grid"><section className="profile-guide-copy"><span className="eyebrow">MAKE THE SIGNAL USEFUL</span><h2>{language === "fa" ? "کیفیت را نشان بدهید؛ فهرست نسازید." : "Show evidence, not a shopping list."}</h2><p>{language === "fa" ? "مخزنی عمومی با نام کاربری خود بسازید تا README آن در پروفایل نمایش داده شود. متن را برای خواننده‌ای بنویسید که هنوز شما را نمی‌شناسد." : "Create a public repository with your exact username to surface its README on your profile. Write for a reader who does not know you yet."}</p><div className="profile-checklist">{sections.map((item, index) => <div key={item}><span>0{index + 1}</span><p>{item}</p></div>)}</div><div className="profile-widget-warning"><Icon name="globe" size={16} /><p>{language === "fa" ? "کارت آمار، نمودار مشارکت و انیمیشن مار به سرویس بیرونی یا GitHub Actions وابسته‌اند؛ آفلاین کارکردشان تضمین نیست." : "Stats cards, contribution graphs, and snake animations depend on external widgets or GitHub Actions. They are not guaranteed offline."}</p></div><button className="button button-secondary button-small" onClick={() => onNavigate("docs-workshop")}><Icon name="file" size={15} />{language === "fa" ? "نوشتن README پروفایل" : "Draft a profile README"}<Icon name="arrow" size={14} /></button></section><section className="profile-template-panel"><div className="template-head"><span><Icon name="book" size={15} />PROFILE README STARTER</span><button className="text-action" onClick={() => { navigator.clipboard?.writeText(profileTemplate).catch(() => undefined); }}>{language === "fa" ? "کپی متن" : "Copy text"}<Icon name="code" size={14} /></button></div><pre dir="ltr">{profileTemplate}</pre><div className="profile-project-presentation"><span className="eyebrow">PORTFOLIO SIGNAL</span><p>{language === "fa" ? "هر پروژه را با مسئله، نقش شما، تصمیم فنی و نتیجه توضیح دهید. لینک‌های شکسته و widgetهای شلوغ اعتبار را کم می‌کنند." : "For each project, explain the problem, your role, a technical decision, and the outcome. Broken links and noisy widgets weaken trust."}</p></div></section></div></div>;
  }

  if (page === "real-github-guide") {
    const originUrl = `https://github.com/YOUR-USERNAME/${data.repository.name}.git`;
    const remoteCommand = `git remote add origin ${originUrl}`;
    return <div className="page-body tool-page real-github-guide"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="real-guide-notice"><Icon name="shield" size={17} /><p><strong>{language === "fa" ? "راهنمای آموزشی، نه اتصال حساب." : "Education only, not an account connection."}</strong> {language === "fa" ? "آکادمی به گیت‌هاب OAuth نمی‌کند، توکن ذخیره نمی‌کند و فرمان‌های این صفحه را به سیستم واقعی نمی‌فرستد." : "The academy does not perform GitHub OAuth, store tokens, or send commands from this page to a real system."}</p></div><div className="real-guide-steps"><article><span className="guide-step-index">01</span><div><h2>{language === "fa" ? "پروژه محلی را آماده کنید" : "Prepare the local project"}</h2><p>{language === "fa" ? "README، .gitignore، مجوز و تاریخچه متمرکز را بررسی کنید. کلید خصوصی، توکن، فایل .env یا داده کاربر را commit نکنید." : "Review the README, .gitignore, license, and focused history. Never commit private keys, tokens, .env files, or user data."}<button className="text-action inline-tool-link" onClick={() => onNavigate("docs-workshop")}>{language === "fa" ? "بازکردن کارگاه مستندات" : "Open documentation lab"}<Icon name="arrow" size={13} /></button></p></div></article><article><span className="guide-step-index">02</span><div><h2>{language === "fa" ? "مخزن خالی در گیت‌هاب بسازید" : "Create an empty GitHub repository"}</h2><p>{language === "fa" ? "از وب‌سایت گیت‌هاب مخزن بسازید. اگر پروژه محلی تاریخچه دارد، هنگام ساخت مخزن، README و .gitignore تکراری تولید نکنید؛ شاخه پیش‌فرض را با تیم هماهنگ کنید." : "Create a repository on GitHub's website. If your local project already has history, avoid generating duplicate README or .gitignore files during setup; agree on the default branch."}</p></div></article><article><span className="guide-step-index">03</span><div><h2>{language === "fa" ? "نشانی ریموت را تنظیم کنید" : "Configure the remote URL"}</h2><p>{language === "fa" ? "برای clone تازه، clone URL را از GitHub بگیرید. برای مخزن محلی موجود، origin را اضافه یا بررسی کنید." : "For a fresh checkout, clone the URL from GitHub. For an existing local repository, add or inspect the origin remote."}</p><div className="real-command-row"><button className="command-snippet" dir="ltr" onClick={() => { const result = onRun(remoteCommand); if (!result.ok) window.alert(result.output.join("\n")); }}><code>{remoteCommand}</code><Icon name="play" size={13} /></button><button className="text-action" onClick={() => { navigator.clipboard?.writeText(remoteCommand).catch(() => undefined); }}>{language === "fa" ? "کپی" : "Copy"}<Icon name="code" size={13} /></button></div><small className="simulator-command-caption">{language === "fa" ? "اجرای دکمه فقط نشانی را در شبیه‌ساز ذخیره می‌کند؛ برای اتصال واقعی این فرمان را در ترمینال محلی خود اجرا کنید." : "The button stores this URL in the simulator only. Run the command in your own local terminal for a real connection."}</small></div></article><article><span className="guide-step-index">04</span><div><h2>{language === "fa" ? "احراز هویت امن انجام دهید" : "Authenticate securely"}</h2><p>{language === "fa" ? "برای HTTPS از Git Credential Manager یا GitHub CLI استفاده کنید؛ برای SSH کلید عمومی را در حساب خود ثبت کنید. رمز یا توکن را در کد، ترمینال آکادمی، README یا URL مخزن ننویسید." : "Use Git Credential Manager or GitHub CLI for HTTPS, or add an SSH public key to your account. Do not paste a password or token into code, this academy terminal, a README, or a repository URL."}</p></div></article><article><span className="guide-step-index">05</span><div><h2>{language === "fa" ? "ارسال و همکاری کنید" : "Push and collaborate"}</h2><p>{language === "fa" ? "شاخه پیش‌فرض را push کنید، سپس برای هر قابلیت شاخه بسازید و از Pull Request، بازبینی، بررسی خودکار و release استفاده کنید." : "Push the agreed default branch, then use feature branches, pull requests, review, automated checks, and releases for ongoing work."}</p><button className="command-snippet" dir="ltr" onClick={() => onNavigate("terminal")}><code>git push -u origin main</code><Icon name="arrow" size={13} /></button></div></article></div><div className="real-guide-actions"><button className="button button-primary" onClick={() => onNavigate("terminal")}>{language === "fa" ? "تمرین همین گردش‌کار در محیط امن" : "Practice this workflow safely"}<Icon name="arrow" size={15} /></button><span><Icon name="globe" size={14} />{language === "fa" ? "اتصال واقعی نیازمند رایانه محلی، اینترنت و حساب GitHub است." : "A real connection requires your local computer, internet access, and a GitHub account."}</span></div></div>;
  }

  if (page === "achievements-guide") {
    const earned = data.learning.achievements;
    const localBadges = [{ id: "first-lesson", en: "First steps", fa: "گام نخست", descEn: "Complete your first lesson.", descFa: "نخستین درس را کامل کنید." }, { id: "terminal-native", en: "Terminal native", fa: "همراه ترمینال", descEn: "Run ten simulated commands.", descFa: "ده فرمان شبیه‌سازی‌شده اجرا کنید." }, { id: "branch-builder", en: "Branch builder", fa: "سازنده شاخه", descEn: "Create a feature branch in the sandbox.", descFa: "در محیط تمرینی شاخه قابلیت بسازید." }, { id: "review-ready", en: "Review ready", fa: "آماده بازبینی", descEn: "Approve and merge a practice pull request.", descFa: "پول‌ریکوئست تمرینی را تأیید و ادغام کنید." }, { id: "rescue-apprentice", en: "Rescue apprentice", fa: "شاگرد بازیابی", descEn: "Use a recovery command in the simulator.", descFa: "از فرمان بازیابی در شبیه‌ساز استفاده کنید." }];
    const checked = (index: number) => data.learning.bookmarks.includes(`gh-achievement-check:${index}`);
    return <div className="page-body tool-page achievements-guide-page"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="achievement-disclaimer"><Icon name="shield" size={17} /><p><strong>{language === "fa" ? "دو سیستم جداگانه" : "Two separate systems."}</strong> {language === "fa" ? "نشان‌های این برنامه فقط پیشرفت آموزشی محلی را ثبت می‌کنند؛ دستاوردهای واقعی در پروفایل گیت‌هاب تعیین و نمایش داده می‌شوند." : "This app's badges track local learning only. Actual achievements are defined and shown by GitHub on your real account."}</p></div><div className="achievement-compare"><section><span className="eyebrow">INSIDE THIS ACADEMY</span><h2>{language === "fa" ? "دستاوردهای یادگیری شما" : "Your academy achievements"}</h2><div className="local-achievement-grid">{localBadges.map((item) => { const isEarned = earned.includes(item.id); return <article className={`local-achievement ${isEarned ? "earned" : "locked"}`} key={item.id}><span className="achievement-art"><Icon name={isEarned ? "trophy" : "star"} size={20} /></span><div><strong>{localized({ en: item.en, fa: item.fa }, language)}</strong><p>{localized({ en: item.descEn, fa: item.descFa }, language)}</p></div><span className="achievement-state">{isEarned ? (language === "fa" ? "گرفته‌شده" : "EARNED") : "—"}</span></article>; })}</div></section><section className="real-achievement-guide"><span className="eyebrow">REAL GITHUB ACHIEVEMENTS</span><h2>{language === "fa" ? "از مسیر مشارکت واقعی" : "Earned through real participation"}</h2><p>{language === "fa" ? "گیت‌هاب نشان‌های حسابی را بر اساس فعالیت‌هایی که خودش تعریف می‌کند اعطا می‌کند. شرایط ممکن است عوض شود؛ این راهنما آخرین بار در مارس ۲۰۲۶ بازبینی شده است." : "GitHub awards account-level badges based on activity it defines. Requirements can change; this guide was last reviewed in March 2026."}</p><div className="achievement-checklist">{achievementsGuide.map((item, index) => <label key={index} className={checked(index) ? "checked" : ""}><input type="checkbox" checked={checked(index)} onChange={() => onBookmark(`gh-achievement-check:${index}`)} /><span className="custom-checkbox"><Icon name="check" size={12} /></span><span>{localized(item, language)}</span></label>)}</div><div className="achievement-update-note"><Icon name="clock" size={14} />Last reviewed: March 2026 <span><Icon name="external" size={13} />Confirm current rules in GitHub's official profile and documentation.</span></div></section></div></div>;
  }

  if (page === "docs-workshop") {
    return <div className="page-body tool-page docs-workshop"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="docs-workshop-toolbar"><div className="docs-guidelines"><span><Icon name="checkCircle" size={15} />What it is</span><span><Icon name="checkCircle" size={15} />Install</span><span><Icon name="checkCircle" size={15} />Usage</span><span><Icon name="checkCircle" size={15} />License</span></div><button className="button button-primary button-small" onClick={() => { const next = { ...data.repository, files: { ...data.repository.files, "README.md": markdown } }; onRepositoryChange(next, "Updated README.md in documentation lab"); setSavedDoc(true); window.setTimeout(() => setSavedDoc(false), 2200); }}>{savedDoc ? <Icon name="check" size={14} /> : <Icon name="file" size={14} />}{savedDoc ? (language === "fa" ? "در مخزن ذخیره شد" : "Saved to repository") : (language === "fa" ? "ذخیره در README" : "Save to README.md")}</button></div><div className="docs-split"><section className="docs-editor-pane"><div className="docs-pane-head"><span><Icon name="edit" size={14} />MARKDOWN SOURCE</span><button className="text-action" onClick={() => setMarkdown(`# ${data.repository.name}\n\nA short, useful project description.\n\n## Features\n- Add a note\n- Keep notes in a clear list\n\n## Installation\n1. Clone this repository.\n2. Open \`index.html\` in a modern browser.\n\n## Usage\nType a note and choose **Add note**.\n\n## Contributing\nOpen an issue before starting a large change.\n\n## License\nChoose a license that matches your intended reuse.`)}>{language === "fa" ? "بارگذاری الگو" : "Load starter"}</button></div><textarea dir="ltr" spellCheck={false} value={markdown} onChange={(event) => setMarkdown(event.target.value)} aria-label="README Markdown source" /></section><section className="docs-preview-pane"><div className="docs-pane-head"><span><Icon name="eye" size={14} />PREVIEW</span><button className="text-action" onClick={() => setShowPreview((value) => !value)}>{showPreview ? (language === "fa" ? "پنهان‌کردن" : "Hide") : (language === "fa" ? "نمایش" : "Show")}</button></div>{showPreview && <div className="docs-preview" dir="auto">{renderMarkdown(markdown)}</div>}</section></div><div className="docs-workshop-footer"><span><Icon name="help" size={14} />{language === "fa" ? "Badgeها، تصویرها و فهرست مطالب را با پیوند نسبی و متن جایگزین توصیفی اضافه کنید." : "Add badges, images, and a table of contents with stable links and descriptive alt text."}</span><button className="text-action" onClick={() => onNavigate("github")}>{language === "fa" ? "دیدن README در گیت‌هاب شبیه‌ساز" : "View README in GitHub workspace"}<Icon name="arrow" size={14} /></button></div></div>;
  }

  const scenarios = [
    { title: { en: "A focused feature branch", fa: "شاخه قابلیت متمرکز" }, context: { en: "A small note-deletion feature is requested. Main should stay stable while you work.", fa: "قابلیت کوچک حذف یادداشت خواسته شده؛ main باید هنگام توسعه پایدار بماند." }, objective: { en: "Create a branch, make a focused edit, stage and commit it.", fa: "شاخه بسازید، ویرایش متمرکز بدهید و آن را آماده و کامیت کنید." }, tool: "git switch -c feature/note-delete", expected: { en: "A new branch points at the current commit and becomes active.", fa: "شاخه تازه به کامیت فعلی اشاره می‌کند و فعال می‌شود." }, hint: { en: "Use a short, descriptive branch name with a clear purpose.", fa: "نام کوتاه و توصیفی با هدف روشن انتخاب کنید." } },
    { title: { en: "A commit needs to be undone", fa: "نیاز به برگرداندن کامیت" }, context: { en: "A change is already part of shared history and must be reversed without rewriting teammates' history.", fa: "تغییری در تاریخچه مشترک ثبت شده و باید بدون بازنویسی تاریخچه هم‌تیمی‌ها برگردد." }, objective: { en: "Create a safe inverse commit and inspect the result.", fa: "کامیت معکوس امن بسازید و نتیجه را بررسی کنید." }, tool: "git revert HEAD", expected: { en: "A new commit reverses a previous snapshot while preserving history.", fa: "کامیت تازه تغییر قبلی را برمی‌گرداند و تاریخچه را نگه می‌دارد." }, hint: { en: "Revert is usually safer for a commit that has been pushed.", fa: "برای کامیت pushشده، revert معمولاً امن‌تر است." } },
    { title: { en: "Recover after a mistaken reset", fa: "بازیابی پس از reset اشتباه" }, context: { en: "A branch was moved too far back. You need to find its previous local tip.", fa: "شاخه بیش از حد عقب رفته و باید نوک محلی قبلی آن را پیدا کنید." }, objective: { en: "Inspect recent HEAD movements and identify a recovery point.", fa: "جابه‌جایی‌های اخیر HEAD را ببینید و نقطه بازیابی پیدا کنید." }, tool: "git reflog", expected: { en: "Recent reference positions are listed; create a rescue branch from the right ID.", fa: "موقعیت‌های اخیر ref فهرست می‌شوند؛ از شناسه درست شاخه نجات بسازید." }, hint: { en: "Stop making destructive changes while you investigate.", fa: "هنگام بررسی، تغییر مخرب دیگری ندهید." } },
    { title: { en: "Review before release", fa: "بازبینی پیش از انتشار" }, context: { en: "A feature is ready, but teammates need to review the change before it reaches main.", fa: "قابلیت آماده است اما پیش از ورود به main به بازبینی هم‌تیمی‌ها نیاز دارد." }, objective: { en: "Open a simulated pull request, review it, and merge only after approval.", fa: "پول‌ریکوئست شبیه‌سازی‌شده باز کنید، آن را بازبینی و فقط پس از تأیید ادغام کنید." }, tool: "Open GitHub workspace", expected: { en: "The shared history contains a two-parent merge commit.", fa: "تاریخچه مشترک کامیت ادغام دووالدی دارد." }, hint: { en: "Create a feature branch and at least one commit first.", fa: "ابتدا شاخه قابلیت و دست‌کم یک کامیت بسازید." } },
  ];
  const scenario = scenarios[selectedScenario];
  return <div className="page-body tool-page scenario-lab"><PageHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} icon={meta.icon} /><div className="scenario-lab-layout"><nav className="scenario-picker">{scenarios.map((item, index) => <button key={item.title.en} className={selectedScenario === index ? "active" : ""} onClick={() => { setSelectedScenario(index); setScenarioOutput(""); }}><span>0{index + 1}</span><strong>{localized(item.title, language)}</strong><Icon name="chevron" size={15} /></button>)}</nav><article className="scenario-brief"><div className="scenario-brief-top"><span className="eyebrow">REAL-WORLD SCENARIO 0{selectedScenario + 1}</span><span className="scenario-level">{language === "fa" ? "تمرین عملی" : "PRACTICAL EXERCISE"}</span></div><h2>{localized(scenario.title, language)}</h2><div className="scenario-context"><span className="scenario-step">01</span><div><strong>{language === "fa" ? "زمینه" : "Context"}</strong><p>{localized(scenario.context, language)}</p></div></div><div className="scenario-context"><span className="scenario-step">02</span><div><strong>{language === "fa" ? "هدف" : "Objective"}</strong><p>{localized(scenario.objective, language)}</p></div></div><div className="scenario-context"><span className="scenario-step">03</span><div><strong>{language === "fa" ? "ابزار" : "Available tool"}</strong><p>{language === "fa" ? "ترمینال، مخزن تصویری، شبیه‌ساز گیت‌هاب و درس‌های آکادمی." : "Terminal, Visual Repository, GitHub Simulator, and academy lessons."}</p></div></div><div className="scenario-expected"><span className="eyebrow">EXPECTED OUTCOME</span><p>{localized(scenario.expected, language)}</p></div><div className="scenario-lab-actions"><button className="button button-primary button-small" onClick={() => { if (scenario.tool.startsWith("git ")) { const result = onRun(scenario.tool); setScenarioOutput(result.output.join("\n")); } else onNavigate("github"); }}><Icon name="play" size={14} />{scenario.tool.startsWith("git ") ? scenario.tool : (language === "fa" ? "رفتن به شبیه‌ساز گیت‌هاب" : "Open GitHub simulator")}</button><button className="text-action" onClick={() => onNavigate("repository")}>{language === "fa" ? "ویرایش فایل‌ها" : "Edit repository files"}<Icon name="arrow" size={14} /></button></div>{scenarioOutput && <pre className="scenario-output" dir="ltr">{scenarioOutput}</pre>}<div className="scenario-hint"><Icon name="spark" size={15} /><div><strong>{language === "fa" ? "راهنمایی" : "Hint"}</strong><p>{localized(scenario.hint, language)}</p></div></div></article></div></div>;
}

export function SettingsPage({ data, t, onProfileChange, onPreferenceChange, onResetSandbox, onExportBackup, onRestoreBackup, onSoundTest }: Pick<AcademyPageProps, "data" | "t" | "onProfileChange" | "onPreferenceChange" | "onResetSandbox" | "onExportBackup" | "onRestoreBackup" | "onSoundTest">) {
  const language = data.profile.language;
  const [backupCandidate, setBackupCandidate] = useState<AppData | null>(null);
  const [backupFilename, setBackupFilename] = useState("");
  const [restoreMode, setRestoreMode] = useState<"overwrite" | "merge">("merge");
  const [backupError, setBackupError] = useState("");
  const allLessons = course.flatMap((level) => level.modules.flatMap((module) => module.lessons));

  async function handleBackupFile(event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBackupError("");
    try {
      const parsed = JSON.parse(await file.text()) as { data?: AppData; schemaVersion?: number; appVersion?: string } & Partial<AppData>;
      const candidate = (parsed.data ?? parsed) as AppData;
      if (!candidate || !candidate.profile || !candidate.learning || !candidate.repository) throw new Error(language === "fa" ? "این فایل ساختار پشتیبان معتبر ندارد." : "This file does not contain a valid academy backup.");
      if (candidate.schemaVersion !== 1) throw new Error(language === "fa" ? `نسخه طرح‌واره پشتیبانی نمی‌شود: ${candidate.schemaVersion ?? "نامشخص"}` : `Unsupported backup schema: ${candidate.schemaVersion ?? "unknown"}.`);
      const major = Number((candidate.appVersion ?? parsed.appVersion ?? "1").split(".")[0]);
      if (major > 1) throw new Error(language === "fa" ? "این پشتیبان از نسخه جدیدتری از برنامه است." : "This backup was created by a newer app version.");
      if (!Array.isArray(candidate.learning.completedLessons) || !Array.isArray(candidate.learning.bookmarks)) throw new Error(language === "fa" ? "بخش پیشرفت پشتیبان ناقص است." : "The learning progress section is incomplete.");
      setBackupCandidate(candidate);
      setBackupFilename(file.name);
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : String(error));
      setBackupCandidate(null);
    } finally {
      input.value = "";
    }
  }

  function confirmRestore() {
    if (!backupCandidate) return;
    const message = restoreMode === "overwrite"
      ? (language === "fa" ? "همه داده‌های فعلی با پشتیبان جایگزین می‌شوند. پیش از بازیابی یک پشتیبان از وضعیت فعلی دانلود خواهد شد. ادامه می‌دهید؟" : "Current learning data will be replaced. A backup of this device will be downloaded before restore. Continue?")
      : (language === "fa" ? "پیشرفت، نشان‌ها و نشانک‌ها با داده‌های این فایل ادغام می‌شوند؛ مخزن فعلی حفظ می‌شود. ادامه می‌دهید؟" : "Progress, achievements, and bookmarks will be merged; this device's repository is preserved. Continue?");
    if (!window.confirm(message)) return;
    onRestoreBackup(backupCandidate, restoreMode);
    setBackupCandidate(null);
    setBackupFilename("");
  }

  function setTheme(family: ThemeFamily) { onProfileChange({ themeFamily: family }); }

  return <div className="page-body settings-page">
    <PageHeading eyebrow="PERSONAL LEARNING SPACE" title={t("settings")} description={language === "fa" ? "زبان، ظاهر، هدف روزانه و داده‌های محلی خود را مدیریت کنید." : "Manage your language, visual style, daily goal, and local learning data."} icon="settings" />
    <section className="settings-section profile-settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="globe" size={18} /></span><div><h2>{language === "fa" ? "پروفایل یادگیری" : "Learning profile"}</h2><p>{language === "fa" ? "تنظیمات فقط روی همین دستگاه ذخیره می‌شوند." : "Preferences stay on this device."}</p></div></div><div className="settings-form-grid"><label className="setting-field"><span>{t("displayName")}</span><input className="text-input" value={data.profile.displayName} onChange={(event) => onProfileChange({ displayName: event.target.value })} maxLength={36} /></label><label className="setting-field"><span>{t("language")}</span><select className="text-input" value={language} onChange={(event) => onProfileChange({ language: event.target.value as Language })}><option value="en">English</option><option value="fa">فارسی</option></select></label><label className="setting-field"><span>{t("goal")}</span><select className="text-input" value={data.profile.learningGoal} onChange={(event) => onProfileChange({ learningGoal: event.target.value })}><option>Build confidence with Git</option><option>Collaborate on a team</option><option>Contribute to open source</option><option>Prepare for a developer role</option></select></label><label className="setting-field"><span>{t("dailyTime")} <strong>{data.profile.dailyGoalMinutes} {t("minutes")}</strong></span><input className="range-input" type="range" min="5" max="90" step="5" value={data.profile.dailyGoalMinutes} onChange={(event) => onProfileChange({ dailyGoalMinutes: Number(event.target.value) })} /><small>{language === "fa" ? "هدفی انعطاف‌پذیر؛ هیچ درسی قفل نمی‌شود." : "A flexible target. No lesson is locked behind it."}</small></label></div></section>

    <section className="settings-section theme-settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="sun" size={18} /></span><div><h2>{language === "fa" ? "ظاهر و دسترس‌پذیری" : "Appearance & accessibility"}</h2><p>{language === "fa" ? "شش خانواده بصری با حالت روشن و تیره." : "Six distinct visual families, each with light and dark modes."}</p></div><div className="mode-switch settings-mode"><button className={data.profile.themeMode === "dark" ? "active" : ""} onClick={() => onProfileChange({ themeMode: "dark" })} aria-label="Dark mode"><Icon name="moon" size={14} /></button><button className={data.profile.themeMode === "light" ? "active" : ""} onClick={() => onProfileChange({ themeMode: "light" })} aria-label="Light mode"><Icon name="sun" size={14} /></button></div></div><div className="settings-theme-grid">{(Object.keys(themeNames) as ThemeFamily[]).map((key) => <button key={key} onClick={() => setTheme(key)} className={`settings-theme-option ${data.profile.themeFamily === key ? "selected" : ""}`}><span className="theme-swatch" style={{ "--swatch-bg": themeNames[key].colors[0], "--swatch-accent": themeNames[key].colors[1], "--swatch-secondary": themeNames[key].colors[2] } as React.CSSProperties}><i /><i /><i /></span><span>{themeNames[key][language]}</span>{data.profile.themeFamily === key && <Icon name="checkCircle" size={15} />}</button>)}</div><label className="setting-switch-row"><span><strong>{language === "fa" ? "کاهش حرکت" : "Reduced motion"}<small>{language === "fa" ? "حرکت‌های غیرضروری را کاهش می‌دهد." : "Reduce non-essential transitions and movement."}</small></strong><input className="toggle-input" type="checkbox" checked={data.preferences.reducedMotion} onChange={(event) => onPreferenceChange({ reducedMotion: event.target.checked })} /></span></label></section>

    <section className="settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="book" size={18} /></span><div><h2>{language === "fa" ? "اندازه فونت" : "Font size"}</h2><p>{language === "fa" ? "اندازه نوشته‌های برنامه را انتخاب کنید." : "Choose the text size used across the app."}</p></div></div><div className="segmented-control">{([[0.85, "کوچک", "Small"], [1, "متوسط", "Medium"], [1.15, "بزرگ", "Large"], [1.3, "خیلی بزرگ", "Extra large"]] as const).map(([value, fa, en]) => <button key={value} className={(data.preferences.fontScale ?? 1) === value ? "selected" : ""} aria-pressed={(data.preferences.fontScale ?? 1) === value} onClick={() => onPreferenceChange({ fontScale: value })}>{language === "fa" ? fa : en}</button>)}</div></section>

    <section className="settings-section audio-settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="volume" size={18} /></span><div><h2>{language === "fa" ? "صدای محلی" : "Local adaptive audio"}</h2><p>{language === "fa" ? "صدا با Web Audio و بدون فایل یا سرویس بیرونی تولید می‌شود." : "Generated locally with Web Audio; no external sound files or services."}</p></div></div><div className="audio-controls"><label className="volume-row"><span>{language === "fa" ? "بلندی صدا" : "Master volume"}<strong>{Math.round(data.preferences.masterVolume * 100)}%</strong></span><input className="range-input" type="range" min="0" max="1" step="0.05" value={data.preferences.masterVolume} onChange={(event) => onPreferenceChange({ masterVolume: Number(event.target.value) })} /></label><label className="setting-switch-row"><span><strong>{language === "fa" ? "افکت صوتی" : "Sound effects"}<small>{language === "fa" ? "تکمیل درس و دستاورد" : "Lesson completion and achievement events"}</small></strong><input className="toggle-input" type="checkbox" checked={data.preferences.soundEffects} onChange={(event) => onPreferenceChange({ soundEffects: event.target.checked })} /></span></label><label className="setting-switch-row"><span><strong>{language === "fa" ? "صدای رابط" : "UI sounds"}<small>{language === "fa" ? "تعامل‌های سبک منو" : "Subtle menu interaction sounds"}</small></strong><input className="toggle-input" type="checkbox" checked={data.preferences.uiSounds} onChange={(event) => onPreferenceChange({ uiSounds: event.target.checked })} /></span></label><label className="setting-switch-row"><span><strong>{language === "fa" ? "صدای دستاورد" : "Achievement sounds"}<small>{language === "fa" ? "پاداش محلی آکادمی" : "Local academy rewards"}</small></strong><input className="toggle-input" type="checkbox" checked={data.preferences.achievementSounds} onChange={(event) => onPreferenceChange({ achievementSounds: event.target.checked })} /></span></label><button className="button button-secondary button-small audio-test" onClick={onSoundTest}><Icon name="play" size={13} />{language === "fa" ? "آزمایش صدا" : "Preview sound"}</button></div></section>

    <section className="settings-section backup-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="layers" size={18} /></span><div><h2>{language === "fa" ? "پشتیبان‌گیری و بازیابی" : "Backup & restore"}</h2><p>{language === "fa" ? "پروفایل، پیشرفت، نشانک‌ها، شبیه‌ساز و تاریخچه تمرین در JSON ذخیره می‌شوند." : "JSON includes your profile, progress, bookmarks, simulator, and practice history."}</p></div></div><div className="backup-action-row"><div><strong>{language === "fa" ? "پشتیبان محلی" : "Local backup"}<small>{language === "fa" ? "نسخه طرح‌واره ۱ · بدون اطلاعات محرمانه" : "Schema v1 · no credentials or tokens are stored"}</small></strong><button className="button button-secondary button-small" onClick={onExportBackup}><Icon name="download" size={15} />{t("export")}</button></div><div><strong>{language === "fa" ? "بازیابی از فایل JSON" : "Restore from JSON"}<small>{language === "fa" ? "پیش از اعمال، اعتبارسنجی و پیش‌نمایش انجام می‌شود." : "The file is validated and previewed before applying."}</small></strong><label className="button button-secondary button-small import-file-label"><Icon name="upload" size={15} />{t("import")}<input type="file" accept="application/json,.json" onChange={handleBackupFile} /></label></div></div>
      {backupError && <div className="backup-error"><Icon name="close" size={15} />{backupError}</div>}
      {backupCandidate && <div className="restore-preview"><div className="restore-preview-head"><span className="restore-preview-icon"><Icon name="checkCircle" size={17} /></span><div><strong>{language === "fa" ? "فایل پشتیبان معتبر است" : "Backup validated"}</strong><small>{backupFilename} · schema {backupCandidate.schemaVersion} · app {backupCandidate.appVersion}</small></div><button className="icon-button" onClick={() => setBackupCandidate(null)} aria-label={t("close")}><Icon name="close" size={15} /></button></div><div className="restore-preview-stats"><span><strong>{backupCandidate.learning.completedLessons.length}</strong>{language === "fa" ? "درس تکمیل‌شده" : "completed lessons"}</span><span><strong>{backupCandidate.learning.xp}</strong>XP</span><span><strong>{backupCandidate.learning.bookmarks.length}</strong>{language === "fa" ? "نشانک" : "bookmarks"}</span><span><strong>{backupCandidate.repository.commits.length}</strong>{language === "fa" ? "کامیت شبیه‌ساز" : "simulated commits"}</span></div><div className="restore-mode-picker"><label className={restoreMode === "merge" ? "selected" : ""}><input type="radio" name="restore-mode" checked={restoreMode === "merge"} onChange={() => setRestoreMode("merge")} /><span><strong>{language === "fa" ? "ادغام داده‌ها" : "Merge restore"}</strong><small>{language === "fa" ? "پیشرفت ترکیب می‌شود؛ مخزن فعلی حفظ می‌شود." : "Combine progress and keep this device's repository."}</small></span></label><label className={restoreMode === "overwrite" ? "selected" : ""}><input type="radio" name="restore-mode" checked={restoreMode === "overwrite"} onChange={() => setRestoreMode("overwrite")} /><span><strong>{language === "fa" ? "جایگزینی کامل" : "Full restore"}</strong><small>{language === "fa" ? "همه داده‌ها با فایل جایگزین می‌شوند؛ پشتیبان فعلی دانلود می‌شود." : "Replace all data; a backup of the current state will download first."}</small></span></label></div><button className="button button-primary button-small restore-confirm" onClick={confirmRestore}>{t("restore")}<Icon name="arrow" size={14} /></button></div>}
    </section>

    <section className="settings-section offline-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="shield" size={18} /></span><div><h2>{language === "fa" ? "آفلاین و داده‌های محلی" : "Offline asset manager"}</h2><p>{t("offline")}</p></div><span className="storage-state"><i />{t("storageReady")}</span></div><div className="offline-resource-list"><div><Icon name="book" size={15} /><span><strong>{language === "fa" ? "درس‌ها، راهنماها و واژه‌نامه" : "Lessons, guides, and glossary"}<small>{language === "fa" ? "در بسته برنامه، بدون CDN" : "Bundled with the application; no CDN"}</small></strong><span className="resource-ready">READY</span></span></div><div><Icon name="terminal" size={15} /><span><strong>{language === "fa" ? "موتور و داده شبیه‌ساز" : "Simulator engine and sample data"}<small>{language === "fa" ? "محلی؛ بدون اجرای فرمان سیستم" : "Local; no system command execution"}</small></strong><span className="resource-ready">READY</span></span></div><div><Icon name="layers" size={15} /><span><strong>{language === "fa" ? "فضای ذخیره‌سازی" : "Data storage"}<small>IndexedDB primary · localStorage fallback</small></strong><span className="resource-ready">LOCAL</span></span></div><div><Icon name="globe" size={15} /><span><strong>{language === "fa" ? "ویجت بیرونی و سرویس واقعی گیت‌هاب" : "External widgets and real GitHub services"}<small>{language === "fa" ? "در این نسخه متصل نیستند؛ برای ابزارک‌ها اینترنت لازم است." : "Not connected in this version; widgets require internet."}</small></strong><span className="resource-external">EXTERNAL</span></span></div></div></section>

    <section className="settings-section reset-version-section"><div className="settings-section-heading"><span className="settings-section-icon"><Icon name="refresh" size={18} /></span><div><h2>{language === "fa" ? "محیط و نسخه" : "Sandbox & version"}</h2><p>{language === "fa" ? "بازنشانی مخزن تمرینی، پیشرفت آموزشی را پاک نمی‌کند." : "Resetting the practice repository does not remove learning progress."}</p></div></div><div className="sandbox-reset-row"><div><strong>{language === "fa" ? "بازنشانی مخزن شبیه‌سازی‌شده" : "Reset shared simulation"}<small>{language === "fa" ? "فایل‌ها، شاخه‌ها، کامیت‌ها و GitHub Simulator به نسخه آغازین برمی‌گردند." : "Files, branches, commits, and GitHub Simulator return to their starter state."}</small></strong></div><button className="button button-danger button-small" onClick={() => { if (window.confirm(language === "fa" ? "فقط مخزن تمرینی به نسخه آغازین برگردد؟" : "Reset only the practice repository to its starter state?")) onResetSandbox(); }}><Icon name="refresh" size={14} />{t("reset")}</button></div><div className="changelog-block"><div><span className="version-mark">v1.0.0</span><strong>GitHub Zero to Pro</strong><small>Application version · schema {data.schemaVersion}</small></div><div className="changelog-list">{versionNotes.map((note) => <article key={note.version}><span>{note.version} · {note.date}</span><p>{localized(note.text, language)}</p></article>)}</div></div></section>

    <div className="settings-footer"><span>GITHUB ZERO TO PRO <i /> VERSION 1.0.0 <i /> OFFLINE-FIRST LEARNING <i /> <bdi className="credit" dir="ltr">Built and made by Arin</bdi></span><button className="button button-secondary button-small" onClick={() => window.print()}><Icon name="download" size={14} />{t("print")}</button></div>
    <div className="settings-hidden-count" aria-hidden="true">{allLessons.length} lessons available in the local academy.</div>
  </div>;
}