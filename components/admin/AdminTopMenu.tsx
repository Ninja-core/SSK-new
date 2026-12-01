'use client'

import React, { useState, useRef, useEffect } from 'react'
import { AdminUser } from '@/services/authService'
import { AdminTab } from './AdminSidebar'
import {
  ChevronDown,
  LogOut,
  UserCheck,
  Menu,
} from 'lucide-react'

interface AdminTopMenuProps {
  currentTab: AdminTab
  onSelectTab: (tab: AdminTab) => void
  currentUser: AdminUser
  onLogout: () => void
  onOpenMobileMenu?: () => void
}

export function AdminTopMenu({
  currentTab,
  onSelectTab,
  currentUser,
  onLogout,
  onOpenMobileMenu,
}: AdminTopMenuProps) {
  const [avatarDropdownOpen, setAvatarDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setAvatarDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const navItems: Array<{ id: AdminTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'courses', label: 'Courses & Prices' },
    { id: 'tests', label: 'Test Series' },
    { id: 'profile', label: 'My Profile' },
  ]

  return (
    <header className="sticky top-3 z-30 mx-auto w-full max-w-[1800px] px-3 sm:px-6 lg:pl-64 lg:pr-8">
      <div className="h-16 px-3.5 sm:px-6 rounded-full admin-glass-container flex items-center justify-between gap-2 sm:gap-4 shadow-[0_12px_32px_rgba(19,50,31,0.06)] border border-white/80">
        {/* Left: Mobile Menu Toggle + Brand Logo & Name */}
        <div className="flex items-center gap-2">
          {onOpenMobileMenu && (
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden size-10 rounded-full bg-white/80 border border-[#E6DFCC] flex items-center justify-center text-[#13321F] hover:bg-[#F8F4EA] transition shadow-2xs shrink-0 cursor-pointer active:scale-95"
              aria-label="Open Navigation Drawer"
            >
              <Menu className="size-5" />
            </button>
          )}

          <button
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 sm:gap-3 text-left transition hover:opacity-90 shrink-0 cursor-pointer"
          >
            <div className="size-9 rounded-full bg-[#13321F] p-1.5 flex items-center justify-center border border-[#1F5A3A] shadow-xs shrink-0">
              <img src="/image14.png" alt="SSK Logo" className="size-full object-contain" />
            </div>
            <div className="hidden sm:block leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-[#13321F]">
                SSK Professional
              </span>
              <span className="block text-[9px] font-bold text-[#6B7A70] uppercase tracking-wider">
                Admin Console
              </span>
            </div>
          </button>
        </div>

        {/* Middle: 4 Core Navigation Tabs */}
        <nav
          className="hidden md:flex items-center gap-1 bg-[#F8F4EA]/80 p-1 rounded-full border border-[#E6DFCC]/60"
          aria-label="Main Tabs"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                currentTab === item.id
                  ? 'bg-[#13321F] text-white shadow-xs'
                  : 'text-[#13321F]/70 hover:text-[#13321F] hover:bg-white/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right: Admin Avatar Dropdown */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setAvatarDropdownOpen(!avatarDropdownOpen)}
              className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-white border border-[#E6DFCC]/80 hover:bg-[#F8F4EA] transition shadow-2xs cursor-pointer active:scale-95"
            >
              <div className="size-8 rounded-full bg-[#13321F] text-[#E8A33D] font-bold text-xs flex items-center justify-center overflow-hidden border border-[#E8A33D]/40 shrink-0">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} className="size-full object-cover" />
                ) : (
                  currentUser.name.charAt(0).toUpperCase()
                )}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-[#13321F] max-w-[90px] truncate">
                {currentUser.name}
              </span>
              <ChevronDown className="size-3 text-[#6B7A70]" />
            </button>

            {avatarDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white border border-[#E6DFCC] shadow-xl p-2 animate-in fade-in slide-in-from-top-2 z-50">
                <div className="px-3 py-2 border-b border-[#E6DFCC]/60">
                  <p className="text-xs font-bold text-[#13321F] truncate">{currentUser.name}</p>
                  <p className="text-[10px] text-[#6B7A70] uppercase tracking-wider font-semibold">
                    {currentUser.role} &bull; <span className="font-mono">{currentUser.userId}</span>
                  </p>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      onSelectTab('profile')
                      setAvatarDropdownOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#13321F] hover:bg-[#F8F4EA] transition text-left cursor-pointer"
                  >
                    <UserCheck className="size-3.5 text-[#1F5A3A]" />
                    <span>My Profile &amp; Password</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-[#E6DFCC]/60">
                  <button
                    onClick={() => {
                      setAvatarDropdownOpen(false)
                      onLogout()
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition text-left cursor-pointer"
                  >
                    <LogOut className="size-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
