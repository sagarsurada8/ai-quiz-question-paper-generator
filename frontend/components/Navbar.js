"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, User, ChevronRight } from "lucide-react";
import { getHealth } from "../services/api";

const PAGE_META = {
  "/": { title: "QuizGen AI Studio", crumb: "Home" },
  "/dashboard": { title: "Dashboard", crumb: "Dashboard" },
  "/quiz-generator": { title: "AI Quiz Generator", crumb: "AI Quiz Generator" },
  "/question-paper": {
    title: "Question Paper Generator",
    crumb: "Question Paper Generator",
  },
  "/pdf-extraction": {
    title: "PDF Question Extraction",
    crumb: "PDF Question Extraction",
  },
  "/generated-papers": {
    title: "Generated Papers",
    crumb: "Generated Papers",
  },
  "/history": { title: "Quiz History", crumb: "Quiz History" },
  "/settings": { title: "Settings", crumb: "Settings" },
};

export default function Navbar({ onMenuClick }) {
  const pathname = usePathname();
  const meta =
    PAGE_META[pathname] ||
    (pathname.startsWith("/generated-papers")
      ? { title: "Generated Paper Preview", crumb: "Generated Papers" }
      : { title: "AI Quiz Generator", crumb: "Workspace" });

  const [status, setStatus] = useState({
    backendOk: null,
    geminiOk: null,
    model: "",
  });

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const res = await getHealth(false);
        if (!active) return;
        setStatus({
          backendOk: res?.backend === "connected",
          geminiOk: Boolean(res?.gemini?.valid_format && res?.gemini?.configured),
          model: res?.gemini?.model || "",
        });
      } catch {
        if (!active) return;
        setStatus({ backendOk: false, geminiOk: false, model: "" });
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <header className="app-navbar no-print">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn-outline-saas d-lg-none p-2"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <div
            className="d-none d-sm-flex align-items-center gap-1"
            style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}
          >
            <Link href="/dashboard" className="hover-underline">
              Home
            </Link>
            <ChevronRight size={12} />
            <span>{meta.crumb}</span>
          </div>
          <h1
            className="mb-0 text-truncate"
            style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--color-text)" }}
          >
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 flex-shrink-0">
        <Link
          href="/settings"
          className="badge-soft badge-neutral d-none d-md-inline-flex"
          title="FastAPI Backend Status"
        >
          <span
            className={`status-dot ${
              status.backendOk === null
                ? ""
                : status.backendOk
                ? "online"
                : "offline"
            }`}
          />
          <span>
            {status.backendOk === null
              ? "Checking API..."
              : status.backendOk
              ? "Backend Online"
              : "Backend Offline"}
          </span>
        </Link>

        <Link
          href="/settings"
          className={`badge-soft d-none d-sm-inline-flex ${
            status.geminiOk ? "badge-success" : "badge-warning"
          }`}
          title="Gemini AI Configuration Status"
        >
          <span>
            {status.geminiOk === null
              ? "Gemini..."
              : status.geminiOk
              ? `Gemini Ready`
              : "Gemini Key Needed"}
          </span>
        </Link>

        <div
          className="d-flex align-items-center gap-2 ps-2 ms-1 border-start"
          style={{ borderColor: "var(--color-border)" }}
        >
          <div
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{
              width: 32,
              height: 32,
              backgroundColor: "var(--color-primary-soft)",
              color: "var(--color-primary)",
            }}
          >
            <User size={16} />
          </div>
          <div className="d-none d-md-block" style={{ lineHeight: 1.15 }}>
            <div style={{ fontSize: "0.8rem", fontWeight: 600 }}>Educator</div>
            <div
              style={{ fontSize: "0.7rem", color: "var(--color-text-secondary)" }}
            >
              Workspace
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
