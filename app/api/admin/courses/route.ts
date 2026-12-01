import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { createCourse, getStorageUsageSummary, listCourses } from '@/lib/courses-server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const [courses, storage] = await Promise.all([
      listCourses({ includeDrafts: true, includeContents: true }),
      getStorageUsageSummary(),
    ])

    return NextResponse.json({
      success: true,
      courses,
      storage,
    })
  } catch (error: any) {
    console.error('[api/admin/courses] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load courses from Firestore.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const body = await req.json()
    const course = await createCourse(body || {})
    return NextResponse.json({ success: true, course }, { status: 201 })
  } catch (error: any) {
    console.error('[api/admin/courses] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create course.' },
      { status: 400 }
    )
  }
}
