import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getServerFirestore, FieldValue } from '@/lib/firebase-server'

export const ADMIN_SESSION_COOKIE = 'ssk_admin_session'
const SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const REMEMBER_ME_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

const SESSION_SECRET =
  process.env.ADMIN_AUTH_SECRET ||
  process.env.PAYMENT_AUTH_SECRET ||
  'ssk_coaching_admin_session_hmac_secret_2026_v1'

// In-memory brute-force login rate limiter (5 failed attempts -> 15 min cooldown)
const MAX_LOGIN_ATTEMPTS = 5
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000
const loginAttemptsMap = new Map<string, { count: number; firstAttemptAt: number; lockedUntil?: number }>()

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterMinutes?: number } {
  const now = Date.now()
  const entry = loginAttemptsMap.get(key)
  if (!entry) return { allowed: true }

  if (entry.lockedUntil && now < entry.lockedUntil) {
    return {
      allowed: false,
      retryAfterMinutes: Math.max(1, Math.ceil((entry.lockedUntil - now) / 60000)),
    }
  }

  if (now - entry.firstAttemptAt > LOCKOUT_WINDOW_MS) {
    loginAttemptsMap.delete(key)
    return { allowed: true }
  }

  return { allowed: true }
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now()
  const entry = loginAttemptsMap.get(key)
  if (!entry || now - entry.firstAttemptAt > LOCKOUT_WINDOW_MS) {
    loginAttemptsMap.set(key, { count: 1, firstAttemptAt: now })
    return
  }

  const nextCount = entry.count + 1
  loginAttemptsMap.set(key, {
    count: nextCount,
    firstAttemptAt: entry.firstAttemptAt,
    lockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : undefined,
  })
}

export function clearLoginAttempts(key: string): void {
  loginAttemptsMap.delete(key)
}

export interface AdminSessionPayload {
  id: string
  userId: string
  name: string
  role: 'Owner' | 'Admin'
  exp: number
}

export interface AdminProfileRecord {
  id: string
  userId: string
  name: string
  role: 'Owner' | 'Admin'
  avatar: string
  createdAt: string
  lastLogin: string | null
  isDefaultPassword: boolean
  disabled: boolean
}

interface AdminUserDoc extends AdminProfileRecord {
  passwordHash: string
}

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPasswordHash(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false
  const [salt, hashHex] = stored.split(':')
  if (!salt || !hashHex) return false
  try {
    const derived = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(hashHex, 'hex')
    if (derived.length !== expected.length) return false
    return crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export function signAdminSessionToken(payload: AdminSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${signature}`
}

export function verifyAdminSessionToken(token?: string | null): AdminSessionPayload | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null
  }

  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(signature, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export async function verifyAdminRequest(
  req: NextRequest
): Promise<{ authorized: boolean; session: AdminSessionPayload | null }> {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value
  const session = verifyAdminSessionToken(token)
  if (!session) {
    return { authorized: false, session: null }
  }
  return { authorized: true, session }
}

export function attachAdminSessionCookie(
  res: NextResponse,
  user: AdminProfileRecord,
  rememberMe = true
): NextResponse {
  const ttl = rememberMe ? REMEMBER_ME_TTL_MS : SESSION_TTL_MS
  const token = signAdminSessionToken({
    id: user.id,
    userId: user.userId,
    name: user.name,
    role: user.role,
    exp: Date.now() + ttl,
  })

  res.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(rememberMe ? { maxAge: Math.floor(ttl / 1000) } : {}),
  })

  return res
}

export function clearAdminSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return res
}

function serializeAdminProfile(docData: Partial<AdminUserDoc>, fallbackId: string): AdminProfileRecord {
  const createdAtRaw = docData.createdAt as any
  const lastLoginRaw = docData.lastLogin as any
  return {
    id: docData.id || fallbackId,
    userId: docData.userId || fallbackId,
    name: docData.name || 'Owner',
    role: docData.role === 'Admin' ? 'Admin' : 'Owner',
    avatar: docData.avatar || '/image10-collar.png',
    createdAt: createdAtRaw?.toDate ? createdAtRaw.toDate().toISOString() : createdAtRaw || new Date().toISOString(),
    lastLogin: lastLoginRaw?.toDate ? lastLoginRaw.toDate().toISOString() : lastLoginRaw || null,
    isDefaultPassword: Boolean(docData.isDefaultPassword),
    disabled: Boolean(docData.disabled),
  }
}

async function ensureDefaultAdminSeeded(): Promise<void> {
  const db = await getServerFirestore()
  const ownerRef = db.collection('adminUsers').doc('sskadmin')
  const ownerSnap = await ownerRef.get()
  if (!ownerSnap.exists) {
    await ownerRef.set({
      id: 'admin_owner_01',
      userId: 'sskadmin',
      name: 'Owner',
      role: 'Owner',
      avatar: '/image10-collar.png',
      passwordHash: hashPassword('SSK@12345'),
      isDefaultPassword: true,
      disabled: false,
      createdAt: FieldValue.serverTimestamp(),
      lastLogin: null,
    })
  }
}

export async function authenticateAdminLogin(params: {
  userId: string
  password: string
}): Promise<{ success: boolean; user?: AdminProfileRecord; error?: string }> {
  const cleanId = params.userId.trim().toLowerCase()
  const password = params.password

  if (!cleanId || !password) {
    return { success: false, error: 'Please enter both User ID and Password.' }
  }

  await ensureDefaultAdminSeeded()
  const db = await getServerFirestore()
  const userRef = db.collection('adminUsers').doc(cleanId)
  const snap = await userRef.get()

  if (!snap.exists) {
    return { success: false, error: 'Incorrect ID or password.' }
  }

  const data = snap.data() as AdminUserDoc
  if (data.disabled) {
    return { success: false, error: 'This admin account has been deactivated.' }
  }

  if (!verifyPasswordHash(password, data.passwordHash)) {
    return { success: false, error: 'Incorrect ID or password.' }
  }

  const nowIso = new Date().toISOString()
  await userRef.update({ lastLogin: nowIso })

  const profile = serializeAdminProfile({ ...data, lastLogin: nowIso }, cleanId)
  return { success: true, user: profile }
}

export async function getAdminProfileByUserId(userId: string): Promise<AdminProfileRecord | null> {
  const cleanId = userId.trim().toLowerCase()
  if (!cleanId) return null

  await ensureDefaultAdminSeeded()
  const db = await getServerFirestore()
  const snap = await db.collection('adminUsers').doc(cleanId).get()
  if (!snap.exists) return null

  const data = snap.data() as AdminUserDoc
  if (data.disabled) return null
  return serializeAdminProfile(data, cleanId)
}

export async function updateAdminProfile(params: {
  userId: string
  name?: string
  avatar?: string
}): Promise<{ success: boolean; user?: AdminProfileRecord; error?: string }> {
  const cleanId = params.userId.trim().toLowerCase()
  const db = await getServerFirestore()
  const ref = db.collection('adminUsers').doc(cleanId)
  const snap = await ref.get()

  if (!snap.exists) {
    return { success: false, error: 'Admin account not found.' }
  }

  const updates: Record<string, unknown> = {}
  if (params.name && params.name.trim()) {
    updates.name = params.name.trim().slice(0, 80)
  }
  if (params.avatar && params.avatar.trim()) {
    updates.avatar = params.avatar.trim().slice(0, 500)
  }

  if (Object.keys(updates).length > 0) {
    await ref.update(updates)
  }

  const updatedSnap = await ref.get()
  return {
    success: true,
    user: serializeAdminProfile(updatedSnap.data() as AdminUserDoc, cleanId),
  }
}

export async function changeAdminPassword(params: {
  userId: string
  currentPassword: string
  newPassword: string
}): Promise<{ success: boolean; user?: AdminProfileRecord; error?: string }> {
  const cleanId = params.userId.trim().toLowerCase()
  if (!params.currentPassword || !params.newPassword) {
    return { success: false, error: 'Current and new password are required.' }
  }
  if (params.newPassword.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters long.' }
  }
  if (params.currentPassword === params.newPassword) {
    return { success: false, error: 'New password must be different from your current password.' }
  }

  const db = await getServerFirestore()
  const ref = db.collection('adminUsers').doc(cleanId)
  const snap = await ref.get()

  if (!snap.exists) {
    return { success: false, error: 'Admin account not found.' }
  }

  const data = snap.data() as AdminUserDoc
  if (!verifyPasswordHash(params.currentPassword, data.passwordHash)) {
    return { success: false, error: 'Current password does not match.' }
  }

  const newHash = hashPassword(params.newPassword)
  await ref.update({
    passwordHash: newHash,
    isDefaultPassword: false,
  })

  const updatedSnap = await ref.get()
  return {
    success: true,
    user: serializeAdminProfile(updatedSnap.data() as AdminUserDoc, cleanId),
  }
}
