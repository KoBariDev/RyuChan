'use client'

import { useEffect, useRef, useState } from 'react'
import Images from 'lucide-react/dist/esm/icons/images'
import Trash2 from 'lucide-react/dist/esm/icons/trash-2'

export type AlbumDialogState =
  | { kind: 'create' }
  | { kind: 'rename'; albumId: string; name: string; date: string }
  | { kind: 'delete'; albumId: string; name: string }
  | null

interface AlbumDialogProps {
  state: AlbumDialogState
  existingNames: string[]
  onClose: () => void
  onCreate: (name: string, date: string) => void
  onRename: (albumId: string, name: string, date: string) => void
  onDelete: (albumId: string) => void
}

const today = () => new Date().toISOString().split('T')[0]

/** 相册日期校验：YYYY-MM-DD 且是真实日期（年份筛选/时间轴分组靠它派生） */
export function validateAlbumDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '请选择相册日期'
  const d = new Date(`${value}T00:00:00`)
  if (Number.isNaN(d.getTime()) || d.toISOString().split('T')[0] !== value) return '日期无效'
  return ''
}

/** 相册名称校验（与 2025-blog 一致）：非空 / 最多 30 字 / 不重名 */
export function validateAlbumName(value: string, existingNames: string[], selfName?: string): string {
  const trimmed = value.trim()
  if (!trimmed) return '请输入相册名称'
  if (trimmed.length > 30) return '名称最多 30 个字'
  const duplicated = existingNames.some((n) => n === trimmed && n !== selfName)
  if (duplicated) return '已有同名相册'
  return ''
}

/** 相册新建/改名/删除弹窗：语义色 + 圆角玻璃，替代系统 prompt/confirm（照 2025-blog）。
 *  新建/改名带相册日期字段（相册信息面板移除后，日期的最小编辑入口就在这里） */
export default function AlbumDialog({ state, existingNames, onClose, onCreate, onRename, onDelete }: AlbumDialogProps) {
  const [name, setName] = useState('')
  const [date, setDate] = useState(today)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!state) return
    setName(state.kind === 'rename' ? state.name : '')
    setDate(state.kind === 'rename' ? state.date || today() : today())
    setError('')
    if (state.kind !== 'delete') {
      const t = setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 120)
      return () => clearTimeout(t)
    }
  }, [state])

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, onClose])

  if (!state) return null

  const submit = () => {
    if (state.kind === 'delete') {
      onDelete(state.albumId)
      onClose()
      return
    }
    const message =
      validateAlbumName(name, existingNames, state.kind === 'rename' ? state.name : undefined) ||
      validateAlbumDate(date)
    if (message) {
      setError(message)
      return
    }
    if (state.kind === 'create') onCreate(name.trim(), date)
    else onRename(state.albumId, name.trim(), date)
    onClose()
  }

  const title = state.kind === 'create' ? '新建相册' : state.kind === 'rename' ? '相册改名与日期' : '删除相册'

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-3xl border border-base-200 bg-base-100/95 p-6 text-base-content shadow-2xl backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary">
            {state.kind === 'delete' ? <Trash2 className="h-4 w-4" /> : <Images className="h-4 w-4" />}
          </span>
          <h2 className="text-base font-semibold">{title}</h2>
        </div>

        {state.kind === 'delete' ? (
          <p className="text-sm leading-relaxed text-base-content/65">
            删除相册「{state.name}」？其中照片将一并删除，保存后不可恢复（取消编辑可恢复）。
          </p>
        ) : (
          <>
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
              }}
              placeholder="相册名称"
              maxLength={40}
              className="w-full rounded-2xl border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content outline-none transition-colors placeholder:text-base-content/40 focus:border-primary"
            />
            <label className="mt-3 block text-xs text-base-content/55">
              相册日期（年份筛选与时间轴分组按它算，单图有日期时以单图为准）
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setError('')
                }}
                className="mt-1.5 w-full rounded-2xl border border-base-200 bg-base-100 px-4 py-2.5 text-sm tabular-nums text-base-content outline-none transition-colors focus:border-primary"
              />
            </label>
            {error && <p className="mt-2 text-xs text-error">{error}</p>}
          </>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content/65 transition-colors hover:text-base-content"
          >
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 ${
              state.kind === 'delete' ? 'bg-error text-error-content' : 'bg-primary text-primary-content'
            }`}
          >
            {state.kind === 'delete' ? '删除' : '确定'}
          </button>
        </div>
      </div>
    </div>
  )
}
