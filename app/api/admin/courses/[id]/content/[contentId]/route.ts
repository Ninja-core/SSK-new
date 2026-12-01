import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import {
  deleteCourseContent,
  getCourseContentDoc,
  replaceCourseContentFile,
  updateCourseContentMeta,
} from '@/lib/courses-server'
import { streamStorageFileResponse } from '@/lib/storage-stream'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; contentId: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ error: 'Unauthorized: Admin authentication required.' }, { status: 401 })
    }

    const { id, contentId } = await params
    const item = await getCourseContentDoc(id, contentId)
    if (!item) {
      return NextResponse.json({ error: 'Content item not found.' }, { status: 404 })
    }

    const { searchParams } = new URL(req.url)
    const download = searchParams.get('download') === '1' || searchParams.get('download') === 'true'

    return await streamStorageFileResponse({
      req,
      storagePath: item.storagePath,
      mimeType: item.mimeType,
      fileName: item.originalFileName || item.fileName,
      download,
      cacheControl: 'private, no-cache',
    })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content/[contentId]] GET error:', error)
    return NextResponse.json(
      { error: error?.message || 'Unable to preview content file.' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; contentId: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized || !auth.session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id, contentId } = await params
    const contentType = req.headers.get('content-type') || ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const file = formData.get('file') as File | null
      if (!file) {
        return NextResponse.json({ success: false, error: 'Replacement file is required.' }, { status: 400 })
      }
      const item = await replaceCourseContentFile({
        courseId: id,
        contentId,
        file,
        uploadedBy: auth.session.userId,
      })
      return NextResponse.json({ success: true, item })
    }

    const body = await req.json()
    const item = await updateCourseContentMeta(id, contentId, body || {})
    return NextResponse.json({ success: true, item })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content/[contentId]] PATCH error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update course content.' },
      { status: 400 }
    )
  }
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string; contentId: string }> }
) {
  return PATCH(req, ctx)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; contentId: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id, contentId } = await params
    await deleteCourseContent(id, contentId)
    return NextResponse.json({ success: true, message: 'Material deleted from Firebase Storage and Firestore.' })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content/[contentId]] DELETE error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete content item.' },
      { status: 400 }
    )
  }
}
