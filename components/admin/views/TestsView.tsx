'use client'

import React, { useState } from 'react'
import type { CourseRecord, TestRecord } from '@/lib/course-types'
import { useToast } from '../ToastContext'
import {
  Plus,
  Clock,
  HelpCircle,
  Award,
  Calendar,
  Trash2,
  Edit,
  X,
} from 'lucide-react'

interface TestsViewProps {
  tests: TestRecord[]
  courses: CourseRecord[]
  loading?: boolean
  onTestsChanged: () => Promise<void>
}

export function TestsView({
  tests,
  courses,
  loading = false,
  onTestsChanged,
}: TestsViewProps) {
  const { success, error } = useToast()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingTest, setEditingTest] = useState<TestRecord | null>(null)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [courseId, setCourseId] = useState(courses[0]?.id || 'physical')
  const [chapter, setChapter] = useState('')
  const [totalQuestions, setTotalQuestions] = useState(30)
  const [totalMarks, setTotalMarks] = useState(70)
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [scheduledDate, setScheduledDate] = useState('')
  const [status, setStatus] = useState<'active' | 'draft'>('active')

  const handleOpenAdd = () => {
    setEditingTest(null)
    setTitle('')
    setCourseId(courses[0]?.id || 'general')
    setChapter('')
    setTotalQuestions(30)
    setTotalMarks(70)
    setDurationMinutes(60)
    setScheduledDate(new Date().toISOString().split('T')[0])
    setStatus('active')
    setModalOpen(true)
  }

  const handleOpenEdit = (test: TestRecord) => {
    setEditingTest(test)
    setTitle(test.title)
    setCourseId(test.courseId)
    setChapter(test.chapter)
    setTotalQuestions(test.totalQuestions)
    setTotalMarks(test.totalMarks)
    setDurationMinutes(test.durationMinutes)
    setScheduledDate(test.scheduledDate)
    setStatus(test.status === 'archived' ? 'draft' : test.status)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      error('Title required', 'Please provide a title for the mock test.')
      return
    }

    const matchedCourse = courses.find((c) => c.id === courseId)
    setSaving(true)
    try {
      const res = await fetch('/api/admin/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          id: editingTest?.id,
          title: title.trim(),
          courseId,
          courseName: matchedCourse ? matchedCourse.name : 'Chemistry',
          chapter: chapter.trim() || 'All Syllabus',
          totalQuestions: Number(totalQuestions),
          totalMarks: Number(totalMarks),
          durationMinutes: Number(durationMinutes),
          scheduledDate,
          status,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save test.')
      }

      await onTestsChanged()
      success(
        editingTest ? 'Test updated' : 'Test created',
        `"${title.trim()}" has been saved to Firestore.`
      )
      setModalOpen(false)
    } catch (err: any) {
      error('Save failed', err?.message || 'Unable to save test.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, testTitle: string) => {
    if (!confirm(`Are you sure you want to delete test "${testTitle}"?`)) return
    try {
      const res = await fetch(`/api/admin/tests/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete test.')
      }
      await onTestsChanged()
      success('Test deleted', `"${testTitle}" has been removed.`)
    } catch (err: any) {
      error('Delete failed', err?.message || 'Unable to delete test.')
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#13321F] tracking-tight">
            Test Series &amp; Mock Examination Center
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7A70] mt-0.5">
            Schedule chapter speed drills, unit benchmark exams, and full-length board mock papers.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="admin-pill-btn w-full sm:w-auto self-start sm:self-center h-11 px-5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md transition cursor-pointer flex items-center justify-center gap-2"
        >
          <Plus className="size-4 text-[#E8A33D]" />
          <span>Create New Test</span>
        </button>
      </div>

      {loading && tests.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-[28px] bg-white/70 border border-[#E6DFCC] animate-pulse" />
          ))}
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-[28px] border-2 border-dashed border-[#DED5C5] bg-white/85 p-12 text-center">
          <div className="size-12 rounded-2xl bg-[#13321F] text-[#E8A33D] flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Award className="size-6" />
          </div>
          <h3 className="text-lg font-black text-[#13321F]">No Test Series Yet</h3>
          <p className="text-xs text-[#6B7A70] mt-1 max-w-md mx-auto">
            Your test series list is clean and ready. Create your first mock test or chapter benchmark exam whenever you are ready.
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold cursor-pointer hover:bg-[#1C4B3A] shadow-sm"
          >
            <Plus className="size-4 text-[#E8A33D]" />
            <span>Create First Test</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <div
              key={test.id}
              className="admin-glass-card rounded-[28px] p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition group border border-white/80"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-[#F8F4EA] text-[#13321F] border border-[#E6DFCC]">
                    {test.courseName}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-3 py-1 rounded-full ${
                      test.status === 'active'
                        ? 'bg-[#EAF3EC] text-[#1F5A3A]'
                        : 'bg-[#FEF8EA] text-[#8A5D14]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        test.status === 'active' ? 'bg-[#2E9E6B]' : 'bg-[#E8A33D]'
                      }`}
                    />
                    {test.status === 'active' ? 'Active Exam' : 'Draft'}
                  </span>
                </div>

                <h3 className="text-base font-black text-[#13321F] mt-3 leading-snug">
                  {test.title}
                </h3>
                <p className="text-xs font-semibold text-[#8A5D14] mt-0.5">{test.chapter}</p>

                <div className="grid grid-cols-3 gap-2 mt-4 p-3 rounded-2xl bg-white/70 border border-[#E6DFCC]/60 text-center">
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#6B7A70] text-[10px] font-semibold">
                      <HelpCircle className="size-3" />
                      <span>Questions</span>
                    </div>
                    <span className="text-sm font-black text-[#13321F] block mt-0.5">
                      {test.totalQuestions}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#6B7A70] text-[10px] font-semibold">
                      <Award className="size-3" />
                      <span>Marks</span>
                    </div>
                    <span className="text-sm font-black text-[#13321F] block mt-0.5">
                      {test.totalMarks}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-center gap-1 text-[#6B7A70] text-[10px] font-semibold">
                      <Clock className="size-3" />
                      <span>Minutes</span>
                    </div>
                    <span className="text-sm font-black text-[#13321F] block mt-0.5">
                      {test.durationMinutes}m
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#E6DFCC]/60 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#6B7A70] flex items-center gap-1">
                  <Calendar className="size-3 text-[#E8A33D]" />
                  {test.scheduledDate}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(test)}
                    className="size-8 rounded-full flex items-center justify-center text-[#13321F] hover:bg-[#F8F4EA] transition cursor-pointer"
                    title="Edit test"
                  >
                    <Edit className="size-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(test.id, test.title)}
                    className="size-8 rounded-full flex items-center justify-center text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete test"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg bg-[#FAF7F0] border border-[#E6DFCC] rounded-[32px] shadow-2xl p-6 sm:p-8 my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#E6DFCC]/60 pb-3">
              <h3 className="text-lg font-black text-[#13321F]">
                {editingTest ? 'Edit Test Details' : 'Create New Test / Exam'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="size-8 rounded-full flex items-center justify-center text-[#6B7A70] hover:text-[#13321F] hover:bg-[#F8F4EA] transition cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                  Test Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Structure of Atom Chapter Benchmark"
                  className="admin-input w-full h-12 px-4 rounded-2xl bg-white border border-[#E6DFCC] text-sm font-semibold text-[#13321F]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                    Target Course
                  </label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="admin-input w-full h-12 px-3.5 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F]"
                  >
                    {courses.length === 0 ? (
                      <option value="general">General / All Courses</option>
                    ) : (
                      courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                    Chapter / Unit
                  </label>
                  <input
                    type="text"
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    placeholder="e.g. Chapter 2"
                    className="admin-input w-full h-12 px-4 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-white border border-[#E6DFCC]/80">
                <div>
                  <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                    Questions
                  </label>
                  <input
                    type="number"
                    value={totalQuestions}
                    onChange={(e) => setTotalQuestions(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                    Exam Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="admin-input w-full h-12 px-4 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                    Exam Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="admin-input w-full h-12 px-3.5 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F]"
                  >
                    <option value="active">Active &amp; Open</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E6DFCC]/60">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="admin-pill-btn px-5 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#6B7A70] hover:bg-[#F8F4EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="admin-pill-btn px-6 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
