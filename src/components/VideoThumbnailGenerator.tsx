"use client"

import { useRef, useState } from "react"
import { Image as ImageIcon } from "lucide-react"

interface VideoThumbnailGeneratorProps {
  videoId: string
  onThumbnailGenerated: (thumbnail: string) => void
  isGenerating: boolean
}

function getVideoErrorMessage(code: number): string {
  switch (code) {
    case 1: return 'MEDIA_ERR_ABORTED - Video loading was aborted'
    case 2: return 'MEDIA_ERR_NETWORK - Network error occurred'
    case 3: return 'MEDIA_ERR_DECODE - Video decoding error'
    case 4: return 'MEDIA_ERR_SRC_NOT_SUPPORTED - Video format not supported'
    default: return 'Unknown video error'
  }
}

export function VideoThumbnailGenerator({ 
  videoId, 
  onThumbnailGenerated,
  isGenerating 
}: VideoThumbnailGeneratorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const generateThumbnail = async () => {
    if (!videoRef.current || !canvasRef.current) return

    console.log('Starting thumbnail generation for video ID:', videoId)
    setIsProcessing(true)

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        throw new Error('Could not get canvas context')
      }

      // Set canvas dimensions
      canvas.width = 320
      canvas.height = 240

      // Wait for video to load and generate thumbnail
      const thumbnailData = await new Promise<string>((resolve, reject) => {
        // Add timeout to prevent hanging
        const timeout = setTimeout(() => {
          reject(new Error('Video loading timeout - file may be corrupted or unsupported'))
        }, 10000) // 10 second timeout

        video.onloadedmetadata = () => {
          clearTimeout(timeout)
          // Seek to 50% of video duration
          console.log('Video loaded, duration:', video.duration, 'seeking to 50%')
          video.currentTime = video.duration * 0.5
        }

        video.onseeked = () => {
          console.log('Video seeked to:', video.currentTime)
          // Draw the current frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          
          // Convert canvas to base64
          const thumbnailData = canvas.toDataURL('image/jpeg', 0.8)
          console.log('Thumbnail generated, data length:', thumbnailData.length)
          
          resolve(thumbnailData)
        }

        video.onerror = (error) => {
          clearTimeout(timeout)
          console.error('Video loading error:', error)
          const errorMsg = video.error ? 
            `Video error code ${video.error.code}: ${getVideoErrorMessage(video.error.code)}` :
            'Failed to load video'
          reject(new Error(errorMsg))
        }
        
        // Load the video
        console.log('Loading video from:', `/api/videos/${videoId}/stream`)
        video.src = `/api/videos/${videoId}/stream`
        video.load()
      })

      // Send to server
      const response = await fetch('/api/videos/generate-thumbnail', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          videoId,
          thumbnailData
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Server response:', response.status, errorText)
        throw new Error(`Failed to save thumbnail: ${response.status} ${errorText}`)
      }

      const result = await response.json()
      onThumbnailGenerated(result.thumbnail)

    } catch (error) {
      console.error('Error generating thumbnail:', error)
      alert(`Failed to generate thumbnail: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="w-32 h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
      {isProcessing || isGenerating ? (
        <div className="text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-1"></div>
          <span className="text-xs text-gray-500">Generating...</span>
        </div>
      ) : (
        <button
          onClick={generateThumbnail}
          className="text-gray-400 hover:text-blue-600 transition-colors text-xs p-2"
          title="Generate thumbnail"
        >
          <div className="text-center">
            <ImageIcon className="h-6 w-6 mx-auto mb-1" />
            <span>Generate Thumbnail</span>
          </div>
        </button>
      )}
      
      {/* Hidden video and canvas elements */}
      <video
        ref={videoRef}
        style={{ display: 'none' }}
        muted
        playsInline
      />
      <canvas
        ref={canvasRef}
        style={{ display: 'none' }}
      />
    </div>
  )
}
