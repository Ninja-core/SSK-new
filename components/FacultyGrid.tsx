'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { FacultyMember } from '@/lib/institute'

interface FacultyGridProps {
  faculty: FacultyMember[]
  onBookDemo: () => void
}

function FacultyCard({
  member,
  index,
  isVisible,
  onBookDemo,
}: {
  member: FacultyMember
  index: number
  isVisible: boolean
  onBookDemo: () => void
}) {
  const cardRef = useRef<HTMLElement>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const card = cardRef.current
    if (!card) return

    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const px = (x / rect.width) * 100
    const py = (y / rect.height) * 100

    // Tasteful ±2.6deg micro-tilt for tactile, high-craft response
    const tiltY = ((x / rect.width) - 0.5) * 5.2
    const tiltX = ((0.5 - (y / rect.height))) * 5.2

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
    }

    rafRef.current = requestAnimationFrame(() => {
      card.style.setProperty('--spotlight-x', `${px.toFixed(1)}%`)
      card.style.setProperty('--spotlight-y', `${py.toFixed(1)}%`)
      card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`)
      card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`)
    })
  }

  function handleMouseLeave() {
    const card = cardRef.current
    if (!card) return

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
    }

    rafRef.current = requestAnimationFrame(() => {
      card.style.setProperty('--tilt-x', '0deg')
      card.style.setProperty('--tilt-y', '0deg')
    })
  }

  const accentHex =
    member.subject === 'ZOOLOGY'
      ? '#B85B6C'
      : member.tagBg === '#D9573B'
        ? '#D9573B'
        : member.archColor

  return (
    <div
      className="faculty-card-item h-full"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Outer scroll-reveal wrapper (keeps entrance stagger decoupled from instant hover physics) */}
      <div
        className={`h-full transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-7 scale-[0.965]'
        }`}
        style={{
          transitionDelay: isVisible ? `${index * 95}ms` : '0ms',
        }}
      >
        <article
          ref={cardRef}
          className="faculty-card group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#12372A]/16 bg-[#FFFDF8] p-5 shadow-[0_10px_30px_-10px_rgba(18,55,42,0.08)]"
        >
          {/* Cursor-following warm ambient spotlight */}
          <div
            className="faculty-spotlight pointer-events-none absolute inset-0 z-0 opacity-0 group-hover:opacity-100"
            aria-hidden="true"
          />

          {/* Cursor-following illuminated border sheen */}
          <div
            className="faculty-border-glow pointer-events-none absolute inset-0 z-20 rounded-3xl opacity-0 group-hover:opacity-100"
            aria-hidden="true"
          />

          {/* Editorial Watermark Index */}
          <span
            className="pointer-events-none absolute top-2.5 right-4 z-0 select-none font-serif text-7xl font-black leading-none text-[#12372A]/[0.055] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:text-[#12372A]/[0.11]"
            aria-hidden="true"
          >
            {member.number}
          </span>

          {/* Arched Portrait Frame */}
          <div
            className="relative z-10 mx-auto aspect-[4/4.2] w-full overflow-hidden rounded-t-[82px] rounded-b-2xl ring-1 ring-inset ring-[#12372A]/10 shadow-xs transition-shadow duration-500 group-hover:shadow-md"
            style={{ backgroundColor: member.archColor }}
          >
            <img
              src={member.image}
              alt={`${member.name} - ${member.qualification}`}
              className={`h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isVisible ? 'scale-[1.02]' : 'scale-[1.08]'
              } group-hover:scale-[1.08]`}
            />

            {/* Subtle bottom vignette inside arch for editorial depth */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#12372A]/15 to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-90"
              aria-hidden="true"
            />

            {/* Diagonal Glass Specular Sheen on Hover */}
            <div
              className="faculty-arch-sheen pointer-events-none absolute inset-0 z-10"
              aria-hidden="true"
            />
          </div>

          {/* Animated Signature Accent Bar */}
          <div
            className="relative z-10 mt-3.5 h-[2px] w-full overflow-hidden rounded-full bg-[#12372A]/10"
            aria-hidden="true"
          >
            <div
              className="h-full w-full origin-left scale-x-[0.22] rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
              style={{ backgroundColor: accentHex }}
            />
          </div>

          {/* Subject Pill Row (uniform single-row height alignment across all cards) */}
          <div className="relative z-10 mt-3 flex min-h-[26px] flex-wrap lg:flex-nowrap items-center gap-1 xl:gap-1.5">
            <span
              className="whitespace-nowrap rounded-full px-2 xl:px-2.5 py-0.5 text-[9.5px] xl:text-[10px] font-bold tracking-[0.06em] uppercase shadow-2xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
              style={{
                backgroundColor: member.tagBg,
                color: member.tagText,
              }}
            >
              {member.subject}
            </span>

            {member.extra && (
              <span
                className="whitespace-nowrap rounded-full border border-[#12372A]/15 px-2 xl:px-2.5 py-0.5 text-[9.5px] xl:text-[10px] font-bold tracking-[0.04em] uppercase shadow-2xs transition-transform duration-300 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
                style={{
                  backgroundColor: member.extraTagBg,
                  color: member.extraTagText,
                }}
              >
                {member.extra}
              </span>
            )}
          </div>

          {/* Educator Name & Qualification */}
          <div className="relative z-10 mt-3">
            <h3 className="font-serif text-[21px] font-bold leading-snug tracking-tight text-[#12372A] transition-colors duration-300">
              {member.name}
            </h3>
            <p className="mt-0.5 text-[13px] font-medium text-[#12372A]/70">
              {member.qualification}
            </p>
          </div>

          {/* Editorial Quote (flex-1 locks bottom stats & CTA to an identical baseline across all 4 cards) */}
          <p className="relative z-10 mt-2.5 flex-1 font-serif text-[13px] italic leading-relaxed text-[#12372A]/85">
            “{member.quote}”
          </p>

          {/* Centered Symmetrical Stats Divider & Metrics */}
          <div className="relative z-10 mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-[#12372A]/12 pt-3.5">
            <div>
              <span className="block text-base font-extrabold tracking-tight text-[#12372A] transition-transform duration-300 group-hover:translate-x-0.5">
                {member.stats.exp}
              </span>
              <span className="text-[11px] font-medium text-[#12372A]/60">
                Yrs Exp.
              </span>
            </div>

            <div className="h-7 w-px bg-[#12372A]/15" aria-hidden="true" />

            <div className="text-right">
              <span className="block text-base font-extrabold tracking-tight text-[#12372A] transition-transform duration-300 group-hover:-translate-x-0.5">
                {member.stats.students}
              </span>
              <span className="text-[11px] font-medium text-[#12372A]/60">
                Students
              </span>
            </div>
          </div>

          {/* CTA Button with Magnetic Shimmer Sweep */}
          <div className="relative z-10 mt-4">
            <button
              onClick={onBookDemo}
              className="faculty-btn group/btn relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#12372A] px-4 py-2.5 text-xs font-bold text-[#FAF5EC] shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#194737] hover:shadow-[0_10px_22px_-6px_rgba(18,55,42,0.38)] active:scale-[0.98]"
            >
              <span
                className="faculty-btn-shimmer pointer-events-none absolute inset-0"
                aria-hidden="true"
              />
              <span className="relative z-10">Book a Demo Class</span>
              <ArrowRight className="relative z-10 size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1" />
            </button>
          </div>
        </article>
      </div>
    </div>
  )
}

export function FacultyGrid({ faculty, onBookDemo }: FacultyGridProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      id="faculty"
      className="relative overflow-hidden border-t border-[#EBE3D5] bg-[#FAF5EC] py-20 sm:py-24 lg:py-28"
    >
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header with Smooth Entrance */}
        <div
          className={`mx-auto max-w-2xl text-center transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isVisible
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-5'
          }`}
        >
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-[#12372A]">
            OUR EXPERT FACULTY
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-[#12372A] leading-tight">
            Meet Our Qualified Educators
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#12372A]/75 leading-relaxed">
            Learn from experienced post-graduate faculty dedicated to conceptual clarity in Medical and Non-Medical streams.
          </p>
        </div>

        {/* Symmetrical Equal-Level 4-Column Faculty Grid */}
        <div className="faculty-grid mt-14 sm:mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
          {faculty.map((member, idx) => (
            <FacultyCard
              key={member.name}
              member={member}
              index={idx}
              isVisible={isVisible}
              onBookDemo={onBookDemo}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
