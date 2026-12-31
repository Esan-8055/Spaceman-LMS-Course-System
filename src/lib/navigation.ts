export interface SidebarNavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "users"
    | "graduation-cap"
    | "book-open"
    | "layers"
    | "play-circle"
    | "file-text"
    | "database"
    | "clipboard-check"
    | "bar-chart-3"
    | "credit-card"
    | "wallet"
    | "trophy"
    | "megaphone"
    | "message-square"
    | "settings"
    | "shield-check"
    | "user";
  badge?: string;
}

export interface PublicNavLink {
  label: string;
  href: string;
  external?: boolean;
}

export const PUBLIC_NAV_LINKS: readonly PublicNavLink[] = [
  { label: "Features", href: "/#platform" },
  { label: "Mock Exams", href: "/#exam-engine" },
  { label: "Portals", href: "/#portals" },
  { label: "Testimonials", href: "/#testimonials" },
  { label: "Blogs", href: "https://www.spacemanacademy.com/blogs", external: true },
] as const;

export const STUDENT_NAV_ITEMS: SidebarNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard" },
  { label: "Courses", href: "/courses", icon: "book-open" },
  { label: "Study Materials", href: "/materials", icon: "file-text" },
  { label: "Examinations", href: "/exams", icon: "clipboard-check" },
  { label: "Results & Analytics", href: "/results", icon: "bar-chart-3" },
  { label: "Leaderboard", href: "/leaderboard", icon: "trophy" },
  { label: "Doubt Support", href: "/doubts", icon: "message-square" },
  { label: "Subscription", href: "/subscription", icon: "credit-card" },
  { label: "Profile", href: "/profile", icon: "user" },
];

export const FACULTY_NAV_ITEMS: SidebarNavItem[] = [
  { label: "Overview", href: "/faculty", icon: "layout-dashboard" },
  { label: "Assigned Courses", href: "/faculty/courses", icon: "book-open" },
  { label: "Lessons", href: "/faculty/lessons", icon: "play-circle" },
  { label: "Study Materials", href: "/faculty/materials", icon: "file-text" },
  { label: "Question Bank", href: "/faculty/questions", icon: "database" },
  { label: "Performance", href: "/faculty/performance", icon: "bar-chart-3" },
  { label: "Doubts", href: "/faculty/doubts", icon: "message-square" },
];

export const ADMIN_NAV_ITEMS: SidebarNavItem[] = [
  { label: "Overview", href: "/admin", icon: "layout-dashboard" },
  { label: "Students", href: "/admin/students", icon: "users" },
  { label: "Faculty", href: "/admin/faculty", icon: "graduation-cap" },
  { label: "Courses", href: "/admin/courses", icon: "book-open" },
  { label: "Units", href: "/admin/units", icon: "layers" },
  { label: "Lessons", href: "/admin/lessons", icon: "play-circle" },
  { label: "Study Materials", href: "/admin/materials", icon: "file-text" },
  { label: "Question Bank", href: "/admin/questions", icon: "database" },
  { label: "Examinations", href: "/admin/exams", icon: "clipboard-check" },
  { label: "Results", href: "/admin/results", icon: "bar-chart-3" },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: "credit-card" },
  { label: "Payments", href: "/admin/payments", icon: "wallet" },
  { label: "Leaderboard", href: "/admin/leaderboard", icon: "trophy" },
  { label: "Announcements", href: "/admin/announcements", icon: "megaphone" },
  { label: "Doubt Management", href: "/admin/doubts", icon: "message-square" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: "shield-check" },
  { label: "Settings", href: "/admin/settings", icon: "settings" },
];

