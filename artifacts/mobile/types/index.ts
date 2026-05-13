export type MediaType = "all" | "photo" | "video" | "text";
export type AudienceFilter = "forYou" | "friends";

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarInitials: string;
  followers: number;
  following: number;
  bio: string;
  isFollowing: boolean;
  postsCount: number;
}

export interface Post {
  id: string;
  userId: string;
  user: User;
  type: "text" | "photo" | "video";
  content: string;
  imageAsset?: "post1" | "post2" | "post3";
  videoThumbnailColor?: string;
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
  isBookmarked: boolean;
  timestamp: string;
  isFriend: boolean;
  tags?: string[];
}

export interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  user: User;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  messages: Message[];
}
