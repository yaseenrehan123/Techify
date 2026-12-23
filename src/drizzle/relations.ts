import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
	post: {
		usersViaBookmark: r.many.user({
			from: r.post.id.through(r.bookmark.postId),
			to: r.user.clerkId.through(r.bookmark.userClerkId),
			alias: "post_id_user_clerkId_via_bookmark"
		}),
		bookmarks: r.many.bookmark(),
		usersViaComment: r.many.user({
			from: r.post.id.through(r.comment.postId),
			to: r.user.clerkId.through(r.comment.userClerkId),
			alias: "post_id_user_clerkId_via_comment"
		}),
		comments: r.many.comment(),
		usersViaLike: r.many.user({
			from: r.post.id.through(r.like.postId),
			to: r.user.clerkId.through(r.like.userClerkId),
			alias: "post_id_user_clerkId_via_like"
		}),
		likes: r.many.like(),
		user: r.one.user({
			from: r.post.userClerkId,
			to: r.user.clerkId,
			alias: "post_userClerkId_user_clerkId"
		}),
		usersViaViewedPost: r.many.user({
			from: r.post.id.through(r.viewedPost.postId),
			to: r.user.clerkId.through(r.viewedPost.userClerkId),
			alias: "post_id_user_clerkId_via_viewedPost"
		}),
		viewedPosts: r.many.viewedPost(),
	},
	user: {
		postsViaBookmark: r.many.post({
			alias: "post_id_user_clerkId_via_bookmark"
		}),
		bookmarks: r.many.bookmark(),
		postsViaComment: r.many.post({
			alias: "post_id_user_clerkId_via_comment"
		}),
		comments: r.many.comment(),
		postsViaLike: r.many.post({
			alias: "post_id_user_clerkId_via_like"
		}),
		likes: r.many.like(),
		postsUserClerkId: r.many.post({
			alias: "post_userClerkId_user_clerkId"
		}),
		postsViaViewedPost: r.many.post({
			alias: "post_id_user_clerkId_via_viewedPost"
		}),
		viewedPosts: r.many.viewedPost(),
	},
	bookmark: {
		post: r.one.post({
			from: r.bookmark.postId,
			to: r.post.id
		}),
		user: r.one.user({
			from: r.bookmark.userClerkId,
			to: r.user.clerkId
		}),
	},
	comment: {
		post: r.one.post({
			from: r.comment.postId,
			to: r.post.id
		}),
		user: r.one.user({
			from: r.comment.userClerkId,
			to: r.user.clerkId
		}),
	},
	like: {
		post: r.one.post({
			from: r.like.postId,
			to: r.post.id
		}),
		user: r.one.user({
			from: r.like.userClerkId,
			to: r.user.clerkId
		}),
	},
	viewedPost: {
		post: r.one.post({
			from: r.viewedPost.postId,
			to: r.post.id
		}),
		user: r.one.user({
			from: r.viewedPost.userClerkId,
			to: r.user.clerkId
		}),
	},
}))