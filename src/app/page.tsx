"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Navigation } from "@/components/Navigation"
import { ProfileSummary } from "@/components/ProfileSummary"
import { FeedVideoCard } from "@/components/FeedVideoCard"
import Link from "next/link"
import { ArrowRight, Video, BarChart3, Target, RefreshCw, Users, FileVideo } from "lucide-react"

interface FeedData {
  user: {
    id: string
    name: string
    image?: string
    createdAt: string
  }
  friendCount: number
  publicVideoCount: number
  feedVideos: Array<{
    id: string
    title: string
    tags: string[]
    thumbnail?: string
    uploadedAt: string
    analyzedAt?: string
    analysis?: {
      id: string
      overallScore: number
      stanceScore: number
      techniqueScore: number
      confidence: number
      createdAt: string
    }
    likeCount: number
    commentCount: number
    userHasLiked: boolean
    userHasFavorited?: boolean
    isOwnVideo: boolean
    user: {
      id: string
      name: string
      image?: string
    }
  }>
}

export default function Home() {
  const { data: session, status } = useSession()
  const [feedData, setFeedData] = useState<FeedData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status === "loading") return
    
    if (!session) {
      setIsLoading(false)
      return
    }
    
    fetchFeed()
  }, [session, status])

  const fetchFeed = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/feed")
      const data = await response.json()
      
      if (response.ok) {
        setFeedData(data)
      } else {
        setError(data.error || "Failed to load feed")
      }
    } catch (error) {
      console.error("Failed to load feed:", error)
      setError("Failed to load feed")
    } finally {
      setIsLoading(false)
    }
  }

  // Show loading state
  if (status === "loading" || (session && isLoading)) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your feed...</p>
          </div>
        </div>
      </div>
    )
  }

  // Show authenticated user's feed
  if (session && feedData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Summary */}
          <ProfileSummary 
            user={feedData.user}
            friendCount={feedData.friendCount}
            publicVideoCount={feedData.publicVideoCount}
          />

          {/* Feed Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Latest from you and friends</h2>
            <button
              onClick={fetchFeed}
              className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
          </div>

          {/* Feed Content */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          {feedData.feedVideos.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
              <FileVideo className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No videos in your feed</h3>
              <p className="text-gray-600 mb-6">
                Start by uploading your first video or connecting with friends to see their tennis progress!
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/upload"
                  className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Upload Video
                </Link>
                <Link
                  href="/friends"
                  className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Find Friends
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {feedData.feedVideos.map((video) => (
                <FeedVideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </main>
      </div>
    )
  }

  // Show landing page for non-authenticated users
  if (!session) {
    return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Improve Your Tennis Game with{" "}
            <span className="text-blue-600">AI Analysis</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Upload videos of your tennis gameplay and receive detailed AI-powered analysis 
            to identify strengths, weaknesses, and personalized improvement suggestions.
          </p>
          
          {session ? (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/upload"
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                Upload Your First Video
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                View Dashboard
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                href="/auth/signin"
                className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                Sign In
              </Link>
            </div>
          )}
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-4">
              <Video className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload Videos</h3>
            <p className="text-gray-600">
              Simply upload videos of your tennis gameplay from your phone or camera. 
              Our system supports all major video formats.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-4">
              <BarChart3 className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">AI Analysis</h3>
            <p className="text-gray-600">
              Our advanced AI analyzes your technique, stance, and overall performance 
              to provide detailed insights and ratings.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-4">
              <Target className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Track Progress</h3>
            <p className="text-gray-600">
              View your improvement timeline and track your progress over time 
              with personalized recommendations for continued growth.
            </p>
          </div>
        </div>

        {/* How it Works Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full mx-auto mb-4 text-xl font-bold">
                1
              </div>
              <h3 className="text-lg font-semibold mb-2">Create Account</h3>
              <p className="text-gray-600">Sign up for your free account to get started</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full mx-auto mb-4 text-xl font-bold">
                2
              </div>
              <h3 className="text-lg font-semibold mb-2">Upload Video</h3>
              <p className="text-gray-600">Upload your tennis gameplay video</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full mx-auto mb-4 text-xl font-bold">
                3
              </div>
              <h3 className="text-lg font-semibold mb-2">Get Analysis</h3>
              <p className="text-gray-600">Receive detailed AI-powered feedback</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full mx-auto mb-4 text-xl font-bold">
                4
              </div>
              <h3 className="text-lg font-semibold mb-2">Improve</h3>
              <p className="text-gray-600">Apply suggestions and track your progress</p>
            </div>
          </div>
        </div>
      </main>
    </div>
    )
  }

  // Fallback (shouldn't reach here, but just in case)
  return null
}
