export function generateClientThumbnail(videoId: string): Promise<string> {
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
    video.crossOrigin = 'anonymous'

    // Add timeout to prevent hanging
    const timeout = setTimeout(() => {
      video.removeAttribute('src')
      video.load()
      reject(new Error('Video loading timeout - file may be corrupted or unsupported'))
    }, 15000) // 15 second timeout

    video.addEventListener('loadedmetadata', () => {
      console.log('Video metadata loaded:', {
        duration: video.duration,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight
      })

      // Set canvas dimensions based on video aspect ratio
      const aspectRatio = video.videoWidth / video.videoHeight
      canvas.width = 320
      canvas.height = Math.round(320 / aspectRatio)

      // Seek to multiple timestamps to find a good frame
      const seekTimes = [
        Math.min(1, video.duration * 0.1),  // 1 second or 10% of duration
        Math.min(3, video.duration * 0.3),  // 3 seconds or 30% of duration
        Math.min(5, video.duration * 0.5),  // 5 seconds or 50% of duration
        video.duration * 0.25,              // 25% of duration
      ]

      let currentAttempt = 0

      const trySeek = () => {
        if (currentAttempt < seekTimes.length) {
          const seekTime = seekTimes[currentAttempt]
          console.log(`Attempting to seek to ${seekTime} seconds (attempt ${currentAttempt + 1})`)
          video.currentTime = seekTime
          currentAttempt++
        } else {
          // All attempts failed
          clearTimeout(timeout)
          video.removeAttribute('src')
          video.load()
          reject(new Error('Could not generate thumbnail - all seek attempts failed'))
        }
      }

      trySeek()
    })

    video.addEventListener('seeked', () => {
      console.log('Video seeked to:', video.currentTime)
      
      try {
        // Clear timeout on successful seek
        clearTimeout(timeout)
        
        // Draw video frame to canvas
        context.fillStyle = '#000000'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        
        // Convert canvas to base64
        const thumbnailData = canvas.toDataURL('image/jpeg', 0.8)
        
        // Clean up
        video.removeAttribute('src')
        video.load()
        
        console.log('Thumbnail generated successfully, data length:', thumbnailData.length)
        resolve(thumbnailData)
        
      } catch (error) {
        clearTimeout(timeout)
        video.removeAttribute('src')
        video.load()
        reject(new Error('Failed to draw video frame: ' + (error instanceof Error ? error.message : 'Unknown error')))
      }
    })

    video.addEventListener('error', (event) => {
      clearTimeout(timeout)
      console.error('Video loading error:', event, video.error)
      
      let errorMessage = 'Failed to load video for thumbnail generation'
      if (video.error) {
        switch (video.error.code) {
          case 1: 
            errorMessage = 'Video loading was aborted. This might happen if the video file is corrupted or the connection was interrupted.'
            break
          case 2: 
            errorMessage = 'Network error occurred while loading the video. Please check your connection and try again.'
            break
          case 3: 
            errorMessage = 'Video decoding error. The video file might be corrupted or in an unsupported format.'
            break
          case 4: 
            errorMessage = 'Video format not supported by your browser. Please try uploading the video in MP4, WebM, or OGV format.'
            break
          default: 
            errorMessage = 'Unknown video error occurred during thumbnail generation.'
        }
      }
      
      video.removeAttribute('src')
      video.load()
      reject(new Error(errorMessage))
    })

    // Start loading the video
    console.log('Loading video from:', `/api/videos/${videoId}/stream`)
    video.src = `/api/videos/${videoId}/stream`
    video.load()
  })
}

export async function generateAndUploadThumbnail(videoId: string): Promise<string> {
  try {
    // Generate thumbnail on client side
    const thumbnailData = await generateClientThumbnail(videoId)
    
    // Upload to server
    const response = await fetch('/api/videos/generate-thumbnail-client', {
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
      const errorData = await response.json()
      throw new Error(errorData.error || `Server error: ${response.status}`)
    }

    const result = await response.json()
    return result.thumbnailPath
    
  } catch (error) {
    console.error('Error in generateAndUploadThumbnail:', error)
    throw error
  }
}
