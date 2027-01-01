import type { AlbumItem, Photo } from '@/data/albums'

/** 展平后的一张照片：视图与灯箱共用，编辑操作靠 albumId + photoIndex 回到数据 */
export interface FlatPhoto {
  url: string
  albumId: string
  photoIndex: number
  photo: Photo
  title?: string
  description?: string
  /** 相册日期（照片本身没有单独日期） */
  date?: string
  variant: Photo['variant']
}

export const VARIANT_RATIO: Record<string, number> = {
  '1x1': 1,
  '4x3': 4 / 3,
  '4x5': 4 / 5,
  '9x16': 9 / 16,
}

export function flattenAlbum(album: AlbumItem): FlatPhoto[] {
  return (album.photos || [])
    .map((photo, photoIndex) => ({
      url: photo.src,
      albumId: album.id,
      photoIndex,
      photo,
      title: photo.title,
      description: photo.description,
      date: photo.date || album.date,
      variant: photo.variant || '1x1',
    }))
    .filter((item) => item.url)
}

/** 照片稳定标识（改日期后数组下标不变，定位/高亮靠它找卡） */
export const photoKey = (item: FlatPhoto) => `${item.albumId}::${item.photoIndex}`

/** 改时间后要跟过去定位的照片（nonce 保证同一张反复改也触发） */
export interface LocateTarget {
  key: string
  nonce: number
}

/**
 * 顺序以时间为准：按生效日期（单图 date 优先、无 date 用相册日期兜底）排序，
 * 同日保持数组原顺序（存量照片多为同日，视觉不变）；倒序只反转时间方向。
 * 改单图/相册日期即改位置，不做手动拖拽排序。
 */
export function sortByDate(items: FlatPhoto[], reversed: boolean): FlatPhoto[] {
  const dir = reversed ? -1 : 1
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const da = a.item.date || ''
      const db = b.item.date || ''
      if (da !== db) return (da < db ? -1 : 1) * dir
      return a.index - b.index
    })
    .map(({ item }) => item)
}

/** 从日期串派生年份（年份筛选用），无效日期返回 null */
export const getYear = (date?: string): string | null => {
  if (!date) return null
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? null : String(d.getFullYear())
}

export const formatShortDate = (date?: string) => {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return date
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}.${month}.${day}`
}
