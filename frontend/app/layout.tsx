import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import { Navbar } from "../components/Navbar";
import { AuthModal } from "../components/AuthModal";
import { LicenseGuard } from "../components/LicenseGuard";

export const metadata: Metadata = {
  title: "CricPulse - Local Cricket Live Score & Scorer Console",
  description: "Real-time ball-by-ball cricket live scoring, dynamic Cricbuzz-style scorecards, and local tournament management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 selection:bg-cyan-500 selection:text-black transition-colors">
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <LicenseGuard>
                {/* Navigation Bar with Theme Switcher, Role Switcher & Google Auth */}
                <Navbar />

                {/* Global Google / Email Auth Modal */}
                <AuthModal />

                {/* Main Content Area */}
                <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-28 md:pb-8">
                  {children}
                </main>

                {/* Footer */}
                <footer className="border-t border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#070b14] py-6 text-center text-xs text-slate-500 transition-colors">
                  <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p>© 2026 CricPulse • Local Cricket Real-Time Live Scoring Engine</p>
                    <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span> SignalR Ready
                      </span>
                      <span>•</span>
                      <span>Role-Based Control (Admin / Scorer / Viewer)</span>
                    </div>
                  </div>
                </footer>
              </LicenseGuard>
            </ToastProvider>

          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
