// import {
//     pgTable,
//     primaryKey,
//     text,
//     timestamp,
//     uuid,
//     vector,
// } from "drizzle-orm/pg-core";

// export const users = pgTable("users", {
//     clerkId: text("clerk_id").primaryKey(),
//     email: text("email").notNull().unique(),
//     username: text("username").notNull(),
//     createdAt: timestamp("created_at").defaultNow().notNull(),
//     updatedAt: timestamp("updated_at").defaultNow().notNull(),
// });

// export const posts = pgTable("posts", {
//     id: uuid("id").defaultRandom().primaryKey(),
//     title: text("title").notNull(),
//     text: text("text").notNull(),
//     userClerkId: text("user_clerk_id")
//         .notNull()
//         .references(() => users.clerkId, { onDelete: "cascade" }),
//     createdAt: timestamp("created_at").defaultNow().notNull(),
//     updatedAt: timestamp("updated_at").defaultNow().notNull(),
//     vector: vector("vector", { dimensions: 384 }),
// });

// export const likes = pgTable(
//     "likes",
//     {
//         postId: uuid("post_id")
//             .notNull()
//             .references(() => posts.id, { onDelete: "cascade" }),
//         userClerkId: text("user_clerk_id")
//             .notNull()
//             .references(() => users.clerkId, { onDelete: "cascade" }),
//     },
//     (table) => [primaryKey({ columns: [table.userClerkId, table.postId] })]
// );

// export const comments = pgTable("comments", {
//     id: uuid("id").defaultRandom().primaryKey(),
//     text: text("text").notNull(),
//     userClerkId: text("user_clerk_id")
//         .notNull()
//         .references(() => users.clerkId),
//     postId: uuid("post_id")
//         .notNull()
//         .references(() => posts.id),
//     createdAt: timestamp("created_at").defaultNow().notNull(),
//     updatedAt: timestamp("updated_at").defaultNow().notNull(),
// });

// export const bookmarks = pgTable(
//     "bookmarks",
//     {
//         postId: uuid("post_id")
//             .notNull()
//             .references(() => posts.id),
//         userClerkId: text("user_clerk_id")
//             .notNull()
//             .references(() => users.clerkId),
//         createdAt: timestamp("created_at").defaultNow().notNull(),
//     },
//     (table) => [primaryKey({ columns: [table.userClerkId, table.postId] })]
// );

// export const viewedPosts = pgTable(
//     "viewed_posts",
//     {
//         postId: uuid("post_id")
//             .notNull()
//             .references(() => posts.id),
//         userClerkId: text("user_clerk_id")
//             .notNull()
//             .references(() => users.clerkId),
//         createdAt: timestamp("created_at").defaultNow().notNull(),
//     },
//     (table) => [primaryKey({ columns: [table.userClerkId, table.postId] })]
// );