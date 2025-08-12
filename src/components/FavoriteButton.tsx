"use client"

import { useState } from "react"
import { Star } from "lucide-react"

interface FavoriteButtonProps {
  videoId: string
  initialFavorited: boolean
  onFavoriteChange?: (videoId: string, isFavorited: boolean) => void
}

export function FavoriteButton({ videoId, initialFavorited, onFavoriteChange }: FavoriteButtonProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorited)
  const [isLoading, setIsLoading] = useState(false)

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (isLoading) return

    setIsLoading(true)
    
    try {
      const response = await fetch(`/api/favorites/${videoId}`, {
        method: isFavorited ? 'DELETE' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error('Failed to toggle favorite')
      }

      const newFavoritedState = !isFavorited
      setIsFavorited(newFavoritedState)
      
      // Notify parent component of the change (useful for favorites page)
      if (onFavoriteChange) {
        onFavoriteChange(videoId, newFavoritedState)
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
      // Optionally show a toast notification here
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleToggleFavorite}
      disabled={isLoading}
      className={`flex items-center justify-center px-3 py-1 rounded-full text-sm transition-colors min-w-[2.5rem] h-7 ${
        isFavorited
          ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
      title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Star 
        className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} 
      />
    </button>
  )
}
