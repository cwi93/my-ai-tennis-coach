import ffmpeg from "fluent-ffmpeg"
import { join } from "path"
import { mkdir } from "fs/promises"
import { v4 as uuidv4 } from "uuid"

interface ThumbnailOptions {
  seekTime?: number
  size?: string
  quality?: number
}

export async function generateServerThumbnail(
  videoPath: string,
  options: ThumbnailOptions = {}
): Promise<string | null> {
  const {
    seekTime = 1,
    size = "320x240",
    quality = 2
  } = options

  try {
    const uploadDir = process.env.UPLOAD_DIR || "./uploads"
    const thumbnailDir = join(uploadDir, "thumbnails")
    
    // Ensure thumbnails directory exists
    await mkdir(thumbnailDir, { recursive: true })

    const thumbnailFilename = `${uuidv4()}-thumbnail.jpg`
    const thumbnailFullPath = join(thumbnailDir, thumbnailFilename)
    const thumbnailRelativePath = `thumbnails/${thumbnailFilename}`

    console.log(`Generating thumbnail for: ${videoPath}`)
    console.log(`Output path: ${thumbnailFullPath}`)

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .seekInput(seekTime)
        .frames(1)
        .size(size)
        .outputOptions([
          `-q:v ${quality}`, // JPEG quality (1-31, lower is better)
          '-update 1', // Update single image
          '-y' // Overwrite output file
        ])
        .output(thumbnailFullPath)
        .on('start', (commandLine) => {
          console.log('FFmpeg command:', commandLine)
        })
        .on('end', () => {
          console.log('Thumbnail generated successfully:', thumbnailRelativePath)
          resolve(thumbnailRelativePath)
        })
        .on('error', (err, stdout, stderr) => {
          console.error('FFmpeg thumbnail generation error:', err.message)
          console.error('FFmpeg stderr:', stderr)
          
          // Try fallback strategies
          tryFallbackGeneration(videoPath, thumbnailFullPath, thumbnailRelativePath)
            .then(resolve)
            .catch(reject)
        })
        .run()
    })
  } catch (error) {
    console.error('Error in generateServerThumbnail:', error)
    return null
  }
}

async function tryFallbackGeneration(
  videoPath: string,
  thumbnailFullPath: string,
  thumbnailRelativePath: string
): Promise<string | null> {
  const fallbackStrategies = [
    { seekTime: 3, description: '3 seconds' },
    { seekTime: 5, description: '5 seconds' },
    { seekTime: 0.5, description: '0.5 seconds' },
    { seekTime: 10, description: '10 seconds' }
  ]

  for (const strategy of fallbackStrategies) {
    try {
      console.log(`Trying fallback thumbnail generation at ${strategy.description}...`)
      
      await new Promise<void>((resolve, reject) => {
        ffmpeg(videoPath)
          .seekInput(strategy.seekTime)
          .frames(1)
          .size('320x240')
          .outputOptions(['-q:v 3', '-y'])
          .output(thumbnailFullPath)
          .on('end', () => {
            console.log(`Fallback thumbnail generated successfully at ${strategy.description}:`, thumbnailRelativePath)
            resolve()
          })
          .on('error', (err) => {
            console.error(`Fallback at ${strategy.description} failed:`, err.message)
            reject(err)
          })
          .run()
      })

      return thumbnailRelativePath
    } catch (error) {
      console.error(`Fallback strategy ${strategy.description} failed:`, error)
      continue
    }
  }

  console.error('All fallback strategies failed')
  return null
}

export function getThumbnailPath(thumbnailFilename: string): string {
  return `/api/thumbnails/${thumbnailFilename.split('/').pop()}`
}

export function isFFmpegAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    ffmpeg.ffprobe('', (err) => {
      // If we get any response (even an error about empty input), FFmpeg is available
      resolve(err ? err.message !== 'spawn ffmpeg ENOENT' : true)
    })
  })
}
