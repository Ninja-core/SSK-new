import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminRequest } from '@/lib/admin-auth'
import { deleteTestRecord } from '@/lib/courses-server'

export const dynamic = 'force-dynamic'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const { id } = await params
    await deleteTestRecord(id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[api/admin/tests/[id]] DELETE error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete test.' },
      { status: 400 }
    )
  }
}
