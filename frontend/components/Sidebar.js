"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  Sparkles,
  FileText,
  FileUp,
  Files,
  History,
  Settings,
  GraduationCap,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Studio Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/quiz-generator", label: "AI Quiz Generator", icon: Sparkles },
  { href: "/question-paper", label: "Question Paper Generator", icon: FileText },
  { href: "/pdf-extraction", label: "PDF Question Extraction", icon: FileUp },
  { href: "/generated-papers", label: "Generated Papers", icon: Files },
  { href: "/history", label: "Quiz History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();

  return (
    <>
      <div
        className={`sidebar-backdrop no-print ${open ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`app-sidebar no-print ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo-mark">
            <GraduationCap size={19} />
          </div>
          <div className="flex-grow-1 min-w-0">
            <div className="sidebar-brand-title text-truncate">QuizGen AI</div>
            <div className="sidebar-brand-sub">Learn • Generate • Excel</div>
          </div>
          <button
            type="button"
            className="btn btn-sm text-light d-lg-none p-1"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section-label">Workspace</div>
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${isActive ? "active" : ""}`}
                onClick={onClose}
              >
                <Icon size={17} />
                <span className="text-truncate">{item.label}</span>
              </Link>
            );
          })}

          <div className="sidebar-section-label mt-3">Library &amp; System</div>
          {NAV_ITEMS.slice(5).map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${isActive ? "active" : ""}`}
                onClick={onClose}
              >
                <Icon size={17} />
                <span className="text-truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="fw-semibold text-light mb-1">QuizGen AI Engine</div>
          <div style={{ fontSize: "0.73rem" }}>
            Three.js • Gemini • FastAPI • SQLite
          </div>
        </div>
      </aside>
    </>
  );
}
