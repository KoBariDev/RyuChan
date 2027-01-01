'use client'

import { useState } from 'react'
import Check from 'lucide-react/dist/esm/icons/check'
import type { FlatPhoto } from './types'

/**
 * 编辑态单图操作条：与导航/友链/项目一致，卡片底部半透明条，
 * 左「编辑」右「删除」文字按钮（语义色、删除红色），编辑态常显。
 * pointer 事件全部 stopPropagation：散落卡片拖拽/点击打开大图都不会误触。
 */
export function EditBar({ onEdit, onDelete, className = '' }: {
  onEdit?: () => void
  onDelete?: () => void
  className?: string
}) {
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <div
      className={`flex items-center justify-between ${className}`}
      onPointerDown={stop}
      onPointerUp={stop}
      onClick={stop}
    >
      {onEdit ? (
        <button type="button" onClick={onEdit} className="px-1 py-0.5 text-xs font-medium text-primary transition-opacity hover:opacity-70">
          编辑
        </button>
      ) : (
        <span />
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className="px-1 py-0.5 text-xs font-medium text-error transition-opacity hover:opacity-70">
          删除
        </button>
      )}
    </div>
  )
}

export function CaptionEditor({ item, onSave, onCancel }: {
  item: FlatPhoto
  onSave: (description: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState(item.description || '')
  return (
    <div className="space-y-2">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="写点配文..."
        rows={3}
        autoFocus
        className="w-full resize-none rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-xs leading-relaxed text-base-content focus:outline-none"
      />
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="rounded-lg px-2.5 py-1 text-xs text-base-content/60 transition-colors hover:bg-base-200">
          取消
        </button>
        <button
          type="button"
          onClick={() => onSave(draft.trim())}
          className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs text-primary-content transition-opacity hover:opacity-90"
        >
          <Check className="h-3 w-3" />
          确定
        </button>
      </div>
    </div>
  )
}

/**
 * 配文编辑弹窗：摄影墙/散落卡片内没有放编辑器的位置（散落卡内展开还会撑高越出舞台），
 * 点底部条「编辑」开这个主题弹窗，逻辑与内联编辑一致。
 */
export function CaptionEditDialog({ item, onSave, onClose }: {
  item: FlatPhoto
  onSave: (description: string) => void
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-base-200 bg-base-100 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 truncate text-sm font-semibold text-base-content">{item.title || '编辑配文'}</h3>
        <CaptionEditor
          item={item}
          onSave={(desc) => { onSave(desc); onClose() }}
          onCancel={onClose}
        />
      </div>
    </div>
  )
}
