import { ChevronDown } from 'lucide-react'
import { motion } from 'motion/react'
import { CoverSection } from './sections/cover-section'
import { MetaSection } from './sections/meta-section'
import { ImagesSection } from './sections/images-section'
import { ANIMATION_DELAY, INIT_DELAY } from '@/consts'
import type { ReactNode } from 'react'

type WriteSidebarProps = {
	categories?: string[]
}

export function WriteSidebar({ categories = [] }: WriteSidebarProps) {
	const sections: { title: string; node: ReactNode }[] = [
		{ title: '封面', node: <CoverSection /> },
		{ title: '文章设置', node: <MetaSection categories={categories} /> },
		{ title: '图片', node: <ImagesSection /> }
	]
	return (
		<div className='w-full max-w-[320px] shrink-0 space-y-6 md:w-[320px]'>
			{sections.map(({ title, node }, index) => (
				<motion.details
					key={title}
					open={index === 0}
					initial={{ opacity: 0, scale: 0.96 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ delay: INIT_DELAY + ANIMATION_DELAY * index }}
					className='write-card group/sidebar relative p-0'>
					<summary className='flex cursor-pointer list-none items-center justify-between rounded-full px-5 py-4 text-sm font-medium select-none [&::-webkit-details-marker]:hidden'>
						{title}
						<ChevronDown aria-hidden size={16} className='text-base-content/60 transition-transform group-open/sidebar:rotate-180' />
					</summary>
					<div className='px-5 pb-5'>{node}</div>
				</motion.details>
			))}
		</div>
	)
}
