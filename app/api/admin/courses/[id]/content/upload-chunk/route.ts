import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { STORAGE_BUCKET } from '@/lib/firebase-server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function PUT(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const sessionUri = req.headers.get('x-upload-session-uri') || ''
    const contentRange = req.headers.get('x-content-range') || ''
    const expectedPrefix = `https://storage.googleapis.com/upload/storage/v1/b/${STORAGE_BUCKET}/o`

    if (!sessionUri.startsWith(expectedPrefix)) {
      return NextResponse.json({ success: false, error: 'Invalid upload session URI.' }, { status: 400 })
    }

    if (!contentRange) {
      return NextResponse.json({ success: false, error: 'Missing Content-Range header.' }, { status: 400 })
    }

    const chunkBuffer = Buffer.from(await req.arrayBuffer())
    const putRes = await fetch(sessionUri, {
      method: 'PUT',
      headers: {
        'Content-Length': String(chunkBuffer.length),
        'Content-Range': contentRange,
      },
      body: chunkBuffer,
    })

    if (putRes.status === 308) {
      return NextResponse.json({ success: true, completed: false, status: 308 })
    }

    if (putRes.ok) {
      return NextResponse.json({ success: true, completed: true, status: putRes.status })
    }

    const errText = await putRes.text().catch(() => '')
    console.error('[upload-chunk] GCS PUT failed:', putRes.status, errText)
    return NextResponse.json(
      {
        success: false,
        error: `Firebase Storage chunk upload failed (HTTP ${putRes.status}). ${errText.slice(0, 140)}`,
      },
      { status: 502 }
    )
  } catch (error: any) {
    console.error('[upload-chunk] PUT error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Chunk upload failed.' },
      { status: 500 }
    )
  }
}
