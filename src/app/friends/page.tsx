"use client"

import { useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Navigation } from "@/components/Navigation"
import { 
  Search, 
  UserPlus, 
  UserCheck, 
  UserX, 
  Users, 
  Clock,
  X
} from "lucide-react"

interface User {
  id: string
  name: string
  email: string
  city: string
  image?: string
  createdAt: string
  friendshipStatus?: string | null
  friendshipId?: string | null
  isRequestSender?: boolean
}

interface Friendship {
  id: string
  user: User
  status: string
  createdAt: string
  isCurrentUserSender: boolean
}

export default function FriendsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [friends, setFriends] = useState<Friendship[]>([])
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [sentRequests, setSentRequests] = useState<Friendship[]>([]) // TODO: Implement sent requests display
  const [receivedRequests, setReceivedRequests] = useState<Friendship[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"friends" | "search" | "requests">("friends")

  useEffect(() => {
    if (status === "loading") return
    if (!session) {
      router.push("/auth/signin")
      return
    }
    
    fetchFriends()
  }, [session, status, router])

  const fetchFriends = async () => {
    try {
      const response = await fetch("/api/friends")
      const data = await response.json()
      
      if (response.ok) {
        setFriends(data.friends)
        setSentRequests(data.sentRequests)
        setReceivedRequests(data.receivedRequests)
      }
    } catch (error) {
      console.error("Error fetching friends:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const searchUsers = useCallback(async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      
      if (response.ok) {
        setSearchResults(data.users)
      } else {
        console.error("Search error:", data.error)
      }
    } catch (error) {
      console.error("Error searching users:", error)
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery])

  const handleFriendshipAction = async (action: string, userId: string) => {
    try {
      const response = await fetch("/api/friends", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, userId }),
      })

      const data = await response.json()
      
      if (response.ok) {
        // Refresh friends data
        await fetchFriends()
        
        // Update search results if user is in current search
        setSearchResults(prev => prev.map(user => 
          user.id === userId 
            ? { ...user, friendshipStatus: action === "send_request" ? "PENDING" : null }
            : user
        ))
      } else {
        alert(data.error || "Failed to perform action")
      }
    } catch (error) {
      console.error("Error managing friendship:", error)
      alert("Failed to perform action")
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(searchUsers, 300)
    return () => clearTimeout(debounceTimer)
  }, [searchQuery, searchUsers])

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getFriendshipButton = (user: User) => {
    if (user.friendshipStatus === "ACCEPTED") {
      return (
        <button
          onClick={() => handleFriendshipAction("remove_friend", user.id)}
          className="flex items-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
        >
          <UserX className="h-4 w-4 mr-1" />
          Remove Friend
        </button>
      )
    } else if (user.friendshipStatus === "PENDING") {
      if (user.isRequestSender) {
        return (
          <span className="flex items-center px-3 py-2 text-sm bg-yellow-100 text-yellow-700 rounded-md">
            <Clock className="h-4 w-4 mr-1" />
            Request Sent
          </span>
        )
      } else {
        return (
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
            <button
              onClick={() => handleFriendshipAction("accept_request", user.id)}
              className="flex items-center justify-center px-3 py-2 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
            >
              <UserCheck className="h-4 w-4 mr-1" />
              Accept
            </button>
            <button
              onClick={() => handleFriendshipAction("reject_request", user.id)}
              className="flex items-center justify-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
            >
              <X className="h-4 w-4 mr-1" />
              Reject
            </button>
          </div>
        )
      }
    } else {
      return (
        <button
          onClick={() => handleFriendshipAction("send_request", user.id)}
          className="flex items-center justify-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors w-full sm:w-auto"
        >
          <UserPlus className="h-4 w-4 mr-1" />
          Add Friend
        </button>
      )
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Friends</h1>
          <p className="text-sm sm:text-base text-gray-600">Connect with other tennis players and share your progress.</p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row border-b border-gray-200">
            <button
              onClick={() => setActiveTab("friends")}
              className={`flex-1 sm:flex-none px-4 sm:px-6 py-3 text-sm font-medium text-center ${
                activeTab === "friends"
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Users className="h-4 w-4 inline-block mr-1 sm:mr-2" />
              Friends ({friends.length})
            </button>
            <button
              onClick={() => setActiveTab("search")}
              className={`flex-1 sm:flex-none px-4 sm:px-6 py-3 text-sm font-medium text-center ${
                activeTab === "search"
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Search className="h-4 w-4 inline-block mr-1 sm:mr-2" />
              Find Friends
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`flex-1 sm:flex-none px-4 sm:px-6 py-3 text-sm font-medium text-center ${
                activeTab === "requests"
                  ? "text-blue-600 border-b-2 border-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Clock className="h-4 w-4 inline-block mr-2" />
              Requests ({receivedRequests.length})
            </button>
          </div>

          <div className="p-6">
            {activeTab === "friends" && (
              <div>
                {friends.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No friends yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Start connecting with other tennis players by searching for them.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {friends.map((friendship) => (
                      <div key={friendship.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg space-y-3 sm:space-y-0">
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            {friendship.user.image ? (
                              <img
                                src={friendship.user.image}
                                alt={friendship.user.name}
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-full"
                              />
                            ) : (
                              <span className="text-blue-600 font-medium text-sm sm:text-base">
                                {friendship.user.name?.charAt(0) || "?"}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link 
                              href={`/profile/${friendship.user.id}`}
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline block truncate"
                            >
                              {friendship.user.name}
                            </Link>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">{friendship.user.city}</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
                          <span className="text-xs sm:text-sm text-gray-500">
                            Friends since {formatDate(friendship.createdAt)}
                          </span>
                          {getFriendshipButton(friendship.user as User)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "search" && (
              <div>
                <div className="mb-4 sm:mb-6">
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 text-sm sm:text-base border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          searchUsers()
                        }
                      }}
                    />
                  </div>
                  <button
                    onClick={searchUsers}
                    disabled={isSearching || searchQuery.length < 2}
                    className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {isSearching ? "Searching..." : "Search"}
                  </button>
                </div>

                {isSearching ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Searching...</p>
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="space-y-3 sm:space-y-4">
                    {searchResults.map((user) => (
                      <div key={user.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg space-y-3 sm:space-y-0">
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            {user.image ? (
                              <img
                                src={user.image}
                                alt={user.name}
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-full"
                              />
                            ) : (
                              <span className="text-blue-600 font-medium text-sm sm:text-base">
                                {user.name?.charAt(0) || "?"}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link 
                              href={`/profile/${user.id}`}
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline block truncate"
                            >
                              {user.name}
                            </Link>
                            <p className="text-sm text-gray-500">{user.email}</p>
                          </div>
                        </div>
                        {getFriendshipButton(user)}
                      </div>
                    ))}
                  </div>
                ) : searchQuery.trim().length >= 2 ? (
                  <div className="text-center py-8">
                    <Search className="mx-auto h-8 w-8 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">No users found matching "{searchQuery}"</p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Search className="mx-auto h-8 w-8 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">Start typing to search for other tennis players</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "requests" && (
              <div>
                {receivedRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No pending requests</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      You&apos;ll see friend requests from other users here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {receivedRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="flex items-center space-x-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            {request.user.image ? (
                              <img
                                src={request.user.image}
                                alt={request.user.name}
                                className="h-10 w-10 rounded-full"
                              />
                            ) : (
                              <span className="text-blue-600 font-medium">
                                {request.user.name?.charAt(0) || "?"}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{request.user.name}</p>
                            <p className="text-sm text-gray-500">{request.user.email}</p>
                            <p className="text-xs text-gray-400">
                              Sent {formatDate(request.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleFriendshipAction("accept_request", request.user.id)}
                            className="flex items-center px-4 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                          >
                            <UserCheck className="h-4 w-4 mr-1" />
                            Accept
                          </button>
                          <button
                            onClick={() => handleFriendshipAction("reject_request", request.user.id)}
                            className="flex items-center px-4 py-2 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
