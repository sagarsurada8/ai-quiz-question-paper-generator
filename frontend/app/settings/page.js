"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, Server, Palette, Save } from "lucide-react";
import Toast from "../../components/Toast";
import { API_BASE_URL, extractErrorMessage, getHealth } from "../../services/api";

export default function SettingsPage() {
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(true);
  const [verifyingAi, setVerifyingAi] = useState(false);

  const [theme, setTheme] = useState("light");
  const [defaultInstitution, setDefaultInstitution] = useState(
    "Department of Computer Science & Engineering"
  );
  const [defaultYear, setDefaultYear] = useState("2026-27");
  const [toast, setToast] = useState({ message: "", type: "success" });

  async function runHealthCheck(verifyLive = false) {
    if (verifyLive) setVerifyingAi(true);
    else setChecking(true);

    try {
      const res = await getHealth(verifyLive);
      setHealth(res);
      if (verifyLive) {
        setToast({
          message: res?.gemini?.message || "Connection verified.",
          type: res?.gemini?.connected ? "success" : "error",
        });
      }
    } catch (err) {
      setHealth(null);
      if (verifyLive) {
        setToast({
          message: extractErrorMessage(err, "Backend API is unreachable."),
          type: "error",
        });
      }
    } finally {
      setChecking(false);
      setVerifyingAi(false);
    }
  }

  useEffect(() => {
    runHealthCheck(false);
    setTheme(localStorage.getItem("aqg_theme") || "light");
    const savedInst = localStorage.getItem("aqg_default_institution");
    const savedYear = localStorage.getItem("aqg_default_year");
    if (savedInst) setDefaultInstitution(savedInst);
    if (savedYear) setDefaultYear(savedYear);
  }, []);

  function handleSavePreferences(e) {
    e.preventDefault();
    localStorage.setItem("aqg_theme", theme);
    localStorage.setItem("aqg_default_institution", defaultInstitution);
    localStorage.setItem("aqg_default_year", defaultYear);
    document.documentElement.setAttribute("data-theme", theme);
    setToast({ message: "Preferences saved.", type: "success" });
  }

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-6">
        <div className="saas-card h-100">
          <div className="saas-card-header">
            <div className="d-flex align-items-center gap-2">
              <Server size={18} style={{ color: "var(--color-primary)" }} />
              <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
                Backend &amp; Gemini API Status
              </h2>
            </div>
            <button
              type="button"
              className="btn-outline-saas py-1 px-2"
              disabled={verifyingAi}
              onClick={() => runHealthCheck(true)}
            >
              <RefreshCw size={14} />
              <span>{verifyingAi ? "Testing..." : "Test Live AI"}</span>
            </button>
          </div>

          <div className="saas-card-body">
            {checking ? (
              <div className="text-secondary">Checking backend status...</div>
            ) : !health ? (
              <div className="alert alert-danger mb-0">
                Cannot reach FastAPI backend at <code>{API_BASE_URL}</code>. Ensure
                uvicorn is running on port 8000.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
                  <span className="text-secondary" style={{ fontSize: "0.875rem" }}>
                    FastAPI Backend
                  </span>
                  <span className="badge-soft badge-success">Connected</span>
                </div>

                <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
                  <span className="text-secondary" style={{ fontSize: "0.875rem" }}>
                    SQLite Database
                  </span>
                  <span
                    className={`badge-soft ${
                      health.database === "connected"
                        ? "badge-success"
                        : "badge-danger"
                    }`}
                  >
                    {health.database}
                  </span>
                </div>

                <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
                  <span className="text-secondary" style={{ fontSize: "0.875rem" }}>
                    Gemini API Key Status
                  </span>
                  <span
                    className={`badge-soft ${
                      health.gemini?.connected
                        ? "badge-success"
                        : "badge-warning"
                    }`}
                  >
                    {health.gemini?.connected ? "Configured & Ready" : "Action Needed"}
                  </span>
                </div>

                <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
                  <span className="text-secondary" style={{ fontSize: "0.875rem" }}>
                    Active Gemini Model
                  </span>
                  <code style={{ fontSize: "0.82rem" }}>
                    {health.gemini?.model || "gemini-3.5-flash-lite"}
                  </code>
                </div>

                <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
                  <span className="text-secondary" style={{ fontSize: "0.875rem" }}>
                    API Base URL
                  </span>
                  <code style={{ fontSize: "0.82rem" }}>{API_BASE_URL}</code>
                </div>

                <div
                  className="p-3 rounded-2 border d-flex align-items-start gap-2"
                  style={{
                    backgroundColor: "var(--color-surface-muted)",
                    borderColor: "var(--color-border)",
                    fontSize: "0.82rem",
                  }}
                >
                  <ShieldCheck
                    size={17}
                    className="flex-shrink-0 mt-1"
                    style={{ color: "var(--color-primary)" }}
                  />
                  <div>
                    <div className="fw-semibold mb-1">Credential Security</div>
                    <div className="text-secondary">
                      {health.gemini?.message} Secret API keys remain strictly inside{" "}
                      <code>AI_Quiz_Generator/.env</code> on the Python server and are
                      never transmitted to the browser.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="col-12 col-lg-6">
        <form className="saas-card h-100" onSubmit={handleSavePreferences}>
          <div className="saas-card-header">
            <div className="d-flex align-items-center gap-2">
              <Palette size={18} style={{ color: "var(--color-primary)" }} />
              <h2 className="mb-0" style={{ fontSize: "1rem", fontWeight: 700 }}>
                Application &amp; Theme Settings
              </h2>
            </div>
          </div>

          <div className="saas-card-body">
            <div className="mb-3">
              <label className="form-label-saas">Theme Preference</label>
              <select
                className="form-select"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="light">Clean White &amp; Light Grey (Default)</option>
                <option value="slate">Soft Slate Contrast</option>
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label-saas">
                Default Institution Name (Question Papers)
              </label>
              <input
                type="text"
                className="form-control"
                value={defaultInstitution}
                onChange={(e) => setDefaultInstitution(e.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className="form-label-saas">Default Academic Year</label>
              <input
                type="text"
                className="form-control"
                value={defaultYear}
                onChange={(e) => setDefaultYear(e.target.value)}
              />
            </div>

            <div
              className="p-3 rounded-2 border mb-4"
              style={{
                backgroundColor: "var(--color-surface-muted)",
                borderColor: "var(--color-border)",
                fontSize: "0.82rem",
              }}
            >
              <div className="fw-semibold mb-1">Application Information</div>
              <div className="text-secondary">
                Version {health?.version || "2.0.0"} • Next.js + Bootstrap 5 + FastAPI +
                Google Gemini + ReportLab PDF + SQLite
              </div>
            </div>

            <div className="d-flex justify-content-end">
              <button type="submit" className="btn-primary-saas">
                <Save size={15} />
                <span>Save Settings</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />
    </div>
  );
}
