import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import {
  listCourseContents,
  reorderCourseContents,
  uploadCourseContent,
} from '@/lib/courses-server'
import type { CourseContentCategory, CourseContentType } from '@/lib/course-types'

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
    const contents = await listCourseContents(id, { includeDrafts: true })
    return NextResponse.json({ success: true, contents })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch course contents.' },
      { status: 500 }
    )
  }
}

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
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ success: false, error: 'Please select a file to upload.' }, { status: 400 })
    }

    const rawType = String(formData.get('type') || 'pdf').toLowerCase()
    const type: CourseContentType = rawType === 'video' ? 'video' : 'pdf'
    const categoryRaw = String(formData.get('contentCategory') || (type === 'video' ? 'Video' : 'PDF'))
    const contentCategory: CourseContentCategory = (
      ['Video', 'PDF', 'Notes', 'DPP', 'PYQ'].includes(categoryRaw)
        ? categoryRaw
        : type === 'video'
          ? 'Video'
          : 'PDF'
    ) as CourseContentCategory

    const title = String(formData.get('title') || file.name.replace(/\.[^/.]+$/, '')).trim()
    const chapterId = String(formData.get('chapterId') || 'chap_1')
    const chapterTitle = String(formData.get('chapterTitle') || 'Module 1')
    const description = String(formData.get('description') || '')
    const duration = String(formData.get('duration') || '')
    const pagesRaw = formData.get('pages')
    const pages = pagesRaw ? Number(pagesRaw) : undefined
    const isFreePreview = formData.get('isFreePreview') === 'true'
    const priceRaw = formData.get('price')
    const originalPriceRaw = formData.get('originalPrice')
    const price = priceRaw ? Number(priceRaw) : 0
    const originalPrice = originalPriceRaw ? Number(originalPriceRaw) : price
    const paymentUrl = String(formData.get('paymentUrl') || '')
    const allowDownload = formData.get('allowDownload') !== 'false'
    const published = formData.get('published') !== 'false'

    const item = await uploadCourseContent({
      courseId: id,
      chapterId,
      chapterTitle,
      type,
      contentCategory,
      title,
      description,
      duration,
      pages: Number.isFinite(pages) ? pages : undefined,
      isFreePreview,
      price: Number.isFinite(price) ? price : 0,
      originalPrice: Number.isFinite(originalPrice) ? originalPrice : 0,
      paymentUrl,
      allowDownload,
      published,
      uploadedBy: auth.session.userId,
      file,
    })

    return NextResponse.json({ success: true, item }, { status: 201 })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'File upload failed.' },
      { status: 400 }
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
    const body = await req.json()
    const orderedItems = Array.isArray(body?.items) ? body.items : []

    if (orderedItems.length === 0) {
      return NextResponse.json({ success: false, error: 'No items provided to reorder.' }, { status: 400 })
    }

    await reorderCourseContents(id, orderedItems)
    const contents = await listCourseContents(id, { includeDrafts: true })
    return NextResponse.json({ success: true, contents })
  } catch (error: any) {
    console.error('[api/admin/courses/[id]/content] PATCH error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to reorder course contents.' },
      { status: 400 }
    )
  }
}
