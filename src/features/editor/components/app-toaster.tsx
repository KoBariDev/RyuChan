'use client'

import type { CSSProperties } from 'react'
import { Toaster } from 'sonner'

const icon = (path: React.ReactNode, spin = false) => (
  <svg
    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={spin ? 'animate-spin' : undefined}
  >
    {path}
  </svg>
)

/** 全站统一提示（照 2025-blog：richColors + 自定义图标 + 12px 圆角），位置顶部居中避开右下迷你播放器。 */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      richColors
      icons={{
        success: icon(<><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>),
        info: icon(<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>),
        warning: icon(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>),
        error: icon(<><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></>),
        loading: icon(<path d="M21 12a9 9 0 1 1-6.219-8.56" />, true),
      }}
      style={{ '--border-radius': '12px' } as CSSProperties}
    />
  )
}
