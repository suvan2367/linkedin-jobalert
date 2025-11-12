import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";

/**
 * LinkedIn Job Posts Table
 * Tracks job postings to prevent duplicate notifications
 */
export const linkedinJobs = pgTable("linkedin_jobs", {
  id: serial("id").primaryKey(),
  jobId: text("job_id").notNull().unique(), // Unique LinkedIn job identifier
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location"),
  jobUrl: text("job_url").notNull(),
  postingDate: text("posting_date"),
  description: text("description"),
  isRelevant: boolean("is_relevant").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
