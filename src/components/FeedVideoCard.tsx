"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { LikeButton } from "./LikeButton"
import { FavoriteButton } from "./FavoriteButton"
import { CommentSection } from "./CommentSection"
import { 
  Calendar, 
  FileVideo,
  Star,
  TrendingUp,
  Play,
  User as UserIcon,
  X
} from "lucide-react"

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

interface FeedVideo {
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
  userHasFavorited?: boolean
  isOwnVideo: boolean
  user: User
}

interface FeedVideoCardProps {
  video: FeedVideo
  onFavoriteChange?: (videoId: string, isFavorited: boolean) => void
}

export function FeedVideoCard({ video, onFavoriteChange }: FeedVideoCardProps) {
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMs = now.getTime() - date.getTime()
    const diffInHours = diffInMs / (1000 * 60 * 60)
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
      return `${diffInMinutes}m ago`
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`
    } else {
      const diffInDays = Math.floor(diffInHours / 24)
      if (diffInDays < 7) {
        return `${diffInDays}d ago`
      } else {
        return date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined
        })
      }
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return "bg-green-100"
    if (score >= 60) return "bg-yellow-100"
    return "bg-red-100"
  }

  const handleVideoClick = () => {
    setIsVideoModalOpen(true)
  }

  const closeVideoModal = () => {
    setIsVideoModalOpen(false)
  }

  // Handle ESC key to close video modal
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isVideoModalOpen) {
        closeVideoModal()
      }
    }

    if (isVideoModalOpen) {
      document.addEventListener('keydown', handleEscKey)
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey)
      document.body.style.overflow = 'unset'
    }
  }, [isVideoModalOpen])

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden w-full max-w-2xl mx-auto">
      {/* Header */}
      <div className="p-3 sm:p-4 border-b border-gray-100">
        <div className="flex items-center space-x-2 sm:space-x-3">
          <Link 
            href={`/profile/${video.user.id}`}
            className="flex items-center space-x-2 sm:space-x-3 hover:opacity-80 transition-opacity flex-shrink-0"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-100 flex items-center justify-center">
              {video.user.image ? (
                <img
                  src={video.user.image}
                  alt={video.user.name}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full"
                />
              ) : (
                <UserIcon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-gray-900 text-sm sm:text-base truncate">
                {video.user.name}
                {video.isOwnVideo && (
                  <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">
                    You
                  </span>
                )}
              </p>
              <p className="text-xs sm:text-sm text-gray-500">{formatDate(video.uploadedAt)}</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4">
        <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2 sm:mb-3 break-words">{video.title}</h3>
        
        {/* Video Description */}
        {video.description && (
          <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4 break-words whitespace-pre-wrap">
            {video.description}
          </p>
        )}
        
        {/* Tags */}
        {video.tags && video.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 sm:gap-2 mb-3 sm:mb-4">
            {video.tags.map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Video Thumbnail */}
        <div 
          className="relative w-full h-48 sm:h-56 md:h-64 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center mb-3 sm:mb-4 cursor-pointer hover:shadow-lg transition-shadow"
          onClick={handleVideoClick}
        >
          {video.thumbnail ? (
            <img
              src={`/api/thumbnails/${video.thumbnail.split('/').pop()}`}
              alt={video.title}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <div className="text-center">
              <FileVideo className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 text-gray-400 mx-auto mb-1 sm:mb-2" />
              <span className="text-xs sm:text-sm text-gray-500">No thumbnail</span>
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center transition-all duration-200 rounded-lg">
            <div className="bg-blue-600 bg-opacity-90 rounded-full p-2 sm:p-3 md:p-4 transform scale-90 hover:scale-100 transition-transform">
              <Play className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-white fill-current" />
            </div>
          </div>
        </div>

        {/* Analysis Results */}
        {video.analysis ? (
          <div className="mb-3 sm:mb-4">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className={`text-center p-2 sm:p-3 rounded-lg ${getScoreBgColor(video.analysis.overallScore)}`}>
                <div className={`text-lg sm:text-xl font-bold ${getScoreColor(video.analysis.overallScore)}`}>
                  {video.analysis.overallScore.toFixed(1)}
                </div>
                <div className="text-xs text-gray-600">Overall</div>
              </div>
              <div className={`text-center p-2 sm:p-3 rounded-lg ${getScoreBgColor(video.analysis.stanceScore)}`}>
                <div className={`text-lg sm:text-xl font-bold ${getScoreColor(video.analysis.stanceScore)}`}>
                  {video.analysis.stanceScore.toFixed(1)}
                </div>
                <div className="text-xs text-gray-600">Stance</div>
              </div>
              <div className={`text-center p-2 sm:p-3 rounded-lg ${getScoreBgColor(video.analysis.techniqueScore)}`}>
                <div className={`text-lg sm:text-xl font-bold ${getScoreColor(video.analysis.techniqueScore)}`}>
                  {video.analysis.techniqueScore.toFixed(1)}
                </div>
                <div className="text-xs text-gray-600">Technique</div>
              </div>
            </div>
            <div className="mt-2 text-xs text-gray-500 text-center">
              <Star className="h-3 w-3 inline mr-1" />
              Analyzed {formatDate(video.analysis.createdAt)}
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 p-2 sm:p-3 rounded-lg mb-3 sm:mb-4">
            <p className="text-xs sm:text-sm text-gray-600 text-center">
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
              Analysis not available
            </p>
          </div>
        )}
      </div>

      {/* Interaction Bar */}
      <div className="px-3 sm:px-4 py-2 sm:py-3 border-t border-gray-100 bg-gray-50">
        <div className="flex items-start space-x-3 sm:space-x-4">
          <LikeButton
            videoId={video.id}
            initialLiked={video.userHasLiked}
            initialLikeCount={video.likeCount}
          />
          <FavoriteButton
            videoId={video.id}
            initialFavorited={video.userHasFavorited || false}
            onFavoriteChange={onFavoriteChange}
          />
          <div className="flex-1 min-w-0">
            <CommentSection
              videoId={video.id}
              initialCommentCount={video.commentCount}
            />
          </div>
        </div>
      </div>

      {/* Video Player Modal */}
      {isVideoModalOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeVideoModal()
            }
          }}
        >
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1 mr-2">
                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  {video.user.image ? (
                    <img
                      src={video.user.image}
                      alt={video.user.name}
                      className="w-6 h-6 sm:w-8 sm:h-8 rounded-full"
                    />
                  ) : (
                    <UserIcon className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-lg font-semibold text-gray-900 truncate">{video.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 truncate">by {video.user.name}</p>
                </div>
              </div>
              <button
                onClick={closeVideoModal}
                className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
              >
                <X className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative bg-black flex-1 min-h-0">
              <video
                key={video.id}
                controls
                autoPlay
                className="w-full h-full max-h-[50vh] sm:max-h-[60vh] object-contain"
                onError={(e) => {
                  console.error("Video playback error:", e)
                }}
              >
                <source 
                  src={`/api/videos/${video.id}/stream`} 
                  type="video/mp4" 
                />
                Your browser does not support the video tag.
              </video>
            </div>

            {/* Video Details */}
            <div className="p-3 sm:p-4 border-t border-gray-200 max-h-32 sm:max-h-40 overflow-y-auto flex-shrink-0">
              {/* Description */}
              {video.description && (
                <div className="mb-2 sm:mb-3">
                  <p className="text-xs sm:text-sm text-gray-600 break-words whitespace-pre-wrap">
                    {video.description}
                  </p>
                </div>
              )}

              {/* Tags */}
              {video.tags && video.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 sm:gap-2 mb-2 sm:mb-3">
                  {video.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Analysis Results */}
              {video.analysis && (
                <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-2 sm:mb-3">
                  <div className={`text-center p-1.5 sm:p-2 rounded-lg ${getScoreBgColor(video.analysis.overallScore)}`}>
                    <div className={`text-sm sm:text-lg font-bold ${getScoreColor(video.analysis.overallScore)}`}>
                      {video.analysis.overallScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Overall</div>
                  </div>
                  <div className={`text-center p-1.5 sm:p-2 rounded-lg ${getScoreBgColor(video.analysis.stanceScore)}`}>
                    <div className={`text-sm sm:text-lg font-bold ${getScoreColor(video.analysis.stanceScore)}`}>
                      {video.analysis.stanceScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Stance</div>
                  </div>
                  <div className={`text-center p-1.5 sm:p-2 rounded-lg ${getScoreBgColor(video.analysis.techniqueScore)}`}>
                    <div className={`text-sm sm:text-lg font-bold ${getScoreColor(video.analysis.techniqueScore)}`}>
                      {video.analysis.techniqueScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Technique</div>
                  </div>
                </div>
              )}

              {/* Upload Date */}
              <div className="text-xs sm:text-sm text-gray-500">
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
                Uploaded {formatDate(video.uploadedAt)}
                {video.analysis && (
                  <>
                    {" • "}
                    <Star className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
                    Analyzed {formatDate(video.analysis.createdAt)}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
