"use client"

import { useState } from "react"
import { X, Save, Calendar, Type } from "lucide-react"
import { TagSelector } from "./TagSelector"

interface Video {
  id: string
  title: string
  description?: string | null
  tags?: string | null
  uploadedAt: string
  isPrivate?: boolean
}

interface EditVideoModalProps {
  video: Video
  isOpen: boolean
  onClose: () => void
  onSave: (videoId: string, title: string, description: string, tags: string[], uploadedAt: string, isPrivate: boolean) => Promise<void>
}

export function EditVideoModal({ video, isOpen, onClose, onSave }: EditVideoModalProps) {
  const [title, setTitle] = useState(video.title)
  const [description, setDescription] = useState(video.description || "")
  const [tags, setTags] = useState<string[]>(() => {
    if (video.tags) {
      try {
        return JSON.parse(video.tags)
      } catch {
        return []
      }
    }
    return []
  })
  const [uploadedAt, setUploadedAt] = useState(() => {
    // Format the date for datetime-local input
    const date = new Date(video.uploadedAt)
    return date.toISOString().slice(0, 16) // YYYY-MM-DDTHH:MM format
  })
  const [isPrivate, setIsPrivate] = useState(video.isPrivate || false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSave = async () => {
    if (!title.trim()) {
      setError("Title is required")
      return
    }

    if (tags.length === 0) {
      setError("Please select at least one technique tag")
      return
    }

    if (!uploadedAt) {
      setError("Date is required")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      await onSave(video.id, title.trim(), description.trim(), tags, uploadedAt, isPrivate)
      onClose()
    } catch {
      setError("Failed to save changes")
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      // Reset form when closing
      setTitle(video.title)
      setUploadedAt(new Date(video.uploadedAt).toISOString().slice(0, 16))
      setError("")
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Edit Video</h2>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-800">{error}</div>
            </div>
          )}

          {/* Title Field */}
          <div>
            <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700 mb-2">
              <Type className="inline h-4 w-4 mr-1" />
              Video Title
            </label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              disabled={isLoading}
            />
          </div>

          {/* Description Field */}
          <div>
            <label htmlFor="edit-description" className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happens in this video, what you were working on, or any notes about the session..."
              rows={3}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              disabled={isLoading}
            />
            <p className="mt-1 text-sm text-gray-500">
              Add details about your practice session, what techniques you were working on, or any other relevant information.
            </p>
          </div>

          {/* Tags Field */}
          <TagSelector
            selectedTags={tags}
            onTagsChange={setTags}
          />

          {/* Date Field */}
          <div>
            <label htmlFor="edit-date" className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline h-4 w-4 mr-1" />
              Upload Date & Time
            </label>
            <input
              id="edit-date"
              type="datetime-local"
              value={uploadedAt}
              onChange={(e) => setUploadedAt(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              disabled={isLoading}
            />
          </div>

          {/* Privacy Setting */}
          <div>
            <div className="flex items-center">
              <input
                id="edit-private-video"
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isLoading}
              />
              <label htmlFor="edit-private-video" className="ml-2 block text-sm text-gray-700">
                Make this video private
              </label>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Private videos won't be visible on your public profile to friends
            </p>
          </div>

          {/* Preview */}
          <div className="bg-gray-50 p-4 rounded-md">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Preview</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Title:</strong> {title || "Untitled"}</p>
              <p><strong>Tags:</strong> {tags.length > 0 ? tags.join(", ") : "No tags selected"}</p>
              <p><strong>Date:</strong> {uploadedAt ? new Date(uploadedAt).toLocaleString() : "No date selected"}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isLoading || !title.trim() || !uploadedAt}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
