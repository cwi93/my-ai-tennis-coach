export function generateVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    if (!context) {
      reject(new Error('Could not get canvas context'))
      return
    }

    // Set video properties for better compatibility
    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'

    video.addEventListener('loadedmetadata', () => {
      // Set canvas dimensions based on video aspect ratio
      const aspectRatio = video.videoWidth / video.videoHeight
      canvas.width = 320
      canvas.height = Math.round(320 / aspectRatio)

      // Seek to 1 second to avoid black frames, or 10% of duration if shorter
      const seekTime = Math.min(1, video.duration * 0.1)
      video.currentTime = seekTime
    })

    video.addEventListener('seeked', () => {
      try {
        // Draw video frame to canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        
        // Convert canvas to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const thumbnailUrl = URL.createObjectURL(blob)
              // Clean up video URL
              URL.revokeObjectURL(video.src)
              resolve(thumbnailUrl)
            } else {
              reject(new Error('Failed to generate thumbnail blob'))
            }
          },
          'image/jpeg',
          0.8
        )
      } catch (error) {
        URL.revokeObjectURL(video.src)
        reject(new Error('Failed to draw video frame: ' + (error instanceof Error ? error.message : 'Unknown error')))
      }
    })

    video.addEventListener('error', () => {
      URL.revokeObjectURL(video.src)
      const errorMsg = video.error ? 
        `Video error code ${video.error.code}: ${getVideoErrorMessage(video.error.code)}` :
        'Failed to load video'
      reject(new Error(errorMsg))
    })

    // Add timeout to prevent hanging
    const timeout = setTimeout(() => {
      URL.revokeObjectURL(video.src)
      reject(new Error('Video loading timeout - file may be corrupted or unsupported'))
    }, 10000) // 10 second timeout

    // Clear timeout when video loads
    video.addEventListener('loadedmetadata', () => {
      clearTimeout(timeout)
    })

    // Load the video file
    const videoUrl = URL.createObjectURL(file)
    video.src = videoUrl
    video.load()
  })
}

export function generateVideoThumbnailBlob(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    if (!context) {
      reject(new Error('Could not get canvas context'))
      return
    }

    // Set video properties for better compatibility
    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'

    video.addEventListener('loadedmetadata', () => {
      // Set canvas dimensions based on video aspect ratio
      const aspectRatio = video.videoWidth / video.videoHeight
      canvas.width = 320
      canvas.height = Math.round(320 / aspectRatio)

      // Seek to 1 second to avoid black frames, or 10% of duration if shorter
      const seekTime = Math.min(1, video.duration * 0.1)
      video.currentTime = seekTime
    })

    video.addEventListener('seeked', () => {
      try {
        // Draw video frame to canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        
        // Convert canvas to blob
        canvas.toBlob(
          (blob) => {
            // Clean up video URL
            URL.revokeObjectURL(video.src)
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('Failed to generate thumbnail blob'))
            }
          },
          'image/jpeg',
          0.8
        )
      } catch (error) {
        URL.revokeObjectURL(video.src)
        reject(new Error('Failed to draw video frame: ' + (error instanceof Error ? error.message : 'Unknown error')))
      }
    })

    video.addEventListener('error', () => {
      URL.revokeObjectURL(video.src)
      const errorMsg = video.error ? 
        `Video error code ${video.error.code}: ${getVideoErrorMessage(video.error.code)}` :
        'Failed to load video'
      reject(new Error(errorMsg))
    })

    // Add timeout to prevent hanging
    const timeout = setTimeout(() => {
      URL.revokeObjectURL(video.src)
      reject(new Error('Video loading timeout - file may be corrupted or unsupported'))
    }, 10000) // 10 second timeout

    // Clear timeout when video loads
    video.addEventListener('loadedmetadata', () => {
      clearTimeout(timeout)
    })

    // Load the video file
    const videoUrl = URL.createObjectURL(file)
    video.src = videoUrl
    video.load()
  })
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

export function uploadThumbnail(thumbnailBlob: Blob, videoId: string): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      const formData = new FormData()
      formData.append('thumbnail', thumbnailBlob, `${videoId}-thumbnail.jpg`)
      formData.append('videoId', videoId)

      const response = await fetch('/api/videos/upload-thumbnail', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const data = await response.json()
        resolve(data.thumbnailPath)
      } else {
        const errorData = await response.json()
        reject(new Error(errorData.error || 'Failed to upload thumbnail'))
      }
    } catch (error) {
      reject(error)
    }
  })
}
