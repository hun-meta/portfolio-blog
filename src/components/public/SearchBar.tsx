'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface SearchBarProps {
  onSearch?: (query: string) => void
  placeholder?: string
  className?: string
  debounceMs?: number
  value?: string
}

export default function SearchBar({
  onSearch,
  placeholder = 'Search projects...',
  className = '',
  debounceMs = 300,
  value: controlledValue,
}: SearchBarProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const inputRef = useRef<HTMLInputElement>(null)
  const [localValue, setLocalValue] = useState(controlledValue || searchParams?.get('q') || '')
  const [isSearching, setIsSearching] = useState(false)

  // Handle controlled/uncontrolled state
  const isControlled = controlledValue !== undefined
  const currentValue = isControlled ? controlledValue : localValue

  useEffect(() => {
    if (!isControlled) {
      setLocalValue(searchParams?.get('q') || '')
    }
  }, [searchParams, isControlled])

  useEffect(() => {
    if (isControlled) return

    const timeoutId = setTimeout(() => {
      if (localValue !== searchParams?.get('q')) {
        handleSearch(localValue)
      }
    }, debounceMs)

    return () => clearTimeout(timeoutId)
  }, [localValue, debounceMs, searchParams, isControlled])

  const handleSearch = (query: string) => {
    setIsSearching(true)

    // Update URL if no onSearch callback provided
    if (!onSearch) {
      const params = new URLSearchParams(searchParams?.toString() || '')

      if (query.trim()) {
        params.set('q', query.trim())
      } else {
        params.delete('q')
      }

      // Reset to first page when searching
      params.delete('page')

      router.push(`?${params.toString()}`)
    } else {
      onSearch(query.trim())
    }

    setTimeout(() => setIsSearching(false), 300)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSearch(currentValue)
  }

  const handleClear = () => {
    if (isControlled) {
      onSearch?.('')
    } else {
      setLocalValue('')
    }
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleClear()
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`relative ${className}`}>
      <div className="relative">
        {/* Search Icon */}
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg
            className={`h-5 w-5 text-gray-400 ${isSearching ? 'animate-spin' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isSearching ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            )}
          </svg>
        </div>

        {/* Search Input */}
        <input
          ref={inputRef}
          type="text"
          value={currentValue}
          onChange={(e) => {
            if (isControlled) {
              onSearch?.(e.target.value)
            } else {
              setLocalValue(e.target.value)
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
        />

        {/* Clear Button */}
        {currentValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
            title="Clear search"
          >
            <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Search Button (hidden but functional for accessibility) */}
        <button
          type="submit"
          className="sr-only"
          aria-label="Search"
        >
          Search
        </button>
      </div>

      {/* Search Results Count */}
      {currentValue && (
        <div className="mt-2 text-sm text-gray-600">
          {isSearching ? 'Searching...' : `Searching for "${currentValue}"`}
        </div>
      )}
    </form>
  )
}