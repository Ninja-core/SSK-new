import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { listTests, saveTestRecord } from '@/lib/courses-server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const tests = await listTests()
    return NextResponse.json({ success: true, tests })
  } catch (error: any) {
    console.error('[api/admin/tests] GET error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load tests.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const body = await req.json()
    if (!body?.title || !String(body.title).trim()) {
      return NextResponse.json({ success: false, error: 'Test title is required.' }, { status: 400 })
    }

    const test = await saveTestRecord(body)
    return NextResponse.json({ success: true, test })
  } catch (error: any) {
    console.error('[api/admin/tests] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save test.' },
      { status: 400 }
    )
  }
}
