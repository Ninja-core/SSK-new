'use client'

import React, { useState, useRef } from 'react'
import type { CourseRecord } from '@/lib/course-types'
import { useToast } from '../ToastContext'
import { CourseContentManager } from '../CourseContentManager'
import {
  BookOpen,
  Edit,
  Plus,
  Trash2,
  Globe,
  EyeOff,
  Video,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Upload,
  Play,
} from 'lucide-react'

interface CoursesViewProps {
  courses: CourseRecord[]
  loading?: boolean
  selectedCourseIdForContent?: string | null
  onClearSelectedCourseForContent?: () => void
  onCoursesChanged: () => Promise<void>
}

export function CoursesView({
  courses,
  loading = false,
  selectedCourseIdForContent,
  onClearSelectedCourseForContent,
  onCoursesChanged,
}: CoursesViewProps) {
  const { success, error } = useToast()

  // Wizard mode: null = list view, 'new' = creating step 1, or course.id = editing/managing
  const [wizardMode, setWizardMode] = useState<'list' | 'wizard'>(
    selectedCourseIdForContent ? 'wizard' : 'list'
  )
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(
    selectedCourseIdForContent ? 2 : 1
  )
  const [activeCourseId, setActiveCourseId] = useState<string | null>(
    selectedCourseIdForContent || null
  )

  React.useEffect(() => {
    if (selectedCourseIdForContent) {
      setActiveCourseId(selectedCourseIdForContent)
      setWizardStep(2)
      setWizardMode('wizard')
    }
  }, [selectedCourseIdForContent])

  // Step 1 Course Information fields (Clean & Minimal — no Color Theme, Highlights, or Syllabus Topics)
  const [name, setName] = useState('')
  const [eyebrow, setEyebrow] = useState('Class 11th & 12th')
  const [tag, setTag] = useState('')
  const [description, setDescription] = useState('')
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>('/image4.jpg')
  const thumbInputRef = useRef<HTMLInputElement | null>(null)

  const [savingStep, setSavingStep] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const activeCourse = courses.find((c) => c.id === activeCourseId) || null

  const openCreateWizard = () => {
    setActiveCourseId(null)
    setName('')
    setEyebrow('Class 11th & 12th')
    setTag('')
    setDescription('')
    setThumbnailFile(null)
    setThumbnailPreviewUrl('/image4.jpg')
    setFormError(null)
    setWizardStep(1)
    setWizardMode('wizard')
  }

  const openEditWizard = (course: CourseRecord, startStep: 1 | 2 | 3 = 1) => {
    setActiveCourseId(course.id)
    setName(course.name)
    setEyebrow(course.eyebrow || 'Class 11th & 12th')
    setTag(course.tag || '')
    setDescription(course.description || '')
    setThumbnailFile(null)
    setThumbnailPreviewUrl(course.image || '/image4.jpg')
    setFormError(null)
    setWizardStep(startStep)
    setWizardMode('wizard')
  }

  const closeWizard = () => {
    setWizardMode('list')
    setActiveCourseId(null)
    onClearSelectedCourseForContent?.()
  }

  const handleThumbSelected = (file: File) => {
    setThumbnailFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setThumbnailPreviewUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveStep1 = async (nextStep: 2 | 'stay', publishState?: boolean) => {
    setFormError(null)
    if (!name.trim()) {
      setFormError('Please enter a course title.')
      return
    }

    setSavingStep(true)
    try {
      const payload = {
        name: name.trim(),
        eyebrow: eyebrow.trim() || 'Class 11th & 12th',
        tag: tag.trim() || 'Structured Concept Mastery',
        description: description.trim(),
        ...(publishState !== undefined
          ? { published: publishState, status: publishState ? 'live' : 'draft' }
          : !activeCourse
            ? { published: false, status: 'draft' }
            : {}),
      }

      let savedId = activeCourse?.id || ''

      if (activeCourse) {
        const res = await fetch(`/api/admin/courses/${encodeURIComponent(activeCourse.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update course.')
        }
        savedId = data.course.id
      } else {
        const res = await fetch('/api/admin/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create course.')
        }
        savedId = data.course.id
      }

      if (thumbnailFile && savedId) {
        const fd = new FormData()
        fd.append('thumbnail', thumbnailFile)
        const thumbRes = await fetch(`/api/admin/courses/${encodeURIComponent(savedId)}`, {
          method: 'PATCH',
          credentials: 'include',
          body: fd,
        })
        const thumbData = await thumbRes.json()
        if (!thumbRes.ok || !thumbData.success) {
          throw new Error(thumbData.error || 'Course saved, but cover image upload failed.')
        }
        setThumbnailFile(null)
      }

      await onCoursesChanged()
      setActiveCourseId(savedId)
      success(
        activeCourse ? 'Course updated' : 'Course saved',
        nextStep === 2 ? 'Now add chapters, videos, PDFs, and payment links.' : `"${name.trim()}" saved.`
      )
      if (nextStep === 2) {
        setWizardStep(2)
      }
    } catch (err: any) {
      const msg = err?.message || 'Unable to save course.'
      setFormError(msg)
      error('Save failed', msg)
    } finally {
      setSavingStep(false)
    }
  }

  const handleTogglePublish = async (course: CourseRecord, explicitState?: boolean) => {
    const nextPub = explicitState !== undefined ? explicitState : !course.published
    setTogglingId(course.id)
    try {
      const res = await fetch(`/api/admin/courses/${encodeURIComponent(course.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          published: nextPub,
          status: nextPub ? 'live' : 'draft',
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to change publish status.')
      }
      await onCoursesChanged()
      success(
        nextPub ? 'Course Published!' : 'Saved as Draft',
        nextPub
          ? `"${course.name}" is now live on the public website.`
          : `"${course.name}" is unpublished and hidden from visitors.`
      )
    } catch (err: any) {
      error('Publish failed', err?.message || 'Unable to update status.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleDeleteCourse = async (course: CourseRecord) => {
    if (
      !confirm(
        `Delete "${course.name}"? This will permanently delete all uploaded videos and PDFs inside this course from Firebase Storage.`
      )
    ) {
      return
    }
    setDeletingId(course.id)
    try {
      const res = await fetch(`/api/admin/courses/${encodeURIComponent(course.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete course.')
      }
      await onCoursesChanged()
      if (activeCourseId === course.id) {
        closeWizard()
      }
      success('Course deleted', `"${course.name}" and its files were removed.`)
    } catch (err: any) {
      error('Delete failed', err?.message || 'Unable to delete course.')
    } finally {
      setDeletingId(null)
    }
  }

  // ===================================================================
  // WIZARD VIEW (1. Course Information -> 2. Upload Videos/PDFs & Payment -> 3. Publish)
  // ===================================================================
  if (wizardMode === 'wizard') {
    const stepLabels = [
      { step: 1 as const, label: 'Course Information' },
      { step: 2 as const, label: 'Videos, PDFs & Payment Links' },
      { step: 3 as const, label: 'Publish' },
    ]

    const contents = activeCourse?.contents || []
    const videoCount = contents.filter((c) => c.type === 'video').length
    const pdfCount = contents.filter((c) => c.type === 'pdf').length
    const paidItems = contents.filter((c) => !c.isFreePreview)

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Clean Stepper Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E6DFCC]/70">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeWizard}
              className="size-10 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] hover:bg-[#13321F] hover:text-white transition cursor-pointer shrink-0"
              title="Back to All Courses"
            >
              <ArrowLeft className="size-4" />
            </button>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#E8A33D] block">
                {activeCourse ? 'EDIT COURSE' : 'CREATE NEW COURSE'}
              </span>
              <h2 className="text-xl font-black text-[#13321F]">
                {activeCourse ? activeCourse.name : name.trim() || 'New Course'}
              </h2>
            </div>
          </div>

          {/* 3-Step Horizontal Stepper */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {stepLabels.map((item, idx) => {
              const isCurrent = wizardStep === item.step
              const isCompleted = wizardStep > item.step || (item.step === 1 && Boolean(activeCourse))
              const canClick = item.step === 1 || Boolean(activeCourse)
              return (
                <React.Fragment key={item.step}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && setWizardStep(item.step)}
                    className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition ${
                      isCurrent
                        ? 'bg-[#13321F] text-white shadow-xs'
                        : isCompleted
                          ? 'bg-[#EAF3EC] text-[#1F5A3A] hover:bg-[#d9ecde] cursor-pointer'
                          : 'bg-white/80 text-[#6B7A70] border border-[#E6DFCC] opacity-70'
                    }`}
                  >
                    <span
                      className={`size-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        isCurrent
                          ? 'bg-[#E8A33D] text-[#13321F]'
                          : isCompleted
                            ? 'bg-[#2E9E6B] text-white'
                            : 'bg-[#E6DFCC] text-[#13321F]'
                      }`}
                    >
                      {isCompleted && !isCurrent ? <Check className="size-3" /> : item.step}
                    </span>
                    <span>{item.label}</span>
                  </button>
                  {idx < stepLabels.length - 1 && (
                    <span className="text-[#6B7A70]/50 hidden sm:inline">&rsaquo;</span>
                  )}
                </React.Fragment>
              )
            })}
          </div>
        </div>

        {/* STEP 1: COURSE INFORMATION (2-Column Spacious Layout matching reference) */}
        {wizardStep === 1 && (
          <div className="admin-glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-8 border border-[#E6DFCC] shadow-sm space-y-6">
            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Clean Minimal Course Info */}
              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-base font-black text-[#13321F]">Course Information</h3>

                <div>
                  <label className="block text-xs font-bold text-[#13321F] mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Physical Chemistry Class 12"
                    className="admin-input w-full h-12 px-4 rounded-2xl bg-white border border-[#E6DFCC] text-sm font-semibold text-[#13321F]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#13321F] mb-1.5">
                      Class / Level
                    </label>
                    <input
                      type="text"
                      value={eyebrow}
                      onChange={(e) => setEyebrow(e.target.value)}
                      placeholder="e.g. Class 11th & 12th"
                      className="admin-input w-full h-11 px-4 rounded-2xl bg-white border border-[#E6DFCC] text-xs font-semibold text-[#13321F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#13321F] mb-1.5">
                      Subject Tagline
                    </label>
                    <input
                      type="text"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      placeholder="e.g. Numericals & Concept Mastery"
                      className="admin-input w-full h-11 px-4 rounded-2xl bg-white border border-[#E6DFCC] text-xs font-semibold text-[#13321F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#13321F] mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what students will learn in this course..."
                    className="w-full p-4 rounded-2xl border border-[#E6DFCC] bg-white text-xs sm:text-sm font-medium text-[#13321F] resize-none focus:outline-none focus:border-[#13321F]"
                  />
                </div>
              </div>

              {/* Right Column: Clean Cover Image Dropzone */}
              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-base font-black text-[#13321F]">Cover Image</h3>

                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => e.target.files?.[0] && handleThumbSelected(e.target.files[0])}
                  className="hidden"
                />

                <div
                  onClick={() => thumbInputRef.current?.click()}
                  className="group relative h-60 rounded-2xl border-2 border-dashed border-[#DED5C5] bg-white hover:border-[#13321F] transition overflow-hidden flex flex-col items-center justify-center cursor-pointer"
                >
                  {thumbnailPreviewUrl ? (
                    <>
                      <img
                        src={thumbnailPreviewUrl}
                        alt="Course Cover"
                        className="size-full object-cover opacity-90 group-hover:opacity-75 transition"
                      />
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-xs font-bold gap-1.5">
                        <Upload className="size-6 text-[#E8A33D]" />
                        <span>Click to upload cover image</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center text-center p-6">
                      <ImageIcon className="size-8 text-[#6B7A70] mb-2" />
                      <span className="text-xs font-bold text-[#13321F]">Upload Cover Image</span>
                      <span className="text-[11px] text-[#6B7A70] mt-1">PNG, JPG or WebP (Max 10 MB)</span>
                    </div>
                  )}
                </div>

                {thumbnailFile && (
                  <p className="text-[11px] font-bold text-[#2E9E6B] truncate">
                    Selected: {thumbnailFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6DFCC]/70">
              <button
                type="button"
                onClick={() => handleSaveStep1('stay', false)}
                disabled={savingStep}
                className="admin-pill-btn px-5 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#13321F] hover:bg-[#F8F4EA] cursor-pointer disabled:opacity-50"
              >
                Save as draft
              </button>

              <button
                type="button"
                onClick={() => handleSaveStep1(2)}
                disabled={savingStep}
                className="admin-pill-btn px-6 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{savingStep ? 'Saving...' : 'Save & Continue'}</span>
                <ArrowRight className="size-4 text-[#E8A33D]" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: UPLOAD VIDEOS, PDFs & PER-ITEM PAYMENT LINKS */}
        {wizardStep === 2 && activeCourse && (
          <div className="space-y-5">
            <CourseContentManager
              course={activeCourse}
              embeddedInWizard={true}
              onCourseUpdated={async () => {
                await onCoursesChanged()
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setWizardStep(1)}
                className="admin-pill-btn flex-1 sm:flex-initial justify-center px-4 sm:px-5 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#13321F] hover:bg-[#F8F4EA] cursor-pointer whitespace-nowrap"
              >
                &larr; Course Info
              </button>

              <button
                type="button"
                onClick={() => setWizardStep(3)}
                className="admin-pill-btn flex-1 sm:flex-initial justify-center px-5 sm:px-6 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Continue to Publish</span>
                <ArrowRight className="size-4 text-[#E8A33D]" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW & PUBLISH */}
        {wizardStep === 3 && activeCourse && (
          <div className="admin-glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-8 border border-[#E6DFCC] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6DFCC]/70">
              <div>
                <h3 className="text-lg font-black text-[#13321F]">Review &amp; Publish Course</h3>
                <p className="text-xs text-[#6B7A70] mt-0.5">
                  Publishing makes this course, its uploaded videos/PDFs, and per-item payment links live on the public website.
                </p>
              </div>
              <span
                className={`inline-flex self-start sm:self-center items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  activeCourse.published
                    ? 'bg-[#EAF3EC] text-[#1F5A3A]'
                    : 'bg-[#FEF8EA] text-[#8A5D14]'
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    activeCourse.published ? 'bg-[#2E9E6B]' : 'bg-[#E8A33D]'
                  }`}
                />
                {activeCourse.published ? 'Currently Live on Site' : 'Currently Saved as Draft'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC]">
                <span className="text-[10px] font-bold uppercase text-[#6B7A70] block">Chapters</span>
                <span className="text-2xl font-black text-[#13321F] mt-1 block">
                  {(activeCourse.chapters || []).length}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC]">
                <span className="text-[10px] font-bold uppercase text-[#6B7A70] block">Video Lectures</span>
                <span className="text-2xl font-black text-[#13321F] mt-1 block">{videoCount}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC]">
                <span className="text-[10px] font-bold uppercase text-[#6B7A70] block">PDFs &amp; Docs</span>
                <span className="text-2xl font-black text-[#13321F] mt-1 block">{pdfCount}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC]">
                <span className="text-[10px] font-bold uppercase text-[#6B7A70] block">Paid Items</span>
                <span className="text-2xl font-black text-[#13321F] mt-1 block">{paidItems.length}</span>
              </div>
            </div>

            {paidItems.length > 0 && (
              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC] space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#13321F]">
                  Per-Item Payment Links Configured
                </h4>
                <div className="divide-y divide-[#E6DFCC]/60">
                  {paidItems.map((item) => (
                    <div key={item.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-[#13321F] truncate">{item.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-[#13321F]">₹{item.price}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.paymentUrl
                              ? 'bg-[#EAF3EC] text-[#1F5A3A]'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {item.paymentUrl ? 'Payment Link Ready' : 'No Payment Link'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6DFCC]/70">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="admin-pill-btn px-5 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#13321F] hover:bg-[#F8F4EA] cursor-pointer"
              >
                &larr; Back to Content
              </button>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                {activeCourse.published && (
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(activeCourse, false)}
                    disabled={togglingId === activeCourse.id}
                    className="admin-pill-btn flex-1 sm:flex-initial justify-center px-5 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#6B7A70] hover:bg-amber-50 hover:text-amber-800 cursor-pointer disabled:opacity-50"
                  >
                    Unpublish (Save Draft)
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    await handleTogglePublish(activeCourse, true)
                    closeWizard()
                  }}
                  disabled={togglingId === activeCourse.id}
                  className="admin-pill-btn flex-1 sm:flex-initial justify-center px-6 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Globe className="size-4 text-[#E8A33D]" />
                  <span>{activeCourse.published ? 'Keep Published & Finish' : 'Publish Course Live'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ===================================================================
  // COURSES LIST VIEW
  // ===================================================================
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#13321F] tracking-tight">
            Courses &amp; Content
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7A70] mt-0.5">
            Create courses, upload chapter videos and PDFs with individual payment links, and publish to the live site.
          </p>
        </div>

        <button
          onClick={openCreateWizard}
          className="admin-pill-btn w-full sm:w-auto self-start sm:self-center h-11 px-5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md transition cursor-pointer flex items-center justify-center gap-2"
        >
          <Plus className="size-4 text-[#E8A33D]" />
          <span>Add New Course</span>
        </button>
      </div>

      {loading && courses.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 rounded-[28px] bg-white/70 border border-[#E6DFCC] animate-pulse p-6" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-[28px] border-2 border-dashed border-[#DED5C5] bg-white/85 p-12 text-center">
          <div className="size-12 rounded-2xl bg-[#13321F] text-[#E8A33D] flex items-center justify-center mx-auto mb-3 shadow-xs">
            <BookOpen className="size-6" />
          </div>
          <h3 className="text-lg font-black text-[#13321F]">No Courses Added Yet</h3>
          <p className="text-xs text-[#6B7A70] mt-1 max-w-md mx-auto">
            Create your first course to upload chapter videos and PDFs with individual payment links.
          </p>
          <button
            onClick={openCreateWizard}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold cursor-pointer hover:bg-[#1C4B3A]"
          >
            <Plus className="size-4 text-[#E8A33D]" />
            <span>Create Course</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((course) => {
            const videoCount = course.contents
              ? course.contents.filter((c) => c.type === 'video').length
              : course.totalVideos || 0
            const pdfCount = course.contents
              ? course.contents.filter((c) => c.type === 'pdf').length
              : course.totalPdfs || 0
            const paidCount = course.contents
              ? course.contents.filter((c) => !c.isFreePreview && Boolean(c.paymentUrl)).length
              : 0

            return (
              <article
                key={course.id}
                className="group admin-glass-card rounded-[26px] overflow-hidden shadow-sm flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl hover:border-[#13321F]/30 transition-all duration-200 border border-[#E6DFCC]"
              >
                <div>
                  {/* Attractive 16:9 Cover Frontpage (click anywhere to open uploaded videos & PDFs) */}
                  <div
                    onClick={() => openEditWizard(course, 2)}
                    className="relative h-40 sm:h-44 w-full overflow-hidden bg-[#13321F] cursor-pointer"
                    title="Click to view & manage uploaded videos and PDFs"
                  >
                    <img
                      src={course.image || '/image4.jpg'}
                      alt={course.name}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30" />

                    {/* Top Badges */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/95 text-[#13321F] shadow-xs truncate max-w-[45%]">
                        {course.eyebrow}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs shrink-0 ${
                          course.published
                            ? 'bg-[#EAF3EC] text-[#1F5A3A]'
                            : 'bg-[#FEF8EA] text-[#8A5D14]'
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            course.published ? 'bg-[#2E9E6B]' : 'bg-[#E8A33D]'
                          }`}
                        />
                        {course.published ? 'Published Live' : 'Draft'}
                      </span>
                    </div>

                    {/* Bottom Quick Media Overlay */}
                    <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[10px] font-bold text-white">
                        <Play className="size-3 text-[#E8A33D] fill-current" />
                        <span>
                          {videoCount > 0
                            ? `${videoCount} Video${videoCount === 1 ? '' : 's'} Uploaded`
                            : 'No Videos Yet'}
                        </span>
                      </span>

                      {paidCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E8A33D] px-2.5 py-1 text-[10px] font-black text-[#13321F] shadow-xs">
                          <CreditCard className="size-3" />
                          <span>{paidCount} Paid</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean Course Details */}
                  <div className="p-4 sm:p-5 pb-3">
                    <div
                      onClick={() => openEditWizard(course, 2)}
                      className="cursor-pointer"
                    >
                      <h3 className="text-lg font-black text-[#13321F] leading-snug line-clamp-1 group-hover:text-[#1F5A3A] transition-colors">
                        {course.name}
                      </h3>
                      {course.tag && (
                        <p className="text-xs font-semibold text-[#8A5D14] mt-0.5 line-clamp-1">
                          {course.tag}
                        </p>
                      )}
                    </div>

                    {course.description && (
                      <p className="text-xs text-[#6B7A70] mt-2 line-clamp-2 leading-relaxed">
                        {course.description}
                      </p>
                    )}

                    {/* Clean 3-Column Metrics Strip */}
                    <div className="mt-4 grid grid-cols-3 divide-x divide-[#E6DFCC] rounded-2xl bg-[#FAF7F0] border border-[#E6DFCC]/80 py-2.5 text-center">
                      <div className="px-1">
                        <span className="block text-sm font-black text-[#13321F]">
                          {(course.chapters || []).length}
                        </span>
                        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-bold text-[#6B7A70]">
                          <FolderOpen className="size-2.5 text-[#E8A33D]" />
                          Chapters
                        </span>
                      </div>
                      <div className="px-1">
                        <span className="block text-sm font-black text-[#13321F]">
                          {videoCount}
                        </span>
                        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-bold text-[#6B7A70]">
                          <Video className="size-2.5 text-[#13321F]" />
                          Videos
                        </span>
                      </div>
                      <div className="px-1">
                        <span className="block text-sm font-black text-[#13321F]">
                          {pdfCount}
                        </span>
                        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-bold text-[#6B7A70]">
                          <FileText className="size-2.5 text-[#8A5D14]" />
                          PDFs
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clean Responsive Footer Controls */}
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-[#E6DFCC]/70 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditWizard(course, 2)}
                      className="flex-1 h-10 inline-flex items-center justify-center gap-2 px-4 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-xs transition cursor-pointer whitespace-nowrap"
                    >
                      <Video className="size-3.5 text-[#E8A33D]" />
                      <span>Upload Videos &amp; PDFs</span>
                    </button>

                    <a
                      href={`/courses/${encodeURIComponent(course.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 px-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap active:scale-95"
                      title="Open course & watch uploaded content"
                      aria-label={`Open ${course.name} and watch uploaded content`}
                    >
                      <span>Watch</span>
                      <ArrowRight className="size-4" />
                    </a>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      onClick={() => openEditWizard(course, 1)}
                      className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-full bg-white border border-[#E6DFCC] text-[#13321F] text-[11px] font-bold hover:bg-[#F8F4EA] transition cursor-pointer whitespace-nowrap"
                    >
                      <Edit className="size-3 text-[#8A5D14]" />
                      <span>Edit Info</span>
                    </button>

                    <button
                      onClick={() => handleTogglePublish(course)}
                      disabled={togglingId === course.id}
                      className={`flex-1 h-9 inline-flex items-center justify-center gap-1 px-3 rounded-full text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                        course.published
                          ? 'bg-white border-[#DED5C5] text-[#6B7A70] hover:bg-amber-50 hover:text-amber-800'
                          : 'bg-[#EAF3EC] border-[#2E9E6B]/30 text-[#1F5A3A] hover:bg-[#d8ebdd]'
                      }`}
                    >
                      {togglingId === course.id ? (
                        'Saving...'
                      ) : course.published ? (
                        <>
                          <EyeOff className="size-3" />
                          <span>Unpublish</span>
                        </>
                      ) : (
                        <>
                          <Globe className="size-3 text-[#2E9E6B]" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleDeleteCourse(course)}
                      disabled={deletingId === course.id}
                      className="size-9 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50 shrink-0"
                      title="Delete course"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
