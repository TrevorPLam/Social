import React, { createContext, useContext, useState, useCallback } from "react";
import { Post, User, Conversation, MediaType, AudienceFilter } from "@/types";

const CURRENT_USER: User = {
  id: "me",
  username: "you",
  displayName: "Your Name",
  avatarColor: "#0EA5E9",
  avatarInitials: "YN",
  followers: 1482,
  following: 346,
  bio: "Living life one post at a time ✦ Creator • Explorer • Storyteller",
  isFollowing: false,
  postsCount: 47,
};

const MOCK_USERS: User[] = [
  {
    id: "u1",
    username: "nova.kai",
    displayName: "Nova Kai",
    avatarColor: "#F43F5E",
    avatarInitials: "NK",
    followers: 52400,
    following: 312,
    bio: "Photographer & digital nomad 🌍",
    isFollowing: true,
    postsCount: 183,
  },
  {
    id: "u2",
    username: "luca.wave",
    displayName: "Luca Wave",
    avatarColor: "#8B5CF6",
    avatarInitials: "LW",
    followers: 8900,
    following: 901,
    bio: "Music producer | sunset chaser",
    isFollowing: true,
    postsCount: 74,
  },
  {
    id: "u3",
    username: "aria.bloom",
    displayName: "Aria Bloom",
    avatarColor: "#10B981",
    avatarInitials: "AB",
    followers: 120300,
    following: 210,
    bio: "Sustainable living | Plant-based recipes",
    isFollowing: false,
    postsCount: 291,
  },
  {
    id: "u4",
    username: "marco.lens",
    displayName: "Marco Lens",
    avatarColor: "#F59E0B",
    avatarInitials: "ML",
    followers: 34100,
    following: 487,
    bio: "Architecture & street photography",
    isFollowing: true,
    postsCount: 512,
  },
  {
    id: "u5",
    username: "zara.codes",
    displayName: "Zara Codes",
    avatarColor: "#EC4899",
    avatarInitials: "ZC",
    followers: 19800,
    following: 654,
    bio: "Dev by day, creator by night",
    isFollowing: false,
    postsCount: 96,
  },
  {
    id: "u6",
    username: "theo.run",
    displayName: "Theo Run",
    avatarColor: "#06B6D4",
    avatarInitials: "TR",
    followers: 7200,
    following: 822,
    bio: "Ultra runner | Trail enthusiast",
    isFollowing: true,
    postsCount: 138,
  },
];

const INITIAL_POSTS: Post[] = [
  {
    id: "p1",
    userId: "u1",
    user: MOCK_USERS[0],
    type: "photo",
    content: "Golden hour never disappoints. Caught this moment just before the sun dipped below the horizon.",
    imageAsset: "post1",
    likes: 3847,
    comments: 214,
    shares: 89,
    isLiked: false,
    isBookmarked: false,
    timestamp: "2m ago",
    isFriend: true,
    tags: ["photography", "goldenHour", "travel"],
  },
  {
    id: "p2",
    userId: "u2",
    user: MOCK_USERS[1],
    type: "text",
    content: "Finished my new track at 3am and honestly... it might be the best thing I've ever made. The feeling of creating something from nothing never gets old. Drop a 🎵 if you want to hear it first.",
    likes: 1203,
    comments: 487,
    shares: 156,
    isLiked: true,
    isBookmarked: true,
    timestamp: "14m ago",
    isFriend: true,
    tags: ["music", "producer", "newmusic"],
  },
  {
    id: "p3",
    userId: "u3",
    user: MOCK_USERS[2],
    type: "photo",
    content: "This morning's bowl took 10 mins. Eating well doesn't have to be complicated. Recipe in comments!",
    imageAsset: "post3",
    likes: 8932,
    comments: 1204,
    shares: 2341,
    isLiked: false,
    isBookmarked: false,
    timestamp: "1h ago",
    isFriend: false,
    tags: ["healthyEating", "plantBased", "foodie"],
  },
  {
    id: "p4",
    userId: "u4",
    user: MOCK_USERS[3],
    type: "photo",
    content: "Cities look different from above. This coastal view at dusk was worth every minute of the hike.",
    imageAsset: "post2",
    likes: 21400,
    comments: 892,
    shares: 4120,
    isLiked: false,
    isBookmarked: true,
    timestamp: "3h ago",
    isFriend: true,
    tags: ["aerial", "cityscape", "travel"],
  },
  {
    id: "p5",
    userId: "u5",
    user: MOCK_USERS[4],
    type: "text",
    content: "Hot take: the best developers aren't the ones who write the most code — they're the ones who delete the most. Simplicity is the ultimate sophistication.",
    likes: 4521,
    comments: 631,
    shares: 987,
    isLiked: false,
    isBookmarked: false,
    timestamp: "5h ago",
    isFriend: false,
    tags: ["devlife", "coding", "thoughts"],
  },
  {
    id: "p6",
    userId: "u6",
    user: MOCK_USERS[5],
    type: "video",
    content: "35 miles into my 100-mile ultra and I remembered why I do this. The mountains don't care about your PR — they just ask you to show up.",
    videoThumbnailColor: "#064E3B",
    likes: 6712,
    comments: 341,
    shares: 208,
    isLiked: false,
    isBookmarked: false,
    timestamp: "8h ago",
    isFriend: true,
    tags: ["ultraRunning", "trailRunning", "100miles"],
  },
  {
    id: "p7",
    userId: "u1",
    user: MOCK_USERS[0],
    type: "text",
    content: "Just booked flights to 3 new countries this year. Remote work is the best thing that ever happened to travel. The world is genuinely too beautiful to stay in one place.",
    likes: 2109,
    comments: 198,
    shares: 67,
    isLiked: true,
    isBookmarked: false,
    timestamp: "12h ago",
    isFriend: true,
    tags: ["remotework", "travel", "digitalNomad"],
  },
  {
    id: "p8",
    userId: "u3",
    user: MOCK_USERS[2],
    type: "video",
    content: "5-minute meal prep for the entire week. This changed my mornings completely — I've gained back 45 minutes every day.",
    videoThumbnailColor: "#1E3A5F",
    likes: 15203,
    comments: 2341,
    shares: 8901,
    isLiked: false,
    isBookmarked: false,
    timestamp: "1d ago",
    isFriend: false,
    tags: ["mealPrep", "healthyLiving", "productivity"],
  },
];

const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "c1",
    user: MOCK_USERS[0],
    lastMessage: "Omg that shot is INCREDIBLE 😍",
    lastMessageTime: "2m ago",
    unreadCount: 2,
    messages: [
      { id: "m1", senderId: "u1", content: "Hey! Did you see my latest post?", timestamp: "10:14 AM", isRead: true },
      { id: "m2", senderId: "me", content: "Just saw it! The lighting is insane", timestamp: "10:16 AM", isRead: true },
      { id: "m3", senderId: "u1", content: "Omg that shot is INCREDIBLE 😍", timestamp: "10:18 AM", isRead: false },
      { id: "m4", senderId: "u1", content: "How are you doing?", timestamp: "10:18 AM", isRead: false },
    ],
  },
  {
    id: "c2",
    user: MOCK_USERS[1],
    lastMessage: "The new track drops Friday 🔥",
    lastMessageTime: "1h ago",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "u2", content: "Bro you need to hear this", timestamp: "9:00 AM", isRead: true },
      { id: "m2", senderId: "me", content: "Send it!", timestamp: "9:02 AM", isRead: true },
      { id: "m3", senderId: "u2", content: "The new track drops Friday 🔥", timestamp: "9:05 AM", isRead: true },
    ],
  },
  {
    id: "c3",
    user: MOCK_USERS[3],
    lastMessage: "Where was that location exactly?",
    lastMessageTime: "3h ago",
    unreadCount: 1,
    messages: [
      { id: "m1", senderId: "me", content: "Love your latest shots!", timestamp: "Yesterday", isRead: true },
      { id: "m2", senderId: "u4", content: "Thanks so much!", timestamp: "Yesterday", isRead: true },
      { id: "m3", senderId: "u4", content: "Where was that location exactly?", timestamp: "3h ago", isRead: false },
    ],
  },
  {
    id: "c4",
    user: MOCK_USERS[5],
    lastMessage: "See you at the trailhead at 5am!",
    lastMessageTime: "Yesterday",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "u6", content: "Running Sunday?", timestamp: "Yesterday", isRead: true },
      { id: "m2", senderId: "me", content: "Definitely, which trail?", timestamp: "Yesterday", isRead: true },
      { id: "m3", senderId: "u6", content: "See you at the trailhead at 5am!", timestamp: "Yesterday", isRead: true },
    ],
  },
  {
    id: "c5",
    user: MOCK_USERS[4],
    lastMessage: "Just pushed the fix, let me know what you think",
    lastMessageTime: "2d ago",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "u5", content: "Just pushed the fix, let me know what you think", timestamp: "2d ago", isRead: true },
    ],
  },
];

interface AppContextType {
  currentUser: User;
  posts: Post[];
  conversations: Conversation[];
  mediaFilter: MediaType;
  audienceFilter: AudienceFilter;
  setMediaFilter: (f: MediaType) => void;
  setAudienceFilter: (f: AudienceFilter) => void;
  toggleLike: (postId: string) => void;
  toggleBookmark: (postId: string) => void;
  sendMessage: (conversationId: string, content: string) => void;
  markConversationRead: (conversationId: string) => void;
  filteredPosts: Post[];
  allUsers: User[];
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [conversations, setConversations] = useState<Conversation[]>(MOCK_CONVERSATIONS);
  const [mediaFilter, setMediaFilter] = useState<MediaType>("all");
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>("forYou");

  const filteredPosts = posts.filter((p) => {
    const mediaMatch = mediaFilter === "all" || p.type === mediaFilter;
    const audienceMatch = audienceFilter === "forYou" || p.isFriend;
    return mediaMatch && audienceMatch;
  });

  const toggleLike = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 }
          : p
      )
    );
  }, []);

  const toggleBookmark = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, isBookmarked: !p.isBookmarked } : p
      )
    );
  }, []);

  const sendMessage = useCallback((conversationId: string, content: string) => {
    const newMsg = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      senderId: "me",
      content,
      timestamp: "Just now",
      isRead: true,
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, newMsg], lastMessage: content, lastMessageTime: "Just now" }
          : c
      )
    );
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, unreadCount: 0, messages: c.messages.map((m) => ({ ...m, isRead: true })) }
          : c
      )
    );
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentUser: CURRENT_USER,
        posts,
        conversations,
        mediaFilter,
        audienceFilter,
        setMediaFilter,
        setAudienceFilter,
        toggleLike,
        toggleBookmark,
        sendMessage,
        markConversationRead,
        filteredPosts,
        allUsers: MOCK_USERS,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
