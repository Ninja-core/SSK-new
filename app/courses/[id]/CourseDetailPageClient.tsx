'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Menu,
  Phone,
  Play,
  Unlock,
  Video,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import type { CourseContentItem, CourseRecord } from '@/lib/course-types'
import { instituteConfig } from '@/lib/institute'

interface CourseDetailPageClientProps {
  course: CourseRecord
}

export function CourseDetailPageClient({ course }: CourseDetailPageClientProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openChapterIds, setOpenChapterIds] = useState<Record<string, boolean>>(() => {
    const firstId = course.chapters?.[0]?.id
    return firstId ? { [firstId]: true } : {}
  })
  const [activePreview, setActivePreview] = useState<CourseContentItem | null>(null)

  const chapters = [...(course.chapters || [])].sort((a, b) => a.order - b.order)
  const publishedContents = [...(course.contents || [])]
    .filter((c) => c.published)
    .sort((a, b) => a.order - b.order)

  const videoCount = publishedContents.filter((c) => c.type === 'video').length
  const pdfCount = publishedContents.filter((c) => c.type === 'pdf').length

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  function toggleChapter(chapId: string) {
    setOpenChapterIds((prev) => ({ ...prev, [chapId]: !prev[chapId] }))
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF5EC] text-[#12372A]">
      {/* FLOATING NAVBAR */}
      <header className="sticky top-2.5 sm:top-5 z-50 mx-auto w-full max-w-6xl px-3 sm:px-4">
        <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 rounded-full border border-[#DED5C5] bg-[#FFFDF8]/95 px-3 sm:px-6 shadow-[0_8px_30px_rgba(18,55,42,0.06)] backdrop-blur-md">
          <Link
            href="/"
            className="group flex min-w-0 shrink items-center gap-2 sm:gap-2.5 text-left transition-transform"
            aria-label="SSK Professional Coaching Classes Home"
          >
            <img
              src="/image14.png"
              alt="SSK Professional Logo"
              className="h-8 sm:h-11 w-auto shrink-0 object-contain transition-transform group-hover:scale-105"
            />
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-xs sm:text-[15px] font-extrabold tracking-tight text-[#12372A]">
                {instituteConfig.brandHeader}
              </span>
              <span className="block truncate text-[8px] sm:text-[9px] uppercase tracking-wider font-semibold text-[#12372A]/70">
                {instituteConfig.brandSub}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex shrink-0" aria-label="Course page navigation">
            <button
              onClick={() => scrollToSection('curriculum')}
              className="text-xs sm:text-[13px] font-semibold text-[#68675D] transition-colors hover:text-[#12372A] whitespace-nowrap"
            >
              Chapters, Videos &amp; PDFs
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href={`tel:${instituteConfig.contactNumbers[0].tel}`}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-[#DED5C5] bg-[#F7F2E8] px-3 py-1.5 text-xs font-bold text-[#12372A] hover:bg-[#EBE3D5] transition whitespace-nowrap"
            >
              <Phone className="size-3 text-[#12372A]" />
              <span>{instituteConfig.contactNumbers[0].label}</span>
            </a>

            <Link
              href="/#enquire"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#12372A] px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-[#FAF5EC] shadow-[0_4px_14px_rgba(18,55,42,0.25)] transition hover:bg-[#1C4B3A] active:scale-95 whitespace-nowrap"
            >
              <span>Enquire Now</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>

            <button
              className="grid size-9 shrink-0 place-items-center rounded-full text-[#12372A] hover:bg-[#F7F2E8] md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="mt-2 flex flex-col gap-2 rounded-2xl border border-[#DED5C5] bg-[#FFFDF8] p-4 shadow-xl md:hidden">
            <Link
              href="/#courses"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#12372A] hover:bg-[#F7F2E8]"
              onClick={() => setMenuOpen(false)}
            >
              <ArrowLeft className="size-4" />
              <span>Back to All Courses</span>
            </Link>
            <button
              onClick={() => {
                scrollToSection('curriculum')
                setMenuOpen(false)
              }}
              className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#12372A] hover:bg-[#F7F2E8]"
            >
              Chapters, Videos &amp; PDFs
            </button>
            <Link
              href="/#enquire"
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#12372A] py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-[#FAF5EC]"
            >
              <span>Enquire Now</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        )}
      </header>

      {/* BACK BUTTON */}
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-8 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/#courses"
          className="inline-flex items-center gap-2 rounded-xl bg-[#12372A] hover:bg-[#1C4B3A] text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-xs transition"
        >
          <ArrowLeft className="size-4 text-[#E8A33D]" />
          <span>Back to All Courses</span>
        </Link>

        {!course.published && (
          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900">
            Admin Draft Preview (Unpublished)
          </span>
        )}
      </div>

      {/* COURSE HERO BANNER */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:pt-6 pb-12">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#DED5C5] bg-[#FFFDF8] p-4 sm:p-10 lg:p-12 shadow-[0_12px_40px_rgba(18,55,42,0.06)]">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12 items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-[#EBE3D5] border border-[#DED5C5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#12372A]">
                  {course.eyebrow}
                </span>
                {course.tag && (
                  <span className="rounded-full bg-[#FAF5EC] border border-[#DED5C5] px-3 py-1 text-xs font-bold tracking-wide uppercase text-[#8A5D14]">
                    {course.tag}
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12372A]">
                {course.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#4A5568]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="size-3.5 text-[#12372A]" />
                  {chapters.length} Chapter{chapters.length === 1 ? '' : 's'}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#12372A]">
                  <Clock className="size-3.5 text-[#E8A33D]" />
                  {videoCount} Video{videoCount === 1 ? '' : 's'} &bull; {pdfCount} PDF{pdfCount === 1 ? '' : 's'}
                </span>
              </div>

              {course.description && (
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#334155] max-w-2xl">
                  {course.description}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => scrollToSection('curriculum')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#12372A] hover:bg-[#1C4B3A] py-3 px-5 text-xs sm:text-sm font-bold text-white shadow-md transition active:scale-98 cursor-pointer"
                >
                  <Play className="size-4 text-[#E8A33D]" />
                  <span>Explore Lectures &amp; PDFs</span>
                </button>

                <Link
                  href="/#enquire"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FAF5EC] border border-[#DED5C5] py-3 px-5 text-xs sm:text-sm font-bold text-[#12372A] hover:bg-[#EBE3D5] transition"
                >
                  <span>Enquire for Classroom Batch</span>
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#DED5C5] bg-[#FAF5EC] shadow-md">
              <div className="relative h-56 w-full overflow-hidden bg-slate-100">
                <img
                  src={course.image || '/image4.jpg'}
                  alt={course.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="p-5 grid grid-cols-3 gap-2 text-center bg-white border-t border-[#DED5C5]">
                <div>
                  <span className="block text-lg font-extrabold text-[#12372A]">{chapters.length}</span>
                  <span className="text-[11px] text-[#68675D] font-semibold">Chapters</span>
                </div>
                <div>
                  <span className="block text-lg font-extrabold text-[#12372A]">{videoCount}</span>
                  <span className="text-[11px] text-[#68675D] font-semibold">Videos</span>
                </div>
                <div>
                  <span className="block text-lg font-extrabold text-[#12372A]">{pdfCount}</span>
                  <span className="text-[11px] text-[#68675D] font-semibold">PDFs</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTERS, VIDEO LECTURES & PDF MATERIALS WITH PER-ITEM BUY LINKS */}
      <section id="curriculum" className="border-t border-[#DED5C5] bg-[#FFFDF8] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE3D5] border border-[#DED5C5] px-3.5 py-1 text-xs font-bold text-[#12372A] uppercase tracking-wider shadow-xs">
              <Video className="size-3.5 text-[#12372A]" />
              <span>CHAPTER-WISE LECTURES &amp; PDF NOTES</span>
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#12372A]">
              {course.name} Materials
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#68675D]">
              Watch free previews or unlock individual video lectures and PDF notes directly inside each chapter.
            </p>
          </div>

          <div className="mt-10 max-w-4xl mx-auto space-y-4">
            {chapters.length === 0 ? (
              <div className="rounded-2xl border border-[#DED5C5] bg-[#FAF5EC] p-8 text-center text-xs text-[#68675D]">
                Chapters and materials for this course are being added.
              </div>
            ) : (
              chapters.map((chap, idx) => {
                const items = publishedContents.filter((c) => c.chapterId === chap.id)
                const isOpen = openChapterIds[chap.id] ?? true

                return (
                  <div
                    key={chap.id}
                    className="rounded-2xl border border-[#DED5C5] bg-[#FAF5EC] overflow-hidden shadow-2xs"
                  >
                    <button
                      onClick={() => toggleChapter(chap.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-[#FFFDF8] hover:bg-[#FAF5EC]/70 transition text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="size-8 rounded-xl bg-[#12372A] text-[#E8A33D] text-xs font-black flex items-center justify-center shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#12372A] truncate">
                            {chap.title}
                          </h3>
                          <p className="text-[11px] text-[#68675D]">
                            {items.filter((i) => i.type === 'video').length} Videos &bull;{' '}
                            {items.filter((i) => i.type === 'pdf').length} PDFs
                          </p>
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="size-4 text-[#12372A] shrink-0" />
                      ) : (
                        <ChevronDown className="size-4 text-[#68675D] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="p-4 sm:p-5 border-t border-[#DED5C5]/70">
                        {items.length === 0 ? (
                          <p className="text-xs text-[#68675D] text-center py-3">
                            No lectures or PDFs uploaded in this chapter yet.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {items.map((item) => {
                              const isVideo = item.type === 'video'
                              const contentUrl = `/api/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(item.id)}`
                              const showOriginal = item.originalPrice > item.price && item.price > 0
                              const hasItemPayLink = Boolean(item.paymentUrl && item.paymentUrl.trim())

                              return (
                                <div
                                  key={item.id}
                                  className="group flex flex-col justify-between rounded-2xl bg-white border border-[#DED5C5]/90 overflow-hidden shadow-2xs hover:shadow-md hover:border-[#12372A]/30 transition"
                                >
                                  <div>
                                    {isVideo ? (
                                      item.isFreePreview ? (
                                        <button
                                          type="button"
                                          onClick={() => setActivePreview(item)}
                                          className="relative aspect-video w-full overflow-hidden bg-[#12372A] block cursor-pointer text-left"
                                          title="Click to watch video"
                                        >
                                          <video
                                            src={`${contentUrl}#t=0.5`}
                                            preload="metadata"
                                            muted
                                            playsInline
                                            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                          />
                                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/25" />

                                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                            <span className="size-12 rounded-full bg-white/95 text-[#12372A] shadow-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                                              <Play className="size-5 fill-current ml-0.5" />
                                            </span>
                                          </span>

                                          <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50/95 text-emerald-800 shadow-xs">
                                            <Unlock className="size-2.5" />
                                            <span>Free Video</span>
                                          </span>

                                          <span className="pointer-events-none absolute bottom-2.5 right-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-xs">
                                            {item.duration ? `${item.duration} • ` : ''}{item.fileSizeFormatted}
                                          </span>
                                        </button>
                                      ) : (
                                        <div className="relative aspect-video w-full overflow-hidden bg-[#12372A]">
                                          <img
                                            src={course.image || '/image4.jpg'}
                                            alt={item.title}
                                            className="size-full object-cover opacity-45"
                                          />
                                          <div className="absolute inset-0 bg-gradient-to-t from-[#12372A]/90 via-[#12372A]/45 to-black/30 flex flex-col items-center justify-center p-4 text-center">
                                            <span className="size-11 rounded-full bg-white/15 border border-white/25 text-[#E8A33D] flex items-center justify-center backdrop-blur-xs">
                                              <Lock className="size-4.5" />
                                            </span>
                                            <span className="mt-2 text-xs font-extrabold text-white">
                                              {item.price > 0 ? `Unlock for ₹${item.price.toLocaleString('en-IN')}` : 'Paid Lecture'}
                                            </span>
                                          </div>
                                          <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/95 text-[#12372A]">
                                            {item.contentCategory}
                                          </span>
                                          <span className="absolute bottom-2.5 right-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/60 text-white">
                                            {item.duration ? `${item.duration} • ` : ''}{item.fileSizeFormatted}
                                          </span>
                                        </div>
                                      )
                                    ) : (
                                      <div className="p-4 pb-0 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span className="size-9 rounded-xl bg-[#FAF5EC] text-[#12372A] border border-[#DED5C5] flex items-center justify-center shrink-0">
                                            <FileText className="size-4" />
                                          </span>
                                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F7F2E8] text-[#12372A]">
                                            {item.contentCategory}
                                          </span>
                                        </div>

                                        {item.isFreePreview ? (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            <Unlock className="size-2.5" />
                                            <span>Free</span>
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                                            <Lock className="size-2.5" />
                                            <span>{item.price > 0 ? `₹${item.price.toLocaleString('en-IN')}` : 'Paid'}</span>
                                            {showOriginal && (
                                              <span className="line-through opacity-65 ml-0.5">
                                                ₹{item.originalPrice.toLocaleString('en-IN')}
                                              </span>
                                            )}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="p-4 pb-3">
                                      <h4 className="text-sm font-extrabold text-[#12372A] leading-snug line-clamp-1">
                                        {item.title}
                                      </h4>
                                      {item.description && (
                                        <p className="text-[11px] text-[#68675D] mt-1 line-clamp-2 leading-relaxed">
                                          {item.description}
                                        </p>
                                      )}
                                      {!isVideo && (
                                        <p className="text-[10px] text-[#68675D] mt-1.5">
                                          {item.fileSizeFormatted}{item.duration ? ` • ${item.duration}` : ''}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="px-4 pb-4 pt-2 border-t border-[#DED5C5]/50 flex flex-wrap items-center gap-2">
                                    {item.isFreePreview ? (
                                      <>
                                        <button
                                          onClick={() => setActivePreview(item)}
                                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#12372A] hover:bg-[#1C4B3A] px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                                        >
                                          {isVideo ? (
                                            <Play className="size-3.5 text-[#E8A33D]" />
                                          ) : (
                                            <FileText className="size-3.5 text-[#E8A33D]" />
                                          )}
                                          <span>{isVideo ? 'Watch Video' : 'Open PDF'}</span>
                                        </button>
                                        {!isVideo && item.allowDownload && (
                                          <a
                                            href={`${contentUrl}?download=1`}
                                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#DED5C5] bg-[#FAF5EC] hover:bg-[#EBE3D5] px-3 py-2 text-xs font-bold text-[#12372A] transition whitespace-nowrap"
                                          >
                                            <Download className="size-3.5" />
                                            <span>Download</span>
                                          </a>
                                        )}
                                      </>
                                    ) : hasItemPayLink ? (
                                      <a
                                        href={item.paymentUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#12372A] hover:bg-[#1C4B3A] px-4 py-2 text-xs font-bold text-white shadow-xs transition whitespace-nowrap"
                                      >
                                        <CreditCard className="size-3.5 text-[#E8A33D]" />
                                        <span>
                                          {item.price > 0
                                            ? `Buy ${isVideo ? 'Video' : 'PDF'} (₹${item.price.toLocaleString('en-IN')})`
                                            : `Buy ${isVideo ? 'Video' : 'PDF'}`}
                                        </span>
                                        <ExternalLink className="size-3 opacity-80" />
                                      </a>
                                    ) : (
                                      <Link
                                        href="/#enquire"
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DED5C5] bg-[#FAF5EC] px-3.5 py-2 text-xs font-bold text-[#12372A] hover:bg-[#EBE3D5] transition whitespace-nowrap"
                                      >
                                        <Lock className="size-3" />
                                        <span>Enquire to Unlock</span>
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#DED5C5] bg-[#FFFDF8] py-10">
        <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#68675D]">
          <div className="flex items-center gap-2">
            <img src="/image14.png" alt="SSK Logo" className="h-8 w-auto object-contain" />
            <span className="font-bold text-[#12372A]">{instituteConfig.name}</span>
          </div>
          <p>© {new Date().getFullYear()} SSK Coaching Classes, Near Post Office, Ramgarh. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-[#12372A] font-semibold">
              Home
            </Link>
            <Link href="/#courses" className="hover:text-[#12372A] font-semibold">
              All Courses
            </Link>
          </div>
        </div>
      </footer>

      {/* INLINE VIDEO / PDF VIEWER MODAL */}
      {activePreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-3xl border border-[#DED5C5] bg-white overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="bg-[#12372A] px-5 py-3.5 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{activePreview.title}</p>
                <p className="text-[11px] text-white/75 truncate">
                  {activePreview.chapterTitle} &bull; {activePreview.fileSizeFormatted}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activePreview.type === 'pdf' && activePreview.allowDownload && (
                  <a
                    href={`/api/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(activePreview.id)}?download=1`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#E8A33D] px-3 py-1.5 text-xs font-bold text-[#12372A]"
                  >
                    <Download className="size-3.5" />
                    <span>Download</span>
                  </a>
                )}
                <button
                  onClick={() => setActivePreview(null)}
                  className="size-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                  aria-label="Close viewer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-black/95 flex items-center justify-center min-h-[240px] sm:min-h-[360px]">
              {activePreview.type === 'video' ? (
                <video
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[65vh] sm:max-h-[75vh]"
                  src={`/api/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(activePreview.id)}`}
                />
              ) : (
                <iframe
                  src={`/api/courses/${encodeURIComponent(course.id)}/content/${encodeURIComponent(activePreview.id)}#toolbar=1`}
                  title={activePreview.title}
                  className="w-full h-[65vh] sm:h-[75vh] bg-white border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
