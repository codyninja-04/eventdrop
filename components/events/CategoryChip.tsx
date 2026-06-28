import { categoryMeta } from '@/lib/categories'

// Small coloured pill that names an event's category. Used on cards and detail.
export default function CategoryChip({
  category,
  size = 'md',
}: {
  category: string
  size?: 'sm' | 'md'
}) {
  const meta = categoryMeta(category)
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold ${pad}`}
      style={{ color: meta.hex, backgroundColor: `${meta.hex}1A` }}
    >
      <span>{meta.emoji}</span>
      {meta.label}
    </span>
  )
}
