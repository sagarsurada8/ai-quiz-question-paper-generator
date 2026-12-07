import "bootstrap/dist/css/bootstrap.min.css";
import "../styles/globals.css";
import "../styles/dashboard.css";
import AppShell from "../components/AppShell";

export const metadata = {
  title: "QuizGen AI – AI Quiz & Question Paper Generator",
  description:
    "Learn • Generate • Excel. Interactive 3D Generative AI assessment studio powered by Google Gemini, Three.js, FastAPI, SQLite, and ReportLab.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
