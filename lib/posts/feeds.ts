import { db } from "@/src/prisma/db";
import { FetchFilteredPostsFields, FetchViewedPostsFields } from "../types";

export async function fetchViewedPosts({ page, limit, currentUserId = "" }: FetchViewedPostsFields) {
    const offset: number = (page - 1) * limit;
    const entries = await db.orm.public.ViewedPost
        .where({ userId: currentUserId })
        .orderBy((v) => v.createdAt.desc())
        .offset(offset)
        .limit(limit)
        .all()

    const hasMore = entries.length > limit;
    const pageEntries = hasMore ? entries.slice(0, limit) : entries;
    const nextPage = hasMore ? page + 1 : null;

    const postIds: string[] = pageEntries.map((e) => e.postId) as string[];
    if (postIds.length === 0) {
        return { posts: [], nextPage: null }
    }

    const posts = await db.orm.public.Posts
        .where((p) => p.id.in(postIds))
        .all()

    const userClerkIds: string[] = [...new Set(posts.map((p) => p.userClerkId))] as string[]
    const users = userClerkIds.length > 0
        ? await db.orm.public.User.where((u) => u.clerkId.in(userClerkIds)).all()
        : []

    const userMap = new Map(users.map((u) => [u.clerkId, u.username]));
    const postMap = new Map(posts.map((p) => [p.id, p]));

    const formattedPosts = pageEntries.map((entry) => {
        const post = postMap.get(entry.postId);
        if (!post) return null;
        return {
            ...post,
            username: userMap.get(post.userClerkId) ?? "",
            likesCount: 0,
            commentsCount: 0,
        };
    }).filter((p): p is NonNullable<typeof p> => p !== null);

    return { posts: formattedPosts, nextPage };
}

export async function fetchFilteredPosts({ filters, page, limit, currentUserId = "" }: FetchFilteredPostsFields) {
    let queryBuilder = db.orm.public.Post

    if (filters?.clerkId) {
        queryBuilder = queryBuilder.where({ userClerkId: filters.clerkId });
    }

    if (filters?.postId) {
        queryBuilder = queryBuilder.where({ id: filters.postId });
    }
    if (filters.feed === "bookmarked") {
        if (!currentUserId) {
            return {
                posts: [], nextPage: null
            }
        }

        const bookmarks = await db.orm.public.Bookmark
            .where({ userClerkId: currentUserId })
            .orderBy((b) => b.createdAt.desc())
            .offset((page - 1) * limit)
            .limit(limit + 1)
            .all();

        const hasMore = bookmarks.length > limit;
        const pageBookmarks = hasMore ? bookmarks.slice(0, limit) : bookmarks;
        const bookmarkedPostIds = pageBookmarks.map((b) => b.postId);

        const posts = queryBuilder
            .where((p) => p.id.in(bookmarkedPostIds))
            //.include("likes", (likes) => likes.count())
            //.include("comments", (comments) => comments.count())
            .all()
    }
    const posts = await db.orm.public.Post
        .where({ userClerkId: currentUserId })
        .include("likes")
        .all()

}