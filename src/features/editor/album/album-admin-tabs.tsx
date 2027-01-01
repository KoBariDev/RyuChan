import ChevronUp from 'lucide-react/dist/esm/icons/chevron-up';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';
import Link from 'lucide-react/dist/esm/icons/link';
import Camera from 'lucide-react/dist/esm/icons/camera';
import { AdminThumbnail, VARIANT_LABELS, VARIANT_OPTIONS } from './album-admin-shared'
import { detectVariant } from '@/lib/photo-utils'
import type { Photo } from '@/data/albums'

/** 相册信息 / 照片两个标签页（原 AlbumAdmin 内 JSX，机械抽出；ctx 为 AlbumAdmin 传入的状态） */
export function AlbumInfoTab(ctx: any) {
  const { album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, handleAddUrl, updatePhoto, reorderPhotos, setIconResults, setIconQuery, addPendingPhoto } = ctx
  return (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                        子标题
                      </label>
                      <input
                        type="text"
                        value={album.title}
                        onChange={(e) => updateField('title', e.target.value)}
                        disabled={!canEdit}
                        className="input input-bordered w-full"
                        placeholder="如：青岛海滨"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                          日期
                        </label>
                        <input
                          type="date"
                          value={album.date}
                          onChange={(e) => updateField('date', e.target.value)}
                          disabled={!canEdit}
                          className="input input-bordered w-full"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                          图标（Emoji 或 Iconify）
                        </label>
                        <input
                          type="text"
                          value={album.icon || ''}
                          onChange={(e) => { updateField('icon', e.target.value); setIconResults([]) }}
                          disabled={!canEdit}
                          className="input input-bordered w-full"
                          placeholder="🌊 或 lucide:camera"
                        />
                        <div className="relative mt-1.5">
                          <input
                            type="text"
                            value={iconQuery}
                            onChange={(e) => handleIconInput(e.target.value)}
                            disabled={!canEdit}
                            className="input input-sm input-bordered w-full bg-base-100 pr-8"
                            placeholder="搜索矢量图标..."
                          />
                          {iconSearching && <span className="absolute right-3 top-1/2 -translate-y-1/2 loading loading-spinner loading-xs text-primary" />}
                        </div>
                        {iconResults.length > 0 && (
                          <div className="grid grid-cols-6 gap-1.5 mt-2 max-h-32 overflow-y-auto p-1">
                            {iconResults.map((ic: any) => {
                              const ci = ic.indexOf(':')
                              const p = ic.slice(0, ci)
                              const n = ic.slice(ci + 1)
                              return (
                                <button key={ic} type="button"
                                  onClick={() => { updateField('icon', ic); setIconResults([]); setIconQuery('') }}
                                  className="flex flex-col items-center gap-0.5 p-1.5 rounded-lg border bg-base-100 border-base-200 hover:border-primary/30 hover:bg-primary/5 transition-colors">
                                  <object data={`https://api.iconify.design/${p}/${n}.svg?width=20&height=20`} type="image/svg+xml" className="w-5 h-5 pointer-events-none" aria-label={ic}>
                                    <span className="w-5 h-5" />
                                  </object>
                                  <span className="text-[9px] text-base-content/40 truncate w-full text-center">{n}</span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
  )
}

export function AlbumPhotosTab(ctx: any) {
  const { album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, handleAddUrl, updatePhoto, reorderPhotos, setIconResults, setIconQuery, addPendingPhoto } = ctx
  return (
                  <div className="space-y-6">
                    {/* URL 添加（文件上传走工具栏「上传」弹窗，这里只留独有的 URL 批量添加） */}
                    <div className="rounded-2xl border border-base-200 bg-base-200/30 p-4">
                      <p className="mb-3 text-xs text-base-content/50">通过 URL 添加（一行一个，批量粘贴）</p>
                      <div className="flex gap-2 items-stretch">
                        <textarea
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
                          className="textarea textarea-bordered textarea-sm flex-1 h-[40px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleAddUrl()
                            }
                          }}
                        />
                        <button
                          onClick={handleAddUrl}
                          disabled={!urlInput.trim()}
                          className="btn btn-sm btn-primary h-auto"
                        >
                          <Link className="w-4 h-4" />
                          添加
                        </button>
                      </div>
                    </div>

                      {/* Photo list */}
                      {photos.length > 0 ? (
                        <div className="mt-4 space-y-3">
                          {photos.slice(0, visiblePhotoCount).map((photo: any, idx: number) => (
                            <div
                              key={`${photo.src}-${idx}`}
                              className="flex items-center gap-3 bg-base-200/50 rounded-xl p-3 border border-base-200 hover:border-base-300 transition-colors group h-[130px]"
                            >
                              {/* Thumbnail */}
                              <AdminThumbnail
                                src={photo.src}
                                alt={photo.title || ''}
                                onLoadDimensions={(w, h) => {
                                  if (!canEdit) return
                                  const realVariant = detectVariant(w, h)
                                  if (realVariant !== photo.variant) {
                                    updatePhoto(album.id, idx, { ...photo, variant: realVariant })
                                  }
                                }}
                              />

                              {/* Edit fields */}
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={photo.title || ''}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, title: e.target.value })
                                    }
                                    placeholder="照片标题"
                                    className="bg-transparent text-base font-semibold outline-none border-b border-transparent hover:border-primary/30 focus:border-primary w-full transition-colors"
                                  />
                                  <select
                                    value={photo.variant}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, variant: e.target.value as Photo['variant'] })
                                    }
                                    className="text-sm font-medium bg-base-300/50 rounded px-2 py-1 border-0 outline-none cursor-pointer"
                                  >
                                    {VARIANT_OPTIONS.map((v) => (
                                      <option key={v} value={v}>{VARIANT_LABELS[v]}</option>
                                    ))}
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={photo.description || ''}
                                  onChange={(e) =>
                                    canEdit && updatePhoto(album.id, idx, { ...photo, description: e.target.value })
                                  }
                                  placeholder="照片描述（可选）"
                                  className="bg-transparent text-sm text-base-content/60 font-medium outline-none border-b border-transparent hover:border-primary/30 focus:border-primary w-full transition-colors"
                                />

                                {/* Source URL */}
                                <div className="text-sm font-medium mt-2 space-y-1.5">
                                  <input
                                    type="text"
                                    value={photo.src}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, src: e.target.value })
                                    }
                                    placeholder="图片 URL"
                                    className="input input-xs input-bordered w-full text-xs"
                                  />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0]
                                      if (!f || !canEdit) return
                                      const previewUrl = URL.createObjectURL(f)
                                      updatePhoto(album.id, idx, { ...photo, src: previewUrl })
                                      // Track file for GitHub upload
                                      const key = `${album.id}::${idx}`
                                      addPendingPhoto(key, { file: f, previewUrl })
                                    }}
                                    className="text-xs"
                                  />
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex flex-col items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => idx > 0 && reorderPhotos(album.id, idx, idx - 1)}
                                  disabled={idx === 0}
                                  className="btn btn-sm btn-ghost text-base-content/30 hover:text-base-content disabled:opacity-10"
                                  title="上移"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => idx < photos.length - 1 && reorderPhotos(album.id, idx, idx + 1)}
                                  disabled={idx === photos.length - 1}
                                  className="btn btn-sm btn-ghost text-base-content/30 hover:text-base-content disabled:opacity-10"
                                  title="下移"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                          {visiblePhotoCount < photos.length && (
                            <button
                              className="btn btn-sm btn-outline w-full"
                              onClick={() => setVisiblePhotoCount((c: any) => c + 30)}
                            >
                              显示更多（{visiblePhotoCount} / {photos.length}）
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-16 text-base-content/20">
                          <Camera className="w-16 h-16 mx-auto mb-3 opacity-20" />
                          <p className="text-lg">暂无照片</p>
                          <p className="text-sm mt-1">用上方 URL 添加，或工具栏「上传」</p>
                        </div>
                      )}

                      {photos.length > 0 && (
                        <p className="text-xs text-base-content/30 text-center">
                          共 {photos.length} 张照片 · 拖拽排序可通过上下箭头调整
                        </p>
                      )}
                  </div>
  )
}
