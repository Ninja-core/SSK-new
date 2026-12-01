'use client'

import React from 'react'
import { AdminUser } from '@/services/authService'
import { AdminTab } from '../AdminSidebar'
import { AdminStatsSummary } from '../AdminPageHeader'
import type { CourseRecord } from '@/lib/course-types'
import {
  BookOpen,
  Video,
  FileCheck2,
  ArrowUpRight,
  UserCheck,
  ArrowRight,
  Globe,
  HardDrive,
  FolderKanban,
  CreditCard,
  Plus,
} from 'lucide-react'

interface DashboardHomeViewProps {
  currentUser: AdminUser
  stats: AdminStatsSummary
  courses: CourseRecord[]
  onNavigateTab: (tab: AdminTab) => void
  onOpenCourseContent?: (courseId: string) => void
}

export function DashboardHomeView({
  currentUser,
  stats,
  courses,
  onNavigateTab,
}: DashboardHomeViewProps) {
  const storageLimitBytes = 5 * 1024 * 1024 * 1024 // 5 GB
  const storagePercent =
    stats.storageBytes > 0
      ? Math.min(100, Math.max(2, Math.round((stats.storageBytes / storageLimitBytes) * 100)))
      : 0
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (circumference * storagePercent) / 100

  const paidItemsWithPaymentLinks = courses.reduce(
    (acc, c) => acc + (c.contents?.filter((i) => !i.isFreePreview && Boolean(i.paymentUrl?.trim())).length || 0),
    0
  )

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200 w-full">
      {/* BENTO GRID ROW 1: Workspace Overview (8 cols) + Profile Summary (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch w-full">
        {/* 1. Clean Workspace Overview Card */}
        <div className="lg:col-span-8 admin-glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-8 flex flex-col justify-between relative overflow-hidden border border-[#E6DFCC]/70 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6DFCC]/50">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#E8A33D]" />
              <h3 className="text-xs font-black uppercase tracking-widest text-[#6B7A70]">
                INSTITUTE WORKSPACE
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3EC] text-[#13321F] text-[10px] font-black uppercase tracking-wider">
              <Globe className="size-3 text-[#2E9E6B]" />
              Firebase Connected
            </span>
          </div>

          <div className="my-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#13321F] tracking-tight">
                {stats.totalCoursesCount === 0
                  ? 'Ready to build your curriculum'
                  : `${stats.liveCoursesCount} of ${stats.totalCoursesCount} Courses Published`}
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7A70] mt-1.5 max-w-xl leading-relaxed">
                {stats.totalCoursesCount === 0
                  ? 'Create your first course in Courses & Prices, set pricing and payment links, upload chapter videos and PDFs, and publish to the live site.'
                  : 'Every update to course details, pricing, payment links, video lectures, and PDF notes automatically reflects on the public website once published.'}
              </p>
            </div>

            <button
              onClick={() => onNavigateTab('courses')}
              className="admin-pill-btn w-full sm:w-auto h-11 px-5 rounded-full bg-[#13321F] text-xs font-bold text-white hover:bg-[#1C4B3A] transition shadow-md self-start sm:self-center shrink-0 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="size-4 text-[#E8A33D]" />
              <span>{stats.totalCoursesCount === 0 ? 'Create Course' : 'Manage Courses'}</span>
            </button>
          </div>

          {/* Clean Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6DFCC]/60 pt-4 border-t border-[#E6DFCC]/60 text-center">
            <div className="px-2 py-2 sm:py-0">
              <span className="block text-2xl font-black text-[#13321F]">
                {stats.liveCoursesCount}
              </span>
              <span className="block text-[10px] font-bold text-[#6B7A70] uppercase tracking-wider mt-0.5">
                Live Courses
              </span>
            </div>
            <div className="px-2 py-2 sm:py-0">
              <span className="block text-2xl font-black text-[#13321F]">
                {stats.videoCount}
              </span>
              <span className="block text-[10px] font-bold text-[#6B7A70] uppercase tracking-wider mt-0.5">
                Videos Uploaded
              </span>
            </div>
            <div className="px-2 py-2 sm:py-0">
              <span className="block text-2xl font-black text-[#13321F]">
                {stats.pdfCount}
              </span>
              <span className="block text-[10px] font-bold text-[#6B7A70] uppercase tracking-wider mt-0.5">
                PDFs &amp; Notes
              </span>
            </div>
            <div className="px-2 py-2 sm:py-0">
              <span className="block text-2xl font-black text-[#13321F]">
                {paidItemsWithPaymentLinks}
              </span>
              <span className="block text-[10px] font-bold text-[#6B7A70] uppercase tracking-wider mt-0.5">
                Paid Item Links
              </span>
            </div>
          </div>
        </div>

        {/* 2. Clean Admin Account Summary Card (No internal security labels here) */}
        <div className="lg:col-span-4 admin-glass-card rounded-[28px] p-6 sm:p-7 flex flex-col justify-between border border-[#E6DFCC]/70 shadow-sm">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E6DFCC]/50">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#6B7A70]">
                ADMINISTRATOR
              </h3>
              <button
                onClick={() => onNavigateTab('profile')}
                className="px-2.5 py-1 rounded-full bg-white border border-[#E6DFCC] text-[10px] font-bold text-[#13321F] hover:bg-[#F8F4EA] transition cursor-pointer"
              >
                My Profile
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center text-center">
              <div className="relative size-20 rounded-full bg-[#13321F] text-[#E8A33D] font-extrabold text-2xl flex items-center justify-center border-3 border-[#E8A33D] shadow-md overflow-hidden">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} className="size-full object-cover" />
                ) : (
                  currentUser.name.charAt(0).toUpperCase()
                )}
              </div>

              <h4 className="text-base font-black text-[#13321F] mt-3">
                {currentUser.name}
              </h4>
              <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-[#13321F] text-[#E8A33D] text-[10px] font-black uppercase tracking-wider shadow-2xs">
                {currentUser.role}
              </span>
            </div>

            <div className="mt-5 p-3.5 rounded-2xl bg-[#F8F4EA]/80 border border-[#E6DFCC]/60 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7A70] font-semibold">User ID:</span>
                <span className="font-mono font-bold text-[#13321F]">{currentUser.userId}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#6B7A70] font-semibold">Last Login:</span>
                <span className="text-[#13321F] font-medium">
                  {currentUser.lastLogin
                    ? new Date(currentUser.lastLogin).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : 'Today'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#E6DFCC]/50">
            <button
              onClick={() => onNavigateTab('profile')}
              className="w-full admin-pill-btn h-10 rounded-full bg-white border border-[#E6DFCC] text-[#13321F] text-xs font-bold hover:bg-[#F8F4EA] transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="size-3.5 text-[#E8A33D]" />
              <span>Account &amp; Security Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* BENTO GRID ROW 2: Quick Actions + Course Content Studio + Test Series */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch w-full">
        {/* Card 1: Quick Actions & Storage Usage */}
        <div className="admin-glass-card rounded-[28px] p-6 shadow-sm border border-[#E6DFCC]/70 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E6DFCC]/50">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#6B7A70]">
                QUICK ACTIONS
              </h3>
              <HardDrive className="size-4 text-[#E8A33D]" />
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                onClick={() => onNavigateTab('courses')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E6DFCC]/70 hover:bg-[#F8F4EA] text-[#13321F] text-xs font-bold transition shadow-2xs group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-[#13321F]/10 text-[#13321F] flex items-center justify-center">
                    <BookOpen className="size-4" />
                  </div>
                  <span>Courses &amp; Pricing</span>
                </div>
                <ArrowUpRight className="size-4 text-[#6B7A70] group-hover:text-[#13321F] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <button
                onClick={() => onNavigateTab('courses')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E6DFCC]/70 hover:bg-[#F8F4EA] text-[#13321F] text-xs font-bold transition shadow-2xs group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-[#E8A33D]/20 text-[#8A5D14] flex items-center justify-center">
                    <CreditCard className="size-4" />
                  </div>
                  <span>Course Payment Links</span>
                </div>
                <ArrowUpRight className="size-4 text-[#6B7A70] group-hover:text-[#13321F] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <button
                onClick={() => onNavigateTab('tests')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E6DFCC]/70 hover:bg-[#F8F4EA] text-[#13321F] text-xs font-bold transition shadow-2xs group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-[#2E9E6B]/15 text-[#2E9E6B] flex items-center justify-center">
                    <FileCheck2 className="size-4" />
                  </div>
                  <span>Test Series</span>
                </div>
                <ArrowUpRight className="size-4 text-[#6B7A70] group-hover:text-[#13321F] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E6DFCC]/50 flex items-center gap-3.5 bg-[#F8F4EA]/80 rounded-2xl p-3 border border-[#E6DFCC]/60">
            <div className="relative size-14 shrink-0 flex items-center justify-center">
              <svg className="size-full -rotate-90" viewBox="0 0 88 88">
                <circle cx="44" cy="44" r={radius} className="stroke-[#DED5C5]" strokeWidth="6" fill="none" />
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  className="stroke-[#13321F] transition-all duration-500"
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <div className="absolute text-[10px] font-black text-[#13321F]">
                {storagePercent}%
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-[#13321F] block">
                Firebase Storage Used
              </span>
              <span className="text-[11px] text-[#6B7A70] block">
                {stats.storageFormatted} across {stats.videoCount + stats.pdfCount} uploaded files
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Dark Green Brand Card — Course Content & Chapters */}
        <div className="rounded-[28px] p-6 sm:p-7 text-white shadow-lg flex flex-col justify-between relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 bg-gradient-to-br from-[#13321F] to-[#1D4E31] border border-[#1F5A3A]">
          <div className="flex items-center justify-between pb-3 border-b border-white/15">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#E8A33D]">
              COURSE CONTENT STUDIO
            </span>
            <FolderKanban className="size-4 text-[#E8A33D]" />
          </div>

          <div className="my-5">
            <div className="size-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-3">
              <Video className="size-6 text-[#E8A33D]" />
            </div>
            <h3 className="text-lg font-black tracking-tight text-white">
              Chapters, Videos &amp; PDF Notes
            </h3>
            <p className="text-xs text-white/80 mt-1.5 leading-relaxed">
              Open any course to organize chapters, upload video lectures and PDFs to Firebase Storage, replace files, or reorder lessons.
            </p>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/15">
            <span className="text-[11px] font-bold text-[#E8A33D]">
              MP4, MOV, WebM &bull; PDF, DOCX, PPTX
            </span>
            <button
              onClick={() => onNavigateTab('courses')}
              className="size-10 rounded-full bg-[#E8A33D] text-[#13321F] flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
              title="Open Courses & Prices"
              aria-label="Open Courses & Prices"
            >
              <ArrowRight className="size-4.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Subtle Gold & Cream Card — Test Series */}
        <div className="rounded-[28px] p-6 sm:p-7 bg-gradient-to-br from-[#FFFDF8] to-[#F8F0DC] text-[#13321F] shadow-sm flex flex-col justify-between relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 border border-[#E8A33D]/35">
          <div className="flex items-center justify-between pb-3 border-b border-[#E6DFCC]">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#8A5D14]">
              ASSESSMENT CENTER
            </span>
            <FileCheck2 className="size-4 text-[#13321F]" />
          </div>

          <div className="my-5">
            <div className="size-12 rounded-2xl bg-[#13321F] flex items-center justify-center mb-3 shadow-xs">
              <FileCheck2 className="size-6 text-[#E8A33D]" />
            </div>
            <h3 className="text-lg font-black tracking-tight text-[#13321F]">
              Test Series &amp; Mock Exams
            </h3>
            <p className="text-xs text-[#6B7A70] mt-1.5 leading-relaxed">
              Create and schedule chapter tests, configure marks and duration, and keep mock exams synced with your active courses.
            </p>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#E6DFCC]">
            <span className="text-[11px] font-bold text-[#13321F]">
              {stats.testsCount} {stats.testsCount === 1 ? 'Test' : 'Tests'} Saved
            </span>
            <button
              onClick={() => onNavigateTab('tests')}
              className="size-10 rounded-full bg-[#13321F] text-[#E8A33D] flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
              title="Open Test Series"
              aria-label="Open Test Series"
            >
              <ArrowRight className="size-4.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
