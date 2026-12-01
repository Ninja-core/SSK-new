import type { CourseContentCategory, CourseContentItem, CourseContentType } from '@/lib/course-types'

// Direct browser-to-GCS upload uses 32 MB chunks for smooth real-time progress and fault tolerance.
// Proxy fallback uses 16 MB chunks (safely below Cloud Run's 32 MB request body limit).
// Both are exact multiples of 256 KB (262,144 bytes) required by GCS resumable uploads.
const DIRECT_CHUNK_SIZE_BYTES = 32 * 1024 * 1024
const PROXY_CHUNK_SIZE_BYTES = 16 * 1024 * 1024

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

function uploadDirectChunkXhr(
  sessionUri: string,
  blob: Blob,
  contentRange: string,
  onChunkBytes: (loaded: number) => void
): Promise<{ status: number }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', sessionUri, true)
    xhr.setRequestHeader('Content-Range', contentRange)

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onChunkBytes(e.loaded)
      }
    }

    xhr.onload = () => {
      // GCS returns 308 Resume Incomplete for non-final chunks, or 200/201 on completion
      if (xhr.status === 308 || (xhr.status >= 200 && xhr.status < 300)) {
        resolve({ status: xhr.status })
      } else {
        reject(new Error(`Direct Storage upload failed (HTTP ${xhr.status}).`))
      }
    }

    xhr.onerror = () => {
      reject(new Error('DIRECT_CORS_OR_NETWORK_ERROR'))
    }

    xhr.ontimeout = () => {
      reject(new Error('Upload timed out while sending chunk to Firebase Storage.'))
    }

    xhr.send(blob)
  })
}

async function uploadViaDirectGcs(
  file: File,
  sessionUri: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  const totalSize = file.size
  let offset = 0

  while (offset < totalSize) {
    const end = Math.min(offset + DIRECT_CHUNK_SIZE_BYTES, totalSize)
    const blob = file.slice(offset, end)
    const contentRange = `bytes ${offset}-${end - 1}/${totalSize}`

    try {
      await uploadDirectChunkXhr(sessionUri, blob, contentRange, (loadedBytes) => {
        const uploaded = Math.min(totalSize, offset + loadedBytes)
        onProgress?.(Math.min(95, Math.max(1, Math.round((uploaded / totalSize) * 95))))
      })
    } catch (err: any) {
      // If chunk 0 failed with network/CORS, bubble up so caller falls back to server proxy.
      if (offset === 0) {
        throw err
      }
      // For subsequent chunks, retry once on transient network blip before failing.
      try {
        await uploadDirectChunkXhr(sessionUri, blob, contentRange, (loadedBytes) => {
          const uploaded = Math.min(totalSize, offset + loadedBytes)
          onProgress?.(Math.min(95, Math.max(1, Math.round((uploaded / totalSize) * 95))))
        })
      } catch (retryErr: any) {
        if (retryErr?.message === 'DIRECT_CORS_OR_NETWORK_ERROR') {
          throw new Error('Network connection was interrupted during upload. Please retry.')
        }
        throw retryErr
      }
    }

    offset = end
    onProgress?.(Math.min(95, Math.max(1, Math.round((offset / totalSize) * 95))))
  }
}

async function uploadViaServerProxy(
  courseId: string,
  file: File,
  sessionUri: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  const totalSize = file.size
  let offset = 0

  while (offset < totalSize) {
    const end = Math.min(offset + PROXY_CHUNK_SIZE_BYTES, totalSize)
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
      throw new Error(
        chunkData.error || `Upload failed at ${Math.round((offset / totalSize) * 100)}% (HTTP ${chunkRes.status}).`
      )
    }

    offset = end
    onProgress?.(Math.min(95, Math.max(1, Math.round((offset / totalSize) * 95))))
  }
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

  // 2. Upload directly to Firebase Storage at full speed; fall back to server proxy only if blocked on byte 0
  try {
    await uploadViaDirectGcs(file, sessionUri, onProgress)
  } catch (err: any) {
    if (err?.message === 'DIRECT_CORS_OR_NETWORK_ERROR') {
      await uploadViaServerProxy(courseId, file, sessionUri, onProgress)
    } else {
      throw err
    }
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
