import type { Language } from "../core/types";

const messages = {
  en: {
    overview: "Overview", curriculum: "Learning path", terminal: "Git terminal", repository: "Visual repository", github: "GitHub workspace",
    tools: "Learning tools", glossary: "Glossary", cheatSheet: "Command guide", roadmap: "Roadmap", revision: "Revision center",
    rescue: "Git rescue", decision: "Command decision guide", profileGuide: "Profile masterclass", achievementsGuide: "GitHub achievements",
    docsWorkshop: "Documentation lab", scenarios: "Scenario lab", realGithubGuide: "Connect real GitHub", settings: "Settings", search: "Search lessons, commands, tools...",
    welcome: "Your Git journey starts here.", welcomeBody: "A calm, hands-on space to build real version-control instincts. No account, no risk to your files.",
    displayName: "What should we call you?", language: "Interface language", theme: "Choose a visual mood", goal: "Your learning goal", dailyTime: "Daily learning time",
    start: "Enter the academy", minutes: "minutes a day", english: "English", persian: "Persian",
    greeting: "Welcome back", continue: "Continue learning", coreProgress: "Core progress", extraProgress: "Extra progress", yourPath: "Your learning path",
    levels: "levels", lessons: "lessons", completed: "completed", xp: "XP earned", streak: "Learning activity", essential: "Essential",
    recommended: "Recommended", optional: "Optional", advanced: "Advanced", begin: "Begin lesson", markComplete: "Complete lesson", tryIt: "Open in simulator",
    check: "Check your understanding", next: "Next lesson", back: "Back to path", hint: "Need a hint?", showHint: "Show a hint", correct: "That's right. Nice work.", incorrect: "Not quite. Review the explanation and try again.",
    run: "Run command", reset: "Reset sandbox", clear: "Clear output", commandPlaceholder: "Type a simulated Git command...", terminalNotice: "Sandbox only. Commands never run on your computer.",
    files: "Files", staging: "Staging area", history: "Commit history", branches: "Branches", workingTree: "Working tree", clean: "Working tree clean", edit: "Edit file", save: "Save changes", addFile: "New file",
    overviewTab: "Overview", codeTab: "Code", issuesTab: "Issues", pullsTab: "Pull requests", actionsTab: "Project board", settingsTab: "Settings", createIssue: "New issue", createPull: "Open pull request", createRelease: "Draft a release", merge: "Merge pull request", review: "Submit review", approve: "Approve changes",
    bookmark: "Bookmark", bookmarked: "Bookmarked", export: "Export backup", import: "Import backup", print: "Export as PDF", restore: "Restore", cancel: "Cancel", close: "Close", saveSettings: "Save preferences",
    noActivity: "Your learning activity will appear here as you practice.", searchResults: "Search results", noResults: "No matching lessons or tools.", loading: "Preparing your learning space...", storageReady: "Saved on this device", offline: "Core lessons and simulations are available offline.",
    achievements: "Achievements", mistakes: "Learning moments", dailyGoal: "Daily goal", thisWeek: "This week", allLevels: "Explore all levels", welcomeLevel: "A quick note before you begin", levelOneNote: "After Level 1, you will have the essentials to start using Git on real projects. The later levels add collaboration, recovery, and professional workflows.",
  },
  fa: {
    overview: "نمای کلی", curriculum: "مسیر یادگیری", terminal: "ترمینال گیت", repository: "مخزن تصویری", github: "محیط گیت‌هاب",
    tools: "ابزارهای یادگیری", glossary: "واژه‌نامه", cheatSheet: "راهنمای فرمان‌ها", roadmap: "نقشه راه", revision: "مرکز مرور",
    rescue: "نجات گیت", decision: "راهنمای انتخاب فرمان", profileGuide: "استادکلاس پروفایل", achievementsGuide: "دستاوردهای گیت‌هاب",
    docsWorkshop: "کارگاه مستندسازی", scenarios: "آزمایشگاه سناریو", realGithubGuide: "اتصال به گیت‌هاب واقعی", settings: "تنظیمات", search: "جست‌وجوی درس، فرمان و ابزار...",
    welcome: "سفر گیت شما از اینجا آغاز می‌شود.", welcomeBody: "فضایی آرام و عملی برای ساختن مهارت‌های واقعی کنترل نسخه؛ بدون حساب کاربری و بدون خطر برای فایل‌های شما.",
    displayName: "دوست دارید چه صدایتان کنیم؟", language: "زبان رابط کاربری", theme: "حال‌وهوای بصری را انتخاب کنید", goal: "هدف یادگیری شما", dailyTime: "زمان یادگیری روزانه",
    start: "ورود به آکادمی", minutes: "دقیقه در روز", english: "انگلیسی", persian: "فارسی",
    greeting: "خوش برگشتی", continue: "ادامه یادگیری", coreProgress: "پیشرفت اصلی", extraProgress: "پیشرفت تکمیلی", yourPath: "مسیر یادگیری شما",
    levels: "سطح", lessons: "درس", completed: "تکمیل‌شده", xp: "امتیاز تجربه", streak: "فعالیت یادگیری", essential: "ضروری",
    recommended: "پیشنهادی", optional: "اختیاری", advanced: "پیشرفته", begin: "شروع درس", markComplete: "تکمیل درس", tryIt: "تمرین در شبیه‌ساز",
    check: "درک خود را بسنجید", next: "درس بعدی", back: "بازگشت به مسیر", hint: "راهنمایی می‌خواهید؟", showHint: "نمایش راهنمایی", correct: "درست است؛ عالی پیش رفتید.", incorrect: "هنوز نه؛ توضیح را مرور کنید و دوباره تلاش کنید.",
    run: "اجرای فرمان", reset: "بازنشانی محیط", clear: "پاک‌کردن خروجی", commandPlaceholder: "یک فرمان شبیه‌سازی‌شده گیت بنویسید...", terminalNotice: "فقط محیط تمرینی؛ فرمان‌ها روی رایانه شما اجرا نمی‌شوند.",
    files: "فایل‌ها", staging: "محیط آماده‌سازی", history: "تاریخچه کامیت", branches: "شاخه‌ها", workingTree: "درخت کاری", clean: "درخت کاری تمیز است", edit: "ویرایش فایل", save: "ذخیره تغییرات", addFile: "فایل جدید",
    overviewTab: "نمای کلی", codeTab: "کد", issuesTab: "مسائل", pullsTab: "پول‌ریکوئست‌ها", actionsTab: "تابلوی پروژه", settingsTab: "تنظیمات", createIssue: "مسئله جدید", createPull: "ایجاد پول‌ریکوئست", createRelease: "پیش‌نویس انتشار", merge: "ادغام پول‌ریکوئست", review: "ثبت بازبینی", approve: "تأیید تغییرات",
    bookmark: "نشان‌کردن", bookmarked: "نشان‌شده", export: "خروجی پشتیبان", import: "درون‌ریزی پشتیبان", print: "خروجی PDF", restore: "بازیابی", cancel: "لغو", close: "بستن", saveSettings: "ذخیره تنظیمات",
    noActivity: "با تمرین شما، فعالیت‌های یادگیری اینجا نمایش داده می‌شوند.", searchResults: "نتایج جست‌وجو", noResults: "درس یا ابزار مرتبطی پیدا نشد.", loading: "در حال آماده‌سازی فضای یادگیری...", storageReady: "روی این دستگاه ذخیره شده", offline: "درس‌ها و شبیه‌سازهای اصلی آفلاین در دسترس‌اند.",
    achievements: "دستاوردها", mistakes: "نکته‌های یادگیری", dailyGoal: "هدف روزانه", thisWeek: "این هفته", allLevels: "مشاهده همه سطح‌ها", welcomeLevel: "نکته‌ای کوتاه پیش از شروع", levelOneNote: "پس از سطح اول، دانش ضروری برای آغاز کار با گیت در پروژه‌های واقعی را خواهید داشت. سطح‌های بعدی همکاری، بازیابی و گردش‌کار حرفه‌ای را اضافه می‌کنند.",
  },
} satisfies Record<Language, Record<string, string>>;

export type MessageKey = keyof typeof messages.en;
export function translate(language: Language, key: MessageKey): string {
  return messages[language][key] ?? messages.en[key];
}