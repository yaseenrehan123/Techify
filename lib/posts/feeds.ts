import { comment, like } from "@/src/drizzle/schema"
import { FetchFilteredPostsFields, FetchViewedPostsFields, PostFilters } from "../types";
import { db } from "@/src/drizzle/db";
import { eq, sql } from "drizzle-orm";
export async function fetchViewedPosts({ page, limit, currentUserId = "" }: FetchViewedPostsFields) {
    const offset: number = (page - 1) * limit;
    const entries = await db.query.viewedPost.findMany({
        where: { userClerkId: currentUserId },
        orderBy: { createdAt: "desc" },
        offset: offset,
        limit: limit + 1,
        with: {
            post: {
                with: {
                    user: {
                        columns: {
                            username: true,
                        },
                    },
                },
                extras: {
                    likesCount: (post) => db.$count(like, eq(like.postId, post.id)),
                    commentsCount: (post) => db.$count(comment, eq(comment.postId, post.id)),
                }
            },
        },


    });

    const hasMore = entries.length > limit;
    const pageEntries = hasMore ? entries.slice(0, limit) : entries;
    const nextPage = hasMore ? page + 1 : null;


    const formattedPosts = pageEntries
        .map((entry) => {
            const post = entry.post;
            if (!post) return null;

            const { user, ...postFields } = post;
            return {
                ...postFields,
                username: user?.username ?? "",
                likesCount: Number(post.likesCount ?? 0),
                commentsCount: Number(post.commentsCount ?? 0),
            };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);
    return { posts: formattedPosts, nextPage };
}

export async function fetchFilteredPosts({ filters = {} as PostFilters, page, limit, currentUserId = "" }: FetchFilteredPostsFields) {

    const offset: number = Math.max(0, (page - 1) * limit)
    //const conditions: SQL[] = [];
    const whereFilter: Record<string, unknown> = {};
    if (filters?.clerkId) {
        whereFilter.userClerkId = filters.clerkId;
    }

    if (filters?.postId) {
        whereFilter.id = filters.postId;
    }

    if (filters?.feed === "bookmarked") {
        if (!currentUserId) {
            return {
                posts: [], nextPage: null
            }
        }

        const retrievedBookmarks = await db.query.bookmark.findMany({
            where: { userClerkId: currentUserId },
            orderBy: { createdAt: "desc" },
            offset: offset,
            limit: limit + 1,
            with: {
                post: {
                    with: {
                        user: {
                            columns: {
                                username: true
                            }
                        },
                    },
                    extras: {
                        likesCount: (post) => db.$count(like, eq(like.postId, post.id)),
                        commentsCount: (post) => db.$count(comment, eq(comment.postId, post.id)),
                    }
                }
            }
        })


        const hasMore = retrievedBookmarks.length > limit;
        const pageBookmarks = hasMore ? retrievedBookmarks.slice(0, limit) : retrievedBookmarks;
        //const bookmarkedPostIds = pageBookmarks.map((b) => b.postId);

        const formattedPosts = pageBookmarks
            .map((bookmark) => {
                const post = bookmark.post;
                if (!post) return null;

                return {
                    ...post,
                    //username: posts?.userClerkId,
                    likesCount: Number(post.likesCount ?? 0),
                    commentsCount: Number(post.commentsCount ?? 0),
                    username: bookmark.post?.user?.username ?? ""
                };
            })
            .filter((p): p is NonNullable<typeof p> => p !== null);

        const nextPage = hasMore ? page + 1 : null;
        return { posts: formattedPosts, nextPage };

    }

    const info = await db.execute(sql`
  SELECT current_database() AS db, current_schema() AS schema,
         to_regclass('public.posts') AS public_posts,
         to_regclass('public."Post"') AS public_pascal_post
`);
    console.log("INFO: ", info);
    const rows = await db.query.post.findMany({
        where: Object.keys(whereFilter).length > 0 ? whereFilter : {},
        orderBy: { createdAt: "desc" },
        limit: limit + 1,
        offset: offset,
        with: {
            user: {
                columns: {
                    username: true
                }
            }
        },
        extras: {
            likesCount: (post) => db.$count(like, eq(like.postId, post.id)),
            commentsCount: (post) => db.$count(comment, eq(comment.postId, post.id)),
        }
    })

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextPage = hasMore ? page + 1 : null;

    const formattedPosts = pageRows.map((row) => ({
        ...row,
        username: row.user?.username ?? "",
        likesCount: Number(row.likesCount ?? 0),
        commentsCount: Number(row.commentsCount ?? 0),
    }));

    return { posts: formattedPosts, nextPage };
}