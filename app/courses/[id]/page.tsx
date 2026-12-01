import { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { getCourseById } from '@/lib/courses-server'
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-auth'
import { CourseDetailPageClient } from './CourseDetailPageClient'

export const dynamic = 'force-dynamic'

interface CoursePageProps {
  params: Promise<{ id: string }>
}

async function resolveCourse(id: string) {
  const cookieStore = await cookies()
  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  const isAdmin = Boolean(verifyAdminSessionToken(adminToken))

  return await getCourseById(id, {
    includeDrafts: isAdmin,
    includeContents: true,
  })
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { id } = await params
  const course = await resolveCourse(id).catch(() => null)
  if (!course) {
    return {
      title: 'Course Not Found | SSK Professional Coaching Classes',
    }
  }

  return {
    title: `${course.name} - Notes & Lectures | SSK Professional Coaching Classes`,
    description: course.description,
    icons: {
      icon: [
        { url: '/favicon.ico?v=2', sizes: 'any' },
        { url: '/favicon-32x32.png?v=2', type: 'image/png', sizes: '32x32' },
        { url: '/favicon-16x16.png?v=2', type: 'image/png', sizes: '16x16' },
        { url: '/favicon.png?v=2', type: 'image/png', sizes: '512x512' },
        { url: '/image14_raw.png?v=2', type: 'image/png' },
      ],
      shortcut: '/favicon.ico?v=2',
      apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
    },
  }
}

export default async function CourseDetailPage({ params }: CoursePageProps) {
  const { id } = await params
  const course = await resolveCourse(id)

  if (!course) {
    notFound()
  }

  return <CourseDetailPageClient course={course} />
}
