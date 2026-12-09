// src/lib/posts/hydrate.ts
import { and, eq, inArray } from "drizzle-orm";
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db";
//import { like, bookmark } from "@/src/outdatedDrizzle/schemaedSchema";
import { like, bookmark } from "@/src/drizzle/schema"
export async function hydrateUserPostFlags<T extends { id: string }>(
    posts: any,
    currentUserId?: string | null
): Promise<Array<T & { isLiked: boolean; isBookMarked: boolean }>> {
    if (!currentUserId || posts.length === 0) {
        return posts.map((post: any) => ({
            ...post,
            isLiked: false,
            isBookMarked: false,
        }));
    }

    const postIds = posts.map((p: any) => p.id);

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

    return posts.map((post: any) => ({
        ...post,
        isLiked: likedSet.has(post.id),
        isBookMarked: bookmarkedSet.has(post.id),
    }));
}