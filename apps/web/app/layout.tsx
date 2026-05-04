import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Clock,
  BarChart3,
  Zap,
  Activity,
} from "lucide-react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MediRoute — Multi-Agent Healthcare Voice AI",
  description:
    "Production-ready multi-agent voice AI system for hospitals built on Ringg AI.",
};

const NAV_ITEMS = [
  { href: "/", label: "Live Monitor", icon: LayoutDashboard },
  { href: "/agents", label: "Agents", icon: Users },
  { href: "/sessions", label: "Sessions", icon: Clock },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex h-screen overflow-hidden bg-gray-50 text-gray-900">
        {/* Sidebar */}
        <aside className="flex w-60 flex-col border-r border-gray-200 bg-white flex-shrink-0">
          <div className="flex items-center gap-2.5 border-b border-gray-100 px-5 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Activity className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">MediRoute</p>
              <p className="text-xs text-gray-400">Voice AI Platform</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-3">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="border-t border-gray-100 p-4">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-indigo-500" />
              <span className="text-xs text-gray-500">Powered by Ringg AI</span>
            </div>
            <p className="mt-1 text-xs text-gray-400">City General Hospital</p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex flex-1 flex-col overflow-y-auto">{children}</main>
      </body>
    </html>
  );
}
