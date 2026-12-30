import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  picture: text("picture"),
  passwordHash: text("password_hash"),
  googleSub: text("google_sub").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const progress = pgTable(
  "progress",
  {
    userId: integer("user_id").notNull(),
    lessonId: text("lesson_id").notNull(),
    doneAt: timestamp("done_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const savedItems = pgTable("saved_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  subjectId: text("subject_id"),
  content: jsonb("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Extracted text of each PDF page (ministry books and user uploads). */
export const bookPages = pgTable(
  "book_pages",
  {
    bookId: text("book_id").notNull(),
    page: integer("page").notNull(),
    body: text("body").notNull(),
  },
  (t) => [primaryKey({ columns: [t.bookId, t.page] })],
);

export const bookMeta = pgTable("book_meta", {
  bookId: text("book_id").primaryKey(),
  pages: integer("pages").notNull().default(0),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Where each lesson lives inside a book (computed by reading the book). */
export const lessonPages = pgTable("lesson_pages", {
  lessonId: text("lesson_id").primaryKey(),
  subjectId: text("subject_id").notNull(),
  bookId: text("book_id").notNull(),
  startPage: integer("start_page").notNull(),
  endPage: integer("end_page").notNull(),
  score: integer("score").notNull().default(0),
});

export const subjectIndex = pgTable("subject_index", {
  subjectId: text("subject_id").primaryKey(),
  status: text("status").notNull().default("pending"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** External books (الامتحان، الأضواء …) uploaded by a signed-in student. */
export const userBooks = pgTable(
  "user_books",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    subjectId: text("subject_id").notNull(),
    title: text("title").notNull(),
    publisher: text("publisher"),
    pages: integer("pages").notNull().default(0),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("user_books_user_idx").on(t.userId)],
);
