import { prisma } from "@/lib/prisma"

export type NotificationType = "LIKE" | "COMMENT" | "FRIEND_REQUEST" | "FRIEND_ACCEPTED"

export interface CreateNotificationParams {
  type: NotificationType
  userId: string // Who receives the notification
  actorId: string // Who triggered the notification
  videoId?: string
  friendshipId?: string
  customMessage?: string
}

export async function createNotification({
  type,
  userId,
  actorId,
  videoId,
  friendshipId,
  customMessage
}: CreateNotificationParams) {
  // Don't send notification to yourself
  if (userId === actorId) {
    return null
  }

  try {
    // Get actor info for message generation
    const actor = await prisma.user.findUnique({
      where: { id: actorId },
      select: { name: true, email: true }
    })

    if (!actor) {
      throw new Error("Actor not found")
    }

    const actorName = actor.name || actor.email

    // Generate appropriate message based on type
    let message = customMessage
    if (!message) {
      switch (type) {
        case "LIKE":
          const video = videoId ? await prisma.video.findUnique({
            where: { id: videoId },
            select: { title: true }
          }) : null
          message = `${actorName} liked your video${video ? ` "${video.title}"` : ""}`
          break
        case "COMMENT":
          const commentVideo = videoId ? await prisma.video.findUnique({
            where: { id: videoId },
            select: { title: true }
          }) : null
          message = `${actorName} commented on your video${commentVideo ? ` "${commentVideo.title}"` : ""}`
          break
        case "FRIEND_REQUEST":
          message = `${actorName} sent you a friend request`
          break
        case "FRIEND_ACCEPTED":
          message = `${actorName} accepted your friend request`
          break
      }
    }

    // Create the notification
    const notification = await prisma.notification.create({
      data: {
        type,
        message: message!,
        userId,
        actorId,
        videoId,
        friendshipId
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        video: {
          select: {
            id: true,
            title: true,
            thumbnail: true
          }
        }
      }
    })

    return notification
  } catch (error) {
    console.error("Error creating notification:", error)
    return null
  }
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  try {
    const count = await prisma.notification.count({
      where: {
        userId,
        isRead: false
      }
    })
    return count
  } catch (error) {
    console.error("Error getting unread notification count:", error)
    return 0
  }
}
