import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import { linkedinJobs } from "../../../shared/schema";
import pg from "pg";

const { Pool } = pg;

/**
 * Job Database Tool
 * 
 * Manages job postings in the database to track which jobs have been seen
 * and prevent duplicate notifications.
 */
export const jobDatabaseTool = createTool({
  id: "job-database",
  description:
    "Manages job postings in database. Checks for new jobs, filters out duplicates, and stores new job postings.",

  inputSchema: z.object({
    action: z.enum(["filter_new_jobs", "store_jobs"]).describe("Action to perform"),
    jobs: z.array(
      z.object({
        jobId: z.string(),
        title: z.string(),
        company: z.string(),
        location: z.string(),
        jobUrl: z.string(),
        postingDate: z.string(),
        description: z.string(),
      })
    ).describe("Array of jobs to process"),
  }),

  outputSchema: z.object({
    newJobs: z.array(
      z.object({
        jobId: z.string(),
        title: z.string(),
        company: z.string(),
        location: z.string(),
        jobUrl: z.string(),
        postingDate: z.string(),
        description: z.string(),
      })
    ),
    totalProcessed: z.number(),
    newJobsCount: z.number(),
    duplicatesFiltered: z.number(),
  }),

  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("💾 [jobDatabaseTool] Starting database operation", {
      action: context.action,
      jobCount: context.jobs.length,
    });

    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      logger?.error("❌ [jobDatabaseTool] DATABASE_URL not found");
      throw new Error("DATABASE_URL environment variable is required");
    }

    const pool = new Pool({ connectionString });
    const db = drizzle(pool);

    try {
      if (context.action === "filter_new_jobs") {
        // Get all job IDs from the input
        const inputJobIds = context.jobs.map((job) => job.jobId);

        if (inputJobIds.length === 0) {
          logger?.info("📭 [jobDatabaseTool] No jobs to filter");
          return {
            newJobs: [],
            totalProcessed: 0,
            newJobsCount: 0,
            duplicatesFiltered: 0,
          };
        }

        // Query database for existing jobs
        const existingJobs = await db
          .select({ jobId: linkedinJobs.jobId })
          .from(linkedinJobs)
          .where(inArray(linkedinJobs.jobId, inputJobIds));

        const existingJobIds = new Set(
          existingJobs.map((job) => job.jobId)
        );

        logger?.info(
          `🔍 [jobDatabaseTool] Found ${existingJobIds.size} existing jobs in database`
        );

        // Filter out jobs that already exist
        const newJobs = context.jobs.filter(
          (job) => !existingJobIds.has(job.jobId)
        );

        const duplicatesFiltered = context.jobs.length - newJobs.length;

        logger?.info(
          `✅ [jobDatabaseTool] Filtered ${newJobs.length} new jobs, ${duplicatesFiltered} duplicates removed`
        );

        return {
          newJobs,
          totalProcessed: context.jobs.length,
          newJobsCount: newJobs.length,
          duplicatesFiltered,
        };
      } else if (context.action === "store_jobs") {
        // Store new jobs in the database
        if (context.jobs.length === 0) {
          logger?.info("📭 [jobDatabaseTool] No jobs to store");
          return {
            newJobs: context.jobs,
            totalProcessed: 0,
            newJobsCount: 0,
            duplicatesFiltered: 0,
          };
        }

        const jobsToInsert = context.jobs.map((job) => ({
          jobId: job.jobId,
          title: job.title,
          company: job.company,
          location: job.location,
          jobUrl: job.jobUrl,
          postingDate: job.postingDate,
          description: job.description,
          isRelevant: true,
        }));

        await db.insert(linkedinJobs).values(jobsToInsert).onConflictDoNothing();

        logger?.info(
          `✅ [jobDatabaseTool] Stored ${context.jobs.length} new jobs in database`
        );

        return {
          newJobs: context.jobs,
          totalProcessed: context.jobs.length,
          newJobsCount: context.jobs.length,
          duplicatesFiltered: 0,
        };
      }

      throw new Error(`Unknown action: ${context.action}`);
    } catch (error: any) {
      logger?.error(
        `❌ [jobDatabaseTool] Database error: ${error.message}`
      );
      throw error;
    } finally {
      await pool.end();
    }
  },
});
