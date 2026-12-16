import React from 'react'
import { Link } from 'react-router-dom'
import { Home, LayoutDashboard } from 'lucide-react'
import { CoastFlowLogo } from '../components/MaritimeIcons'

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900 dark:bg-[#07090d] dark:text-[#eef2f7]">
      <div aria-hidden="true" className="cmd-grid-mesh pointer-events-none fixed inset-0 hidden dark:block" />
      <div aria-hidden="true" className="cmd-noise-overlay pointer-events-none fixed inset-0 hidden dark:block" />

      <div className="maritime-card relative z-[1] max-w-md p-8">
        <CoastFlowLogo size={56} className="mx-auto shadow-glow-cyan" />
        <div className="font-telemetry telemetry-value mt-4 text-xs font-bold uppercase tracking-widest">
          404 · Uncharted Coordinates
        </div>
        <h1 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-[#eef2f7]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#7a8699]">
          The requested navigation route does not exist in this CoastFlow AI workspace.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="font-display inline-flex items-center gap-1.5 rounded-xl bg-[#00e5c7] px-4 py-2.5 text-xs font-bold text-[#07090d] shadow-[0_0_20px_-6px_rgba(0,229,199,0.5)] hover:bg-[#1ff0d4]"
          >
            <LayoutDashboard className="h-4 w-4" /> Go to Dashboard
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#131920] dark:text-[#eef2f7] dark:hover:border-white/[0.2]"
          >
            <Home className="h-4 w-4" /> Home Page
          </Link>
        </div>
      </div>
    </div>
  )
}
