import { NextRequest, NextResponse } from 'next/server'
import {
  attachAdminSessionCookie,
  authenticateAdminLogin,
  changeAdminPassword,
  clearAdminSessionCookie,
  clearLoginAttempts,
  checkLoginRateLimit,
  getAdminProfileByUserId,
  recordFailedLoginAttempt,
  updateAdminProfile,
  verifyAdminRequest,
} from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized || !auth.session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 })
    }

    const user = await getAdminProfileByUserId(auth.session.userId)
    if (!user) {
      const res = NextResponse.json({ authenticated: false, user: null }, { status: 401 })
      return clearAdminSessionCookie(res)
    }

    return NextResponse.json({ authenticated: true, user })
  } catch (error: any) {
    console.error('[admin/auth] GET error:', error)
    return NextResponse.json(
      { authenticated: false, error: error?.message || 'Unable to verify admin session.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const action = body?.action || 'login'

    if (action === 'logout') {
      const res = NextResponse.json({ success: true })
      return clearAdminSessionCookie(res)
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local'
    const cleanUserId = String(body?.userId || '').trim().toLowerCase()
    const rateKey = `${clientIp}:${cleanUserId}`

    const rateCheck = checkLoginRateLimit(rateKey)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed sign-in attempts. Try again in ${rateCheck.retryAfterMinutes} minute(s).`,
        },
        { status: 429 }
      )
    }

    const result = await authenticateAdminLogin({
      userId: String(body?.userId || ''),
      password: String(body?.password || ''),
    })

    if (!result.success || !result.user) {
      recordFailedLoginAttempt(rateKey)
      return NextResponse.json(
        { success: false, error: result.error || 'Authentication failed.' },
        { status: 401 }
      )
    }

    clearLoginAttempts(rateKey)
    const res = NextResponse.json({ success: true, user: result.user })
    return attachAdminSessionCookie(res, result.user, body?.rememberMe !== false)
  } catch (error: any) {
    console.error('[admin/auth] POST error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Authentication service failed.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req)
    if (!auth.authorized || !auth.session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin session required.' }, { status: 401 })
    }

    const body = await req.json()
    const action = body?.action

    if (action === 'changePassword') {
      const res = await changeAdminPassword({
        userId: auth.session.userId,
        currentPassword: String(body?.currentPassword || ''),
        newPassword: String(body?.newPassword || ''),
      })

      if (!res.success || !res.user) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 })
      }

      const response = NextResponse.json({ success: true, user: res.user })
      return attachAdminSessionCookie(response, res.user, true)
    }

    if (action === 'updateProfile') {
      const res = await updateAdminProfile({
        userId: auth.session.userId,
        name: body?.name,
        avatar: body?.avatar,
      })

      if (!res.success || !res.user) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 })
      }

      const response = NextResponse.json({ success: true, user: res.user })
      return attachAdminSessionCookie(response, res.user, true)
    }

    return NextResponse.json({ success: false, error: 'Invalid profile action.' }, { status: 400 })
  } catch (error: any) {
    console.error('[admin/auth] PATCH error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update administrator account.' },
      { status: 500 }
    )
  }
}
