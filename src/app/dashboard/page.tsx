"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Navigation } from "@/components/Navigation"
import { EditVideoModal } from "@/components/EditVideoModal"
import Link from "next/link"
import { 
  Calendar, 
  Clock, 
  Star, 
  TrendingUp, 
  Upload, 
  BarChart3,
  Target,
  Award,
  Edit,
  Trash2,
  Play,
  X,
  Image as ImageIcon
} from "lucide-react"

interface Analysis {
  id: string
  overallScore: number
  stanceScore: number
  techniqueScore: number
  strengths: string[]
  improvements: string[]
  detailedFeedback: string
  createdAt: string
}

interface Video {
  id: string
  title: string
  description: string | null
  filename: string
  uploadedAt: string
  analysis: Analysis | null
  tags: string[] | null
  thumbnail: string | null
  isPrivate: boolean
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null)
  const [generatingThumbnails, setGeneratingThumbnails] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (status === "loading") return
    if (!session) {
      router.push("/auth/signin")
      return
    }
    
    fetchVideos()
  }, [session, status, router])

  const fetchVideos = async () => {
    try {
      const response = await fetch("/api/videos")
      const data = await response.json()
      
      if (response.ok) {
        setVideos(data.videos)
      } else {
        setError(data.error || "Failed to fetch videos")
      }
    } catch (error) {
      console.error("Error fetching videos:", error)
      setError("Failed to fetch videos")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm("Are you sure you want to delete this video? This action cannot be undone.")) {
      return
    }

    try {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setVideos(videos.filter(video => video.id !== videoId))
      } else {
        const data = await response.json()
        setError(data.error || "Failed to delete video")
      }
    } catch (error) {
      console.error("Error deleting video:", error)
      setError("Failed to delete video")
    }
  }

  const handleEditVideo = (video: Video) => {
    setEditingVideo(video)
  }

  const handleUpdateVideo = async (
    videoId: string,
    title: string,
    description: string,
    tags: string[],
    uploadedAt: string,
    isPrivate: boolean
  ) => {
    try {
      console.log("Updating video:", { videoId, title, description, tags, uploadedAt, isPrivate })
      
      const response = await fetch(`/api/videos/${videoId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, description, tags, uploadedAt, isPrivate }),
      })

      const data = await response.json()
      console.log("Update response:", response.ok, data)

      if (response.ok) {
        // Update the local state
        setVideos(prevVideos => 
          prevVideos.map(video => 
            video.id === videoId 
              ? { 
                  ...video, 
                  title: data.video.title,
                  description: data.video.description,
                  tags: data.video.tags,
                  uploadedAt: data.video.uploadedAt,
                  isPrivate: data.video.isPrivate
                }
              : video
          )
        )
        setEditingVideo(null)
        setError("") // Clear any previous errors
      } else {
        throw new Error(data.error || "Failed to update video")
      }
    } catch (error) {
      console.error("Error updating video:", error)
      setError(error instanceof Error ? error.message : "Failed to update video")
      throw error // Re-throw so the modal can handle it
    }
  }

  const handleGenerateThumbnail = async (videoId: string) => {
    try {
      // Add videoId to generating set
      setGeneratingThumbnails(prev => new Set(prev.add(videoId)))
      
      // First try server-side generation
      const response = await fetch('/api/videos/generate-thumbnail-server', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ videoId })
      })

      const data = await response.json()

      if (response.ok) {
        // Server-side generation successful
        console.log('Server-side thumbnail generation successful')
        setVideos(prevVideos =>
          prevVideos.map(video =>
            video.id === videoId
              ? { ...video, thumbnail: data.thumbnailPath }
              : video
          )
        )
        setError("") // Clear any previous errors
      } else {
        console.log('Server-side generation failed, trying client-side approach...', data.error)
        
        // Fallback to client-side generation
        const { generateAndUploadThumbnail } = await import('@/utils/clientThumbnail')
        const thumbnailPath = await generateAndUploadThumbnail(videoId)
        
        console.log('Client-side thumbnail generation successful')
        setVideos(prevVideos =>
          prevVideos.map(video =>
            video.id === videoId
              ? { ...video, thumbnail: thumbnailPath }
              : video
          )
        )
        setError("") // Clear any previous errors
      }
    } catch (error) {
      console.error("Error generating thumbnail:", error)
      setError(error instanceof Error ? error.message : "Failed to generate thumbnail")
    } finally {
      // Remove videoId from generating set
      setGeneratingThumbnails(prev => {
        const newSet = new Set(prev)
        newSet.delete(videoId)
        return newSet
      })
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600"
    if (score >= 6) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 8) return "bg-green-100"
    if (score >= 6) return "bg-yellow-100"
    return "bg-red-100"
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Welcome back, {session.user?.name || session.user?.email}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            Track your tennis progress and view AI-powered analysis of your gameplay.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Upload className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              </div>
              <div className="ml-3 sm:ml-4 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">Total Videos</p>
                <p className="text-lg sm:text-2xl font-semibold text-gray-900">{videos.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Star className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-600" />
              </div>
              <div className="ml-3 sm:ml-4 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">Analyzed</p>
                <p className="text-lg sm:text-2xl font-semibold text-gray-900">
                  {videos.filter(v => v.analysis).length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
              </div>
              <div className="ml-3 sm:ml-4 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">Avg Score</p>
                <p className="text-lg sm:text-2xl font-semibold text-gray-900">
                  {videos.filter(v => v.analysis).length > 0
                    ? (videos.filter(v => v.analysis).reduce((sum, v) => sum + (v.analysis?.overallScore || 0), 0) / videos.filter(v => v.analysis).length).toFixed(1)
                    : "N/A"
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
              </div>
              <div className="ml-3 sm:ml-4 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">Improvement</p>
                <p className="text-lg sm:text-2xl font-semibold text-gray-900">
                  {videos.filter(v => v.analysis).length >= 2 ? "+0.3" : "N/A"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 sm:mb-6 rounded-md bg-red-50 p-3 sm:p-4">
            <div className="text-sm text-red-800">{error}</div>
          </div>
        )}

        {/* Upload and Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Link
            href="/upload"
            className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-sm sm:text-base"
          >
            <Upload className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
            Upload New Video
          </Link>
          <Link
            href="/friends"
            className="flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-sm sm:text-base"
          >
            <Target className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
            Find Friends
          </Link>
        </div>

        {/* Videos Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Your Tennis Videos</h2>
            <p className="text-sm text-gray-600 mt-1">
              View your uploaded videos and their AI analysis results.
            </p>
          </div>

          {videos.length === 0 ? (
            <div className="text-center py-12">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No videos yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by uploading your first tennis video.
              </p>
              <div className="mt-6">
                <Link
                  href="/upload"
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Video
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {videos.map((video) => (
                <div key={video.id} className="p-4 sm:p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
                    {/* Video Info */}
                    <div className="flex-1 min-w-0 lg:mr-6">
                      <div className="flex flex-col sm:flex-row sm:items-start space-y-2 sm:space-y-0 sm:space-x-4">
                        {/* Thumbnail */}
                        <div className="relative w-full sm:w-32 flex flex-col space-y-2">
                          <div className="h-32 sm:h-24 rounded-lg border border-gray-200 flex-shrink-0">
                            <div 
                              className="relative w-full h-full flex items-center justify-center cursor-pointer group rounded-lg overflow-hidden"
                              onClick={() => setPlayingVideo(video)}
                            >
                              {video.thumbnail ? (
                                <img
                                  src={`/api/thumbnails/${video.thumbnail.split('/').pop()}`}
                                  alt={video.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                                  <div className="text-center text-gray-400">
                                    <Play className="h-8 w-8 mx-auto mb-1" />
                                    <span className="text-xs">No thumbnail</span>
                                  </div>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center">
                                <Play className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                          </div>
                          
                          {/* Generate Thumbnail Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleGenerateThumbnail(video.id)
                            }}
                            disabled={generatingThumbnails.has(video.id)}
                            className="w-full text-xs px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:bg-gray-50 disabled:text-gray-400 rounded border border-blue-200 hover:border-blue-300 disabled:border-gray-200 transition-colors flex items-center justify-center space-x-1"
                            title={video.thumbnail ? "Regenerate thumbnail" : "Generate thumbnail"}
                          >
                            {generatingThumbnails.has(video.id) ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600"></div>
                                <span>Generating...</span>
                              </>
                            ) : (
                              <>
                                <ImageIcon className="h-3 w-3" />
                                <span>{video.thumbnail ? "Regenerate" : "Generate"}</span>
                              </>
                            )}
                          </button>
                          
                          {/* Debug Video Button */}
                          <button
                            onClick={async (e) => {
                              e.stopPropagation()
                              try {
                                const response = await fetch(`/api/videos/${video.id}/debug`)
                                const debugInfo = await response.json()
                                console.log('Video Debug Info:', debugInfo)
                                alert(`Debug info logged to console. Check browser dev tools.\n\nFile exists: ${debugInfo.fileSystemInfo?.exists || 'Unknown'}\nFile size: ${debugInfo.fileSystemInfo?.size || 'Unknown'} bytes\nDatabase size: ${debugInfo.databaseInfo?.size || 'Unknown'} bytes\nErrors: ${debugInfo.errors?.length || 0}`)
                              } catch (error) {
                                console.error('Debug failed:', error)
                                alert('Failed to get debug info. Check console for details.')
                              }
                            }}
                            className="w-full text-xs px-2 py-1 bg-gray-50 text-gray-600 hover:bg-gray-100 rounded border border-gray-200 hover:border-gray-300 transition-colors flex items-center justify-center space-x-1"
                            title="Debug video file information"
                          >
                            🔧 Debug
                          </button>
                        </div>

                        {/* Video Details */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {video.title}
                          </h3>
                          {video.description && (
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                              {video.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 mt-2 text-sm text-gray-500">
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1" />
                              {formatDate(video.uploadedAt)}
                            </div>
                            {video.isPrivate && (
                              <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs">
                                Private
                              </span>
                            )}
                            {video.tags && Array.isArray(video.tags) && video.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {video.tags.slice(0, 3).map((tag, index) => (
                                  <span
                                    key={index}
                                    className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                {video.tags.length > 3 && (
                                  <span className="text-gray-500 text-xs">
                                    +{video.tags.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Analysis Results & Actions */}
                    <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start lg:items-end xl:items-center space-y-4 sm:space-y-0 sm:space-x-4 lg:space-x-0 lg:space-y-4 xl:space-y-0 xl:space-x-4">
                      {/* Analysis Scores */}
                      {video.analysis ? (
                        <div className="flex flex-row lg:flex-col xl:flex-row space-x-3 lg:space-x-0 lg:space-y-2 xl:space-y-0 xl:space-x-3">
                          <div className={`text-center p-2 rounded-lg ${getScoreBgColor(video.analysis.overallScore)}`}>
                            <div className={`text-lg font-bold ${getScoreColor(video.analysis.overallScore)}`}>
                              {video.analysis.overallScore.toFixed(1)}
                            </div>
                            <div className="text-xs text-gray-600">Overall</div>
                          </div>
                          <div className={`text-center p-2 rounded-lg ${getScoreBgColor(video.analysis.stanceScore)}`}>
                            <div className={`text-lg font-bold ${getScoreColor(video.analysis.stanceScore)}`}>
                              {video.analysis.stanceScore.toFixed(1)}
                            </div>
                            <div className="text-xs text-gray-600">Stance</div>
                          </div>
                          <div className={`text-center p-2 rounded-lg ${getScoreBgColor(video.analysis.techniqueScore)}`}>
                            <div className={`text-lg font-bold ${getScoreColor(video.analysis.techniqueScore)}`}>
                              {video.analysis.techniqueScore.toFixed(1)}
                            </div>
                            <div className="text-xs text-gray-600">Technique</div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <p className="text-sm text-gray-600 text-center">
                            <Clock className="h-4 w-4 inline mr-1" />
                            Analysis pending
                          </p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-row lg:flex-col xl:flex-row space-x-2 lg:space-x-0 lg:space-y-2 xl:space-y-0 xl:space-x-2">
                        <button
                          onClick={() => handleEditVideo(video)}
                          className="flex items-center justify-center p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Edit video"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteVideo(video.id)}
                          className="flex items-center justify-center p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="Delete video"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analysis Details (expanded) */}
                  {video.analysis && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Strengths */}
                        {video.analysis.strengths && video.analysis.strengths.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-green-800 mb-2 flex items-center">
                              <Award className="h-4 w-4 mr-1" />
                              Strengths
                            </h4>
                            <ul className="text-sm text-gray-700 space-y-1">
                              {video.analysis.strengths.map((strength, index) => (
                                <li key={index} className="flex items-start">
                                  <span className="text-green-600 mr-2">•</span>
                                  {strength}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Improvements */}
                        {video.analysis.improvements && video.analysis.improvements.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-blue-800 mb-2 flex items-center">
                              <Target className="h-4 w-4 mr-1" />
                              Areas for Improvement
                            </h4>
                            <ul className="text-sm text-gray-700 space-y-1">
                              {video.analysis.improvements.map((improvement, index) => (
                                <li key={index} className="flex items-start">
                                  <span className="text-blue-600 mr-2">•</span>
                                  {improvement}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Detailed Feedback */}
                      {video.analysis.detailedFeedback && (
                        <div className="mt-4">
                          <h4 className="text-sm font-medium text-gray-800 mb-2">
                            Detailed Analysis
                          </h4>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                            {video.analysis.detailedFeedback}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Video Modal */}
      {editingVideo && (
        <EditVideoModal
          video={{
            ...editingVideo,
            tags: editingVideo.tags ? JSON.stringify(editingVideo.tags) : null
          }}
          isOpen={!!editingVideo}
          onClose={() => setEditingVideo(null)}
          onSave={handleUpdateVideo}
        />
      )}

      {/* Video Player Modal */}
      {playingVideo && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPlayingVideo(null)
            }
          }}
        >
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {playingVideo.title}
              </h3>
              <button
                onClick={() => setPlayingVideo(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative bg-black flex-1">
              <video
                key={playingVideo.id}
                controls
                autoPlay
                className="w-full h-full max-h-[70vh] object-contain"
                onError={(e) => {
                  console.error("Video playback error:", e)
                }}
              >
                <source 
                  src={`/api/videos/${playingVideo.id}/stream`} 
                  type="video/mp4" 
                />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
