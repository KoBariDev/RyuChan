'use client'

import { useRef, useState } from 'react'
import { useWriteStore } from '../../stores/write-store'

export function ImagesSection() {
	const { images, cover, addUrlImage, addFiles, deleteImage } = useWriteStore()
	const [urlInput, setUrlInput] = useState<string>('')
	const fileInputRef = useRef<HTMLInputElement>(null)

	const coverId = cover?.id ?? null

	return (
		<>

			<div className='mt-3 flex items-center gap-2'>
				<input
					type='text'
					placeholder='https://...'
					className='bg-base-100/70 min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none'
					value={urlInput}
					onChange={e => setUrlInput(e.target.value)}
				/>
				<button
					className='shrink-0 rounded-lg border border-base-200 bg-base-100/70 px-3 py-2 text-sm'
					onClick={() => {
						const v = urlInput.trim()
						if (!v) return
						addUrlImage(v)
						setUrlInput('')
					}}>
					添加
				</button>
			</div>

			<input
				ref={fileInputRef}
				type='file'
				accept='image/*'
				multiple
				className='hidden'
				onChange={e => {
					const files = e.target.files
					if (files && files.length > 0) {
						addFiles(files)
					}
					if (e.currentTarget) e.currentTarget.value = ''
				}}
			/>

			<div className='mt-3 grid grid-cols-4 gap-2 max-h-[200px] overflow-y-auto'>
				{/* plus tile */}
				<div
					className='group bg-base-100/70 hover:bg-base-content/10 relative grid aspect-square cursor-pointer place-items-center rounded-lg border'
					onClick={() => fileInputRef.current?.click()}
					onDragOver={e => {
						e.preventDefault()
					}}
					onDrop={e => {
						e.preventDefault()
						const files = e.dataTransfer.files
						if (files && files.length) addFiles(files)
					}}>
					<span className='text-2xl leading-none text-neutral-400'>+</span>
				</div>

				{images.map(item => {
					const isUrl = item.type === 'url'
					const src = isUrl ? item.url : item.previewUrl
					const markdown = isUrl ? `![](${item.url})` : `![](local-image:${item.id})`
					const isCover = coverId === item.id

					return (
						<div
							key={item.id}
							className={`group relative aspect-square overflow-hidden rounded-lg border border-base-200 bg-base-100/70 text-xs ${isCover ? 'ring-2 ring-blue-500' : ''}`}>
							<img
								src={src}
								className='h-full w-full object-cover'
								draggable
								onDragStart={e => {
									e.dataTransfer.setData('text/plain', markdown)
									e.dataTransfer.setData('text/markdown', markdown)
								}}
							/>
							{isCover && <div className='absolute top-1 left-1 rounded-md bg-blue-500 px-1.5 py-0.5 text-white shadow'>封面</div>}
							<div className='absolute top-1 right-1 hidden group-hover:flex'>
								<button type='button' className='rounded-md bg-base-100/70 px-1.5 py-0.5 shadow transition hover:brightness-105' onClick={() => deleteImage(item.id)}>
									×
								</button>
							</div>
						</div>
					)
				})}
			</div>
		</>
	)
}
