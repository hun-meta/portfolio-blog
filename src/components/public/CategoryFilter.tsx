'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface CategoryOption {
  value: string
  label: string
  count?: number
}

interface CategoryFilterProps {
  categories: CategoryOption[]
  selectedCategory?: string
  onFilterChange?: (category: string) => void
  className?: string
}

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'web-app', label: 'Web Applications' },
  { value: 'mobile-app', label: 'Mobile Applications' },
  { value: 'api', label: 'APIs & Services' },
  { value: 'tool', label: 'Tools & Utilities' },
  { value: 'other', label: 'Other' },
]

export default function CategoryFilter({
  categories = CATEGORIES,
  selectedCategory,
  onFilterChange,
  className = '',
}: CategoryFilterProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = selectedCategory || searchParams?.get('category') || 'all'

  const handleCategoryChange = (category: string) => {
    // Update URL if no onFilterChange callback provided
    if (!onFilterChange) {
      const params = new URLSearchParams(searchParams?.toString() || '')

      if (category === 'all') {
        params.delete('category')
      } else {
        params.set('category', category)
      }

      // Reset to first page when filtering
      params.delete('page')

      router.push(`?${params.toString()}`)
    } else {
      onFilterChange(category)
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {categories.map((category) => {
        const isSelected = currentCategory === category.value
        const count = category.count

        return (
          <button
            key={category.value}
            onClick={() => handleCategoryChange(category.value)}
            className={`
              inline-flex items-center px-4 py-2 rounded-full text-sm font-medium transition-colors
              ${
                isSelected
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }
            `}
          >
            {category.label}
            {count !== undefined && (
              <span
                className={`
                  ml-2 px-2 py-0.5 rounded-full text-xs
                  ${isSelected ? 'bg-blue-700' : 'bg-gray-200 text-gray-600'}
                `}
              >
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}