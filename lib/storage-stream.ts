import { NextRequest, NextResponse } from 'next/server'
import { Readable } from 'stream'
import { getServerStorage } from '@/lib/firebase-server'

function nodeStreamToWebStream(nodeStream: Readable): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on('data', (chunk: Buffer | string) => {
        const bytes = typeof chunk === 'string' ? Buffer.from(chunk) : new Uint8Array(chunk)
        controller.enqueue(bytes)
      })
      nodeStream.on('end', () => {
        controller.close()
      })
      nodeStream.on('error', (err) => {
        controller.error(err)
      })
    },
    cancel() {
      nodeStream.destroy()
    },
  })
}

export async function streamStorageFileResponse(params: {
  req: NextRequest
  storagePath: string
  mimeType: string
  fileName: string
  download?: boolean
  cacheControl?: string
}): Promise<NextResponse> {
  const { req, storagePath, mimeType, fileName, download = false, cacheControl = 'private, no-cache' } = params

  if (!storagePath) {
    return NextResponse.json({ error: 'Storage path is missing for this item.' }, { status: 404 })
  }

  const { bucket } = await getServerStorage()
  const file = bucket.file(storagePath)
  const [exists] = await file.exists()
  if (!exists) {
    return NextResponse.json({ error: 'File was not found in Firebase Storage.' }, { status: 404 })
  }

  const [metadata] = await file.getMetadata()
  const totalSize = Number(metadata.size || 0)
  const safeFileName = (fileName || storagePath.split('/').pop() || 'file').replace(/["\r\n]/g, '')
  const disposition = download
    ? `attachment; filename="${safeFileName}"`
    : `inline; filename="${safeFileName}"`

  const rangeHeader = req.headers.get('range')
  if (rangeHeader && totalSize > 0 && !download) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/)
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0
      const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${totalSize}`,
          },
        })
      }

      const chunkSize = end - start + 1
      const readStream = file.createReadStream({ start, end })
      const webStream = nodeStreamToWebStream(readStream)

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          'Content-Type': mimeType || 'application/octet-stream',
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkSize),
          'Content-Disposition': disposition,
          'Cache-Control': cacheControl,
        },
      })
    }
  }

  const readStream = file.createReadStream()
  const webStream = nodeStreamToWebStream(readStream)

  const headers: Record<string, string> = {
    'Content-Type': mimeType || 'application/octet-stream',
    'Content-Disposition': disposition,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl,
  }
  if (totalSize > 0) {
    headers['Content-Length'] = String(totalSize)
  }

  return new NextResponse(webStream, {
    status: 200,
    headers,
  })
}
