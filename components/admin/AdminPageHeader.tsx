'use client'

import React from 'react'
import { AdminTab } from './AdminSidebar'
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
} from 'lucide-react'

export interface AdminStatsSummary {
  liveCoursesCount: number
  totalCoursesCount: number
  videoCount: number
  pdfCount: number
  testsCount: number
  storageBytes: number
  storageFormatted: string
}

interface AdminPageHeaderProps {
  currentTab: AdminTab
  onBack: () => void
  stats: AdminStatsSummary
  onRefresh: () => void
  refreshing?: boolean
}

export function AdminPageHeader({
  currentTab,
  onBack,
  onRefresh,
  refreshing = false,
}: AdminPageHeaderProps) {
  const tabTitles: Record<AdminTab, { title: string; category: string }> = {
    dashboard: { title: 'Dashboard Overview', category: 'ADMINISTRATION' },
    courses: { title: 'Courses & Prices', category: 'CURRICULUM, CONTENT & PAYMENTS' },
    tests: { title: 'Test Series', category: 'STUDENT EVALUATION' },
    profile: { title: 'My Profile', category: 'SECURITY & SETTINGS' },
  }

  const currentInfo = tabTitles[currentTab]

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E6DFCC]/60 w-full">
      <div className="flex items-center gap-3.5">
        {currentTab !== 'dashboard' && (
          <button
            onClick={onBack}
            className="size-10 rounded-full bg-white border border-[#E6DFCC]/80 flex items-center justify-center text-[#13321F] hover:bg-[#F8F4EA] transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="Back to Dashboard"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
          </button>
        )}

        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#E8A33D] block">
            {currentInfo.category}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#13321F] tracking-tight mt-0.5">
            {currentInfo.title}
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="admin-pill-btn flex-1 sm:flex-initial h-10 px-3.5 rounded-full bg-white border border-[#E6DFCC] text-xs font-bold text-[#13321F] hover:bg-[#F8F4EA] transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          title="Refresh data from Firebase"
        >
          <RefreshCw className={`size-3.5 text-[#13321F] ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="admin-pill-btn flex-1 sm:flex-initial h-10 px-4 rounded-full bg-[#13321F] text-xs font-bold text-white hover:bg-[#1C4B3A] transition shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <span>View Live Site</span>
          <ExternalLink className="size-3 text-[#E8A33D]" />
        </a>
      </div>
    </div>
  )
}
