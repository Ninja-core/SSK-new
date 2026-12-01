import type { CourseContentCategory, CourseContentItem, CourseContentType } from '@/lib/course-types'

// GCS resumable upload requires non-final chunks to be a multiple of 256 KB (262,144 bytes).
// 3 MB (12 * 256 KB) stays safely below any proxy/serverless request body limit while remaining fast.
const CHUNK_SIZE_BYTES = 3 * 1024 * 1024

export interface ChunkedUploadParams {
  courseId: string
  file: File
  type: CourseContentType
  contentCategory: CourseContentCategory
  chapterId: string
  chapterTitle: string
  title: string
  description?: string
  duration?: string
  isFreePreview: boolean
  price: number
  originalPrice: number
  paymentUrl: string
  allowDownload: boolean
  published: boolean
  replaceContentId?: string
  onProgress?: (percent: number) => void
}

export async function uploadCourseFileChunked(params: ChunkedUploadParams): Promise<CourseContentItem> {
  const { courseId, file, type, onProgress } = params

  // 1. Initialize Google Cloud Storage Resumable Upload Session on server
  const sessionRes = await fetch(
    `/api/admin/courses/${encodeURIComponent(courseId)}/content/upload-session`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        chapterId: params.chapterId,
        type,
        fileName: file.name,
        mimeType: file.type || (type === 'video' ? 'video/mp4' : 'application/pdf'),
        fileSize: file.size,
      }),
    }
  )

  const sessionData = await sessionRes.json()
  if (!sessionRes.ok || !sessionData.success || !sessionData.sessionUri) {
    throw new Error(sessionData.error || `Failed to initialize upload (HTTP ${sessionRes.status}).`)
  }

  const { sessionUri, storagePath } = sessionData as { sessionUri: string; storagePath: string }

  // 2. Stream file in 3 MB chunks through authenticated server proxy
  const totalSize = file.size
  let offset = 0

  while (offset < totalSize) {
    const end = Math.min(offset + CHUNK_SIZE_BYTES, totalSize)
    const blob = file.slice(offset, end)
    const contentRange = `bytes ${offset}-${end - 1}/${totalSize}`

    const chunkRes = await fetch(
      `/api/admin/courses/${encodeURIComponent(courseId)}/content/upload-chunk`,
      {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-upload-session-uri': sessionUri,
          'x-content-range': contentRange,
        },
        body: blob,
      }
    )

    const chunkData = await chunkRes.json().catch(() => ({}))
    if (!chunkRes.ok || !chunkData.success) {
      throw new Error(chunkData.error || `Upload failed at ${Math.round((offset / totalSize) * 100)}% (HTTP ${chunkRes.status}).`)
    }

    offset = end
    onProgress?.(Math.min(95, Math.round((offset / totalSize) * 95)))
  }

  // 3. Register metadata in Cloud Firestore
  const finalizeRes = await fetch(
    `/api/admin/courses/${encodeURIComponent(courseId)}/content/finalize`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        chapterId: params.chapterId,
        chapterTitle: params.chapterTitle,
        type,
        contentCategory: params.contentCategory,
        title: params.title,
        description: params.description || '',
        duration: params.duration || '',
        isFreePreview: params.isFreePreview,
        price: params.price,
        originalPrice: params.originalPrice,
        paymentUrl: params.paymentUrl,
        allowDownload: params.allowDownload,
        published: params.published,
        storagePath,
        fileName: file.name,
        mimeType: file.type || (type === 'video' ? 'video/mp4' : 'application/pdf'),
        fileSize: file.size,
        replaceContentId: params.replaceContentId,
      }),
    }
  )

  const finalizeData = await finalizeRes.json()
  if (!finalizeRes.ok || !finalizeData.success || !finalizeData.item) {
    throw new Error(finalizeData.error || `Failed to save metadata (HTTP ${finalizeRes.status}).`)
  }

  onProgress?.(100)
  return finalizeData.item
}
