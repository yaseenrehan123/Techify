// import { defineRelations } from "drizzle-orm";
// import { drizzle } from "drizzle-orm/postgres-js"
// import postgres from "postgres"
// import * as schema from "./schema";

// export const relations = defineRelations(schema, (r) => ({
//     users: {
//         posts: r.many.posts()
//     },
//     posts: {
//         user: r.one.users({
//             from: r.posts.userClerkId,
//             to: r.users.clerkId,
//         }),
//         likes: r.many.likes(),
//         comments: r.many.comments(),
//     },
//     likes: {
//         post: r.one.posts({
//             from: r.likes.postId,
//             to: r.posts.id,
//         }),
//         user: r.one.users({
//             from: r.likes.userClerkId,
//             to: r.users.clerkId,
//         }),
//     },
//     comments: {
//         user: r.one.users({
//             from: r.comments.userClerkId,
//             to: r.users.clerkId
//         }),
//         post: r.one.posts({
//             from: r.comments.postId,
//             to: r.posts.id,
//         }),
//     },
//     viewedPosts: {
//         posts: r.one.posts({
//             from: r.viewedPosts.postId,
//             to: r.posts.id
//         }),
//         users: r.one.users({
//             from: r.viewedPosts.userClerkId,
//             to: r.users.clerkId
//         })
//     },
//     bookmarks: {
//         posts: r.one.posts({
//             from: r.bookmarks.postId,
//             to: r.posts.id
//         }),
//         users: r.one.users({
//             from: r.bookmarks.userClerkId,
//             to: r.users.clerkId
//         })
//     }
// }));

// const client = postgres(process.env.DATABASE_URL!);
// export const db = drizzle({ client, relations })
