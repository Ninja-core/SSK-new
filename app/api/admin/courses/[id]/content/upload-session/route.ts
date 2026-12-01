import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { createContentUploadSession } from '@/lib/courses-server'
import type { CourseContentType } from '@/lib/course-types'

export const dynamic = 'force-dynamic'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    const body = await req.json()
    const rawType = String(body?.type || 'pdf').toLowerCase()
    const type: CourseContentType = rawType === 'video' ? 'video' : 'pdf'

    const origin = req.headers.get('origin') || undefined
    const session = await createContentUploadSession({
      courseId: id,
      chapterId: String(body?.chapterId || 'chap_1'),
      type,
      fileName: String(body?.fileName || ''),
      mimeType: String(body?.mimeType || ''),
      fileSize: Number(body?.fileSize || 0),
      origin,
    })

    return NextResponse.json({
      success: true,
      sessionUri: session.sessionUri,
      storagePath: session.storagePath,
    })
  } catch (error: any) {
    console.error('[upload-session] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Unable to start upload session.' },
      { status: 400 }
    )
  }
}
