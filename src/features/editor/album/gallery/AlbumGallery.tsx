'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import ArrowDownWideNarrow from 'lucide-react/dist/esm/icons/arrow-down-wide-narrow'
import ArrowUpNarrowWide from 'lucide-react/dist/esm/icons/arrow-up-narrow-wide'
import CalendarDays from 'lucide-react/dist/esm/icons/calendar-days'
import Camera from 'lucide-react/dist/esm/icons/camera'
import Columns3 from 'lucide-react/dist/esm/icons/columns-3'
import Images from 'lucide-react/dist/esm/icons/images'
import Pencil from 'lucide-react/dist/esm/icons/pencil'
import Rows3 from 'lucide-react/dist/esm/icons/rows-3'
import Sparkles from 'lucide-react/dist/esm/icons/sparkles'
import Trash2 from 'lucide-react/dist/esm/icons/trash-2'
import { useAlbumStore } from '@/stores/album-store'
import { confirmDialog } from '../../components/confirm-dialog'
import { flattenAlbum, type FlatPhoto } from './types'
import { MasonryView, TimelineView, JustifiedView } from './views'
import { ScatterView } from './scatter'
import { PhotoLightbox } from './lightbox'

type GalleryViewMode = 'timeline' | 'masonry' | 'justified' | 'scatter'

const VIEW_MODE_STORAGE_KEY = 'ryuchan-album-view-mode'

const VIEW_MODES: Array<{ id: GalleryViewMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'timeline', label: '时间轴', icon: CalendarDays },
  { id: 'masonry', label: '瀑布流', icon: Columns3 },
  { id: 'justified', label: '摄影墙', icon: Rows3 },
  { id: 'scatter', label: '散落', icon: Sparkles },
]

interface Props {
  /** /photo-wall?id= 传入时预选该相册 */
  initialAlbumId?: string
}

/**
 * 相册页：相册 chips 切换 + 时间轴/瀑布流/摄影墙/散落四种视图 + 灯箱。
 * 数据与编辑仍走原有 album-store / AlbumAdmin，存量相册原样可用。
 */
export default function AlbumGallery({ initialAlbumId }: Props) {
  const { albums, isEditMode, openAdmin, deleteAlbum, deletePhoto, updatePhoto } = useAlbumStore()
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(() => {
    if (initialAlbumId) return initialAlbumId
    // 静态构建时服务端拿不到 ?id=，客户端自己读（旧 /photo-wall?id= 链接继续有效）
    try {
      return new URLSearchParams(window.location.search).get('id') || ''
    } catch {
      return ''
    }
  })
  const [viewMode, setViewMode] = useState<GalleryViewMode>('timeline')
  const [reversed, setReversed] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY) as GalleryViewMode | null
      if (saved && VIEW_MODES.some((m) => m.id === saved)) setViewMode(saved)
    } catch {
      // ignore storage errors
    }
  }, [])

  // 选中相册不存在（首次进入/被删）时落到第一个
  const selectedAlbum = albums.find((a) => a.id === selectedAlbumId) || albums[0]

  const selectAlbum = (id: string) => {
    setSelectedAlbumId(id)
    setActiveIndex(null)
    // 同步地址栏，刷新/分享仍停在同一相册
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('id', id)
      window.history.replaceState(null, '', url)
    } catch {
      // ignore
    }
  }

  const handleChangeViewMode = (mode: GalleryViewMode) => {
    setViewMode(mode)
    setActiveIndex(null)
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode)
    } catch {
      // ignore storage errors
    }
  }

  const items = useMemo<FlatPhoto[]>(() => {
    if (!selectedAlbum) return []
    const flat = flattenAlbum(selectedAlbum)
    return reversed ? [...flat].reverse() : flat
  }, [selectedAlbum, reversed])

  const handleDeletePhoto = async (item: FlatPhoto) => {
    if (
      await confirmDialog({
        title: `删除「${item.title || '这张照片'}」？`,
        description: '删除后需点「保存」才同步到仓库，保存前刷新页面可恢复。',
        confirmText: '删除',
        danger: true,
      })
    ) {
      deletePhoto(item.albumId, item.photoIndex)
    }
  }

  const handleUpdateDescription = (item: FlatPhoto, description: string) => {
    updatePhoto(item.albumId, item.photoIndex, { ...item.photo, description })
  }

  const handleDeleteAlbum = async () => {
    if (!selectedAlbum) return
    if (
      await confirmDialog({
        title: `删除相册「${selectedAlbum.event || selectedAlbum.title || '未命名'}」？`,
        description: '相册及其所有照片将被删除，点「保存」后同步到仓库。',
        confirmText: '删除',
        danger: true,
      })
    ) {
      deleteAlbum(selectedAlbum.id)
      setSelectedAlbumId('')
    }
  }

  const chipClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition-all sm:px-3.5 ${
      active
        ? 'border-primary bg-primary text-primary-content shadow-sm'
        : 'border-base-200 bg-base-100/80 text-base-content/65 backdrop-blur-md hover:text-base-content'
    }`

  if (albums.length === 0) {
    return (
      <div className="py-20 text-center text-base-content/40">
        <Camera className="mx-auto mb-4 h-16 w-16 opacity-20" />
        <p className="text-lg">还没有相册</p>
        <p className="mt-1 text-sm">点击上方「编辑相册」开始记录美好瞬间</p>
      </div>
    )
  }

  const isScatter = viewMode === 'scatter'
  const resetKey = `${selectedAlbum?.id}|${viewMode}|${reversed}|${items.length}|${items[0]?.url ?? ''}`
  const viewProps = {
    items,
    resetKey,
    isEditMode,
    onOpenIndex: setActiveIndex,
    onDelete: handleDeletePhoto,
    onUpdateDescription: handleUpdateDescription,
  }

  return (
    <>
      <div className={isScatter ? 'pointer-events-none relative z-40 pb-4' : 'pb-16'}>
        {/* 工具栏：视图切换 + 相册 chips + 张数/顺序 */}
        <div className="mb-6 flex flex-wrap items-center gap-2 sm:mb-8 sm:gap-3">
          <div className="scrollbar-none pointer-events-auto inline-flex max-w-full items-center gap-1 justify-self-start overflow-x-auto rounded-full border border-base-200 bg-base-100/80 p-1 backdrop-blur-md">
            {VIEW_MODES.map((mode) => {
              const Icon = mode.icon
              const isActive = viewMode === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChangeViewMode(mode.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 ${
                    isActive ? 'text-primary-content' : 'text-base-content/60 hover:text-base-content'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="album-view-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary shadow-sm"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{mode.label}</span>
                </button>
              )
            })}
          </div>

          <div className="scrollbar-none pointer-events-auto order-3 flex basis-full flex-nowrap items-center justify-start gap-2 overflow-x-auto pb-0.5 lg:justify-center">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => selectAlbum(album.id)}
                className={chipClass(selectedAlbum?.id === album.id)}
              >
                {album.icon && !album.icon.includes(':') ? (
                  <span className="shrink-0">{album.icon}</span>
                ) : (
                  <Images className="h-3.5 w-3.5 shrink-0" />
                )}
                {album.event || album.title || '未命名'}
              </button>
            ))}
            {isEditMode && selectedAlbum && (
              <>
                <button type="button" onClick={() => openAdmin(selectedAlbum.id)} className={chipClass(false)}>
                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                  编辑相册
                </button>
                <button type="button" onClick={handleDeleteAlbum} className={chipClass(false)}>
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  删除相册
                </button>
              </>
            )}
          </div>

          <div className="scrollbar-none pointer-events-auto ml-auto flex max-w-full flex-nowrap items-center gap-2 overflow-x-auto pb-0.5">
            <span className="ml-1 shrink-0 whitespace-nowrap text-xs tabular-nums text-base-content/55">
              共 {items.length} 张
            </span>
            {!isScatter && (
              <button
                type="button"
                onClick={() => setReversed((prev) => !prev)}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-base-200 bg-base-100/80 px-3 py-1.5 text-xs text-base-content/65 backdrop-blur-sm transition-colors hover:text-base-content sm:px-3.5"
              >
                {reversed ? <ArrowUpNarrowWide className="h-3.5 w-3.5" /> : <ArrowDownWideNarrow className="h-3.5 w-3.5" />}
                <span>{reversed ? '倒序' : '正序'}</span>
              </button>
            )}
          </div>
        </div>

        {selectedAlbum && (selectedAlbum.title || selectedAlbum.description) && !isScatter && (
          <div className="mb-6 text-center">
            {selectedAlbum.title && <p className="text-base font-medium text-base-content/80">{selectedAlbum.title}</p>}
            {selectedAlbum.description && (
              <p className="mt-1 text-sm text-base-content/55">{selectedAlbum.description}</p>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex items-center justify-center pb-24 pt-10 text-center text-sm text-base-content/55">
            这个相册还没有照片，编辑模式下在「编辑相册」里添加。
          </div>
        ) : (
          <>
            {viewMode === 'timeline' && <TimelineView {...viewProps} />}
            {viewMode === 'masonry' && <MasonryView {...viewProps} />}
            {viewMode === 'justified' && <JustifiedView {...viewProps} />}
          </>
        )}
      </div>

      {isScatter && items.length > 0 && (
        <ScatterView items={items} isEditMode={isEditMode} onOpenIndex={setActiveIndex} onDelete={handleDeletePhoto} />
      )}

      <PhotoLightbox
        items={items}
        activeIndex={activeIndex}
        isEditMode={isEditMode}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={setActiveIndex}
        onDelete={handleDeletePhoto}
      />
    </>
  )
}
