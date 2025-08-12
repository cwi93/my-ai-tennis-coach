"use client"

import { useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Navigation } from "@/components/Navigation"
import { LikeButton } from "@/components/LikeButton"
import { FavoriteButton } from "@/components/FavoriteButton"
import { CommentSection } from "@/components/CommentSection"
import { 
  User, 
  Users, 
  Calendar, 
  FileVideo,
  Star,
  TrendingUp,
  Play,
  ArrowLeft,
  Lock,
  Globe,
  X,
  Edit,
  Image as ImageIcon
} from "lucide-react"
import { LocationForm } from "@/components/LocationForm";
import { EditVideoModal } from "@/components/EditVideoModal";

interface Analysis {
  id: string
  overallScore: number
  stanceScore: number
  techniqueScore: number
  confidence: number
  createdAt: string
}

interface Video {
  id: string
  title: string
  tags: string[]
  thumbnail?: string
  uploadedAt: string
  analyzedAt?: string
  isPrivate: boolean
  analysis?: Analysis
  likeCount: number
  commentCount: number
  userHasLiked: boolean
  userHasFavorited?: boolean
  likes: Array<{
    id: string
    userId: string
    createdAt: string
    user: {
      id: string
      name: string
      image?: string
    }
  }>
  comments: Array<{
    id: string
    content: string
    userId: string
    createdAt: string
    user: {
      id: string
      name: string
      image?: string
    }
  }>
}

interface ProfileUser {
  id: string
  name: string
  email: string
  image?: string
  createdAt: string
  country?: string
  city?: string
}

interface ProfileData {
  user: ProfileUser
  friendCount: number
  videos: Video[]
  isOwnProfile: boolean
  isFriend: boolean
}

export default function ProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false)
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  const [generatingThumbnails, setGeneratingThumbnails] = useState<Set<string>>(new Set())

  // Resolve params
  useEffect(() => {
    params.then(({ userId }) => {
      setUserId(userId)
    })
  }, [params])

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

  const fetchProfile = useCallback(async () => {
    if (!userId) return
    
    try {
      const response = await fetch(`/api/profile/${userId}`)
      const data = await response.json()
      
      if (response.ok) {
        setProfileData(data)
      } else {
        setError(data.error || "Failed to load profile")
      }
    } catch (error) {
      console.error("Error fetching profile:", error)
      setError("Failed to load profile")
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (status === "loading" || !userId) return
    if (!session) {
      router.push("/auth/signin")
      return
    }
    
    fetchProfile()
  }, [session, status, router, userId, fetchProfile])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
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

  const handleVideoClick = (video: Video) => {
    setSelectedVideo(video)
    setIsVideoModalOpen(true)
  }

  const closeVideoModal = () => {
    setIsVideoModalOpen(false)
    setSelectedVideo(null)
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
        setProfileData(prevData => {
          if (!prevData) return prevData
          
          return {
            ...prevData,
            videos: prevData.videos.map(video =>
              video.id === videoId
                ? { ...video, thumbnail: data.thumbnailPath }
                : video
            )
          }
        })
        setError(null) // Clear any previous errors
      } else {
        console.log('Server-side generation failed, trying client-side approach...', data.error)
        
        // Fallback to client-side generation
        const { generateAndUploadThumbnail } = await import('@/utils/clientThumbnail')
        const thumbnailPath = await generateAndUploadThumbnail(videoId)
        
        console.log('Client-side thumbnail generation successful')
        setProfileData(prevData => {
          if (!prevData) return prevData
          
          return {
            ...prevData,
            videos: prevData.videos.map(video =>
              video.id === videoId
                ? { ...video, thumbnail: thumbnailPath }
                : video
            )
          }
        })
        setError(null) // Clear any previous errors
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

  const handleEditVideo = async (videoId: string, title: string, description: string, tags: string[], uploadedAt: string, isPrivate: boolean) => {
    try {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, description, tags, uploadedAt, isPrivate }),
      })

      const data = await response.json()

      if (response.ok) {
        // Refresh the profile data to get updated video info
        await fetchProfile()
        setEditingVideo(null)
      } else {
        throw new Error(data.error || "Failed to update video")
      }
    } catch (err) {
      throw err // Re-throw to let the modal handle the error
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
            <button
              onClick={() => router.back()}
              className="mt-4 inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!profileData) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4 sm:mb-6">
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-blue-100 flex items-center justify-center border-4 border-white shadow-md flex-shrink-0">
                {profileData.user.image ? (
                  <img
                    src={profileData.user.image}
                    alt={profileData.user.name}
                    className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12 text-blue-600" />
                )}
              </div>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {profileData.user.name}
                </h1>
                <p className="text-gray-600 mb-4">{profileData.user.email}</p>

                {/* Country/City Selection for Own Profile */}
                {profileData.isOwnProfile ? (
                  <LocationForm
                    initialCountry={profileData.user.country || ''}
                    initialCity={profileData.user.city || ''}
                    onUpdated={() => fetchProfile()}
                  />
                ) : (
                  <div className="mb-4">
                    <span className="text-sm text-gray-700">
                      {profileData.user.country && profileData.user.city
                        ? `${profileData.user.city}, ${profileData.user.country}`
                        : profileData.user.country
                        ? profileData.user.country
                        : profileData.user.city
                        ? profileData.user.city
                        : 'Location not set'}
                    </span>
                  </div>
                )}

                <div className="flex items-center space-x-6 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    <span>{profileData.friendCount} friends</span>
                  </div>
                  <div className="flex items-center">
                    <FileVideo className="h-4 w-4 mr-1" />
                    <span>
                      {profileData.videos.length} {profileData.isOwnProfile ? "videos" : "public videos"}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>Joined {formatDate(profileData.user.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Videos Timeline */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {profileData.isOwnProfile ? "My Tennis Videos" : "Public Tennis Videos"}
              {profileData.isOwnProfile && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  (Friends can only see your public videos)
                </span>
              )}
            </h2>
          </div>

          {profileData.videos.length === 0 ? (
            <div className="p-12 text-center">
              <FileVideo className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                {profileData.isOwnProfile ? "No videos yet" : "No public videos"}
              </h3>
              <p className="mt-2 text-gray-600">
                {profileData.isOwnProfile 
                  ? "Upload your first tennis video to start your improvement journey."
                  : `${profileData.user.name} hasn't shared any public videos yet.`
                }
              </p>
            </div>
          ) : (
            <div className="p-6 space-y-6">
              {profileData.videos.map((video) => (
                <div key={video.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-4">
                    {/* Video Thumbnail */}
                    <div className="flex flex-col space-y-2">
                      <div 
                        className="w-32 h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center flex-shrink-0 relative cursor-pointer hover:shadow-lg transition-shadow"
                        onClick={() => handleVideoClick(video)}
                      >
                        {video.thumbnail ? (
                          <img
                            src={`/api/thumbnails/${video.thumbnail.split('/').pop()}`}
                            alt={video.title}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-center">
                            <FileVideo className="h-8 w-8 text-gray-400 mx-auto mb-1" />
                            <span className="text-xs text-gray-500">No thumbnail</span>
                          </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center transition-all duration-200 rounded-lg">
                          <div className="bg-blue-600 bg-opacity-90 rounded-full p-3 transform scale-90 hover:scale-100 transition-transform">
                            <Play className="h-6 w-6 text-white fill-current" />
                          </div>
                        </div>
                      </div>

                      {/* Generate Thumbnail Button - Only show for own profile */}
                      {profileData.isOwnProfile && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleGenerateThumbnail(video.id)
                          }}
                          disabled={generatingThumbnails.has(video.id)}
                          className="w-32 text-xs px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:bg-gray-50 disabled:text-gray-400 rounded border border-blue-200 hover:border-blue-300 disabled:border-gray-200 transition-colors flex items-center justify-center space-x-1"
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
                      )}
                    </div>

                    {/* Video Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-medium text-gray-900">{video.title}</h3>
                          {profileData.isOwnProfile && (
                            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              video.isPrivate 
                                ? "bg-gray-100 text-gray-700" 
                                : "bg-green-100 text-green-700"
                            }`}>
                              {video.isPrivate ? (
                                <>
                                  <Lock className="h-3 w-3 mr-1" />
                                  Private
                                </>
                              ) : (
                                <>
                                  <Globe className="h-3 w-3 mr-1" />
                                  Public
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        {profileData.isOwnProfile && (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => setEditingVideo(video)}
                              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                              title="Edit video"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {/* Tags */}
                      {video.tags && Array.isArray(video.tags) && video.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {video.tags.map((tag, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Analysis Results */}
                      {video.analysis ? (
                        <div className="grid grid-cols-3 gap-4 mb-3">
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
                        <div className="bg-gray-50 p-3 rounded-lg mb-3">
                          <p className="text-sm text-gray-600">
                            <TrendingUp className="h-4 w-4 inline mr-1" />
                            Analysis not available
                          </p>
                        </div>
                      )}

                      {/* Upload Date */}
                      <div className="text-sm text-gray-500 mb-3">
                        <Calendar className="h-4 w-4 inline mr-1" />
                        Uploaded on {formatDate(video.uploadedAt)}
                        {video.analysis && (
                          <>
                            {" • "}
                            <Star className="h-4 w-4 inline mr-1" />
                            Analyzed on {formatDate(video.analysis.createdAt)}
                          </>
                        )}
                      </div>

                      {/* Interaction Buttons */}
                      <div className="flex items-start space-x-4 pt-3 border-t border-gray-100">
                        <LikeButton
                          videoId={video.id}
                          initialLiked={video.userHasLiked}
                          initialLikeCount={video.likeCount}
                        />
                        {!profileData.isOwnProfile && (
                          <FavoriteButton
                            videoId={video.id}
                            initialFavorited={video.userHasFavorited || false}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <CommentSection
                            videoId={video.id}
                            initialCommentCount={video.commentCount}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Video Player Modal */}
      {isVideoModalOpen && selectedVideo && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeVideoModal()
            }
          }}
        >
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-semibold text-gray-900">{selectedVideo.title}</h3>
                {profileData?.isOwnProfile && (
                  <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    selectedVideo.isPrivate 
                      ? "bg-gray-100 text-gray-700" 
                      : "bg-green-100 text-green-700"
                  }`}>
                    {selectedVideo.isPrivate ? (
                      <>
                        <Lock className="h-3 w-3 mr-1" />
                        Private
                      </>
                    ) : (
                      <>
                        <Globe className="h-3 w-3 mr-1" />
                        Public
                      </>
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={closeVideoModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative bg-black">
              <video
                key={selectedVideo.id}
                controls
                autoPlay
                className="w-full max-h-[60vh] object-contain"
                onError={(e) => {
                  console.error("Video playback error:", e)
                }}
              >
                <source 
                  src={`/api/videos/${selectedVideo.id}/stream`} 
                  type="video/mp4" 
                />
                Your browser does not support the video tag.
              </video>
            </div>

            {/* Video Details */}
            <div className="p-4 border-t border-gray-200 max-h-40 overflow-y-auto">
              {/* Tags */}
              {selectedVideo.tags && Array.isArray(selectedVideo.tags) && selectedVideo.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {selectedVideo.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Analysis Results */}
              {selectedVideo.analysis && (
                <div className="grid grid-cols-3 gap-4 mb-3">
                  <div className={`text-center p-2 rounded-lg ${getScoreBgColor(selectedVideo.analysis.overallScore)}`}>
                    <div className={`text-lg font-bold ${getScoreColor(selectedVideo.analysis.overallScore)}`}>
                      {selectedVideo.analysis.overallScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Overall</div>
                  </div>
                  <div className={`text-center p-2 rounded-lg ${getScoreBgColor(selectedVideo.analysis.stanceScore)}`}>
                    <div className={`text-lg font-bold ${getScoreColor(selectedVideo.analysis.stanceScore)}`}>
                      {selectedVideo.analysis.stanceScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Stance</div>
                  </div>
                  <div className={`text-center p-2 rounded-lg ${getScoreBgColor(selectedVideo.analysis.techniqueScore)}`}>
                    <div className={`text-lg font-bold ${getScoreColor(selectedVideo.analysis.techniqueScore)}`}>
                      {selectedVideo.analysis.techniqueScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Technique</div>
                  </div>
                </div>
              )}

              {/* Upload Date */}
              <div className="text-sm text-gray-500">
                <Calendar className="h-4 w-4 inline mr-1" />
                Uploaded on {formatDate(selectedVideo.uploadedAt)}
                {selectedVideo.analysis && (
                  <>
                    {" • "}
                    <Star className="h-4 w-4 inline mr-1" />
                    Analyzed on {formatDate(selectedVideo.analysis.createdAt)}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Video Modal */}
      {editingVideo && (
        <EditVideoModal
          video={{
            ...editingVideo,
            tags: editingVideo.tags ? editingVideo.tags.join(', ') : null
          }}
          isOpen={!!editingVideo}
          onClose={() => setEditingVideo(null)}
          onSave={handleEditVideo}
        />
      )}
    </div>
  )
}
