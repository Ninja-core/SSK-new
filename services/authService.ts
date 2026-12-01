// =======================================================================
// SSK PROFESSIONAL COACHING CLASSES - AUTH SERVICE
// =======================================================================
// Encapsulates administrative authentication via server-side HttpOnly
// HMAC-signed session cookies backed by Cloud Firestore (`adminUsers`).
// =======================================================================

export interface AdminUser {
  id: string
  userId: string
  name: string
  role: 'Owner' | 'Admin'
  avatar: string
  createdAt: string
  lastLogin: string | null
  isDefaultPassword: boolean
  disabled: boolean
  createdBy?: string
}

export interface LoginCredentials {
  userId: string
  password: string
  rememberMe?: boolean
}

class AuthService {
  private currentSessionUser: AdminUser | null = null
  private initialized = false
  private initPromise: Promise<void> | null = null
  private listeners: Array<(user: AdminUser | null) => void> = []

  private isClient(): boolean {
    return typeof window !== 'undefined'
  }

  public async ensureSessionChecked(): Promise<AdminUser | null> {
    if (!this.isClient()) return null
    if (this.initialized) return this.currentSessionUser

    if (!this.initPromise) {
      this.initPromise = (async () => {
        try {
          const res = await fetch('/api/admin/auth', {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
          })
          if (res.ok) {
            const data = await res.json()
            this.currentSessionUser = data?.authenticated ? data.user : null
          } else {
            this.currentSessionUser = null
          }
        } catch {
          this.currentSessionUser = null
        } finally {
          this.initialized = true
          this.notifyListeners()
        }
      })()
    }

    await this.initPromise
    return this.currentSessionUser
  }

  public async login(
    credentials: LoginCredentials
  ): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
    const cleanId = credentials.userId.trim()
    const password = credentials.password

    if (!cleanId || !password) {
      return { success: false, error: 'Please enter both User ID and Password.' }
    }

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'login',
          userId: cleanId,
          password,
          rememberMe: credentials.rememberMe !== false,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success || !data.user) {
        return { success: false, error: data.error || 'Incorrect ID or password.' }
      }

      this.currentSessionUser = data.user
      this.initialized = true
      this.notifyListeners()
      return { success: true, user: data.user }
    } catch {
      return { success: false, error: 'Unable to reach authentication server. Please try again.' }
    }
  }

  public async logout(): Promise<void> {
    try {
      await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'logout' }),
      })
    } catch {
      // ignore network error on logout
    }
    this.currentSessionUser = null
    this.initialized = true
    this.notifyListeners()
  }

  public getCurrentUser(): AdminUser | null {
    return this.currentSessionUser
  }

  public onAuthStateChanged(callback: (user: AdminUser | null) => void): () => void {
    this.listeners.push(callback)
    if (this.initialized) {
      callback(this.currentSessionUser)
    } else {
      this.ensureSessionChecked()
    }
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback)
    }
  }

  private notifyListeners() {
    this.listeners.forEach((cb) => {
      try {
        cb(this.currentSessionUser)
      } catch (e) {
        console.error('[authService] listener error:', e)
      }
    })
  }

  public async updateProfile(
    userId: string,
    data: { name?: string; avatar?: string }
  ): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
    const currentUser = this.getCurrentUser()
    if (!currentUser || currentUser.userId.toLowerCase() !== userId.toLowerCase()) {
      return { success: false, error: 'You can only edit your own profile.' }
    }

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'updateProfile',
          name: data.name,
          avatar: data.avatar,
        }),
      })

      const payload = await res.json()
      if (!res.ok || !payload.success || !payload.user) {
        return { success: false, error: payload.error || 'Failed to update profile.' }
      }

      this.currentSessionUser = payload.user
      this.notifyListeners()
      return { success: true, user: payload.user }
    } catch {
      return { success: false, error: 'Network error while updating profile.' }
    }
  }

  public async changePassword(
    userId: string,
    currentPass: string,
    newPass: string
  ): Promise<{ success: boolean; error?: string }> {
    const currentUser = this.getCurrentUser()
    if (!currentUser || currentUser.userId.toLowerCase() !== userId.toLowerCase()) {
      return { success: false, error: 'Unauthorized. You can only change your own password.' }
    }

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'changePassword',
          currentPassword: currentPass,
          newPassword: newPass,
        }),
      })

      const payload = await res.json()
      if (!res.ok || !payload.success || !payload.user) {
        return { success: false, error: payload.error || 'Failed to change password.' }
      }

      this.currentSessionUser = payload.user
      this.notifyListeners()
      return { success: true }
    } catch {
      return { success: false, error: 'Network error while updating password.' }
    }
  }
}

export const authService = new AuthService()
