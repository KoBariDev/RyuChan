'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import FolderPlus from 'lucide-react/dist/esm/icons/folder-plus'
import Plus from 'lucide-react/dist/esm/icons/plus'
import type { AlbumItem } from '@/data/albums'
import { validateAlbumName } from './album-dialog'

export interface UploadSubmitPayload {
  /** 已选文件与其预览地址（提交后预览地址归调用方管理，不再回收） */
  images: Array<{ file: File; previewUrl: string }>
  description: string
  albumId: string
  newAlbumName?: string
}

interface UploadDialogProps {
  albums: AlbumItem[]
  defaultAlbumId: string
  onClose: () => void
  onSubmit: (payload: UploadSubmitPayload) => void
}

/** 上传弹窗（照 2025-blog）：多选预览 + 归入已有相册或新建 + 本次统一描述 */
export default function UploadDialog({ albums, defaultAlbumId, onClose, onSubmit }: UploadDialogProps) {
  const [description, setDescription] = useState('')
  const [images, setImages] = useState<Array<{ file: File; previewUrl: string }>>([])
  const [albumId, setAlbumId] = useState(defaultAlbumId)
  const [isCreatingAlbum, setIsCreatingAlbum] = useState(albums.length === 0)
  const [newAlbumName, setNewAlbumName] = useState('')
  const [albumError, setAlbumError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const submittedRef = useRef(false)

  // 未提交就关闭时回收预览地址；提交后由相册数据持有
  useEffect(
    () => () => {
      if (!submittedRef.current) images.forEach((image) => URL.revokeObjectURL(image.previewUrl))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return
    if (files.some((file) => !file.type.startsWith('image/'))) {
      toast.error('请选择图片文件')
      return
    }
    // 继续添加是追加（2025-blog 原实现会替换已选，这里修正）
    setImages((prev) => [...prev, ...files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))])
  }

  const handleSubmit = () => {
    if (images.length === 0) {
      toast.error('请至少选择一张图片')
      return
    }
    if (isCreatingAlbum) {
      const message = validateAlbumName(newAlbumName, albums.map((a) => a.event || a.title || ''))
      if (message) {
        setAlbumError(message)
        return
      }
    }
    submittedRef.current = true
    onSubmit({
      images,
      description,
      albumId,
      newAlbumName: isCreatingAlbum ? newAlbumName.trim() : undefined,
    })
    onClose()
  }

  const inputClass =
    'w-full rounded-xl border border-base-200 bg-base-100 px-3 py-2 text-sm text-base-content outline-none transition-colors placeholder:text-base-content/40 focus:border-primary'
  const ghostBtnClass =
    'shrink-0 rounded-lg border border-base-200 bg-base-100 px-3 py-2 text-xs text-base-content/70 transition-colors hover:border-primary/50 hover:text-base-content'

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="上传图片">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-base-200 bg-base-100/95 p-6 text-base-content shadow-2xl backdrop-blur-xl">
        <div className="space-y-4">
          <h2 className="text-xl font-bold">上传图片</h2>

          <div>
            <label className="mb-2 block text-sm font-medium text-base-content/70">选择图片（可多选）</label>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />

            {images.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex h-32 cursor-pointer items-center justify-center rounded-xl border border-dashed border-base-300 bg-base-100 transition-colors hover:border-primary hover:bg-primary/10"
              >
                <div className="text-center">
                  <Plus className="mx-auto mb-1 h-8 w-8 text-base-content/50" />
                  <p className="text-xs text-base-content/50">点击选择图片</p>
                </div>
              </div>
            ) : (
              <>
                <div className="relative flex h-40 items-center justify-center overflow-visible rounded-xl bg-base-200/50">
                  {images.slice(0, 3).map((image, index) => (
                    <div
                      key={image.previewUrl}
                      className={`absolute h-32 w-44 overflow-hidden rounded-xl border-4 border-base-100 bg-base-100 shadow-xl transition-transform ${
                        index === 0 ? '-left-4 -translate-y-2 -rotate-6' : index === 1 ? 'z-20 rotate-1' : 'right-0 translate-y-2 rotate-6'
                      }`}
                    >
                      <img src={image.previewUrl} alt={`preview-${index}`} className="h-full w-full object-cover" />
                    </div>
                  ))}
                  {images.length > 3 && (
                    <div className="absolute -bottom-2 right-4 rounded-full bg-black/70 px-3 py-1 text-xs text-white shadow-lg">
                      共 {images.length} 张
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-base-content/55">已选择 {images.length} 张图片</span>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className={ghostBtnClass}>
                    继续添加
                  </button>
                </div>
              </>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-base-content/70">归入相册</label>
            {isCreatingAlbum ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={newAlbumName}
                  onChange={(e) => {
                    setNewAlbumName(e.target.value)
                    setAlbumError('')
                  }}
                  placeholder="新相册名称"
                  className={`${inputClass} min-w-0 flex-1`}
                />
                {albums.length > 0 && (
                  <button type="button" onClick={() => setIsCreatingAlbum(false)} className={ghostBtnClass}>
                    取消新建
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={`${inputClass} min-w-0 flex-1`}>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.event || album.title || '未命名'}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => setIsCreatingAlbum(true)} className={`${ghostBtnClass} flex items-center gap-1`}>
                  <FolderPlus className="h-3.5 w-3.5" />
                  新建相册
                </button>
              </div>
            )}
            {albumError && <p className="mt-2 text-xs text-error">{albumError}</p>}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-base-content/70">描述（可选，应用于本次所有图片）</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="这组图片的说明..."
              className={inputClass}
              rows={3}
            />
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content/65 transition-colors hover:text-base-content"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-content transition-opacity hover:opacity-90"
            >
              确认上传
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
