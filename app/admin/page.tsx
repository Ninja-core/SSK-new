'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { authService, AdminUser } from '@/services/authService'
import type { CourseRecord, TestRecord } from '@/lib/course-types'
import { ToastProvider, useToast } from '@/components/admin/ToastContext'
import { AdminLogin } from '@/components/admin/AdminLogin'
import { AdminTab } from '@/components/admin/AdminSidebar'
import { AdminTopMenu } from '@/components/admin/AdminTopMenu'
import { AdminIconRail } from '@/components/admin/AdminIconRail'
import { AdminPageHeader, AdminStatsSummary } from '@/components/admin/AdminPageHeader'

// Views (Keep Only: Dashboard, Courses & Prices, Test Series, My Profile)
import { DashboardHomeView } from '@/components/admin/views/DashboardHomeView'
import { CoursesView } from '@/components/admin/views/CoursesView'
import { TestsView } from '@/components/admin/views/TestsView'
import { MyProfileView } from '@/components/admin/views/MyProfileView'
import { AlertCircle } from 'lucide-react'

function AdminAppInner() {
  const { success, error, info } = useToast()

  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Navigation state
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [selectedCourseIdForContent, setSelectedCourseIdForContent] = useState<string | null>(null)

  // Firestore data state
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [tests, setTests] = useState<TestRecord[]>([])
  const [storageSummary, setStorageSummary] = useState<{
    totalBytes: number
    totalFormatted: string
    videoCount: number
    pdfCount: number
  }>({
    totalBytes: 0,
    totalFormatted: '0 B',
    videoCount: 0,
    pdfCount: 0,
  })
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)

  // Observe auth state
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((user) => {
      setCurrentUser(user)
      setAuthLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const loadAdminData = useCallback(async () => {
    if (!currentUser) return
    setDataLoading(true)
    setDataError(null)
    try {
      const [coursesRes, testsRes] = await Promise.all([
        fetch('/api/admin/courses', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/admin/tests', { credentials: 'include', cache: 'no-store' }),
      ])

      const coursesData = await coursesRes.json()
      const testsData = await testsRes.json()

      if (coursesRes.status === 401 || testsRes.status === 401) {
        await authService.logout()
        return
      }

      if (!coursesRes.ok || !coursesData.success) {
        throw new Error(coursesData.error || 'Failed to load courses from Firestore.')
      }
      if (!testsRes.ok || !testsData.success) {
        throw new Error(testsData.error || 'Failed to load tests from Firestore.')
      }

      setCourses(coursesData.courses || [])
      setTests(testsData.tests || [])
      if (coursesData.storage) {
        setStorageSummary(coursesData.storage)
      }
    } catch (err: any) {
      const msg = err?.message || 'Unable to sync with Firebase.'
      setDataError(msg)
      error('Sync error', msg)
    } finally {
      setDataLoading(false)
    }
  }, [currentUser, error])

  useEffect(() => {
    if (currentUser) {
      loadAdminData()
    }
  }, [currentUser, loadAdminData])

  const handleLogout = async () => {
    await authService.logout()
    info('Logged out', 'You have been signed out of the administrative session.')
  }

  const handleSelectTab = (tab: AdminTab) => {
    if (tab !== 'courses') {
      setSelectedCourseIdForContent(null)
    }
    setActiveTab(tab)
  }

  const handleOpenCourseContent = (courseId: string) => {
    setSelectedCourseIdForContent(courseId)
    setActiveTab('courses')
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-3">
          <div className="size-12 rounded-2xl bg-[#13321F] p-2.5 flex items-center justify-center animate-pulse shadow-xl border border-[#1F5A3A]">
            <img src="/image14.png" alt="SSK" className="size-full object-contain" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#13321F]/70">
            Loading Admin Portal...
          </span>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <AdminLogin
        onLoginSuccess={(user) => {
          setCurrentUser(user)
          success(`Welcome back, ${user.name}!`, 'Admin session initialized.')
        }}
      />
    )
  }

  const stats: AdminStatsSummary = {
    liveCoursesCount: courses.filter((c) => c.published).length,
    totalCoursesCount: courses.length,
    videoCount:
      storageSummary.videoCount ||
      courses.reduce((acc, c) => acc + (c.contents?.filter((i) => i.type === 'video').length || c.totalVideos || 0), 0),
    pdfCount:
      storageSummary.pdfCount ||
      courses.reduce((acc, c) => acc + (c.contents?.filter((i) => i.type === 'pdf').length || c.totalPdfs || 0), 0),
    testsCount: tests.length,
    storageBytes: storageSummary.totalBytes,
    storageFormatted: storageSummary.totalFormatted,
  }

  return (
    <div className="min-h-screen overflow-x-clip flex flex-col relative pb-12 lg:pb-10 pt-2.5 sm:pt-3">
      <AdminTopMenu
        currentTab={activeTab}
        onSelectTab={handleSelectTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <AdminIconRail
        currentTab={activeTab}
        onSelectTab={handleSelectTab}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 w-full max-w-[1800px] mx-auto px-2.5 sm:px-6 lg:pl-64 lg:pr-8 my-3 sm:my-5">
        <div className="admin-glass-container rounded-2xl sm:rounded-[32px] p-4 sm:p-7 lg:p-9 shadow-[0_20px_50px_rgba(19,50,31,0.06)] min-h-[calc(100vh-130px)] flex flex-col border border-white/80">
          <AdminPageHeader
            currentTab={activeTab}
            onBack={() => handleSelectTab('dashboard')}
            stats={stats}
            onRefresh={loadAdminData}
            refreshing={dataLoading}
          />

          {dataError && (
            <div className="mb-5 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{dataError}</span>
              </div>
              <button
                onClick={loadAdminData}
                className="px-3 py-1 rounded-full bg-rose-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          <main className="flex-1 w-full">
            {activeTab === 'dashboard' && (
              <DashboardHomeView
                currentUser={currentUser}
                stats={stats}
                courses={courses}
                onNavigateTab={handleSelectTab}
                onOpenCourseContent={handleOpenCourseContent}
              />
            )}

            {activeTab === 'courses' && (
              <CoursesView
                courses={courses}
                loading={dataLoading}
                selectedCourseIdForContent={selectedCourseIdForContent}
                onClearSelectedCourseForContent={() => setSelectedCourseIdForContent(null)}
                onCoursesChanged={loadAdminData}
              />
            )}

            {activeTab === 'tests' && (
              <TestsView
                tests={tests}
                courses={courses}
                loading={dataLoading}
                onTestsChanged={loadAdminData}
              />
            )}

            {activeTab === 'profile' && (
              <MyProfileView
                currentUser={currentUser}
                onProfileUpdated={(updated) => {
                  setCurrentUser(updated)
                }}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <ToastProvider>
      <AdminAppInner />
    </ToastProvider>
  )
}
