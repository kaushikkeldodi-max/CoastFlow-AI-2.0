import React from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

export default function PageHeader({ title, description, breadcrumbs = [], actions = null, icon: Icon }) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-slate-200/80 pb-5 dark:border-white/[0.06] sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[#7a8699]">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors duration-150 hover:text-teal-600 dark:hover:text-[#00e5c7]"
          >
            <Home className="h-3 w-3" />
            <span>Overview</span>
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              <ChevronRight className="h-3 w-3 text-slate-400 dark:text-[#4e5869]" />
              {crumb.to ? (
                <Link
                  to={crumb.to}
                  className="rounded px-1 py-0.5 transition-colors duration-150 hover:text-teal-600 dark:hover:text-[#00e5c7]"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-slate-800 dark:text-[#e6edf3]">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <div className="flex items-center gap-3.5">
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/[0.08] dark:bg-[#131920] dark:text-[#eef2f7]">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl font-bold tracking-tight text-slate-900 dark:text-[#eef2f7] sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-0.5 text-sm text-slate-600 dark:text-[#7a8699]">{description}</p>
            )}
          </div>
        </div>
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  )
}
