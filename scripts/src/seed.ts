import {
  bookmarksTable,
  conversationParticipantsTable,
  conversationsTable,
  db,
  followsTable,
  likesTable,
  messagesTable,
  postsTable,
  usersTable,
} from "@workspace/db";

async function seed() {
  console.log("🌱 Seeding database...");

  // Users
  const users = await db
    .insert(usersTable)
    .values([
      {
        username: "you",
        displayName: "Your Name",
        avatarColor: "#0EA5E9",
        avatarInitials: "YN",
        bio: "Living life one post at a time ✦ Creator • Explorer • Storyteller",
      },
      {
        username: "nova.kai",
        displayName: "Nova Kai",
        avatarColor: "#F43F5E",
        avatarInitials: "NK",
        bio: "Photographer & digital nomad 🌍",
      },
      {
        username: "luca.wave",
        displayName: "Luca Wave",
        avatarColor: "#8B5CF6",
        avatarInitials: "LW",
        bio: "Music producer | sunset chaser",
      },
      {
        username: "aria.bloom",
        displayName: "Aria Bloom",
        avatarColor: "#10B981",
        avatarInitials: "AB",
        bio: "Sustainable living | Plant-based recipes",
      },
      {
        username: "marco.lens",
        displayName: "Marco Lens",
        avatarColor: "#F59E0B",
        avatarInitials: "ML",
        bio: "Architecture & street photography",
      },
      {
        username: "zara.codes",
        displayName: "Zara Codes",
        avatarColor: "#EC4899",
        avatarInitials: "ZC",
        bio: "Dev by day, creator by night",
      },
      {
        username: "theo.run",
        displayName: "Theo Run",
        avatarColor: "#06B6D4",
        avatarInitials: "TR",
        bio: "Ultra runner | Trail enthusiast",
      },
    ])
    .returning();

  const [me, nova, luca, aria, marco, zara, theo] = users;
  console.log(`✓ Created ${users.length} users (me = id ${me.id})`);

  // Follows (user 1 follows 2,3,5,7)
  await db.insert(followsTable).values([
    { followerId: me.id, followingId: nova.id },
    { followerId: me.id, followingId: luca.id },
    { followerId: me.id, followingId: marco.id },
    { followerId: me.id, followingId: theo.id },
    { followerId: nova.id, followingId: me.id },
    { followerId: luca.id, followingId: me.id },
    { followerId: aria.id, followingId: me.id },
  ]);
  console.log("✓ Created follows");

  // Posts
  const posts = await db
    .insert(postsTable)
    .values([
      {
        userId: nova.id,
        type: "photo",
        content: "Golden hour never disappoints. Caught this moment just before the sun dipped below the horizon.",
        mediaUrl: null,
      },
      {
        userId: luca.id,
        type: "text",
        content: "Finished my new track at 3am and honestly... it might be the best thing I've ever made. The feeling of creating something from nothing never gets old. Drop a 🎵 if you want to hear it first.",
      },
      {
        userId: aria.id,
        type: "photo",
        content: "This morning's bowl took 10 mins. Eating well doesn't have to be complicated. Recipe in comments!",
        mediaUrl: null,
      },
      {
        userId: marco.id,
        type: "photo",
        content: "Cities look different from above. This coastal view at dusk was worth every minute of the hike.",
        mediaUrl: null,
      },
      {
        userId: zara.id,
        type: "text",
        content: "Hot take: the best developers aren't the ones who write the most code — they're the ones who delete the most. Simplicity is the ultimate sophistication.",
      },
      {
        userId: theo.id,
        type: "video",
        content: "35 miles into my 100-mile ultra and I remembered why I do this. The mountains don't care about your PR — they just ask you to show up.",
      },
      {
        userId: nova.id,
        type: "text",
        content: "Just booked flights to 3 new countries this year. Remote work is the best thing that ever happened to travel. The world is genuinely too beautiful to stay in one place.",
      },
      {
        userId: aria.id,
        type: "video",
        content: "5-minute meal prep for the entire week. This changed my mornings completely — I've gained back 45 minutes every day.",
      },
      {
        userId: me.id,
        type: "text",
        content: "First post on Pulse! Excited to share this journey with everyone. Stay tuned for more content 🚀",
      },
    ])
    .returning();

  console.log(`✓ Created ${posts.length} posts`);

  // Likes
  await db.insert(likesTable).values([
    { userId: me.id, postId: posts[1].id }, // me likes luca's post
    { userId: me.id, postId: posts[6].id }, // me likes nova's second post
    { userId: nova.id, postId: posts[1].id },
    { userId: luca.id, postId: posts[0].id },
    { userId: aria.id, postId: posts[4].id },
    { userId: marco.id, postId: posts[0].id },
    { userId: theo.id, postId: posts[5].id },
    { userId: zara.id, postId: posts[4].id },
  ]);
  console.log("✓ Created likes");

  // Bookmarks
  await db.insert(bookmarksTable).values([
    { userId: me.id, postId: posts[1].id },
    { userId: me.id, postId: posts[3].id },
  ]);
  console.log("✓ Created bookmarks");

  // Conversations + messages
  const [conv1] = await db.insert(conversationsTable).values({}).returning();
  const [conv2] = await db.insert(conversationsTable).values({}).returning();
  const [conv3] = await db.insert(conversationsTable).values({}).returning();

  await db.insert(conversationParticipantsTable).values([
    { conversationId: conv1.id, userId: me.id },
    { conversationId: conv1.id, userId: nova.id },
    { conversationId: conv2.id, userId: me.id },
    { conversationId: conv2.id, userId: luca.id },
    { conversationId: conv3.id, userId: me.id },
    { conversationId: conv3.id, userId: marco.id },
  ]);

  await db.insert(messagesTable).values([
    { conversationId: conv1.id, senderId: nova.id, content: "Hey! Did you see my latest post?", isRead: true },
    { conversationId: conv1.id, senderId: me.id, content: "Just saw it! The lighting is insane", isRead: true },
    { conversationId: conv1.id, senderId: nova.id, content: "Omg that shot is INCREDIBLE 😍", isRead: false },
    { conversationId: conv1.id, senderId: nova.id, content: "How are you doing?", isRead: false },
    { conversationId: conv2.id, senderId: luca.id, content: "Bro you need to hear this", isRead: true },
    { conversationId: conv2.id, senderId: me.id, content: "Send it!", isRead: true },
    { conversationId: conv2.id, senderId: luca.id, content: "The new track drops Friday 🔥", isRead: true },
    { conversationId: conv3.id, senderId: me.id, content: "Love your latest shots!", isRead: true },
    { conversationId: conv3.id, senderId: marco.id, content: "Thanks so much!", isRead: true },
    { conversationId: conv3.id, senderId: marco.id, content: "Where was that location exactly?", isRead: false },
  ]);

  console.log("✓ Created conversations and messages");
  console.log("\n✅ Seed complete! Current user is id =", me.id, "(always use x-user-id: 1)");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
