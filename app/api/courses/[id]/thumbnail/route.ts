import { NextRequest, NextResponse } from 'next/server'
import { getCourseById } from '@/lib/courses-server'
import { streamStorageFileResponse } from '@/lib/storage-stream'
import { verifyAdminRequest } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const adminAuth = await verifyAdminRequest(req)
    const course = await getCourseById(id, {
      includeDrafts: adminAuth.authorized,
      includeContents: false,
    })

    if (!course || !course.imageStoragePath) {
      return NextResponse.json({ error: 'Thumbnail not found.' }, { status: 404 })
    }

    return await streamStorageFileResponse({
      req,
      storagePath: course.imageStoragePath,
      mimeType: 'image/jpeg',
      fileName: `${course.id}-cover`,
      download: false,
      cacheControl: 'public, max-age=300',
    })
  } catch (error: any) {
    console.error('[api/courses/[id]/thumbnail] GET error:', error)
    return NextResponse.json({ error: 'Failed to load thumbnail.' }, { status: 500 })
  }
}
