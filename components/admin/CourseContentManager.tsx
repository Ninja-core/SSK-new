'use client'

import React, { useState, useRef } from 'react'
import type {
  CourseChapter,
  CourseContentCategory,
  CourseContentItem,
  CourseContentType,
  CourseRecord,
} from '@/lib/course-types'
import { uploadCourseFileChunked } from '@/lib/chunked-upload'
import { useToast } from './ToastContext'
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Video,
  FileText,
  Upload,
  Trash2,
  Edit,
  Eye,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Download,
  FolderOpen,
  X,
  Check,
  ExternalLink,
  CreditCard,
  Play,
} from 'lucide-react'

interface CourseContentManagerProps {
  course: CourseRecord
  onBack?: () => void
  onCourseUpdated: (updated: CourseRecord) => void
  embeddedInWizard?: boolean
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function CourseContentManager({
  course,
  onBack,
  onCourseUpdated,
  embeddedInWizard = false,
}: CourseContentManagerProps) {
  const { success, error } = useToast()

  const chapters = [...(course.chapters || [])].sort((a, b) => a.order - b.order)
  const contents = [...(course.contents || [])].sort((a, b) => a.order - b.order)

  // Chapter state
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [addingChapter, setAddingChapter] = useState(false)
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null)
  const [editingChapterTitle, setEditingChapterTitle] = useState('')
  const [chapterSaving, setChapterSaving] = useState(false)

  // Upload modal state (2 steps: 1. File & Details -> 2. Pricing & Payment Link)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadStep, setUploadStep] = useState<1 | 2>(1)
  const [uploadType, setUploadType] = useState<CourseContentType>('video')
  const [uploadChapterId, setUploadChapterId] = useState<string>(chapters[0]?.id || 'chap_1')
  const [uploadChapterText, setUploadChapterText] = useState<string>(chapters[0]?.title || '')
  const [uploadCategory, setUploadCategory] = useState<CourseContentCategory>('Video')
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadDuration, setUploadDuration] = useState('')
  const [uploadFreePreview, setUploadFreePreview] = useState(false)
  const [uploadPrice, setUploadPrice] = useState<number>(199)
  const [uploadOriginalPrice, setUploadOriginalPrice] = useState<number>(499)
  const [uploadPaymentUrl, setUploadPaymentUrl] = useState('')
  const [uploadAllowDownload, setUploadAllowDownload] = useState(true)
  const [uploadPublished, setUploadPublished] = useState(true)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Edit metadata modal state
  const [editingItem, setEditingItem] = useState<CourseContentItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editChapterText, setEditChapterText] = useState('')
  const [editDuration, setEditDuration] = useState('')
  const [editFreePreview, setEditFreePreview] = useState(false)
  const [editPrice, setEditPrice] = useState<number>(0)
  const [editOriginalPrice, setEditOriginalPrice] = useState<number>(0)
  const [editPaymentUrl, setEditPaymentUrl] = useState('')
  const [editAllowDownload, setEditAllowDownload] = useState(true)
  const [editPublished, setEditPublished] = useState(true)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  // Replace file state
  const [replacingId, setReplacingId] = useState<string | null>(null)
  const [replaceProgress, setReplaceProgress] = useState<number | null>(null)
  const replaceInputRef = useRef<HTMLInputElement | null>(null)
  const replaceTargetRef = useRef<CourseContentItem | null>(null)

  // Preview modal state
  const [previewItem, setPreviewItem] = useState<CourseContentItem | null>(null)

  const reloadCourse = async () => {
    const res = await fetch(`/api/admin/courses/${encodeURIComponent(course.id)}`, {
      credentials: 'include',
      cache: 'no-store',
    })
    const data = await res.json()
    if (res.ok && data.success && data.course) {
      onCourseUpdated(data.course)
    }
  }

  // -------------------------------------------------------------------
  // CHAPTER OPERATIONS
  // -------------------------------------------------------------------
  const persistChapters = async (nextChapters: CourseChapter[], successMsg: string) => {
    setChapterSaving(true)
    try {
      const normalized = nextChapters.map((c, idx) => ({ ...c, order: idx + 1 }))
      const res = await fetch(`/api/admin/courses/${encodeURIComponent(course.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ chapters: normalized }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save chapters.')
      }
      onCourseUpdated(data.course)
      success('Chapters updated', successMsg)
    } catch (err: any) {
      error('Chapter update failed', err?.message || 'Unable to update chapters.')
    } finally {
      setChapterSaving(false)
    }
  }

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newChapterTitle.trim()) return
    const newChap: CourseChapter = {
      id: `chap_${Date.now()}`,
      title: newChapterTitle.trim(),
      order: chapters.length + 1,
    }
    await persistChapters([...chapters, newChap], `Added "${newChap.title}".`)
    setNewChapterTitle('')
    setAddingChapter(false)
  }

  const handleRenameChapter = async (chapId: string) => {
    if (!editingChapterTitle.trim()) return
    const updated = chapters.map((c) =>
      c.id === chapId ? { ...c, title: editingChapterTitle.trim() } : c
    )
    await persistChapters(updated, 'Chapter renamed.')
    setEditingChapterId(null)
    setEditingChapterTitle('')
  }

  const handleMoveChapter = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= chapters.length) return
    const copy = [...chapters]
    const [moved] = copy.splice(index, 1)
    copy.splice(targetIdx, 0, moved)
    await persistChapters(copy, 'Chapter order updated.')
  }

  const handleDeleteChapter = async (chap: CourseChapter) => {
    const itemsInChapter = contents.filter((item) => item.chapterId === chap.id)
    if (itemsInChapter.length > 0) {
      error(
        'Chapter has materials',
        `Please move or delete the ${itemsInChapter.length} item(s) inside "${chap.title}" first.`
      )
      return
    }
    if (!confirm(`Delete empty chapter "${chap.title}"?`)) return
    const filtered = chapters.filter((c) => c.id !== chap.id)
    await persistChapters(filtered, `Removed "${chap.title}".`)
  }

  // -------------------------------------------------------------------
  // UPLOAD NEW VIDEO / PDF (CHUNKED TO FIREBASE STORAGE)
  // -------------------------------------------------------------------
  const openUploadModal = (type: CourseContentType, chapterId?: string) => {
    const matched = chapters.find((c) => c.id === chapterId) || chapters[0]
    setUploadStep(1)
    setUploadType(type)
    setUploadChapterId(matched?.id || 'chap_1')
    setUploadChapterText(matched?.title || '')
    setUploadCategory(type === 'video' ? 'Video' : 'PDF')
    setUploadTitle('')
    setUploadDescription('')
    setUploadDuration('')
    setUploadFreePreview(false)
    setUploadPrice(199)
    setUploadOriginalPrice(499)
    setUploadPaymentUrl('')
    setUploadAllowDownload(type === 'pdf')
    setUploadPublished(true)
    setSelectedFile(null)
    setUploadProgress(null)
    setUploadError(null)
    setUploadOpen(true)
  }

  const validateSelectedFile = (file: File, type: CourseContentType): string | null => {
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (type === 'video') {
      if (!['mp4', 'mov', 'webm', 'mkv', 'm4v'].includes(ext) && !file.type.startsWith('video/')) {
        return 'Please choose a valid video file (MP4, MOV, WebM, MKV).'
      }
      if (file.size > 500 * 1024 * 1024) {
        return 'Video exceeds the 500 MB limit.'
      }
    } else {
      if (!['pdf', 'doc', 'docx', 'ppt', 'pptx'].includes(ext) && file.type !== 'application/pdf') {
        return 'Please choose a valid document (PDF, DOC, DOCX, PPT, PPTX).'
      }
      if (file.size > 50 * 1024 * 1024) {
        return 'Document exceeds the 50 MB limit.'
      }
    }
    return null
  }

  const handleFileChosen = (file: File) => {
    const err = validateSelectedFile(file, uploadType)
    if (err) {
      setUploadError(err)
      setSelectedFile(null)
      return
    }
    setUploadError(null)
    setSelectedFile(file)
    if (!uploadTitle.trim()) {
      const clean = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
      setUploadTitle(clean.charAt(0).toUpperCase() + clean.slice(1))
    }
  }

  const handleNextUploadStep = () => {
    setUploadError(null)
    if (!uploadChapterText.trim()) {
      setUploadError('Please enter a chapter or module name.')
      return
    }
    if (!uploadTitle.trim()) {
      setUploadError('Please enter a title first.')
      return
    }
    if (!selectedFile) {
      setUploadError(`Please select a ${uploadType === 'video' ? 'video' : 'PDF/document'} file.`)
      return
    }
    setUploadStep(2)
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setUploadError(null)

    if (!selectedFile || !uploadTitle.trim() || !uploadChapterText.trim()) {
      setUploadError('Chapter name, title, and file are required.')
      return
    }

    const cleanPaymentUrl = uploadPaymentUrl.trim()
    if (!uploadFreePreview && cleanPaymentUrl && !/^https?:\/\/.+/i.test(cleanPaymentUrl)) {
      setUploadError('Payment link must start with https:// or http://')
      return
    }

    setUploading(true)
    setUploadProgress(2)

    const cleanChapTitle = uploadChapterText.trim()
    const matchedChap = chapters.find(
      (c) => c.title.trim().toLowerCase() === cleanChapTitle.toLowerCase()
    )

    try {
      await uploadCourseFileChunked({
        courseId: course.id,
        file: selectedFile,
        type: uploadType,
        contentCategory: uploadCategory,
        chapterId: matchedChap?.id || uploadChapterId || 'chap_new',
        chapterTitle: cleanChapTitle,
        title: uploadTitle.trim(),
        description: uploadDescription.trim(),
        duration: uploadDuration.trim(),
        isFreePreview: uploadFreePreview,
        price: uploadFreePreview ? 0 : Number(uploadPrice) || 0,
        originalPrice: uploadFreePreview ? 0 : Number(uploadOriginalPrice) || 0,
        paymentUrl: uploadFreePreview ? '' : cleanPaymentUrl,
        allowDownload: uploadAllowDownload,
        published: uploadPublished,
        onProgress: (pct) => setUploadProgress(pct),
      })

      await reloadCourse()
      success(
        'Uploaded to Firebase!',
        `"${uploadTitle.trim()}" is saved in Firebase Storage & Firestore.`
      )
      setUploadOpen(false)
    } catch (err: any) {
      const msg = err?.message || 'Upload failed. Please try again.'
      setUploadError(msg)
      error('Upload failed', msg)
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  // -------------------------------------------------------------------
  // REPLACE EXISTING FILE (CHUNKED)
  // -------------------------------------------------------------------
  const triggerReplaceFile = (item: CourseContentItem) => {
    replaceTargetRef.current = item
    if (replaceInputRef.current) {
      replaceInputRef.current.accept =
        item.type === 'video'
          ? 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv'
          : '.pdf,.doc,.docx,.ppt,.pptx,application/pdf'
      replaceInputRef.current.value = ''
      replaceInputRef.current.click()
    }
  }

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const target = replaceTargetRef.current
    if (!file || !target) return

    const err = validateSelectedFile(file, target.type)
    if (err) {
      error('Invalid replacement file', err)
      return
    }

    setReplacingId(target.id)
    setReplaceProgress(2)

    try {
      await uploadCourseFileChunked({
        courseId: course.id,
        file,
        type: target.type,
        contentCategory: target.contentCategory,
        chapterId: target.chapterId,
        chapterTitle: target.chapterTitle,
        title: target.title,
        description: target.description,
        duration: target.duration,
        isFreePreview: target.isFreePreview,
        price: target.price,
        originalPrice: target.originalPrice,
        paymentUrl: target.paymentUrl,
        allowDownload: target.allowDownload,
        published: target.published,
        replaceContentId: target.id,
        onProgress: (pct) => setReplaceProgress(pct),
      })

      await reloadCourse()
      success('File replaced', `"${target.title}" now uses "${file.name}". Old file removed from Storage.`)
    } catch (errObj: any) {
      error('Replace failed', errObj?.message || 'Unable to replace file.')
    } finally {
      setReplacingId(null)
      setReplaceProgress(null)
      replaceTargetRef.current = null
    }
  }

  // -------------------------------------------------------------------
  // EDIT METADATA / PAYMENT LINK / REORDER / DELETE
  // -------------------------------------------------------------------
  const openEditItem = (item: CourseContentItem) => {
    setEditingItem(item)
    setEditError(null)
    setEditTitle(item.title)
    setEditDescription(item.description || '')
    setEditChapterText(item.chapterTitle || '')
    setEditDuration(item.duration || '')
    setEditFreePreview(item.isFreePreview)
    setEditPrice(item.price || 0)
    setEditOriginalPrice(item.originalPrice || 0)
    setEditPaymentUrl(item.paymentUrl || '')
    setEditAllowDownload(item.allowDownload)
    setEditPublished(item.published)
  }

  const handleSaveItemEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem || !editTitle.trim() || !editChapterText.trim()) return

    const cleanPay = editPaymentUrl.trim()
    if (!editFreePreview && cleanPay && !/^https?:\/\/.+/i.test(cleanPay)) {
      setEditError('Payment link must start with https:// or http://')
      return
    }

    setSavingEdit(true)
    setEditError(null)
    try {
      const res = await fetch(
        `/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(editingItem.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: editTitle.trim(),
            description: editDescription.trim(),
            chapterTitle: editChapterText.trim(),
            duration: editDuration.trim(),
            isFreePreview: editFreePreview,
            price: editFreePreview ? 0 : Number(editPrice) || 0,
            originalPrice: editFreePreview ? 0 : Number(editOriginalPrice) || 0,
            paymentUrl: editFreePreview ? '' : cleanPay,
            allowDownload: editAllowDownload,
            published: editPublished,
          }),
        }
      )
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update material.')
      }
      await reloadCourse()
      success('Material updated', `"${editTitle.trim()}" saved.`)
      setEditingItem(null)
    } catch (err: any) {
      setEditError(err?.message || 'Unable to save edits.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleMoveItemInChapter = async (
    chapterItems: CourseContentItem[],
    index: number,
    direction: -1 | 1
  ) => {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= chapterItems.length) return

    const reorderedChap = [...chapterItems]
    const [moved] = reorderedChap.splice(index, 1)
    reorderedChap.splice(targetIdx, 0, moved)

    const otherItems = contents.filter((c) => c.chapterId !== moved.chapterId)
    const merged: Array<{ id: string; order: number }> = []
    let seq = 1
    for (const chap of chapters) {
      const list =
        chap.id === moved.chapterId
          ? reorderedChap
          : otherItems.filter((i) => i.chapterId === chap.id)
      for (const item of list) {
        merged.push({ id: item.id, order: seq++ })
      }
    }
    for (const item of otherItems) {
      if (!merged.some((m) => m.id === item.id)) {
        merged.push({ id: item.id, order: seq++ })
      }
    }

    try {
      const res = await fetch(`/api/admin/courses/${encodeURIComponent(course.id)}/content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ items: merged }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Reorder failed.')
      }
      await reloadCourse()
    } catch (err: any) {
      error('Reorder failed', err?.message || 'Unable to reorder materials.')
    }
  }

  const handleDeleteItem = async (item: CourseContentItem) => {
    if (!confirm(`Delete "${item.title}" permanently from Firebase Storage & Firestore?`)) return
    try {
      const res = await fetch(
        `/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(item.id)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete item.')
      }
      await reloadCourse()
      success('Deleted', `"${item.title}" removed from Storage and Firestore.`)
    } catch (err: any) {
      error('Delete failed', err?.message || 'Unable to delete item.')
    }
  }

  const chapterIds = new Set(chapters.map((c) => c.id))
  const orphanedItems = contents.filter((c) => !chapterIds.has(c.chapterId))

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <input
        ref={replaceInputRef}
        type="file"
        onChange={handleReplaceFileSelected}
        className="hidden"
      />

      {/* Compact Toolbar Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-3.5 sm:p-5 rounded-[22px] sm:rounded-[24px] bg-white/95 border border-[#E6DFCC] shadow-2xs">
        <div className="flex items-center gap-3.5">
          {!embeddedInWizard && onBack && (
            <button
              onClick={onBack}
              className="size-10 rounded-full bg-[#F8F4EA] border border-[#E6DFCC] flex items-center justify-center text-[#13321F] hover:bg-[#13321F] hover:text-white transition cursor-pointer shrink-0"
              title="Back to Courses"
            >
              <ArrowLeft className="size-4" />
            </button>
          )}
          <div>
            <h3 className="text-lg sm:text-xl font-black text-[#13321F]">
              {embeddedInWizard ? 'Chapters, Videos & PDFs' : course.name}
            </h3>
            <p className="text-xs text-[#6B7A70]">
              {chapters.length} Chapter{chapters.length === 1 ? '' : 's'} &bull;{' '}
              {contents.filter((c) => c.type === 'video').length} Videos &bull;{' '}
              {contents.filter((c) => c.type === 'pdf').length} PDFs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openUploadModal('video', chapters[0]?.id)}
            className="admin-pill-btn flex-1 sm:flex-initial justify-center h-10 px-4 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Video className="size-3.5 text-[#E8A33D]" />
            <span>+ Upload Video</span>
          </button>

          <button
            type="button"
            onClick={() => openUploadModal('pdf', chapters[0]?.id)}
            className="admin-pill-btn flex-1 sm:flex-initial justify-center h-10 px-4 rounded-full bg-[#E8A33D] text-[#13321F] text-xs font-black hover:bg-[#d8942f] shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="size-3.5" />
            <span>+ Upload PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setAddingChapter(true)}
            className="admin-pill-btn w-full sm:w-auto justify-center h-10 px-4 rounded-full bg-white border border-[#E6DFCC] text-[#13321F] text-xs font-bold hover:bg-[#F8F4EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="size-3.5" />
            <span>Add Chapter</span>
          </button>
        </div>
      </div>

      {/* Add Chapter Inline Form */}
      {addingChapter && (
        <form
          onSubmit={handleAddChapter}
          className="p-4 rounded-2xl bg-[#FFFDF8] border border-[#E8A33D]/50 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl"
        >
          <input
            type="text"
            value={newChapterTitle}
            onChange={(e) => setNewChapterTitle(e.target.value)}
            placeholder="e.g. Chapter 2: Structure of Atom"
            className="admin-input flex-1 h-11 px-4 rounded-xl bg-white border border-[#E6DFCC] text-xs sm:text-sm font-semibold text-[#13321F]"
            autoFocus
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={chapterSaving || !newChapterTitle.trim()}
              className="px-4 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] cursor-pointer disabled:opacity-50"
            >
              Save Chapter
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingChapter(false)
                setNewChapterTitle('')
              }}
              className="px-4 py-2.5 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#6B7A70] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Interactive Chapter Cards Grid (Compact cards instead of full-width rows) */}
      {chapters.length === 0 ? (
        <div className="rounded-[24px] border-2 border-dashed border-[#DED5C5] bg-white/85 p-10 text-center max-w-xl">
          <FolderOpen className="size-10 text-[#E8A33D] mx-auto mb-3" />
          <h3 className="text-base font-black text-[#13321F]">No Chapters Added Yet</h3>
          <p className="text-xs text-[#6B7A70] mt-1">
            Add a chapter or click Upload Video / Upload PDF to start building this course.
          </p>
          <button
            type="button"
            onClick={() => setAddingChapter(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="size-4 text-[#E8A33D]" />
            <span>Add First Chapter</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
          {chapters.map((chap, chapIdx) => {
            const chapterItems = contents.filter((item) => item.chapterId === chap.id)
            const videoCount = chapterItems.filter((i) => i.type === 'video').length
            const pdfCount = chapterItems.filter((i) => i.type === 'pdf').length

            return (
              <div
                key={chap.id}
                className="group rounded-[26px] border border-[#E6DFCC] bg-white/95 shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#13321F]/30 transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Card Top Header */}
                  <div className="px-5 py-4 bg-[#F8F4EA]/90 border-b border-[#E6DFCC]/70 flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="size-8 rounded-xl bg-[#13321F] text-[#E8A33D] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                        {String(chapIdx + 1).padStart(2, '0')}
                      </span>

                      {editingChapterId === chap.id ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            value={editingChapterTitle}
                            onChange={(e) => setEditingChapterTitle(e.target.value)}
                            className="h-8 px-2.5 rounded-lg border border-[#13321F] bg-white text-xs font-bold text-[#13321F] w-full"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameChapter(chap.id)}
                            disabled={chapterSaving}
                            className="size-7 rounded-full bg-[#13321F] text-white flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Check className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingChapterId(null)}
                            className="size-7 rounded-full bg-white border border-[#DED5C5] text-[#6B7A70] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-black text-[#13321F] leading-snug line-clamp-2">
                            {chap.title}
                          </h4>
                          <p className="text-[11px] text-[#6B7A70] font-semibold mt-0.5">
                            {videoCount} Video{videoCount === 1 ? '' : 's'} &bull; {pdfCount} PDF{pdfCount === 1 ? '' : 's'}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Compact Chapter Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveChapter(chapIdx, -1)}
                        disabled={chapIdx === 0 || chapterSaving}
                        className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] disabled:opacity-35 cursor-pointer"
                        title="Move chapter up"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveChapter(chapIdx, 1)}
                        disabled={chapIdx === chapters.length - 1 || chapterSaving}
                        className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] disabled:opacity-35 cursor-pointer"
                        title="Move chapter down"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChapterId(chap.id)
                          setEditingChapterTitle(chap.title)
                        }}
                        className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] cursor-pointer"
                        title="Rename chapter"
                      >
                        <Edit className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChapter(chap)}
                        className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete chapter"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body: Compact Interactive List of Videos & PDFs */}
                  <div className="p-4 space-y-2.5">
                    {chapterItems.length === 0 ? (
                      <div className="py-6 px-3 text-center rounded-2xl border border-dashed border-[#DED5C5] bg-[#FAF5EC]/50 text-[11px] text-[#6B7A70]">
                        No files yet. Use the buttons below to upload a video or PDF into this chapter.
                      </div>
                    ) : (
                      chapterItems.map((item, itemIdx) => {
                        const isVideo = item.type === 'video'
                        const isReplacingThis = replacingId === item.id
                        const adminMediaUrl = `/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(item.id)}`

                        return (
                          <div
                            key={item.id}
                            className="p-3 rounded-2xl bg-[#FAF7F0]/80 border border-[#E6DFCC] hover:border-[#13321F]/35 transition space-y-2.5"
                          >
                            {isVideo ? (
                              <>
                                {/* Video Frontpage Thumbnail — click anywhere to watch directly */}
                                <button
                                  type="button"
                                  onClick={() => setPreviewItem(item)}
                                  className="group/vid relative w-full aspect-video rounded-xl overflow-hidden bg-[#13321F] border border-[#13321F]/15 block cursor-pointer text-left"
                                  title="Click to watch video"
                                >
                                  <video
                                    src={`${adminMediaUrl}#t=0.5`}
                                    preload="metadata"
                                    muted
                                    playsInline
                                    className="size-full object-cover transition-transform duration-300 group-hover/vid:scale-[1.03]"
                                  />
                                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/25" />

                                  {/* Centered Play Badge */}
                                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                    <span className="size-11 rounded-full bg-white/95 text-[#13321F] shadow-lg flex items-center justify-center transition-transform duration-200 group-hover/vid:scale-110">
                                      <Play className="size-4.5 fill-current ml-0.5" />
                                    </span>
                                  </span>

                                  {/* Top-left Access Badge */}
                                  <span className="pointer-events-none absolute top-2 left-2">
                                    {item.isFreePreview ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50/95 text-emerald-800 shadow-2xs">
                                        <Unlock className="size-2.5" />
                                        Free
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF8EA]/95 text-[#8A5D14] shadow-2xs">
                                        <Lock className="size-2.5" />
                                        {item.price > 0 ? `₹${item.price}` : 'Paid'}
                                      </span>
                                    )}
                                  </span>

                                  {/* Bottom Size / Duration */}
                                  <span className="pointer-events-none absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-xs">
                                    {item.duration ? `${item.duration} • ` : ''}{item.fileSizeFormatted}
                                  </span>
                                </button>

                                <div className="flex items-center justify-between gap-2 px-0.5">
                                  <div className="min-w-0 flex-1">
                                    <h5 className="text-xs font-black text-[#13321F] leading-snug line-clamp-1">
                                      {item.title}
                                    </h5>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                      {!item.isFreePreview && item.paymentUrl && (
                                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3EC] text-[#1F5A3A]">
                                          <CreditCard className="size-2.5" />
                                          Link Set
                                        </span>
                                      )}
                                      {item.description && (
                                        <span className="text-[10px] text-[#6B7A70] line-clamp-1">
                                          {item.description}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </>
                            ) : (
                              /* PDF / Document Front Row — click to open directly */
                              <button
                                type="button"
                                onClick={() => setPreviewItem(item)}
                                className="w-full flex items-start gap-2.5 text-left cursor-pointer group/doc"
                                title="Click to view document"
                              >
                                <div className="size-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-white text-[#8A5D14] border border-[#E8A33D]/40 group-hover/doc:bg-[#13321F] group-hover/doc:text-[#E8A33D] transition">
                                  <FileText className="size-4" />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <h5 className="text-xs font-black text-[#13321F] leading-snug line-clamp-1 group-hover/doc:underline">
                                    {item.title}
                                  </h5>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    {item.isFreePreview ? (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <Unlock className="size-2.5" />
                                        Free
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                                        <Lock className="size-2.5" />
                                        {item.price > 0 ? `₹${item.price}` : 'Paid'}
                                      </span>
                                    )}
                                    {!item.isFreePreview && item.paymentUrl && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3EC] text-[#1F5A3A]">
                                        <CreditCard className="size-2.5" />
                                        Link Set
                                      </span>
                                    )}
                                    <span className="text-[10px] text-[#6B7A70]">{item.fileSizeFormatted}</span>
                                  </div>
                                </div>
                              </button>
                            )}

                            {isReplacingThis && replaceProgress !== null && (
                              <div>
                                <div className="flex justify-between text-[10px] font-bold text-[#13321F] mb-0.5">
                                  <span>Replacing...</span>
                                  <span>{replaceProgress}%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[#E6DFCC] overflow-hidden">
                                  <div
                                    className="h-full bg-[#13321F] transition-all"
                                    style={{ width: `${replaceProgress}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Clean Single-Line Action Row */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6DFCC]/60">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditItem(item)}
                                  className="px-2.5 py-1 rounded-full bg-white border border-[#E6DFCC] text-[10px] font-bold text-[#13321F] hover:bg-[#F8F4EA] transition cursor-pointer whitespace-nowrap"
                                >
                                  Edit &amp; Link
                                </button>
                                <button
                                  type="button"
                                  onClick={() => triggerReplaceFile(item)}
                                  disabled={isReplacingThis}
                                  className="px-2.5 py-1 rounded-full bg-white border border-[#E8A33D]/40 text-[10px] font-bold text-[#8A5D14] hover:bg-[#FEF8EA] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                >
                                  Replace
                                </button>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveItemInChapter(chapterItems, itemIdx, -1)}
                                  disabled={itemIdx === 0}
                                  className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] disabled:opacity-35 cursor-pointer"
                                  title="Move up"
                                >
                                  <ArrowUp className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveItemInChapter(chapterItems, itemIdx, 1)}
                                  disabled={itemIdx === chapterItems.length - 1}
                                  className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-[#13321F] disabled:opacity-35 cursor-pointer"
                                  title="Move down"
                                >
                                  <ArrowDown className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                  className="size-6 rounded-full bg-white border border-[#E6DFCC] flex items-center justify-center text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Card Footer: Quick Upload Buttons */}
                <div className="px-4 py-3 bg-[#FAF7F0]/70 border-t border-[#E6DFCC]/70 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openUploadModal('video', chap.id)}
                    className="flex-1 h-9 rounded-full bg-[#13321F] text-white text-[11px] font-bold hover:bg-[#1C4B3A] transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Video className="size-3.5 text-[#E8A33D]" />
                    <span>+ Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openUploadModal('pdf', chap.id)}
                    className="flex-1 h-9 rounded-full bg-[#E8A33D]/25 text-[#13321F] border border-[#E8A33D]/45 text-[11px] font-bold hover:bg-[#E8A33D]/40 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="size-3.5" />
                    <span>+ PDF</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {orphanedItems.length > 0 && (
        <div className="rounded-[24px] border border-[#E8A33D]/50 bg-white p-5 space-y-2.5">
          <h4 className="text-sm font-black text-[#13321F]">Unassigned Materials</h4>
          {orphanedItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F0] border border-[#E6DFCC]">
              <span className="text-xs font-bold text-[#13321F]">{item.title}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditItem(item)}
                  className="px-3 py-1 rounded-full bg-[#13321F] text-white text-xs font-bold cursor-pointer"
                >
                  Assign Chapter
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item)}
                  className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* =============================================================== */}
      {/* 2-STEP UPLOAD MODAL (TextArea for Chapter + Payment Link Step)  */}
      {/* =============================================================== */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/55 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-xl bg-[#FAF7F0] rounded-[24px] sm:rounded-[28px] border border-[#E6DFCC] shadow-2xl overflow-hidden my-3 sm:my-6">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-white border-b border-[#E6DFCC] flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-[#13321F] flex items-center justify-center text-[#E8A33D]">
                  {uploadType === 'video' ? <Video className="size-5" /> : <FileText className="size-5" />}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#13321F]">
                    Upload {uploadType === 'video' ? 'Video Lecture' : 'PDF / Notes'}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold">
                    <span className={uploadStep === 1 ? 'text-[#13321F]' : 'text-[#2E9E6B]'}>
                      1. File &amp; Details
                    </span>
                    <span className="text-[#DED5C5]">&rarr;</span>
                    <span className={uploadStep === 2 ? 'text-[#13321F]' : 'text-[#6B7A70]'}>
                      2. Pricing &amp; Payment Link
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !uploading && setUploadOpen(false)}
                className="size-8 rounded-full flex items-center justify-center text-[#6B7A70] hover:bg-[#F8F4EA] cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-4 sm:p-6 space-y-4 max-h-[82vh] sm:max-h-[78vh] overflow-y-auto">
              {uploadError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  <AlertCircle className="size-4 shrink-0 text-rose-600" />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadStep === 1 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                        Chapter / Module Name *
                      </label>
                      <textarea
                        rows={2}
                        value={uploadChapterText}
                        onChange={(e) => setUploadChapterText(e.target.value)}
                        placeholder="Write chapter name by yourself (e.g. Chapter 1: Mole Concept)"
                        className="w-full p-2.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F] resize-none focus:outline-none focus:border-[#13321F]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                        Material Type
                      </label>
                      <select
                        value={uploadCategory}
                        onChange={(e) => {
                          const val = e.target.value as CourseContentCategory
                          setUploadCategory(val)
                          setUploadType(val === 'Video' ? 'video' : 'pdf')
                          setSelectedFile(null)
                        }}
                        className="w-full h-11 px-3 rounded-xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F]"
                      >
                        <option value="Video">Video Lecture (MP4, MOV, WebM)</option>
                        <option value="PDF">PDF Notes</option>
                        <option value="Notes">Summary Notes</option>
                        <option value="DPP">Practice Sheet (DPP)</option>
                        <option value="PYQ">Previous Year Questions (PYQ)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder={uploadType === 'video' ? 'e.g. Lecture 1: Mole Concept' : 'e.g. Chapter 1 Notes PDF'}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                        {uploadType === 'video' ? 'Duration (Optional)' : 'Pages / Note (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={uploadDuration}
                        onChange={(e) => setUploadDuration(e.target.value)}
                        placeholder={uploadType === 'video' ? 'e.g. 42:15' : 'e.g. 12 Pages'}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                      />
                    </div>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={
                        uploadType === 'video'
                          ? 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv'
                          : '.pdf,.doc,.docx,.ppt,.pptx,application/pdf'
                      }
                      onChange={(e) => e.target.files?.[0] && handleFileChosen(e.target.files[0])}
                      className="hidden"
                    />

                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                        selectedFile
                          ? 'border-[#13321F] bg-[#EAF3EC]/50'
                          : 'border-[#DED5C5] bg-white hover:border-[#E8A33D]'
                      }`}
                    >
                      {selectedFile ? (
                        <div className="flex flex-col items-center">
                          <CheckCircle2 className="size-7 text-[#2E9E6B] mb-1" />
                          <span className="text-xs font-black text-[#13321F] truncate max-w-full">
                            {selectedFile.name}
                          </span>
                          <span className="text-[11px] text-[#6B7A70] mt-0.5">
                            {formatBytes(selectedFile.size)} &bull; Click to change file
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center">
                          <Upload className="size-7 text-[#13321F] mb-1.5" />
                          <span className="text-xs font-bold text-[#13321F]">
                            Click to choose {uploadType === 'video' ? 'video file' : 'PDF or document'}
                          </span>
                          <span className="text-[11px] text-[#6B7A70] mt-0.5">
                            {uploadType === 'video'
                              ? 'MP4, MOV, WebM, MKV (Max 500 MB)'
                              : 'PDF, DOC, DOCX, PPT, PPTX (Max 50 MB)'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                      Short Description (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={uploadDescription}
                      onChange={(e) => setUploadDescription(e.target.value)}
                      placeholder="Brief overview of what students learn in this lesson or PDF..."
                      className="w-full p-3 rounded-xl border border-[#E6DFCC] bg-white text-xs text-[#13321F] resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E6DFCC]">
                    <button
                      type="button"
                      onClick={() => setUploadOpen(false)}
                      className="px-4 py-2 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#6B7A70] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleNextUploadStep}
                      className="px-5 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md cursor-pointer"
                    >
                      Next: Payment &amp; Access &rarr;
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC] space-y-3">
                    <span className="block text-[11px] font-black uppercase tracking-wider text-[#13321F]">
                      Student Access for “{uploadTitle}”
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setUploadFreePreview(true)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          uploadFreePreview
                            ? 'border-[#13321F] bg-[#EAF3EC]/70'
                            : 'border-[#E6DFCC] bg-[#FAF7F0]/50 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-black text-[#13321F]">
                          <Unlock className="size-4 text-[#2E9E6B]" />
                          <span>Free Preview</span>
                        </div>
                        <p className="text-[11px] text-[#6B7A70] mt-1">
                          Students can watch or view this {uploadType === 'video' ? 'video' : 'PDF'} without payment.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setUploadFreePreview(false)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          !uploadFreePreview
                            ? 'border-[#13321F] bg-[#FEF8EA]'
                            : 'border-[#E6DFCC] bg-[#FAF7F0]/50 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-black text-[#13321F]">
                          <CreditCard className="size-4 text-[#E8A33D]" />
                          <span>Paid (Buy to Unlock)</span>
                        </div>
                        <p className="text-[11px] text-[#6B7A70] mt-1">
                          Add a price &amp; payment link to sell this specific {uploadType === 'video' ? 'video' : 'PDF'}.
                        </p>
                      </button>
                    </div>

                    {!uploadFreePreview && (
                      <div className="pt-3 border-t border-[#E6DFCC]/70 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                              Price (₹)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={uploadPrice}
                              onChange={(e) => setUploadPrice(Number(e.target.value))}
                              disabled={uploading}
                              className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                              Original Price (₹, Optional)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={uploadOriginalPrice}
                              onChange={(e) => setUploadOriginalPrice(Number(e.target.value))}
                              disabled={uploading}
                              className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                            Payment Link URL for this {uploadType === 'video' ? 'Video' : 'PDF'}
                          </label>
                          <input
                            type="url"
                            value={uploadPaymentUrl}
                            onChange={(e) => setUploadPaymentUrl(e.target.value)}
                            placeholder="https://rzp.io/... or https://pages.razorpay.com/..."
                            disabled={uploading}
                            className="w-full h-10 px-3.5 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-medium text-[#13321F]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {uploadType === 'pdf' && (
                      <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E6DFCC] cursor-pointer text-xs font-bold text-[#13321F]">
                        <input
                          type="checkbox"
                          checked={uploadAllowDownload}
                          onChange={(e) => setUploadAllowDownload(e.target.checked)}
                          disabled={uploading}
                          className="accent-[#13321F]"
                        />
                        <span>Allow PDF Download</span>
                      </label>
                    )}

                    <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E6DFCC] cursor-pointer text-xs font-bold text-[#13321F]">
                      <input
                        type="checkbox"
                        checked={uploadPublished}
                        onChange={(e) => setUploadPublished(e.target.checked)}
                        disabled={uploading}
                        className="accent-[#13321F]"
                      />
                      <span>Visible When Course is Published</span>
                    </label>
                  </div>

                  {uploadProgress !== null && (
                    <div className="p-3.5 rounded-xl bg-white border border-[#DED5C5]">
                      <div className="flex justify-between text-xs font-bold text-[#13321F] mb-1.5">
                        <span>Uploading to Firebase Storage...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#E6DFCC] overflow-hidden">
                        <div
                          className="h-full bg-[#13321F] transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-[#E6DFCC]">
                    <button
                      type="button"
                      onClick={() => setUploadStep(1)}
                      disabled={uploading}
                      className="px-4 py-2 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#13321F] cursor-pointer disabled:opacity-50"
                    >
                      &larr; Back
                    </button>
                    <button
                      type="submit"
                      disabled={uploading}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] shadow-md cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="size-3.5 text-[#E8A33D]" />
                      <span>{uploading ? 'Uploading...' : 'Upload & Save'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* EDIT ITEM METADATA & PAYMENT LINK MODAL (Textarea for Chapter)  */}
      {/* =============================================================== */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/55 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-[#FAF7F0] rounded-[24px] sm:rounded-[28px] border border-[#E6DFCC] shadow-2xl overflow-hidden my-3 sm:my-6">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-white border-b border-[#E6DFCC] flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#13321F]">
                Edit {editingItem.type === 'video' ? 'Video' : 'PDF'} &amp; Payment Link
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="size-8 rounded-full flex items-center justify-center text-[#6B7A70] hover:bg-[#F8F4EA] cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItemEdit} className="p-4 sm:p-6 space-y-4 max-h-[82vh] sm:max-h-[78vh] overflow-y-auto">
              {editError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  <AlertCircle className="size-4 shrink-0 text-rose-600" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                    Chapter / Module Name *
                  </label>
                  <textarea
                    rows={2}
                    value={editChapterText}
                    onChange={(e) => setEditChapterText(e.target.value)}
                    placeholder="Write chapter name by yourself"
                    required
                    className="w-full p-2.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-semibold text-[#13321F] resize-none focus:outline-none focus:border-[#13321F]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13321F] mb-1">
                    Duration / Note
                  </label>
                  <input
                    type="text"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-[#E6DFCC] space-y-3">
                <label className="flex items-center gap-2 text-xs font-bold text-[#13321F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editFreePreview}
                    onChange={(e) => setEditFreePreview(e.target.checked)}
                    className="accent-[#13321F]"
                  />
                  <span>Free Preview (No payment required)</span>
                </label>

                {!editFreePreview && (
                  <div className="space-y-3 pt-2 border-t border-[#E6DFCC]/70">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editPrice}
                          onChange={(e) => setEditPrice(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                          Original Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editOriginalPrice}
                          onChange={(e) => setEditOriginalPrice(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-bold text-[#13321F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#13321F] mb-1">
                        Payment Link URL
                      </label>
                      <input
                        type="url"
                        value={editPaymentUrl}
                        onChange={(e) => setEditPaymentUrl(e.target.value)}
                        placeholder="https://rzp.io/... or https://pages.razorpay.com/..."
                        className="w-full h-10 px-3.5 rounded-xl border border-[#DED5C5] bg-[#FAF7F0] text-xs font-medium text-[#13321F]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {editingItem.type === 'pdf' && (
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#E6DFCC] text-xs font-bold text-[#13321F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editAllowDownload}
                      onChange={(e) => setEditAllowDownload(e.target.checked)}
                      className="accent-[#13321F]"
                    />
                    <span>Allow Download</span>
                  </label>
                )}

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#E6DFCC] text-xs font-bold text-[#13321F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPublished}
                    onChange={(e) => setEditPublished(e.target.checked)}
                    className="accent-[#13321F]"
                  />
                  <span>Published</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E6DFCC]">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-full border border-[#DED5C5] bg-white text-xs font-bold text-[#6B7A70] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] cursor-pointer disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INLINE FILE PREVIEW MODAL */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-4xl bg-white rounded-[22px] sm:rounded-[28px] border border-[#E6DFCC] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-4 sm:px-5 py-3 sm:py-3.5 bg-[#13321F] text-white flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate">{previewItem.title}</p>
                <p className="text-[11px] text-white/70 truncate">
                  {previewItem.originalFileName} &bull; {previewItem.fileSizeFormatted}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(previewItem.id)}?download=1`}
                  className="px-3 py-1.5 rounded-full bg-[#E8A33D] text-[#13321F] text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <Download className="size-3.5" />
                  <span>Download</span>
                </a>
                <a
                  href={`/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(previewItem.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:flex px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-bold items-center gap-1 whitespace-nowrap"
                >
                  <ExternalLink className="size-3.5" />
                  <span>New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="size-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-black/95 flex items-center justify-center min-h-[240px] sm:min-h-[380px] overflow-auto">
              {previewItem.type === 'video' ? (
                <video
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[68vh] sm:max-h-[75vh]"
                  src={`/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(previewItem.id)}`}
                />
              ) : (
                <iframe
                  src={`/api/admin/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(previewItem.id)}#toolbar=1`}
                  title={previewItem.title}
                  className="w-full h-[68vh] sm:h-[75vh] bg-white border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
