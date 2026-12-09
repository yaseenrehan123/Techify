import { pgTable, text, varchar, timestamp, integer, uniqueIndex, foreignKey, primaryKey, uuid } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const prismaMigrations = pgTable("_prisma_migrations", {
	id: varchar({ length: 36 }).primaryKey(),
	checksum: varchar({ length: 64 }).notNull(),
	finishedAt: timestamp("finished_at", { withTimezone: true }),
	migrationName: varchar("migration_name", { length: 255 }).notNull(),
	logs: text(),
	rolledBackAt: timestamp("rolled_back_at", { withTimezone: true }),
	startedAt: timestamp("started_at", { withTimezone: true }).default(sql`now()`).notNull(),
	appliedStepsCount: integer("applied_steps_count").default(0).notNull(),
});

export const bookmark = pgTable("Bookmark", {
	postId: text().notNull(),
	userClerkId: text().notNull(),
	createdAt: timestamp({ precision: 3 }).default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
	primaryKey({ columns: [table.userClerkId, table.postId], name: "Bookmark_pkey" }),
	foreignKey({
		columns: [table.postId],
		foreignColumns: [post.id],
		name: "Bookmark_postId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
	foreignKey({
		columns: [table.userClerkId],
		foreignColumns: [user.clerkId],
		name: "Bookmark_userClerkId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
]);

export const comment = pgTable("Comment", {
	id: text().primaryKey().$defaultFn(() => crypto.randomUUID()),
	text: text().notNull(),
	userClerkId: text().notNull(),
	postId: text().notNull(),
	createdAt: timestamp({ precision: 3 }).default(sql`CURRENT_TIMESTAMP`).notNull(),
	updatedAt: timestamp({ precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()).notNull(),
}, (table) => [
	foreignKey({
		columns: [table.postId],
		foreignColumns: [post.id],
		name: "Comment_postId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
	foreignKey({
		columns: [table.userClerkId],
		foreignColumns: [user.clerkId],
		name: "Comment_userClerkId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
]);

export const like = pgTable("Like", {
	postId: text().notNull(),
	userClerkId: text().notNull(),
}, (table) => [
	primaryKey({ columns: [table.userClerkId, table.postId], name: "Like_pkey" }),
	foreignKey({
		columns: [table.postId],
		foreignColumns: [post.id],
		name: "Like_postId_fkey"
	}).onUpdate("cascade").onDelete("cascade"),
	foreignKey({
		columns: [table.userClerkId],
		foreignColumns: [user.clerkId],
		name: "Like_userClerkId_fkey"
	}).onUpdate("cascade").onDelete("cascade"),
]);

export const post = pgTable("Post", {
	id: text().primaryKey().$defaultFn(() => crypto.randomUUID()),
	title: text().notNull(),
	text: text().notNull(),
	createdAt: timestamp({ precision: 3 }).default(sql`CURRENT_TIMESTAMP`).notNull(),
	updatedAt: timestamp({ precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()).notNull(),
	userClerkId: text().notNull(),
}, (table) => [
	foreignKey({
		columns: [table.userClerkId],
		foreignColumns: [user.clerkId],
		name: "Post_userClerkId_fkey"
	}).onUpdate("cascade").onDelete("cascade"),
]);

export const user = pgTable("User", {
	clerkId: text().primaryKey(),
	email: text().notNull(),
	username: text().notNull(),
	createdAt: timestamp({ precision: 3 }).default(sql`CURRENT_TIMESTAMP`).notNull(),
	updatedAt: timestamp({ precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()).notNull(),
}, (table) => [
	uniqueIndex("User_email_key").using("btree", table.email.asc().nullsLast()),
]);

export const viewedPost = pgTable("ViewedPost", {
	postId: text().notNull(),
	userClerkId: text().notNull(),
	createdAt: timestamp({ precision: 3 }).default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
	primaryKey({ columns: [table.userClerkId, table.postId], name: "ViewedPost_pkey" }),
	foreignKey({
		columns: [table.postId],
		foreignColumns: [post.id],
		name: "ViewedPost_postId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
	foreignKey({
		columns: [table.userClerkId],
		foreignColumns: [user.clerkId],
		name: "ViewedPost_userClerkId_fkey"
	}).onUpdate("cascade").onDelete("restrict"),
]);
