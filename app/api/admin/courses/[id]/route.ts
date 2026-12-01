import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import {
  deleteCourse,
  getCourseById,
  updateCourse,
  uploadCourseThumbnail,
} from '@/lib/courses-server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    const course = await getCourseById(id, { includeDrafts: true, includeContents: true })
    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found.' }, { status: 404 })
    }

    return NextResponse.json({ success: true, course })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch course.' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    const contentType = req.headers.get('content-type') || ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const file = formData.get('thumbnail') as File | null
      if (!file) {
        return NextResponse.json({ success: false, error: 'No thumbnail image provided.' }, { status: 400 })
      }
      const course = await uploadCourseThumbnail(id, file)
      return NextResponse.json({ success: true, course })
    }

    const body = await req.json()
    const course = await updateCourse(id, body || {})
    return NextResponse.json({ success: true, course })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]] PATCH error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update course.' },
      { status: 400 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    await deleteCourse(id)
    return NextResponse.json({ success: true, message: 'Course and all associated files deleted.' })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]] DELETE error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete course.' },
      { status: 400 }
    )
  }
}
