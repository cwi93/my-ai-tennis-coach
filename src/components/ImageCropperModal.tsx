"use client"

import { useState, useRef, useCallback } from "react"
import { X, Save, RotateCcw } from "lucide-react"
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from "react-image-crop"
import "react-image-crop/dist/ReactCrop.css"

interface ImageCropperModalProps {
  isOpen: boolean
  imageSrc: string
  onClose: () => void
  onSave: (croppedImageBlob: Blob) => void
}

export function ImageCropperModal({ isOpen, imageSrc, onClose, onSave }: ImageCropperModalProps) {
  const [crop, setCrop] = useState<Crop>()
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>()
  const [scale, setScale] = useState(1)
  const [rotate, setRotate] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget
    
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: "%",
          width: 80,
        },
        1, // 1:1 aspect ratio for circle
        width,
        height
      ),
      width,
      height
    )
    
    setCrop(crop)
  }, [])

  const generateCroppedImage = useCallback(async () => {
    const image = imgRef.current
    const canvas = canvasRef.current
    const cropData = completedCrop

    if (!image || !canvas || !cropData) {
      return
    }

    setIsProcessing(true)

    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height

    const offscreen = new OffscreenCanvas(cropData.width, cropData.height)
    const ctx = offscreen.getContext("2d")

    if (!ctx) {
      setIsProcessing(false)
      return
    }

    // Set canvas size to crop dimensions
    canvas.width = cropData.width
    canvas.height = cropData.height

    // Create circular clipping path
    ctx.save()
    ctx.beginPath()
    ctx.arc(cropData.width / 2, cropData.height / 2, Math.min(cropData.width, cropData.height) / 2, 0, 2 * Math.PI)
    ctx.clip()

    // Draw the cropped image
    ctx.drawImage(
      image,
      cropData.x * scaleX,
      cropData.y * scaleY,
      cropData.width * scaleX,
      cropData.height * scaleY,
      0,
      0,
      cropData.width,
      cropData.height
    )

    ctx.restore()

    // Convert to blob
    const blob = await offscreen.convertToBlob({ type: "image/jpeg", quality: 0.9 })
    onSave(blob)
    setIsProcessing(false)
  }, [completedCrop, onSave])

  const resetCrop = () => {
    if (imgRef.current) {
      const { width, height } = imgRef.current
      const crop = centerCrop(
        makeAspectCrop(
          {
            unit: "%",
            width: 80,
          },
          1,
          width,
          height
        ),
        width,
        height
      )
      setCrop(crop)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-lg font-semibold text-gray-900">Crop Profile Picture</h2>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Crop Area - Scrollable Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
          <div className="p-6 space-y-6">
            <div className="mb-4">
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={1}
                circularCrop
                className="max-w-full"
              >
                <img
                  ref={imgRef}
                  src={imageSrc}
                  alt="Crop preview"
                  style={{ transform: `scale(${scale}) rotate(${rotate}deg)` }}
                  onLoad={onImageLoad}
                  className="max-w-full h-auto"
                />
              </ReactCrop>
            </div>

            {/* Controls */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scale: {scale.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rotation: {rotate}°
                </label>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={rotate}
                  onChange={(e) => setRotate(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex justify-center">
                <button
                  onClick={resetCrop}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset Crop
                </button>
              </div>
            </div>

            {/* Preview */}
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-3">Preview (circular crop):</p>
              <div className="inline-block">
                <canvas
                  ref={canvasRef}
                  className="border border-gray-300 rounded-full max-w-32 max-h-32"
                  style={{ maxWidth: "128px", maxHeight: "128px" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 flex-shrink-0">
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={generateCroppedImage}
            disabled={!completedCrop || isProcessing}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Cropped Image
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
