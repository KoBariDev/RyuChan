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
