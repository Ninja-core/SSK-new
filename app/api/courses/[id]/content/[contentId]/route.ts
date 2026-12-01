import { NextRequest, NextResponse } from 'next/server'
import { getCourseById, getCourseContentDoc } from '@/lib/courses-server'
import { streamStorageFileResponse } from '@/lib/storage-stream'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { verifyPurchaseToken } from '@/lib/payment-auth'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; contentId: string }> }
) {
  try {
    const { id, contentId } = await params
    const { searchParams } = new URL(req.url)
    const download = searchParams.get('download') === '1' || searchParams.get('download') === 'true'
    const token = searchParams.get('token') || ''

    const adminAuth = await verifyAdminRequest(req)
    const course = await getCourseById(id, {
      includeDrafts: adminAuth.authorized,
      includeContents: false,
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found or not published.' }, { status: 404 })
    }

    const item = await getCourseContentDoc(id, contentId)
    if (!item || (!item.published && !adminAuth.authorized)) {
      return NextResponse.json({ error: 'Course material not found or unpublished.' }, { status: 404 })
    }

    if (!adminAuth.authorized && !item.isFreePreview) {
      const tokenCheck = token
        ? verifyPurchaseToken(token, item.id).valid || verifyPurchaseToken(token, course.id).valid
        : false
      if (!tokenCheck) {
        return NextResponse.json(
          { error: 'This lesson is locked. Complete course payment to access.' },
          { status: 403 }
        )
      }
    }

    if (download && !item.allowDownload && !adminAuth.authorized) {
      return NextResponse.json(
        { error: 'Offline download is disabled for this material.' },
        { status: 403 }
      )
    }

    return await streamStorageFileResponse({
      req,
      storagePath: item.storagePath,
      mimeType: item.mimeType,
      fileName: item.originalFileName || item.fileName,
      download,
      cacheControl: item.isFreePreview ? 'public, max-age=300' : 'private, no-cache',
    })
  } catch (error: any) {
    console.error('[api/courses/[id]/content/[contentId]] GET error:', error)
    return NextResponse.json(
      { error: error?.message || 'Unable to stream course file.' },
      { status: 500 }
    )
  }
}
