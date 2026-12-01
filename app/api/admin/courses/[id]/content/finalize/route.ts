import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { registerUploadedCourseContent } from '@/lib/courses-server'
import type { CourseContentCategory, CourseContentType } from '@/lib/course-types'

export const dynamic = 'force-dynamic'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized || !auth.session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    const body = await req.json()

    const rawType = String(body?.type || 'pdf').toLowerCase()
    const type: CourseContentType = rawType === 'video' ? 'video' : 'pdf'
    const catRaw = String(body?.contentCategory || (type === 'video' ? 'Video' : 'PDF'))
    const contentCategory: CourseContentCategory = (
      ['Video', 'PDF', 'Notes', 'DPP', 'PYQ'].includes(catRaw)
        ? catRaw
        : type === 'video'
          ? 'Video'
          : 'PDF'
    ) as CourseContentCategory

    const item = await registerUploadedCourseContent({
      courseId: id,
      chapterId: String(body?.chapterId || 'chap_1'),
      chapterTitle: body?.chapterTitle ? String(body.chapterTitle) : undefined,
      type,
      contentCategory,
      title: String(body?.title || 'Untitled Material'),
      description: String(body?.description || ''),
      duration: body?.duration ? String(body.duration) : '',
      isFreePreview: Boolean(body?.isFreePreview),
      price: body?.price !== undefined ? Number(body.price) : 0,
      originalPrice: body?.originalPrice !== undefined ? Number(body.originalPrice) : 0,
      paymentUrl: String(body?.paymentUrl || ''),
      allowDownload: body?.allowDownload !== false,
      published: body?.published !== false,
      uploadedBy: auth.session.userId,
      storagePath: String(body?.storagePath || ''),
      fileName: String(body?.fileName || ''),
      mimeType: String(body?.mimeType || ''),
      fileSize: Number(body?.fileSize || 0),
      replaceContentId: body?.replaceContentId ? String(body.replaceContentId) : undefined,
    })

    return NextResponse.json({ success: true, item }, { status: 201 })
  } catch (error: any) {
    console.error('[finalize] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save material metadata.' },
      { status: 400 }
    )
  }
}
