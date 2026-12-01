import { NextRequest, NextResponse } from 'next/server'
import { getCourseById } from '@/lib/courses-server'
import { verifyAdminRequest } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(req.url)
    const wantsPreview = searchParams.get('preview') === '1'
    const adminAuth = wantsPreview ? await verifyAdminRequest(req) : { authorized: false }

    const course = await getCourseById(id, {
      includeDrafts: adminAuth.authorized,
      includeContents: true,
    })

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found.' }, { status: 404 })
    }

    return NextResponse.json({ success: true, course })
  } catch (error: any) {
    console.error('[api/courses/[id]] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load course.' },
      { status: 500 }
    )
  }
}
