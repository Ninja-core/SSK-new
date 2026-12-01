import { NextRequest, NextResponse } from 'next/server'
import { createPaymentRequest } from '@/lib/payment-store'
import { getCourseById } from '@/lib/courses-server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { materialId, courseId } = body

    if (!materialId) {
      return NextResponse.json({ success: false, error: 'Study material is required' }, { status: 400 })
    }

    const targetCourseId = courseId || 'physical'
    const course = await getCourseById(targetCourseId, { includeDrafts: false, includeContents: false })
    const configuredPaymentUrl = course?.paymentUrl?.trim() || ''

    if (!configuredPaymentUrl) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment link has not been configured for this course yet. Please enquire with the institute.',
        },
        { status: 400 }
      )
    }

    const record = await createPaymentRequest({
      materialId,
      courseId: targetCourseId,
    })

    return NextResponse.json({
      success: true,
      requestId: record.requestId,
      materialId: record.materialId,
      amount: record.amount,
      currency: record.currency,
      paymentUrl: configuredPaymentUrl,
    })
  } catch (err: any) {
    console.error('Error initiating payment request:', err)
    return NextResponse.json({ success: false, error: 'Could not create payment request' }, { status: 500 })
  }
}
