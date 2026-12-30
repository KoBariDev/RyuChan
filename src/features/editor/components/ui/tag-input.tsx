import { useState } from 'react'
import { X } from 'lucide-react'

type TagInputProps = {
	tags: string[]
	onChange: (tags: string[]) => void
}

export function TagInput({ tags, onChange }: TagInputProps) {
	const [tagInput, setTagInput] = useState<string>('')

	const handleAddTag = () => {
		if (tagInput.trim() && !tags.includes(tagInput.trim())) {
			onChange([...tags, tagInput.trim()])
			setTagInput('')
		}
	}

	const handleRemoveTag = (index: number) => {
		onChange(tags.filter((_, i) => i !== index))
	}

	return (
		<div className='w-full rounded-xl border bg-base-100/70 px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all focus-within:border-primary/50'>
			<div className='flex flex-wrap items-center gap-1.5'>
				{tags.map((tag, index) => (
					<span key={index} className='bg-primary/10 text-primary inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium'>
						#{tag}
						<button type='button' onClick={() => handleRemoveTag(index)} className='hover:text-error transition-colors' aria-label={`删除标签 ${tag}`}>
							<X className='h-3 w-3' />
						</button>
					</span>
				))}
				<input
					type='text'
					placeholder='添加标签（按回车）'
					className='placeholder:text-base-content/40 min-w-[110px] flex-1 bg-transparent py-0.5 text-sm outline-none'
					value={tagInput}
					onChange={e => setTagInput(e.target.value)}
					onKeyDown={e => {
						if (e.key === 'Enter') {
							e.preventDefault()
							handleAddTag()
						}
					}}
				/>
			</div>
		</div>
	)
}
