import React, { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import { PageSkeleton } from './components/StateFeedback'
import DashboardPage from './pages/DashboardPage'
import VesselsPage from './pages/VesselsPage'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const VoyageTrackerPage = lazy(() => import('./pages/VoyageTrackerPage'))
const RouteOptimizerPage = lazy(() => import('./pages/RouteOptimizerPage'))
const TrucksPage = lazy(() => import('./pages/TrucksPage'))
const SimulatorPage = lazy(() => import('./pages/SimulatorPage'))
const AlertsPage = lazy(() => import('./pages/AlertsPage'))
const ContactsPage = lazy(() => import('./pages/ContactsPage'))
const CargoPage = lazy(() => import('./pages/CargoPage'))
const PortsPage = lazy(() => import('./pages/PortsPage'))
const StoragePage = lazy(() => import('./pages/StoragePage'))
const AisSimulatorPage = lazy(() => import('./pages/AisSimulatorPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function FullscreenFallback() {
  return (
    <div className="min-h-screen bg-slate-50 p-6 dark:bg-navy-950 sm:p-10">
      <div className="mx-auto max-w-6xl">
        <PageSkeleton />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<FullscreenFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/vessels" element={<VesselsPage />} />
          <Route path="/voyage-tracker" element={<VoyageTrackerPage />} />
          <Route path="/route-optimizer" element={<RouteOptimizerPage />} />
          <Route path="/trucks" element={<TrucksPage />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/cargo" element={<CargoPage />} />
          <Route path="/ports" element={<PortsPage />} />
          <Route path="/storage" element={<StoragePage />} />
          <Route path="/ais-simulator" element={<AisSimulatorPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
