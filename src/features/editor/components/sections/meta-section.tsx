import { useWriteStore } from '../../stores/write-store'
import { TagInput } from '../ui/tag-input'
import { CustomSelect } from '../ui/custom-select'
import { useState } from 'react'

type MetaSectionProps = {
	categories?: string[]
}

export function MetaSection({ categories = [] }: MetaSectionProps) {
	const mode = useWriteStore(s => s.mode)
	const { form, updateForm } = useWriteStore()
	// 如果当前选中的分类不在预设列表中，且有值，则默认为自定义模式
	const [isCustomCategory, setIsCustomCategory] = useState(() => {
		if (form.categories.length === 0) return false
		// 如果有多个分类，或者是单个分类但不在预设列表中，则为自定义模式
		return form.categories.length > 1 || (form.categories.length === 1 && !categories.includes(form.categories[0]))
	})

	const categoryOptions = [
		...categories.map(c => ({ value: c, label: c })),
		{ value: '__custom__', label: '+ 自定义/多选...' }
	]

	return (
		<div className='space-y-3.5'>
			<div>
				<label className='text-base-content/60 mb-1.5 block text-xs font-medium'>链接标识（Slug）</label>
				<input
					type='text'
					placeholder='例如：my-first-post'
					className='w-full rounded-xl border bg-base-100/70 px-3 py-2 text-sm outline-none disabled:opacity-50'
					value={form.slug}
					disabled={mode === 'edit'}
					onChange={e => updateForm({ slug: e.target.value.toLowerCase() })}
				/>
			</div>
			<div>
				<label className='text-base-content/60 mb-1.5 block text-xs font-medium'>文章摘要</label>
				<textarea
					placeholder='为这篇文章写一段简短摘要'
					rows={2}
					className='w-full resize-none rounded-xl border bg-base-100/70 px-3 py-2 text-sm outline-none'
					value={form.summary}
					onChange={e => updateForm({ summary: e.target.value })}
				/>
			</div>

				<div className="text-base-content/60 mb-1.5 block text-xs font-medium">Badge</div>
				<input
					placeholder='Pin - 置顶文章（可选）'
					className='w-full rounded-xl border bg-base-100/70 px-3 py-2 text-sm outline-none'
					value={form.badge || ''}
					onChange={e => updateForm({ badge: e.target.value })}
				/>

				<div className="text-base-content/60 mb-1.5 block text-xs font-medium">文件格式</div>
				<CustomSelect
					value={form.fileFormat}
					onChange={value => updateForm({ fileFormat: value as 'md' | 'mdx' })}
					options={[
						{ value: 'md', label: 'Markdown (.md)' },
						{ value: 'mdx', label: 'MDX (.mdx)' }
					]}
					placeholder="选择文件格式"
				/>

				<div className="text-base-content/60 mb-1.5 block text-xs font-medium">标签</div>
				<TagInput tags={form.tags} onChange={tags => updateForm({ tags })} />

				<div className="text-base-content/60 mb-1.5 block text-xs font-medium">分类</div>
				{categories.length > 0 && !isCustomCategory ? (
					<CustomSelect
						value={categories.includes(form.categories[0]) ? form.categories[0] : ''}
						onChange={val => {
							if (val === '__custom__') {
								setIsCustomCategory(true)
							} else {
								updateForm({ categories: [val] })
							}
						}}
						options={categoryOptions}
						placeholder="选择分类..."
					/>
				) : (
					<div className="space-y-1">
						<TagInput tags={form.categories} onChange={categories => updateForm({ categories })} />
						{categories.length > 0 && (
							<button
								onClick={() => setIsCustomCategory(false)}
								className="text-xs text-primary hover:underline"
							>
								返回选择已有分类
							</button>
						)}
					</div>
				)}

				<div>
					<label className='text-base-content/60 mb-1.5 block text-xs font-medium'>发布时间</label>
					<input
					type='datetime-local'
					placeholder='日期'
					className='w-full rounded-xl border bg-base-100/70 px-3 py-2 text-sm outline-none'
					value={form.date}
					onChange={e => {
						updateForm({ date: e.target.value })
					}}
					/>
				</div>

				<div className='flex items-center justify-between gap-3 rounded-xl border border-base-200 bg-base-100/70 px-3.5 py-2.5'>
					<input
						type='checkbox'
						id='hidden-check'
						checked={form.hidden || false}
						onChange={e => updateForm({ hidden: e.target.checked })}
						className='toggle toggle-primary toggle-sm order-2'
					/>
					<div>
						<label htmlFor='hidden-check' className='block cursor-pointer text-xs font-medium select-none'>隐藏文章</label>
						<div className='text-base-content/60 text-[11px]'>仅导入密钥后可见</div>
					</div>
				</div>
		</div>
	)
}
