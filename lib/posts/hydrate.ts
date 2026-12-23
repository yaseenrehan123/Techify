// src/lib/posts/hydrate.ts
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/src/drizzle/db";
import { like, bookmark, comment, user } from "@/src/drizzle/schema"
import { FeedPostItem, PostObject, PostRow } from "../types";
export async function hydrateUserPostFlags<T extends FeedPostItem>(
    posts: readonly T[],
    currentUserId?: string | null
): Promise<Array<PostObject>> {
    if (!currentUserId || posts.length === 0) {
        return posts.map((post: any) => ({
            ...post,
            isLiked: false,
            isBookMarked: false,
        }));
    }

    const postIds = posts.map((p) => p.id);

    const [userLike, userBookmark] = await Promise.all([
        db
            .select({ postId: like.postId })
            .from(like)
            .where(
                and(
                    eq(like.userClerkId, currentUserId),
                    inArray(like.postId, postIds)
                )
            ),
        db
            .select({ postId: bookmark.postId })
            .from(bookmark)
            .where(
                and(
                    eq(bookmark.userClerkId, currentUserId),
                    inArray(bookmark.postId, postIds)
                )
            ),
    ]);

    const likedSet = new Set(userLike.map((l) => l.postId));
    const bookmarkedSet = new Set(userBookmark.map((b) => b.postId));
    return posts.map((post) => ({
        ...post,
        isLiked: likedSet.has(post.id),
        isBookMarked: bookmarkedSet.has(post.id),
        createdAtString: String(post.createdAt)
    }))
    // const formattedPosts = await Promise.all(
    //     posts.map(async (post: PostRow): Promise<PostObject> => {
    //         const userRows = await db
    //             .select()
    //             .from(user)
    //             .where(eq(user.clerkId, post.userClerkId))
    //             .limit(1)
    //         const foundUser = userRows[0]
    //         return {
    //             ...post,
    //             isLiked: likedSet.has(post.id),
    //             isBookMarked: bookmarkedSet.has(post.id),
    //             likesCount: await db.$count(like, eq(like.postId, post.id)),
    //             commentsCount: await db.$count(comment, eq(comment.postId, post.id)),
    //             username: foundUser.username ?? "",
    //             createdAtString: post.createdAt.toString(),
    //         }
    //     })
    // )
    // return formattedPosts
    // return posts.map((post: PostRow): PostObject => ({
    //     ...post,
    //     isLiked: likedSet.has(post.id),
    //     isBookMarked: bookmarkedSet.has(post.id),
    //     likesCount: await db.$count(like, eq(like.postId, post.id)),
    // }));
}