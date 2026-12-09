//import { db } from "@/src/prisma/db";
//import { bookmarks, comments, likes, posts, users, viewedPosts } from "@/src/outdatedDrizzle/schemaedSchema";
import { bookmark, comment, like, post, user, viewedPost } from "@/src/drizzle/schema"
import { FetchFilteredPostsFields, FetchViewedPostsFields, PostFilters } from "../types";
//import { db } from "@/src/outdatedDrizzle/db";
import { db } from "@/src/drizzle/db";
import { and, desc, eq, sql, SQL } from "drizzle-orm";
export async function fetchViewedPosts({ page, limit, currentUserId = "" }: FetchViewedPostsFields) {
    const offset: number = (page - 1) * limit;
    const entries = await db.query.viewedPost.findMany({
        where: { userClerkId: currentUserId },
        // orderBy: [desc(viewedPosts.createdAt)],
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

    // const entries = await db.orm.public.ViewedPost
    //     .where({ userId: currentUserId })
    //     .orderBy((v) => v.createdAt.desc())
    //     .offset(offset)
    //     .limit(limit)
    //     .all()

    const hasMore = entries.length > limit;
    const pageEntries = hasMore ? entries.slice(0, limit) : entries;
    const nextPage = hasMore ? page + 1 : null;

    // const postIds: string[] = pageEntries.map((e) => e.postId) as string[];
    // if (postIds.length === 0) {
    //     return { posts: [], nextPage: null }
    // }

    // const posts = await db
    //     .select()
    //     .from(posts)
    //     .where(eq())
    // // const posts = await db.orm.public.Posts
    // //     .where((p) => p.id.in(postIds))
    // //     .all()

    // const userClerkIds: string[] = [...new Set(posts.map((p) => p.userClerkId))] as string[]
    // const users = userClerkIds.length > 0
    //     ? await db.orm.public.User.where((u) => u.clerkId.in(userClerkIds)).all()
    //     : []

    // const userMap = new Map(users.map((u) => [u.clerkId, u.username]));
    // const postMap = new Map(posts.map((p) => [p.id, p]));

    // const formattedPosts = pageEntries.map((entry) => {
    //     // const post = postMap.get(entry.postId);
    //     // if (!post) return null;
    //     return {
    //         ...post,
    //         username: userMap.get(post.userClerkId) ?? "",
    //         likesCount: 0,
    //         commentsCount: 0,
    //     };
    // }).filter((p): p is NonNullable<typeof p> => p !== null);
    // const likesCount = await db.
    //     select()
    //     .from(likes)
    //     .where(and(
    //         eq(likes.userClerkId, currentUserId),
    //         eq(likes.postId,pos)
    //     ))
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
    //let queryBuilder = db.orm.public.Post

    const offset: number = Math.max(0, (page - 1) * limit)
    //const conditions: SQL[] = [];
    const whereFilter: Record<string, unknown> = {};
    if (filters?.clerkId) {
        whereFilter.userClerkId = filters.clerkId;
    }

    if (filters?.postId) {
        whereFilter.id = filters.postId;
    }
    // const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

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
        // const retrievedBookmarks = await db
        //     .select()
        //     .from(bookmarks)
        //     .orderBy(desc(bookmarks.createdAt))
        //     .offset(max(0, (page - 1) * limit))
        //     .limit(limit + 1)

        // const bookmarks = await db.orm.public.Bookmark
        //     .where({ userClerkId: currentUserId })
        //     .orderBy((b) => b.createdAt.desc())
        //     .offset((page - 1) * limit)
        //     .limit(limit + 1)
        //     .all();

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
                };
            })
            .filter((p): p is NonNullable<typeof p> => p !== null);

        const nextPage = hasMore ? page + 1 : null;
        return { posts: formattedPosts, nextPage };
        // const posts = queryBuilder
        //     .where((p) => p.id.in(bookmarkedPostIds))
        //     //.include("likes", (likes) => likes.count())
        //     //.include("comments", (comments) => comments.count())
        //     .all()
    }
    // const rows = await db
    //     .select({
    //         id: posts.id,
    //         title: posts.title,
    //         text: posts.text,
    //         createdAt: posts.createdAt,
    //         updatedAt: posts.updatedAt,
    //         userClerkId: posts.userClerkId,
    //         username: users.username,
    //         likesCount: sql<number>`(
    //     SELECT count(*)::int FROM ${likes} WHERE ${likes.postId} = ${posts.id}
    //   )`.as("likesCount"),
    //         commentsCount: sql<number>`(
    //     SELECT count(*)::int FROM ${comments} WHERE ${comments.postId} = ${posts.id}
    //   )`.as("commentsCount"),
    //     })
    //     .from(posts)
    //     .leftJoin(users, eq(posts.userClerkId, users.clerkId))
    //     .where(whereClause)
    //     .orderBy(desc(posts.createdAt))
    //     .limit(limit + 1)
    //     .offset(offset);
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