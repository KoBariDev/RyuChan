'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import Layers from 'lucide-react/dist/esm/icons/layers'
import RotateCcw from 'lucide-react/dist/esm/icons/rotate-ccw'
import Shuffle from 'lucide-react/dist/esm/icons/shuffle'
import { formatShortDate, photoKey, type FlatPhoto, type LocateTarget } from './types'
import { SafeImage } from './safe-image'
import { CaptionEditDialog, EditBar } from './edit-bar'

interface ScatterProps {
  items: FlatPhoto[]
  isEditMode?: boolean
  locate?: LocateTarget | null
  onOpenIndex: (flatIndex: number) => void
  onDelete?: (item: FlatPhoto) => void
  onUpdateDescription?: (item: FlatPhoto, description: string, date?: string) => void
}

type CardLayout = { x: number; y: number; rotation: number }

const OFFSET_STORAGE_PREFIX = 'ryuchan-desk-offset-'
/** 散落每批张数：默认 15，可在底部控制条选档位，选择记 localStorage */
const PAGE_SIZE_OPTIONS = [10, 15, 20] as const
const PAGE_SIZE_DEFAULT = 15
const PAGE_SIZE_STORAGE_KEY = 'ryuchan-scatter-page-size'
const MOUNT_BATCH = 5
const MOUNT_INTERVAL_MS = 110

const hashString = (str: string): number => {
  let hash = 2166136261
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

const seededRandom = (seed: number) => {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const loadSavedOffset = (url: string): { x: number; y: number } => {
  try {
    const saved = localStorage.getItem(`${OFFSET_STORAGE_PREFIX}${url}`)
    if (saved) {
      const parsed = JSON.parse(saved)
      return { x: Number(parsed.x) || 0, y: Number(parsed.y) || 0 }
    }
  } catch {
    // ignore storage errors
  }
  return { x: 0, y: 0 }
}

const saveOffset = (url: string, offset: { x: number; y: number }) => {
  try {
    localStorage.setItem(`${OFFSET_STORAGE_PREFIX}${url}`, JSON.stringify(offset))
  } catch {
    // ignore storage errors
  }
}

const clearOffsets = (urls: string[]) => {
  try {
    urls.forEach((url) => localStorage.removeItem(`${OFFSET_STORAGE_PREFIX}${url}`))
  } catch {
    // ignore storage errors
  }
}

/** 卡片尺寸（宽×高估算）：布局与拖拽钳制共用，保证旋转后也不越出舞台 */
const cardSize = (isCompact: boolean, isEditMode = false) =>
  isCompact ? { w: 132, h: isEditMode ? 190 : 152 } : { w: 224, h: isEditMode ? 260 : 222 }
/** 旋转 θ 后包围盒半宽/半高 */
const rotatedHalf = (isCompact: boolean, rotationDeg: number, isEditMode = false) => {
  const { w, h } = cardSize(isCompact, isEditMode)
  const rad = (Math.abs(rotationDeg) * Math.PI) / 180
  return {
    halfW: (w * Math.cos(rad) + h * Math.sin(rad)) / 2,
    halfH: (w * Math.sin(rad) + h * Math.cos(rad)) / 2,
  }
}
/** 底部控制条占高（布局时预留，卡片不压住它） */
const CONTROL_BAR_H = 64

const clampCenter = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi))

/**
 * 抖动网格散布：照片像随手摆在桌上，又不会挤成一堆。
 * width/height 是散落舞台容器尺寸（不是视口）：卡片中心的可达范围按
 * 旋转包围盒钳制，整张卡严格留在容器内，不会跑到工具栏/Banner 区。
 */
const computeSpreadLayouts = (items: FlatPhoto[], width: number, height: number, seedOffset: number, isEditMode = false): CardLayout[] => {
  const count = items.length
  if (count === 0 || !width || !height) return []

  const isCompact = width < 640
  const { halfW, halfH } = rotatedHalf(isCompact, 10, isEditMode)
  const padX = halfW + 10
  const topPad = halfH + 10
  const bottomPad = halfH + CONTROL_BAR_H

  const usableW = Math.max(width - padX * 2, 80)
  const usableH = Math.max(height - topPad - bottomPad, 80)

  const aspect = usableW / usableH
  const cols = Math.max(1, Math.round(Math.sqrt(count * aspect)))
  const rows = Math.max(1, Math.ceil(count / cols))
  const cellW = usableW / cols
  const cellH = usableH / rows

  const rng = seededRandom(1337 + seedOffset * 9973 + count * 31)
  const slotIndices = Array.from({ length: cols * rows }, (_, i) => i)
  for (let i = slotIndices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[slotIndices[i], slotIndices[j]] = [slotIndices[j], slotIndices[i]]
  }

  return items.map((item, idx) => {
    const slot = slotIndices[idx % slotIndices.length]
    const col = slot % cols
    const row = Math.floor(slot / cols)

    const itemRng = seededRandom(hashString(item.url) + seedOffset * 4999 + idx * 17)
    const jitterX = (itemRng() - 0.5) * cellW * 0.52
    const jitterY = (itemRng() - 0.5) * cellH * 0.48
    const rotation = (itemRng() - 0.5) * 20

    const rawX = padX + (col + 0.5) * cellW + jitterX
    const rawY = topPad + (row + 0.5) * cellH + jitterY
    const x = clampCenter(rawX, padX, width - padX)
    const y = clampCenter(rawY, topPad, height - bottomPad)

    return { x, y, rotation }
  })
}

function PolaroidCard({ item, index, layout, zIndex, resetToken, containerSize, isEditMode, isCompact, onBringToFront, onOpen, onDelete, onEditCaption }: {
  item: FlatPhoto
  index: number
  layout: CardLayout
  zIndex: number
  resetToken: number
  containerSize: { width: number; height: number }
  isEditMode: boolean
  isCompact: boolean
  onBringToFront: () => number
  onOpen: () => void
  onDelete?: (item: FlatPhoto) => void
  onEditCaption?: (item: FlatPhoto) => void
}) {
  // 拖拽全程只写 DOM transform，不走 React state，零重渲染跟手
  const cardRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef<{ x: number; y: number }>(loadSavedOffset(item.url))
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; startOffset: { x: number; y: number }; moved: boolean } | null>(null)
  const layoutRef = useRef(layout)
  layoutRef.current = layout

  const applyTransform = () => {
    const el = cardRef.current
    if (!el) return
    const { x, y } = offsetRef.current
    el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0)`
  }

  const applyInner = (scale: number, rotation: number) => {
    const el = innerRef.current
    if (el) el.style.transform = `rotate(${rotation}deg) scale(${scale})`
  }

  /** 把中心点（layout+offset）钳回舞台内：旧版全屏坐标存下的 offset 也一并纠正 */
  const clampOffset = (offset: { x: number; y: number }, rotation: number) => {
    const { width, height } = containerSize
    if (!width || !height) return offset
    const { halfW, halfH } = rotatedHalf(isCompact, rotation, isEditMode)
    return {
      x: clampCenter(layoutRef.current.x + offset.x, halfW + 4, width - halfW - 4) - layoutRef.current.x,
      y: clampCenter(layoutRef.current.y + offset.y, halfH + 4, height - CONTROL_BAR_H - halfH) - layoutRef.current.y,
    }
  }

  useLayoutEffect(() => {
    if (!dragRef.current) {
      offsetRef.current = clampOffset(offsetRef.current, layout.rotation)
      applyTransform()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.x, layout.y, layout.rotation, containerSize.width, containerSize.height, isCompact])

  useEffect(() => {
    if (resetToken > 0) {
      offsetRef.current = { x: 0, y: 0 }
      applyTransform()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetToken])

  useEffect(() => {
    if (!dragRef.current) applyInner(1, layout.rotation)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.rotation])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== undefined && e.button !== 0) return
    const el = cardRef.current
    if (!el) return
    el.style.zIndex = String(onBringToFront())
    el.setPointerCapture(e.pointerId)
    el.style.transition = 'none'
    el.style.cursor = 'grabbing'
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: { ...offsetRef.current },
      moved: false,
    }
    applyInner(1.07, 0)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    if (Math.hypot(dx, dy) > 6) drag.moved = true
    if (!drag.moved) return

    // 拖拽中卡片回正并放大 1.07，按放大后的半宽/半高钳制，拖到边缘也不出舞台
    const { w, h } = cardSize(isCompact, isEditMode)
    const halfW = (w * 1.07) / 2 + 4
    const halfH = (h * 1.07) / 2 + 4
    const { x: layoutX, y: layoutY } = layoutRef.current
    const nextX = clampCenter(layoutX + drag.startOffset.x + dx, halfW, containerSize.width - halfW) - layoutX
    const nextY = clampCenter(layoutY + drag.startOffset.y + dy, halfH, containerSize.height - CONTROL_BAR_H - halfH) - layoutY
    offsetRef.current = { x: nextX, y: nextY }
    applyTransform()
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    dragRef.current = null
    const el = cardRef.current
    if (el) {
      el.style.transition = ''
      el.style.cursor = ''
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }
    applyInner(1, layoutRef.current.rotation)
    if (!cancelled && !drag.moved) {
      onOpen()
    } else if (drag.moved) {
      saveOffset(item.url, offsetRef.current)
    }
  }

  const cardWidth = isCompact ? 132 : 224

  return (
    <div
      ref={cardRef}
      data-photo-key={photoKey(item)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => endDrag(e, false)}
      onPointerCancel={(e) => endDrag(e, true)}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && !dragRef.current) applyInner(1.04, layoutRef.current.rotation * 0.35)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && !dragRef.current) applyInner(1, layoutRef.current.rotation)
      }}
      style={{
        width: cardWidth,
        zIndex,
        left: layout.x,
        top: layout.y,
        transform: `translate(-50%, -50%) translate3d(${offsetRef.current.x}px, ${offsetRef.current.y}px, 0)`,
        transition: 'left 0.5s cubic-bezier(0.22, 1, 0.36, 1), top 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      }}
      className="group pointer-events-auto absolute cursor-grab touch-none select-none"
    >
      <motion.div
        ref={innerRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: Math.min((index % MOUNT_BATCH) * 0.035, 0.35), ease: 'easeOut' }}
        style={{ transform: `rotate(${layout.rotation}deg)`, transition: 'transform 0.25s ease-out, box-shadow 0.3s' }}
        className="relative rounded-2xl border border-base-200 bg-base-100 p-2.5 pb-3 shadow-[0_14px_34px_-10px_color-mix(in_oklch,oklch(var(--n))_28%,transparent),0_2px_8px_color-mix(in_oklch,oklch(var(--n))_12%,transparent)] group-hover:shadow-[0_22px_44px_-10px_color-mix(in_oklch,oklch(var(--n))_36%,transparent)]"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-base-200">
          {/* 散落卡片绝对定位互相重叠，窗口内直接 eager 取小图 */}
          <SafeImage
            src={item.url}
            alt={item.title || '照片'}
            thumbWidth={800}
            eager
            priority
            className="pointer-events-none h-full w-full object-cover"
          />
        </div>

        <div className="mt-2.5 px-1">
          <p className="truncate text-xs font-medium text-base-content/85">
            {item.title || item.description || formatShortDate(item.date) || '生活碎片'}
          </p>
          {item.title && item.date && (
            <p className="mt-0.5 text-[10px] tabular-nums text-base-content/45">{formatShortDate(item.date)}</p>
          )}
        </div>

        {isEditMode && (onDelete || onEditCaption) && (
          <EditBar
            className="mt-2.5 rounded-lg bg-base-200/60 px-2 py-1.5"
            onEdit={onEditCaption ? () => onEditCaption(item) : undefined}
            onDelete={onDelete ? () => onDelete(item) : undefined}
          />
        )}
      </motion.div>

    </div>
  )
}

export function ScatterView({ items, isEditMode = false, locate, onOpenIndex, onDelete, onUpdateDescription }: ScatterProps) {
  const [editingItem, setEditingItem] = useState<FlatPhoto | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [seedOffset, setSeedOffset] = useState(0)
  const [resetToken, setResetToken] = useState(0)
  const [pageOffset, setPageOffset] = useState(0)
  const [mountedCount, setMountedCount] = useState(MOUNT_BATCH)
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_DEFAULT)
  const topZRef = useRef(20)

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(PAGE_SIZE_STORAGE_KEY))
      if ((PAGE_SIZE_OPTIONS as readonly number[]).includes(saved)) setPageSize(saved)
    } catch {
      // ignore storage errors
    }
  }, [])

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    try {
      localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(size))
    } catch {
      // ignore storage errors
    }
  }

  // 当前批次（轮换窗口）：同时挂载的卡片数有上限，原图再多也不全量解码
  const pageItems = useMemo(() => {
    if (items.length <= pageSize) return items.map((item, index) => ({ item, index }))
    const start = pageOffset % items.length
    return Array.from({ length: pageSize }, (_, i) => {
      const index = (start + i) % items.length
      return { item: items[index], index }
    })
  }, [items, pageOffset, pageSize])

  useEffect(() => {
    setPageOffset(0)
  }, [items, pageSize])

  // 改日期后跟过去：切到目标所在批次、舞台滚入视口、卡片置顶高亮闪烁
  // （声明在上面的 pageOffset 重置之后，同一提交里后执行、不被重置覆盖）
  useEffect(() => {
    if (!locate) return
    const idx = items.findIndex((item) => photoKey(item) === locate.key)
    if (idx < 0) return
    if (items.length > pageSize) setPageOffset(Math.floor(idx / pageSize) * pageSize)
    setMountedCount(pageSize)
    const t = window.setTimeout(() => {
      const stage = containerRef.current
      const el = stage?.querySelector<HTMLElement>(`[data-photo-key="${locate.key}"]`)
      if (!stage || !el) return
      stage.scrollIntoView({ behavior: 'smooth', block: 'center' })
      topZRef.current += 1
      el.style.zIndex = String(topZRef.current)
      const inner = el.firstElementChild as HTMLElement | null
      const target = inner ?? el
      target.classList.remove('album-locate-flash')
      void target.offsetWidth
      target.classList.add('album-locate-flash')
      window.setTimeout(() => target.classList.remove('album-locate-flash'), 2400)
    }, 450)
    return () => window.clearTimeout(t)
    // 只在 locate 变化时定位；items 是同一次提交的新顺序
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locate])

  useEffect(() => {
    setMountedCount(MOUNT_BATCH)
    if (pageItems.length <= MOUNT_BATCH) return
    const timer = window.setInterval(() => {
      setMountedCount((prev) => {
        const next = prev + MOUNT_BATCH
        if (next >= pageItems.length) window.clearInterval(timer)
        return Math.min(next, pageItems.length)
      })
    }, MOUNT_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [pageItems, seedOffset])

  // 舞台尺寸以容器实测为准（不是视口）：Banner/工具栏在容器上方，卡片只在容器内活动
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setViewport({ width: el.clientWidth, height: el.clientHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const layouts = useMemo(
    () => computeSpreadLayouts(pageItems.map((p) => p.item), viewport.width, viewport.height, seedOffset, isEditMode),
    [pageItems, viewport.width, viewport.height, seedOffset, isEditMode]
  )

  const handleBringToFront = () => {
    topZRef.current += 1
    return topZRef.current
  }

  const handleShuffle = () => {
    clearOffsets(items.map((i) => i.url))
    setResetToken((t) => t + 1)
    setSeedOffset((s) => s + 1)
  }

  const handleReset = () => {
    clearOffsets(items.map((i) => i.url))
    setResetToken((t) => t + 1)
    setSeedOffset(0)
  }

  const isCompact = viewport.width > 0 && viewport.width < 640

  // 移动端舞台按本批张数分档降高：82dvh 时卡片只占上半、下半大片空白；
  // 张数少更矮，15 张一批约 60dvh，抖动网格按容器实测铺满不挤顶部。桌面保持 82dvh。
  const mobileStageH =
    pageItems.length <= 5
      ? 'h-[48dvh] min-h-[360px]'
      : pageItems.length <= 10
        ? 'h-[54dvh] min-h-[400px]'
        : 'h-[60dvh] min-h-[440px]'

  return (
    <div
      ref={containerRef}
      className={`relative isolate w-full overflow-hidden rounded-3xl border border-base-200/70 bg-base-100/60 backdrop-blur-md ${mobileStageH} max-h-[920px] sm:h-[82dvh] sm:min-h-[520px]`}
    >
      {viewport.width > 0 &&
        pageItems.slice(0, mountedCount).map(({ item, index }, pageIndex) => {
          const layout = layouts[pageIndex]
          if (!layout) return null
          return (
            <PolaroidCard
              key={`${item.albumId}-${item.photoIndex}-${item.url}`}
              item={item}
              index={pageIndex}
              layout={layout}
              zIndex={pageIndex + 1}
              resetToken={resetToken}
              containerSize={viewport}
              isEditMode={isEditMode}
              isCompact={isCompact}
              onBringToFront={handleBringToFront}
              onOpen={() => onOpenIndex(index)}
              onDelete={onDelete}
              onEditCaption={onUpdateDescription ? setEditingItem : undefined}
            />
          )
        })}

      {/* x:'-50%' 必须写进 motion：motion 的 transform 会覆盖 Tailwind 的 -translate-x-1/2，
          只写 class 会导致控制条左缘对齐舞台中心、整体偏右不居中 */}
      <motion.div
        initial={{ opacity: 0, x: '-50%', y: 16 }}
        animate={{ opacity: 1, x: '-50%', y: 0 }}
        transition={{ duration: 0.3 }}
        className="scrollbar-none absolute bottom-4 left-1/2 z-[999] flex w-max max-w-[calc(100%-1rem)] items-center gap-0.5 overflow-x-auto rounded-full border border-base-200 bg-base-100/85 px-1.5 py-1.5 shadow-lg backdrop-blur-md"
      >
        <button
          type="button"
          onClick={handleShuffle}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-medium text-base-content transition-colors hover:bg-primary/15 sm:px-2.5 sm:text-xs"
        >
          <Shuffle className="h-3.5 w-3.5 shrink-0" />
          <span>重新散落</span>
        </button>
        <span className="h-3.5 w-px shrink-0 bg-base-300" />
        <button
          type="button"
          onClick={handleReset}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] text-base-content/60 transition-colors hover:bg-base-200 hover:text-base-content sm:px-2.5 sm:text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>复位</span>
        </button>
        <span className="h-3.5 w-px shrink-0 bg-base-300" />
        <div className="flex shrink-0 items-center gap-0" role="group" aria-label="每批张数">
          <span className="whitespace-nowrap px-1 text-[11px] text-base-content/60">每批</span>
          {PAGE_SIZE_OPTIONS.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => handlePageSizeChange(size)}
              aria-pressed={pageSize === size}
              className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-1 text-xs tabular-nums transition-colors ${
                pageSize === size ? 'bg-primary font-medium text-primary-content' : 'text-base-content/60 hover:bg-primary/15 hover:text-base-content'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
        {items.length > pageSize && (
          <button
            type="button"
            onClick={() => setPageOffset((prev) => prev + pageSize)}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-medium text-base-content transition-colors hover:bg-primary/15 sm:px-2.5 sm:text-xs"
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">
              换一批 {Math.min(pageOffset + pageSize, items.length)}/{items.length}
            </span>
          </button>
        )}
        <span className="hidden h-3.5 w-px shrink-0 bg-base-300 sm:inline-block" />
        <span className="hidden whitespace-nowrap pl-0.5 pr-2 text-[10px] text-base-content/50 sm:inline-block xl:text-[11px]">
          拖动摆拍 · 点击查看大图
        </span>
      </motion.div>

      {editingItem && onUpdateDescription && (
        <CaptionEditDialog
          item={editingItem}
          onSave={(desc, date) => onUpdateDescription(editingItem, desc, date)}
          onClose={() => setEditingItem(null)}
        />
      )}
    </div>
  )
}
