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
import { useAlbumStore } from '@/stores/album-store'
import { AppToaster } from '../../components/app-toaster'
import { generateAlbumId, type AlbumItem, type Photo } from '@/data/albums'
import { detectVariantFromUrl } from '@/lib/photo-utils'
import AlbumDialog, { type AlbumDialogState } from './album-dialog'
import UploadDialog, { type UploadSubmitPayload } from './upload-dialog'
import { flattenAlbum, getYear, type FlatPhoto } from './types'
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
 * 编辑逻辑照 2025-blog：chips 旁新建/改名/删相册（主题弹窗+校验）、上传弹窗选/建相册、
 * 删图即时生效、取消编辑整体恢复；数据与保存走原有 album-store / .pem 链路，
 * 相册信息（日期/图标/排序等 RyuChan 字段）仍进 AlbumAdmin 面板。
 */
export default function AlbumGallery({ initialAlbumId }: Props) {
  const {
    albums, isEditMode, openAdmin, addAlbum, updateAlbum, deleteAlbum, deletePhoto, updatePhoto,
    addPhotos, addPendingPhoto, uploadOpen, setUploadOpen,
  } = useAlbumStore()
  const [albumDialog, setAlbumDialog] = useState<AlbumDialogState>(null)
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
  const [selectedYear, setSelectedYear] = useState<string>('all')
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
    setSelectedYear('all')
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

  // 年份口径：照片无单图日期时用相册日期派生（photo.date 优先，见 flattenAlbum）。
  // 年份列表取全部相册，选中某年时跨相册展示该年照片；「全部」回到当前相册。
  const years = useMemo(() => {
    const set = new Set<string>()
    albums.forEach((album) =>
      flattenAlbum(album).forEach((item) => {
        const y = getYear(item.date)
        if (y) set.add(y)
      }),
    )
    return Array.from(set).sort((a, b) => Number(b) - Number(a))
  }, [albums])

  const items = useMemo<FlatPhoto[]>(() => {
    const flat =
      selectedYear === 'all'
        ? selectedAlbum
          ? flattenAlbum(selectedAlbum)
          : []
        : albums.flatMap((album) => flattenAlbum(album)).filter((item) => getYear(item.date) === selectedYear)
    return reversed ? [...flat].reverse() : flat
  }, [albums, selectedAlbum, selectedYear, reversed])

  const selectYear = (year: string) => {
    setSelectedYear(year)
    setActiveIndex(null)
  }

  // 照 2025-blog：删图即时生效不二次确认，取消编辑可整体恢复，保存后才同步仓库
  const handleDeletePhoto = (item: FlatPhoto) => {
    deletePhoto(item.albumId, item.photoIndex)
  }

  const handleUpdateDescription = (item: FlatPhoto, description: string) => {
    updatePhoto(item.albumId, item.photoIndex, { ...item.photo, description })
  }

  const albumName = (album: AlbumItem) => album.event || album.title || '未命名'

  const handleCreateAlbum = (name: string) => {
    const album: AlbumItem = {
      id: generateAlbumId(),
      date: new Date().toISOString().split('T')[0],
      event: name,
      title: '',
      description: '',
      icon: '📷',
      photos: [],
    }
    addAlbum(album)
    selectAlbum(album.id)
  }

  const handleRenameAlbum = (albumId: string, name: string) => {
    const album = albums.find((a) => a.id === albumId)
    if (album) updateAlbum(albumId, { ...album, event: name })
  }

  // 删除相册连同其中照片一并删除（保存后生效，取消编辑可恢复）
  const handleDeleteAlbum = (albumId: string) => {
    deleteAlbum(albumId)
    const remaining = albums.filter((a) => a.id !== albumId)
    if (remaining[0]) selectAlbum(remaining[0].id)
    else setSelectedAlbumId('')
  }

  // 上传：可归入已有相册或当场新建（新建后切到该相册方便确认），描述应用于本次所有图片
  const handleUploadSubmit = async ({ images, description, albumId, newAlbumName }: UploadSubmitPayload) => {
    let targetAlbumId = albumId
    if (newAlbumName) {
      const album: AlbumItem = {
        id: generateAlbumId(),
        date: new Date().toISOString().split('T')[0],
        event: newAlbumName,
        title: '',
        description: '',
        icon: '📷',
        photos: [],
      }
      addAlbum(album)
      targetAlbumId = album.id
    }
    selectAlbum(targetAlbumId)

    const target = useAlbumStore.getState().albums.find((a) => a.id === targetAlbumId)
    const startIndex = target?.photos?.length ?? 0
    const today = new Date().toISOString().split('T')[0]
    const desc = description.trim() || undefined

    // 限并发探比例（一次全读会把内存打爆）；blob 预览代替 dataURL
    const newPhotos: Photo[] = new Array(images.length)
    let cursor = 0
    const worker = async () => {
      while (cursor < images.length) {
        const i = cursor++
        const { file, previewUrl } = images[i]
        const variant = await detectVariantFromUrl(previewUrl)
        addPendingPhoto(`${targetAlbumId}::${startIndex + i}`, { file, previewUrl })
        newPhotos[i] = {
          src: previewUrl,
          variant,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: desc,
          date: today,
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, images.length) }, worker))
    addPhotos(targetAlbumId, newPhotos)
  }

  const editDialogs = (
    <>
      <AppToaster />
      <AlbumDialog
        state={albumDialog}
        existingNames={albums.map(albumName)}
        onClose={() => setAlbumDialog(null)}
        onCreate={handleCreateAlbum}
        onRename={handleRenameAlbum}
        onDelete={handleDeleteAlbum}
      />
      {uploadOpen && (
        <UploadDialog
          albums={albums}
          defaultAlbumId={selectedAlbum?.id ?? ''}
          onClose={() => setUploadOpen(false)}
          onSubmit={handleUploadSubmit}
        />
      )}
    </>
  )

  const chipClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs transition-all sm:px-3 ${
      active
        ? 'border-primary bg-primary text-primary-content shadow-sm'
        : 'border-base-200 bg-base-100/80 text-base-content/65 backdrop-blur-md hover:text-base-content'
    }`

  if (albums.length === 0) {
    return (
      <>
        <div className="py-20 text-center text-base-content/40">
          <Camera className="mx-auto mb-4 h-16 w-16 opacity-20" />
          <p className="text-lg">还没有相册</p>
          <p className="mt-1 text-sm">
            {isEditMode ? '新建一个相册，或点「上传」时当场新建。' : '点击右上角「编辑」后即可开始上传。'}
          </p>
          {isEditMode && (
            <button type="button" onClick={() => setAlbumDialog({ kind: 'create' })} className={`${chipClass(false)} mt-4`}>
              ＋ 新建相册
            </button>
          )}
        </div>
        {editDialogs}
      </>
    )
  }

  const isScatter = viewMode === 'scatter'
  const resetKey = `${selectedAlbum?.id}|${selectedYear}|${viewMode}|${reversed}|${items.length}|${items[0]?.url ?? ''}`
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
      <div className="pb-16">
        {/* 工具栏一行：视图切换左 / 相册 chips 中 / 年份筛选+张数+顺序右；
            窄屏整行横滑不折行，桌面 chips 区可收缩横滑居中（z-40 恒在散落舞台之上） */}
        <div className="scrollbar-none relative z-40 mb-6 flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 sm:mb-8 sm:gap-3 lg:overflow-visible">
          <div className="scrollbar-none inline-flex shrink-0 items-center gap-1 overflow-x-auto rounded-full border border-base-200 bg-base-100/80 p-1 backdrop-blur-md">
            {VIEW_MODES.map((mode) => {
              const Icon = mode.icon
              const isActive = viewMode === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChangeViewMode(mode.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 ${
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

          <div className="scrollbar-none flex flex-none flex-nowrap items-center gap-2 lg:min-w-0 lg:flex-1 lg:overflow-x-auto">
            {/* mx-auto+w-max：装得下时居中，装不下时从左端开始横滑（justify-center 会截断左侧够不着） */}
            <div className="flex w-max flex-nowrap items-center gap-2 lg:mx-auto">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => selectAlbum(album.id)}
                className={chipClass(selectedYear === 'all' && selectedAlbum?.id === album.id)}
              >
                {album.icon && !album.icon.includes(':') ? (
                  <span className="shrink-0">{album.icon}</span>
                ) : (
                  <Images className="h-3.5 w-3.5 shrink-0" />
                )}
                {album.event || album.title || '未命名'}
              </button>
            ))}
            {isEditMode && selectedYear === 'all' && selectedAlbum && (
              <>
                <button type="button" onClick={() => setAlbumDialog({ kind: 'create' })} className={chipClass(false)}>
                  ＋ 新建相册
                </button>
                <button
                  type="button"
                  onClick={() => setAlbumDialog({ kind: 'rename', albumId: selectedAlbum.id, name: albumName(selectedAlbum) })}
                  className={chipClass(false)}
                >
                  改名
                </button>
                <button
                  type="button"
                  onClick={() => setAlbumDialog({ kind: 'delete', albumId: selectedAlbum.id, name: albumName(selectedAlbum) })}
                  className={chipClass(false)}
                >
                  删除相册
                </button>
                <button type="button" onClick={() => openAdmin(selectedAlbum.id)} className={chipClass(false)}>
                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                  相册信息
                </button>
              </>
            )}
            </div>
          </div>

          <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2 lg:ml-0">
            {years.length > 0 && (
              <>
                <button type="button" onClick={() => selectYear('all')} className={chipClass(selectedYear === 'all')}>
                  全部
                </button>
                {years.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => selectYear(year)}
                    className={`${chipClass(selectedYear === year)} tabular-nums`}
                  >
                    {year}
                  </button>
                ))}
              </>
            )}
            <span className="ml-1 shrink-0 whitespace-nowrap text-xs tabular-nums text-base-content/55">
              共 {items.length} 张
            </span>
            {!isScatter && (
              <button
                type="button"
                onClick={() => setReversed((prev) => !prev)}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-base-200 bg-base-100/80 px-2.5 py-1.5 text-xs text-base-content/65 backdrop-blur-sm transition-colors hover:text-base-content sm:px-3"
              >
                {reversed ? <ArrowUpNarrowWide className="h-3.5 w-3.5" /> : <ArrowDownWideNarrow className="h-3.5 w-3.5" />}
                <span>{reversed ? '倒序' : '正序'}</span>
              </button>
            )}
          </div>
        </div>

        {selectedYear === 'all' && selectedAlbum && (selectedAlbum.title || selectedAlbum.description) && !isScatter && (
          <div className="mb-6 text-center">
            {selectedAlbum.title && <p className="text-base font-medium text-base-content/80">{selectedAlbum.title}</p>}
            {selectedAlbum.description && (
              <p className="mt-1 text-sm text-base-content/55">{selectedAlbum.description}</p>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex items-center justify-center pb-24 pt-10 text-center text-sm text-base-content/55">
            {selectedYear === 'all' ? '这个相册还没有照片，编辑模式下点「上传」将归入当前相册。' : `${selectedYear} 年还没有照片。`}
          </div>
        ) : (
          <>
            {viewMode === 'timeline' && <TimelineView {...viewProps} />}
            {viewMode === 'masonry' && <MasonryView {...viewProps} />}
            {viewMode === 'justified' && <JustifiedView {...viewProps} />}
            {isScatter && (
              <ScatterView items={items} isEditMode={isEditMode} onOpenIndex={setActiveIndex} onDelete={handleDeletePhoto} />
            )}
          </>
        )}
      </div>

      {editDialogs}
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
