import { pgTable, text, timestamp, boolean, serial } from "drizzle-orm/pg-core";

export const linkedinJobs = pgTable("linkedin_jobs", {
  id: serial("id").primaryKey(),
  jobId: text("job_id").notNull().unique(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull(),
  jobUrl: text("job_url").notNull(),
  postingDate: text("posting_date").notNull(),
  description: text("description").notNull(),
  isRelevant: boolean("is_relevant").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});