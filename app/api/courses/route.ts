import { NextResponse } from 'next/server'
import { listCourses } from '@/lib/courses-server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const courses = await listCourses({ includeDrafts: false, includeContents: true })
    const sanitized = courses.map((course) => ({
      ...course,
      totalVideos: (course.contents || []).filter((c) => c.type === 'video' && c.published).length,
      totalPdfs: (course.contents || []).filter((c) => c.type === 'pdf' && c.published).length,
    }))

    return NextResponse.json({
      success: true,
      courses: sanitized,
    })
  } catch (error: any) {
    console.error('[api/courses] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load published courses.' },
      { status: 500 }
    )
  }
}
