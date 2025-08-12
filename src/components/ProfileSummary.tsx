"use client"

import Link from "next/link"
import { User, Users, FileVideo, Calendar } from "lucide-react"

interface ProfileUser {
  id: string
  name: string
  image?: string
  createdAt: string
}

interface ProfileSummaryProps {
  user: ProfileUser
  friendCount: number
  publicVideoCount: number
}

export function ProfileSummary({ user, friendCount, publicVideoCount }: ProfileSummaryProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <div className="flex items-center space-x-4">
        {/* Profile Picture */}
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
          {user.image ? (
            <img
              src={user.image}
              alt={user.name}
              className="w-16 h-16 rounded-full"
            />
          ) : (
            <User className="w-8 h-8 text-blue-600" />
          )}
        </div>

        {/* Profile Info */}
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
          
          {/* Stats */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center text-sm text-gray-600">
              <Users className="h-4 w-4 mr-1" />
              <span className="font-medium">{friendCount}</span>
              <span className="ml-1">friends</span>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <FileVideo className="h-4 w-4 mr-1" />
              <span className="font-medium">{publicVideoCount}</span>
              <span className="ml-1">public videos</span>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="h-4 w-4 mr-1" />
              <span>Joined {formatDate(user.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col space-y-2">
          <Link
            href={`/profile/${user.id}`}
            className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors text-center"
          >
            View Profile
          </Link>
          <Link
            href="/upload"
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors text-center"
          >
            Upload Video
          </Link>
        </div>
      </div>
    </div>
  )
}
