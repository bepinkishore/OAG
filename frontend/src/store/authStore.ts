import { create } from 'zustand'

export type UserRole = 'visitor' | 'collector' | 'artist' | 'admin'

export interface AuthUser {
  id: string
  email: string
  full_name: string
  role: UserRole
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  setAuth: (user: AuthUser, token: string) => void
  logout: () => void
}

const storedToken = localStorage.getItem('oag_token')
const storedUser = localStorage.getItem('oag_user')

export const useAuthStore = create<AuthState>((set) => ({
  user: storedUser ? JSON.parse(storedUser) : null,
  token: storedToken,
  setAuth: (user, token) => {
    localStorage.setItem('oag_token', token)
    localStorage.setItem('oag_user', JSON.stringify(user))
    set({ user, token })
  },
  logout: () => {
    localStorage.removeItem('oag_token')
    localStorage.removeItem('oag_user')
    set({ user: null, token: null })
  },
}))
