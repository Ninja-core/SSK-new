'use client'

import React, { useEffect, useState } from 'react'
import { authService, AdminUser } from '@/services/authService'
import { useToast } from '../ToastContext'
import {
  UserCheck,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  Database,
  Server,
} from 'lucide-react'

interface MyProfileViewProps {
  currentUser: AdminUser
  onProfileUpdated: (updatedUser: AdminUser) => void
}

export function MyProfileView({ currentUser, onProfileUpdated }: MyProfileViewProps) {
  const { success, error } = useToast()

  // Profile details state
  const [name, setName] = useState(currentUser.name)
  const [avatarUrl, setAvatarUrl] = useState(
    currentUser.avatar?.includes('photo-1534528741775-53994a69daeb')
      ? '/image10-collar.png'
      : currentUser.avatar || '/image10-collar.png'
  )
  const [savingProfile, setSavingProfile] = useState(false)

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)

  // Live transport protocol detection
  const [isHttps, setIsHttps] = useState(false)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsHttps(window.location.protocol === 'https:')
    }
  }, [])

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      error('Name required', 'Please enter your full name.')
      return
    }

    setSavingProfile(true)
    try {
      const res = await authService.updateProfile(currentUser.userId, {
        name: name.trim(),
        avatar: avatarUrl,
      })

      if (res.success && res.user) {
        success('Profile updated', 'Your account details have been saved.')
        onProfileUpdated(res.user)
      } else {
        error('Update failed', res.error)
      }
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(null)

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill all password fields.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.')
      return
    }

    setSavingPassword(true)
    try {
      const res = await authService.changePassword(currentUser.userId, currentPassword, newPassword)

      if (res.success) {
        setPasswordSuccess('Password successfully changed! Your account is now secured.')
        success('Password changed', 'Your new password is now active.')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')

        const refreshed = authService.getCurrentUser()
        if (refreshed) {
          onProfileUpdated(refreshed)
        }
      } else {
        setPasswordError(res.error || 'Failed to change password.')
      }
    } finally {
      setSavingPassword(false)
    }
  }

  const avatarPresets = [
    '/image10-collar.png',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  ]

  const securityChecks = [
    {
      icon: Globe,
      title: 'TLS / SSL Transport Encryption & HSTS',
      status: isHttps ? 'HTTPS Active' : 'Enforced in Production',
      detail: isHttps
        ? 'Your connection is encrypted with TLS/SSL and Strict-Transport-Security headers.'
        : 'HSTS (Strict-Transport-Security) and secure headers are configured; TLS/SSL activates automatically over HTTPS in production.',
      ok: true,
    },
    {
      icon: Lock,
      title: 'HttpOnly Signed Session Cookies',
      status: 'Signed HttpOnly',
      detail: 'HMAC-SHA256 signed session tokens stored in HttpOnly, SameSite=Lax cookies inaccessible to browser scripts.',
      ok: true,
    },
    {
      icon: KeyRound,
      title: 'Salted scrypt Password Hashing',
      status: 'Active',
      detail: 'Credentials are stored in Cloud Firestore using unique 16-byte salts with scrypt key derivation and timing-safe verification.',
      ok: true,
    },
    {
      icon: ShieldCheck,
      title: 'Brute-Force Login Protection',
      status: '5 Attempts / 15m',
      detail: 'Server-side rate limiting temporarily locks repeated failed sign-in attempts to block credential guessing.',
      ok: true,
    },
    {
      icon: Database,
      title: 'Firestore & Firebase Storage Isolation',
      status: 'Server-Gateway Only',
      detail: 'Direct client database and storage access is denied by security rules; all operations require verified server authentication.',
      ok: true,
    },
  ]

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Default Password Security Notice (Shown ONLY inside My Profile) */}
      {currentUser.isDefaultPassword && (
        <div className="rounded-[22px] bg-[#FEF8EA]/95 border border-[#F6E0B3] p-4 text-[#8A5D14] shadow-xs">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-full bg-[#E8A33D]/25 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="size-4.5 text-[#C48A2C]" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#6D4708]">
                You are using the default password. Please change it.
              </p>
              <p className="text-[11px] text-[#8A5D14]/90 mt-0.5">
                Secure your admin account by setting a unique private password in your profile below.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[#13321F] tracking-tight">
          My Administrator Profile
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A70] mt-0.5">
          Manage your display name, avatar, password, and active security protections.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CARD 1: PROFILE DETAILS */}
        <div className="admin-glass-card rounded-[28px] p-6 shadow-sm border border-white/80">
          <div className="flex items-center gap-2 pb-3.5 border-b border-[#E6DFCC]/60">
            <UserCheck className="size-5 text-[#E8A33D]" />
            <h3 className="text-sm font-black text-[#13321F] tracking-tight uppercase">
              Personal Information
            </h3>
          </div>

          <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-2">
                Profile Avatar
              </label>
              <div className="flex items-center gap-4">
                <div className="size-16 rounded-full bg-[#13321F] text-[#E8A33D] font-bold text-xl flex items-center justify-center overflow-hidden border-2 border-[#E8A33D] shadow-md">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="size-full object-cover" />
                  ) : (
                    name.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[#6B7A70] block">
                    Choose an avatar preset:
                  </span>
                  <div className="flex items-center gap-2">
                    {avatarPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAvatarUrl(preset)}
                        className={`size-8 rounded-full overflow-hidden border-2 transition cursor-pointer ${
                          avatarUrl === preset ? 'border-[#13321F] scale-110' : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={preset} alt={`Preset ${idx + 1}`} className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                Display Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="admin-input w-full h-12 px-4 rounded-2xl bg-white border border-[#E6DFCC] text-xs font-bold text-[#13321F]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                Admin User ID (Permanent)
              </label>
              <input
                type="text"
                value={currentUser.userId}
                disabled
                className="admin-input w-full h-12 px-4 rounded-2xl border border-[#E6DFCC] bg-[#F8F4EA]/80 font-mono text-xs font-bold text-[#6B7A70] cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                Privilege Role
              </label>
              <div className="h-12 px-4 rounded-2xl bg-[#F8F4EA]/70 border border-[#E6DFCC]/80 flex items-center justify-between text-xs font-bold text-[#13321F]">
                <span>{currentUser.role}</span>
                <span className="text-[10px] uppercase tracking-wider font-black text-[#E8A33D] bg-[#13321F] px-2.5 py-1 rounded-full">
                  Full Access
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="admin-pill-btn px-6 py-2.5 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] transition cursor-pointer disabled:opacity-50 shadow-md"
              >
                {savingProfile ? 'Saving Changes...' : 'Save Profile Details'}
              </button>
            </div>
          </form>
        </div>

        {/* CARD 2: CHANGE PASSWORD */}
        <div className="admin-glass-card rounded-[28px] p-6 shadow-sm border border-white/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3.5 border-b border-[#E6DFCC]/60">
              <KeyRound className="size-5 text-[#E8A33D]" />
              <h3 className="text-sm font-black text-[#13321F] tracking-tight uppercase">
                Change Account Password
              </h3>
            </div>

            {passwordError && (
              <div className="mt-4 flex items-center gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="mt-4 flex items-center gap-2 p-3 rounded-2xl bg-[#EAF3EC] border border-emerald-200 text-[#1F5A3A] text-xs font-semibold">
                <CheckCircle2 className="size-4 shrink-0 text-[#2E9E6B]" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter existing password"
                    className="admin-input w-full h-12 pl-4 pr-11 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7A70] hover:text-[#13321F] p-1 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                  New Password (Min 6 chars)
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new strong password"
                    className="admin-input w-full h-12 pl-4 pr-11 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7A70] hover:text-[#13321F] p-1 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#13321F] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="admin-input w-full h-12 px-4 rounded-2xl border border-[#E6DFCC] bg-white text-xs font-medium text-[#13321F]"
                  required
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="admin-pill-btn w-full h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#13321F] text-white text-xs font-bold hover:bg-[#1C4B3A] transition cursor-pointer disabled:opacity-50 shadow-md"
                >
                  <Lock className="size-3.5 text-[#E8A33D]" />
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* CARD 3: SECURITY, TLS/SSL & SESSION PROTECTIONS */}
      <div className="admin-glass-card rounded-[28px] p-6 shadow-sm border border-white/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6DFCC]/60">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-[#13321F] text-[#E8A33D] flex items-center justify-center shrink-0">
              <Server className="size-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[#13321F] tracking-tight uppercase">
                Account &amp; Transport Security Controls
              </h3>
              <p className="text-[11px] text-[#6B7A70]">
                Active protections securing administrator credentials, sessions, and Firebase data.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3EC] text-[#1F5A3A] text-[11px] font-bold self-start sm:self-center">
            <ShieldCheck className="size-3.5 text-[#2E9E6B]" />
            <span>Hardened Configuration Active</span>
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {securityChecks.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="p-4 rounded-2xl bg-white/90 border border-[#E6DFCC]/80 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="size-8 rounded-xl bg-[#F8F4EA] text-[#13321F] flex items-center justify-center shrink-0">
                      <Icon className="size-4 text-[#13321F]" />
                    </div>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#EAF3EC] text-[#1F5A3A]">
                      {item.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-[#13321F] mt-3">{item.title}</h4>
                  <p className="text-[11px] text-[#6B7A70] mt-1 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
