"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  FileText,
  FileUp,
  LayoutDashboard,
  ArrowRight,
  Brain,
  ShieldCheck,
  Printer,
} from "lucide-react";
import StatCard from "../components/StatCard";
import { getDashboardStats } from "../services/api";

const HeroScene = dynamic(() => import("../components/3d/HeroScene"), {
  ssr: false,
  loading: () => (
    <div
      className="d-flex align-items-center justify-content-center rounded-3"
      style={{ height: 390, color: "#94A3B8", fontSize: "0.85rem" }}
    >
      Initializing 3D AI Studio...
    </div>
  ),
});

const FEATURES = [
  {
    title: "AI Quiz Generator",
    desc: "Generate MCQs, True/False, Short & Long Answer quizzes with explanations and instant single-question regeneration.",
    href: "/quiz-generator",
    icon: Brain,
  },
  {
    title: "PDF-Grounded Questions",
    desc: "Upload textbooks or lecture notes; our Python PDF reader extracts content and Gemini builds contextual questions.",
    href: "/pdf-extraction",
    icon: FileUp,
  },
  {
    title: "University Exam Papers",
    desc: "Create sectioned question papers with balanced marks allocation and download real ReportLab examination PDFs.",
    href: "/question-paper",
    icon: Printer,
  },
];

export default function HomePage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* 3D Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="hero-banner-3d mb-4"
        style={{ padding: "2rem 2.25rem" }}
      >
        <div className="row align-items-center g-4">
          <div className="col-12 col-lg-6">
            <div
              className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3"
              style={{
                background: "rgba(56, 189, 248, 0.14)",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                color: "#38BDF8",
                fontSize: "0.78rem",
                fontWeight: 600,
              }}
            >
              <Sparkles size={14} />
              <span>QuizGen AI • Learn • Generate • Excel</span>
            </div>

            <h2
              className="mb-3"
              style={{
                fontSize: "clamp(1.7rem, 2.8vw, 2.35rem)",
                fontWeight: 800,
                letterSpacing: "-0.025em",
                lineHeight: 1.15,
              }}
            >
              AI Quiz &amp; Question Paper Generator
            </h2>

            <p
              className="mb-4"
              style={{
                fontSize: "1rem",
                color: "#CBD5E1",
                lineHeight: 1.6,
                maxWidth: "540px",
              }}
            >
              Create intelligent quizzes and examination papers using the power of
              Generative AI.
            </p>

            <div className="d-flex flex-wrap gap-2 mb-3">
              <Link href="/quiz-generator" className="hero-btn-light">
                <Sparkles size={16} />
                <span>Start Generating Quiz</span>
              </Link>
              <Link href="/question-paper" className="hero-btn-glass">
                <FileText size={16} />
                <span>Create Exam Paper</span>
              </Link>
              <Link href="/dashboard" className="hero-btn-glass">
                <LayoutDashboard size={16} />
                <span>Open Dashboard</span>
              </Link>
            </div>

            <div
              className="d-flex flex-wrap align-items-center gap-3 pt-2"
              style={{ fontSize: "0.78rem", color: "#94A3B8" }}
            >
              <span className="d-inline-flex align-items-center gap-1">
                <ShieldCheck size={14} style={{ color: "#38BDF8" }} />
                Live Google Gemini AI
              </span>
              <span>•</span>
              <span>Interactive 3D Workspace</span>
              <span>•</span>
              <span>ReportLab PDF Export</span>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div
              className="rounded-4 overflow-hidden"
              style={{
                background:
                  "radial-gradient(circle at 50% 45%, rgba(81, 70, 229, 0.25), rgba(17, 21, 38, 0.55))",
                border: "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <HeroScene height={385} />
            </div>
          </div>
        </div>
      </motion.section>

      {/* Live SQLite Overview Strip */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard
            label="Quizzes Saved"
            value={stats ? stats.total_quizzes : "—"}
            icon={Sparkles}
            subtitle="SQLite storage"
            delayClass="delay-1"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            label="Exam Papers"
            value={stats ? stats.total_papers : "—"}
            icon={FileText}
            subtitle="ReportLab PDFs"
            delayClass="delay-2"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            label="Questions Generated"
            value={stats ? stats.total_questions : "—"}
            icon={Brain}
            subtitle="Powered by Gemini"
            delayClass="delay-3"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            label="PDFs Processed"
            value={stats ? stats.total_pdfs : "—"}
            icon={FileUp}
            subtitle="Extracted via pypdf"
            delayClass="delay-4"
          />
        </div>
      </div>

      {/* Feature Cards */}
      <div className="row g-4">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div key={feat.href} className="col-12 col-md-4">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * idx, duration: 0.35 }}
                className="saas-card saas-card-interactive h-100"
              >
                <div className="saas-card-body d-flex flex-column justify-content-between h-100">
                  <div>
                    <div className="stat-icon-box mb-3">
                      <Icon size={20} />
                    </div>
                    <h3 className="mb-2" style={{ fontSize: "1.02rem", fontWeight: 700 }}>
                      {feat.title}
                    </h3>
                    <p
                      className="mb-3"
                      style={{
                        fontSize: "0.86rem",
                        color: "var(--color-text-secondary)",
                        lineHeight: 1.55,
                      }}
                    >
                      {feat.desc}
                    </p>
                  </div>
                  <Link
                    href={feat.href}
                    className="d-inline-flex align-items-center gap-1 fw-semibold"
                    style={{ fontSize: "0.85rem", color: "var(--color-primary)" }}
                  >
                    <span>Launch tool</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
