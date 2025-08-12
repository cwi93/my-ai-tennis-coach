"use client"

import { X } from "lucide-react"

const TENNIS_TAGS = [
  "forehand",
  "backhand", 
  "serve",
  "volley",
  "lob",
  "dropshot",
  "smash",
  "footwork"
] as const

export type TennisTag = typeof TENNIS_TAGS[number]

interface TagSelectorProps {
  selectedTags: string[]
  onTagsChange: (tags: string[]) => void
  className?: string
}

export function TagSelector({ selectedTags, onTagsChange, className = "" }: TagSelectorProps) {
  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter(t => t !== tag))
    } else {
      onTagsChange([...selectedTags, tag])
    }
  }

  const removeTag = (tag: string) => {
    onTagsChange(selectedTags.filter(t => t !== tag))
  }

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Tennis Techniques
      </label>
      
      {/* Selected Tags Display */}
      {selectedTags.length > 0 && (
        <div className="mb-3">
          <div className="flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-blue-200 focus:outline-none focus:bg-blue-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tag Selection Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TENNIS_TAGS.map((tag) => {
          const isSelected = selectedTags.includes(tag)
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3 py-2 text-sm font-medium rounded-md border transition-colors ${
                isSelected
                  ? "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
            >
              {tag}
            </button>
          )
        })}
      </div>

      {selectedTags.length === 0 && (
        <p className="text-sm text-gray-500 mt-2">
          Select one or more techniques that appear in this video
        </p>
      )}
    </div>
  )
}
