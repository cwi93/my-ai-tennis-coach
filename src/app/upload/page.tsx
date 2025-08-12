"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Navigation } from "@/components/Navigation"
import { TagSelector } from "@/components/TagSelector"
import { generateVideoThumbnailBlob } from "@/utils/thumbnail"
import { Upload, FileVideo, CheckCircle } from "lucide-react"

export default function UploadPage() {
  const { status } = useSession()
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [isPrivate, setIsPrivate] = useState(false)
  const [uploadedAt, setUploadedAt] = useState(() => {
    // Default to current date and time
    const now = new Date()
    return now.toISOString().slice(0, 16) // YYYY-MM-DDTHH:MM format
  })
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  if (status === "unauthenticated") {
    router.push("/auth/signin")
    return null
  }

  if (status === "loading") {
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    setError("")
    
    if (selectedFile) {
      // Validate file type
      if (!selectedFile.type.startsWith("video/")) {
        setError("Please select a video file")
        return
      }
      
      // Validate file size (50MB max)
      const maxSize = 50 * 1024 * 1024 // 50MB
      if (selectedFile.size > maxSize) {
        setError("File size must be less than 50MB")
        return
      }
      
      setFile(selectedFile)
      
      // Auto-generate title from filename if title is empty
      if (!title) {
        const fileName = selectedFile.name.split(".")[0]
        setTitle(fileName.replace(/[_-]/g, " "))
      }
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!file || !title.trim()) {
      setError("Please select a file and enter a title")
      return
    }

    if (!uploadedAt) {
      setError("Please select a date and time")
      return
    }

    if (tags.length === 0) {
      setError("Please select at least one technique tag")
      return
    }

    setIsUploading(true)
    setError("")
    setUploadProgress(0)

    try {
      const formData = new FormData()
      formData.append("video", file)
      formData.append("title", title.trim())
      formData.append("description", description.trim())
      formData.append("tags", JSON.stringify(tags))
      formData.append("isPrivate", isPrivate.toString())
      formData.append("uploadedAt", uploadedAt)

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const response = await fetch("/api/videos/upload", {
        method: "POST",
        body: formData,
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      const data = await response.json()

      if (response.ok) {
        // Generate and upload thumbnail after successful video upload
        try {
          const thumbnailBlob = await generateVideoThumbnailBlob(file)
          
          const thumbnailFormData = new FormData()
          thumbnailFormData.append("thumbnail", thumbnailBlob)
          thumbnailFormData.append("videoId", data.video.id)

          await fetch("/api/videos/upload-thumbnail", {
            method: "POST",
            body: thumbnailFormData,
          })
        } catch (thumbnailError) {
          console.error("Failed to generate thumbnail:", thumbnailError)
          // Don't fail the upload if thumbnail generation fails
        }

        setSuccess(true)
        setTimeout(() => {
          router.push("/dashboard")
        }, 2000)
      } else {
        setError(data.error || "Failed to upload video")
        setUploadProgress(0)
      }
    } catch {
      setError("Failed to upload video")
      setUploadProgress(0)
    } finally {
      setIsUploading(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  // Note: formatDuration function removed as it's not currently used
  // const formatDuration = (seconds: number) => {
  //   const minutes = Math.floor(seconds / 60)
  //   const remainingSeconds = seconds % 60
  //   return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
  // }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <CheckCircle className="mx-auto h-16 w-16 text-green-600" />
            <h2 className="mt-4 text-3xl font-bold text-gray-900">Upload Successful!</h2>
            <p className="mt-2 text-lg text-gray-600">
              Your video has been uploaded successfully. Redirecting to dashboard...
            </p>
            <div className="mt-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-12">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Upload Tennis Video</h1>
          <p className="mt-2 text-base sm:text-lg text-gray-600 px-2">
            Upload your tennis gameplay video to receive AI-powered analysis and improvement suggestions.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <form onSubmit={handleUpload} className="space-y-4 sm:space-y-6">
            {error && (
              <div className="rounded-md bg-red-50 p-3 sm:p-4">
                <div className="text-sm text-red-800">{error}</div>
              </div>
            )}

            {/* Video Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Video Title
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Forehand Practice Session"
                className="block w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            {/* Video Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description (Optional)
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happens in this video, what you were working on, or any notes about the session..."
                rows={3}
                className="block w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                Add details about your practice session, what techniques you were working on, or any other relevant information.
              </p>
            </div>

            {/* Upload Date and Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="uploadedAt" className="block text-sm font-medium text-gray-700 mb-2">
                  Date and Time
                </label>
                <input
                  type="datetime-local"
                  id="uploadedAt"
                  value={uploadedAt}
                  onChange={(e) => setUploadedAt(e.target.value)}
                  className="block w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
                <p className="mt-1 text-xs sm:text-sm text-gray-500">
                  When was this video recorded?
                </p>
              </div>

              {/* Privacy Setting */}
              <div className="flex flex-col justify-center">
                <div className="flex items-center">
                  <input
                    id="private-video"
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="private-video" className="ml-2 block text-sm text-gray-700">
                    Make this video private
                  </label>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-gray-500 ml-6">
                  Private videos are only visible to you
                </p>
              </div>
            </div>

            {/* Tennis Technique Tags */}
            <TagSelector
              selectedTags={tags}
              onTagsChange={setTags}
            />

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Video File
              </label>
              
              {!file ? (
                <div className="mt-1 flex justify-center px-4 sm:px-6 pt-4 sm:pt-5 pb-5 sm:pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-blue-400 transition-colors">
                  <div className="space-y-1 text-center">
                    <Upload className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600 justify-center items-center flex-wrap">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                      >
                        <span>Upload a video file</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          accept="video/*"
                          onChange={handleFileChange}
                          required
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">
                      MP4, MOV, AVI up to 50MB
                    </p>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-300 rounded-md p-3 sm:p-4">
                  <div className="flex items-center space-x-3">
                    <FileVideo className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.size)} • {file.type}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="text-sm text-red-600 hover:text-red-700 flex-shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Upload Progress */}
            {isUploading && (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-blue-700">
                    Uploading...
                  </span>
                  <span className="text-sm text-blue-600">
                    {uploadProgress}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading || !file || !title.trim() || !uploadedAt || tags.length === 0}
                className="w-full sm:w-auto px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? "Uploading..." : "Upload Video"}
              </button>
            </div>
          </form>

          {/* Upload Tips */}
          <div className="mt-6 sm:mt-8 bg-blue-50 border border-blue-200 rounded-md p-3 sm:p-4">
            <h3 className="text-sm font-medium text-blue-800 mb-2">
              Tips for Better Analysis
            </h3>
            <ul className="text-xs sm:text-sm text-blue-700 space-y-1">
              <li>• Record from a side angle to capture your full swing</li>
              <li>• Ensure good lighting and clear video quality</li>
              <li>• Include multiple shots or rallies in your video</li>
              <li>• Keep the camera steady for best results</li>
              <li>• Videos should be at least 10 seconds long</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
