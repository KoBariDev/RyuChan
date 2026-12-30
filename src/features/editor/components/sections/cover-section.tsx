'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useWriteStore } from '../../stores/write-store'

export function CoverSection() {
	const { images, setCover, cover, addFiles } = useWriteStore()
	const fileInputRef = useRef<HTMLInputElement>(null)
	const [urlInput, setUrlInput] = useState('')

	const coverPreviewUrl = cover ? (cover.type === 'url' ? cover.url : cover.previewUrl) : null

	const handleUrlSubmit = () => {
		if (!urlInput.trim()) return
		const trimmed = urlInput.trim()
		// Prevent blob: URLs from being set as cover — they won't work in production
		if (trimmed.startsWith('blob:')) {
			toast.error('blob: 链接仅限本地预览，请上传图片或使用远程 URL')
			return
		}
		setCover({
			id: Date.now().toString(),
			type: 'url',
			url: trimmed
		})
		setUrlInput('')
		toast.success('已设置封面')
	}

	const handleCoverDrop = async (e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault()

		// 处理从图片列表中拖入的情况
		const md = e.dataTransfer.getData('text/markdown') || e.dataTransfer.getData('text/plain') || ''
		const m = /!\[\]\(([^)]+)\)/.exec(md.trim())
		if (m) {
			const target = m[1]
			let foundItem

			if (target.startsWith('local-image:')) {
				const id = target.replace(/^local-image:/, '')
				foundItem = images.find(it => it.id === id)
			} else {
				foundItem = images.find(it => it.type === 'url' && it.url === target)
			}

			if (foundItem) {
				setCover(foundItem)
				toast.success('已设置封面')

				return
			}
		}

		// 处理直接拖入文件的情况
		const files = e.dataTransfer.files
		if (files && files.length > 0) {
			const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
			if (imageFiles.length === 0) {
				toast.error('请拖入图片文件')
				return
			}

			const resultImages = await addFiles(imageFiles as unknown as FileList)
			if (resultImages && resultImages.length > 0) {
				// 使用第一个图片作为封面
				setCover(resultImages[0])
				toast.success('已设置封面')
			}
			return
		}
	}

	const handleClickUpload = () => {
		fileInputRef.current?.click()
	}

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = e.target.files
		if (!files || files.length === 0) return

		const resultImages = await addFiles(files)
		if (resultImages && resultImages.length > 0) {
			// 使用第一个图片作为封面
			setCover(resultImages[0])
			toast.success('已设置封面')
		}

		// 重置 input 以便可以选择相同的文件
		e.target.value = ''
	}

	const handleClearCover = () => {
		setCover(null)
		toast.success('已清除封面')
	}

	return (
		<>
			<div className="flex items-center justify-between mb-3">
				{cover && (
					<button onClick={handleClearCover} className="text-xs text-base-content/40 hover:text-error">
						清除封面
					</button>
				)}
			</div>

			<input ref={fileInputRef} type='file' accept='image/*' className='hidden' onChange={handleFileChange} />
			<div
				className='bg-base-100/70 h-[150px] overflow-hidden rounded-3xl border'
				onDragOver={e => {
					e.preventDefault()
				}}
				onDrop={handleCoverDrop}>
				{!!coverPreviewUrl ? (
					<div className="group relative h-full w-full cursor-pointer" onClick={handleClickUpload}>
						<img src={coverPreviewUrl} alt='cover preview' className='h-full w-full rounded-2xl object-cover' />
						<div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
							<span className="text-sm text-white font-semibold">点击更换封面</span>
						</div>
					</div>
				) : (
					<div className='grid h-full w-full cursor-pointer place-items-center transition-colors hover:bg-base-100/70' onClick={handleClickUpload}>
						<span className='text-sm leading-none text-neutral-400'>点击或拖入图片上传封面</span>
					</div>
				)}
			</div>

			<div className="flex gap-2 mt-3">
				<input
					type="text"
					className="bg-base-100/70 min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
					placeholder="输入图片 URL"
					value={urlInput}
					onChange={e => setUrlInput(e.target.value)}
					onKeyDown={e => e.key === 'Enter' && handleUrlSubmit()}
				/>
				<button className="rounded-lg border border-base-200 bg-base-100/70 px-3 py-2 text-sm" onClick={handleUrlSubmit}>
					<span className="text-xs">OK</span>
				</button>
			</div>
		</>
	)
}
