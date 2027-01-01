'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import Calendar from 'lucide-react/dist/esm/icons/calendar'
import Check from 'lucide-react/dist/esm/icons/check'
import Pencil from 'lucide-react/dist/esm/icons/pencil'
import X from 'lucide-react/dist/esm/icons/x'
import { formatShortDate, VARIANT_RATIO, type FlatPhoto } from './types'
import { SafeImage } from './safe-image'
import { IncrementalSentinel, useIncremental } from './use-incremental'

export interface ViewProps {
  items: FlatPhoto[]
  resetKey: string
  isEditMode: boolean
  onOpenIndex: (index: number) => void
  onDelete?: (item: FlatPhoto) => void
  onUpdateDescription?: (item: FlatPhoto, description: string) => void
}

function EditActions({ item, onDelete, onEditCaption }: {
  item: FlatPhoto
  onDelete?: (item: FlatPhoto) => void
  onEditCaption?: () => void
}) {
  return (
    <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {onEditCaption && (
        <button
          type="button"
          onClick={onEditCaption}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-md backdrop-blur-sm transition-transform hover:scale-105 hover:bg-white"
          title="编辑配文"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(item)}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500/90 text-white shadow-md backdrop-blur-sm transition-transform hover:scale-105 hover:bg-red-600"
          title="删除照片"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

function CaptionEditor({ item, onSave, onCancel }: {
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

/* ---------------- 瀑布流 ---------------- */

const useColumnCount = () => {
  const [columns, setColumns] = useState(3)
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      if (w >= 1024) setColumns(3)
      else if (w >= 640) setColumns(2)
      else setColumns(1)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return columns
}

function MasonryCard({ item, index, isEditMode, onOpen, onDelete, onUpdateDescription }: {
  item: FlatPhoto
  index: number
  isEditMode: boolean
  onOpen: () => void
  onDelete?: (item: FlatPhoto) => void
  onUpdateDescription?: (item: FlatPhoto, description: string) => void
}) {
  const [isEditingDesc, setIsEditingDesc] = useState(false)
  useEffect(() => {
    if (!isEditMode) setIsEditingDesc(false)
  }, [isEditMode])

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.32), ease: 'easeOut' }}
      className={`group relative overflow-hidden rounded-3xl border border-base-200 bg-base-100/80 backdrop-blur-sm transition-all duration-300 ${
        !isEditingDesc ? 'hover:-translate-y-1 hover:shadow-xl' : ''
      }`}
    >
      <div onClick={onOpen} className="relative cursor-pointer overflow-hidden bg-base-200/50">
        <SafeImage
          src={item.url}
          alt={item.title || '照片'}
          className="block h-auto w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        {isEditMode && (
          <EditActions
            item={item}
            onDelete={onDelete}
            onEditCaption={onUpdateDescription ? () => setIsEditingDesc((prev) => !prev) : undefined}
          />
        )}
      </div>

      {(item.title || item.description || item.date || isEditingDesc) && (
        <div className="px-4 py-3.5">
          {isEditingDesc && onUpdateDescription ? (
            <CaptionEditor
              item={item}
              onSave={(desc) => { onUpdateDescription(item, desc); setIsEditingDesc(false) }}
              onCancel={() => setIsEditingDesc(false)}
            />
          ) : (
            <div onClick={onOpen} className="cursor-pointer">
              {item.title && <p className="text-sm font-semibold leading-snug text-base-content">{item.title}</p>}
              {item.description && (
                <p className={`line-clamp-2 text-[13px] leading-relaxed text-base-content/75 ${item.title ? 'mt-1' : ''}`}>
                  {item.description}
                </p>
              )}
              {item.date && (
                <div className={`text-[11px] tabular-nums text-base-content/45 ${item.title || item.description ? 'mt-2' : ''}`}>
                  {formatShortDate(item.date)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </motion.article>
  )
}

export function MasonryView({ items, resetKey, isEditMode, onOpenIndex, onDelete, onUpdateDescription }: ViewProps) {
  const columnCount = useColumnCount()
  const { count: visibleCount, hasMore, sentinelRef } = useIncremental(items.length, resetKey)

  // 轮流分列，保持从左到右的阅读顺序
  const columns = useMemo(() => {
    const cols: Array<Array<{ item: FlatPhoto; flatIndex: number }>> = Array.from({ length: columnCount }, () => [])
    items.slice(0, visibleCount).forEach((item, flatIndex) => {
      cols[flatIndex % columnCount].push({ item, flatIndex })
    })
    return cols
  }, [items, columnCount, visibleCount])

  return (
    <>
      <div className="flex items-start gap-5">
        {columns.map((col, colIdx) => (
          <div key={colIdx} className="flex min-w-0 flex-1 flex-col gap-5">
            {col.map(({ item, flatIndex }) => (
              <MasonryCard
                key={`${item.albumId}-${item.photoIndex}-${item.url}`}
                item={item}
                index={flatIndex}
                isEditMode={isEditMode}
                onOpen={() => onOpenIndex(flatIndex)}
                onDelete={onDelete}
                onUpdateDescription={onUpdateDescription}
              />
            ))}
          </div>
        ))}
      </div>
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
    </>
  )
}

/* ---------------- 时间轴 ---------------- */

const formatMonthKey = (date?: string) => {
  if (!date) return '未分类'
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return '未分类'
  return `${d.getFullYear()} 年 ${String(d.getMonth() + 1).padStart(2, '0')} 月`
}

export function TimelineView({ items, resetKey, isEditMode, onOpenIndex, onDelete, onUpdateDescription }: ViewProps) {
  const { count: visibleCount, hasMore, sentinelRef } = useIncremental(items.length, resetKey, 20)
  const [editingKey, setEditingKey] = useState<string | null>(null)

  const groups = useMemo(() => {
    const list: Array<{ monthLabel: string; entries: Array<{ item: FlatPhoto; flatIndex: number }> }> = []
    const groupMap = new Map<string, Array<{ item: FlatPhoto; flatIndex: number }>>()
    items.slice(0, visibleCount).forEach((item, flatIndex) => {
      const key = formatMonthKey(item.date)
      let arr = groupMap.get(key)
      if (!arr) {
        arr = []
        groupMap.set(key, arr)
        list.push({ monthLabel: key, entries: arr })
      }
      arr.push({ item, flatIndex })
    })
    return list
  }, [items, visibleCount])

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {groups.map((group) => (
        <section key={group.monthLabel} className="space-y-5">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold tabular-nums tracking-tight text-base-content">{group.monthLabel}</h2>
            <span className="h-px flex-1 bg-base-300/70" />
            <span className="text-xs tabular-nums text-base-content/50">{group.entries.length} 张照片</span>
          </div>

          <div className="relative ml-2 space-y-5 before:absolute before:bottom-3 before:left-0 before:top-3 before:w-px before:bg-gradient-to-b before:from-primary/50 before:via-base-300 before:to-transparent sm:ml-3">
            {group.entries.map(({ item, flatIndex }) => {
              const key = `${item.albumId}-${item.photoIndex}`
              const isEditing = editingKey === key
              return (
                <motion.article
                  key={key}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(flatIndex * 0.04, 0.3), ease: 'easeOut' }}
                  className="relative pl-7 sm:pl-9"
                >
                  <span className="absolute left-0 top-6 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-primary bg-base-100 shadow-sm" />
                  <div className="overflow-hidden rounded-3xl border border-base-200 bg-base-100/80 p-4 backdrop-blur-sm transition-shadow duration-300 hover:shadow-lg sm:p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
                      <div
                        onClick={() => onOpenIndex(flatIndex)}
                        className="group relative w-full shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-base-200/50 md:w-72 lg:w-80"
                      >
                        <SafeImage
                          src={item.url}
                          alt={item.title || '照片'}
                          className="block max-h-72 w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        {isEditMode && <EditActions item={item} onDelete={onDelete} />}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs tabular-nums text-base-content/55">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formatShortDate(item.date)}</span>
                          </div>
                          {isEditMode && onUpdateDescription && !isEditing && (
                            <button
                              type="button"
                              onClick={() => setEditingKey(key)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content"
                            >
                              <Pencil className="h-3 w-3" />
                              编辑配文
                            </button>
                          )}
                        </div>
                        {isEditing && onUpdateDescription ? (
                          <CaptionEditor
                            item={item}
                            onSave={(desc) => { onUpdateDescription(item, desc); setEditingKey(null) }}
                            onCancel={() => setEditingKey(null)}
                          />
                        ) : (
                          <>
                            {item.title && <p className="text-base font-semibold leading-snug text-base-content">{item.title}</p>}
                            {item.description ? (
                              <p className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/80 sm:text-[15px]">{item.description}</p>
                            ) : (
                              !item.title && <p className="text-xs italic text-base-content/40">没有写下文字，让画面自己说话。</p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </section>
      ))}
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
    </div>
  )
}

/* ---------------- 摄影墙（等高行） ---------------- */

const TARGET_ROW_HEIGHT = 240

export function JustifiedView({ items, resetKey, isEditMode, onOpenIndex, onDelete }: ViewProps) {
  const [ratios, setRatios] = useState<Record<string, number>>({})
  const { count: visibleCount, hasMore, sentinelRef } = useIncremental(items.length, resetKey)

  const handleImageLoad = (url: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget
    if (!naturalWidth || !naturalHeight) return
    const ratio = Math.min(Math.max(naturalWidth / naturalHeight, 0.55), 2.4)
    setRatios((prev) => (prev[url] === ratio ? prev : { ...prev, [url]: ratio }))
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {items.slice(0, visibleCount).map((item, idx) => {
          const ratio = ratios[item.url] ?? VARIANT_RATIO[item.variant] ?? 1.25
          return (
            <motion.div
              key={`${item.albumId}-${item.photoIndex}-${item.url}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.25), ease: 'easeOut' }}
              onClick={() => onOpenIndex(idx)}
              style={{ flexGrow: ratio * 100, flexBasis: `${Math.round(ratio * TARGET_ROW_HEIGHT)}px` }}
              className="group relative h-52 cursor-pointer overflow-hidden rounded-2xl border border-base-200 bg-base-200/50 shadow-sm transition-shadow duration-300 hover:shadow-xl sm:h-60"
            >
              <SafeImage
                src={item.url}
                alt={item.title || '照片'}
                onLoad={(e) => handleImageLoad(item.url, e)}
                className="h-full w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/15 to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {item.title && <p className="line-clamp-1 text-sm font-medium text-white">{item.title}</p>}
                {item.description && <p className="line-clamp-2 text-xs leading-relaxed text-white/95">{item.description}</p>}
                {item.date && <span className="mt-1 text-[11px] tabular-nums text-white/70">{formatShortDate(item.date)}</span>}
              </div>
              {isEditMode && <EditActions item={item} onDelete={onDelete} />}
            </motion.div>
          )
        })}
        <div className="pointer-events-none h-0 flex-grow-[10]" aria-hidden="true" />
      </div>
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
    </>
  )
}
