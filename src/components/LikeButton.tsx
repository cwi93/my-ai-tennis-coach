"use client"

import { useState } from "react"
import { Heart } from "lucide-react"

interface LikeButtonProps {
  videoId: string
  initialLiked: boolean
  initialLikeCount: number
  onLikeChange?: (liked: boolean, likeCount: number) => void
}

export function LikeButton({ 
  videoId, 
  initialLiked, 
  initialLikeCount, 
  onLikeChange 
}: LikeButtonProps) {
  const [isLiked, setIsLiked] = useState(initialLiked)
  const [likeCount, setLikeCount] = useState(initialLikeCount)
  const [isLoading, setIsLoading] = useState(false)

  const handleLike = async () => {
    setIsLoading(true)
    
    try {
      const method = isLiked ? "DELETE" : "POST"
      const response = await fetch(`/api/videos/${videoId}/like`, {
        method
      })

      if (response.ok) {
        const data = await response.json()
        const newLiked = !isLiked
        const newLikeCount = data.likeCount

        setIsLiked(newLiked)
        setLikeCount(newLikeCount)
        
        onLikeChange?.(newLiked, newLikeCount)
      } else {
        const errorData = await response.json()
        console.error("Error toggling like:", errorData.error)
      }
    } catch (error) {
      console.error("Error toggling like:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleLike}
      disabled={isLoading}
      className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-colors ${
        isLiked 
          ? "bg-red-100 text-red-600 hover:bg-red-200" 
          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
      } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <Heart 
        className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} 
      />
      <span>{likeCount}</span>
    </button>
  )
}
