"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/Navigation"
import { FeedVideoCard } from "@/components/FeedVideoCard"
import { Star, TrendingUp, TrendingDown, Clock, Calendar } from "lucide-react"

interface Analysis {
  id: string
  overallScore: number
  stanceScore: number
  techniqueScore: number
  confidence: number
  createdAt: string
}

interface User {
  id: string
  name: string
  image?: string
}

interface FavoriteVideo {
  id: string
  title: string
  description?: string
  tags: string[]
  thumbnail?: string
  uploadedAt: string
  analyzedAt?: string
  analysis?: Analysis
  likeCount: number
  commentCount: number
  userHasLiked: boolean
  isOwnVideo: boolean
  user: User
  favoritedAt: string
}

type SortOption = 'newest' | 'oldest' | 'highestScore' | 'lowestScore'

export default function FavoritesPage() {
  const { status } = useSession()
  const [favorites, setFavorites] = useState<FavoriteVideo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [error, setError] = useState<string | null>(null)

  // Redirect if not authenticated
  if (status === "unauthenticated") {
    redirect("/auth/signin")
  }

  const fetchFavorites = async (sortOption: SortOption) => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch(`/api/favorites?sortBy=${sortOption}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch favorites')
      }
      
      const data = await response.json()
      setFavorites(data)
    } catch (error) {
      console.error('Error fetching favorites:', error)
      setError('Failed to load favorites. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (status === "authenticated") {
      fetchFavorites(sortBy)
    }
  }, [status, sortBy])

  const handleSortChange = (newSort: SortOption) => {
    setSortBy(newSort)
  }

  const handleFavoriteChange = (videoId: string, isFavorited: boolean) => {
    if (!isFavorited) {
      // Remove the video from the favorites list when unfavorited
      setFavorites(prevFavorites => 
        prevFavorites.filter(favorite => favorite.id !== videoId)
      )
    }
  }

  const getSortIcon = (sortOption: SortOption) => {
    switch (sortOption) {
      case 'newest':
        return <Calendar className="h-4 w-4" />
      case 'oldest':
        return <Clock className="h-4 w-4" />
      case 'highestScore':
        return <TrendingUp className="h-4 w-4" />
      case 'lowestScore':
        return <TrendingDown className="h-4 w-4" />
      default:
        return null
    }
  }

  const getSortLabel = (sortOption: SortOption) => {
    switch (sortOption) {
      case 'newest':
        return 'Newest First'
      case 'oldest':
        return 'Oldest First'
      case 'highestScore':
        return 'Highest Score'
      case 'lowestScore':
        return 'Lowest Score'
      default:
        return ''
    }
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-yellow-100 p-2 rounded-lg">
                <Star className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  My Favorites
                </h1>
                <p className="text-gray-600">
                  {favorites.length} video{favorites.length !== 1 ? 's' : ''} in your favorites
                </p>
              </div>
            </div>

            {/* Sort Dropdown */}
            {favorites.length > 0 && (
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value as SortOption)}
                  className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 text-sm font-medium text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="highestScore">Highest Score</option>
                  <option value="lowestScore">Lowest Score</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                  {getSortIcon(sortBy)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your favorites...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-2">
              <Star className="h-8 w-8 mx-auto mb-2" />
              <h3 className="text-lg font-semibold">Error Loading Favorites</h3>
            </div>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={() => fetchFavorites(sortBy)}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && favorites.length === 0 && (
          <div className="text-center py-12">
            <div className="bg-gray-100 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Star className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No Favorites Yet
            </h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Start building your collection by adding your favorite tennis videos. 
              Click the star icon on any video to add it to your favorites.
            </p>
            <a
              href="/dashboard"
              className="inline-flex items-center bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Browse Videos
            </a>
          </div>
        )}

        {/* Videos Grid */}
        {!isLoading && !error && favorites.length > 0 && (
          <div className="space-y-6">
            {favorites.map((video) => (
              <FeedVideoCard
                key={video.id}
                video={{
                  ...video,
                  userHasFavorited: true // Ensure all videos in favorites page are marked as favorited
                }}
                onFavoriteChange={handleFavoriteChange}
              />
            ))}
          </div>
        )}

        {/* Additional Info */}
        {favorites.length > 0 && (
          <div className="mt-8 text-center text-sm text-gray-500">
            <p>
              Sorted by: {getSortLabel(sortBy)} • 
              {favorites.length} video{favorites.length !== 1 ? 's' : ''} total
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
