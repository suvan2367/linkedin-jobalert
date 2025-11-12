import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { jobScraperAgent } from "../agents/jobScraperAgent";

/**
 * LinkedIn Job Scraping Workflow
 * 
 * This workflow runs on a schedule (hourly) to:
 * 1. Ask the agent to scrape LinkedIn for new job postings
 * 2. Filter out duplicates
 * 3. Send notifications via Telegram
 * 4. Store new jobs in the database
 */

/**
 * Step 1: Execute Job Scraping Agent
 * The agent will orchestrate all the necessary tools to complete the job scraping process
 */
const executeJobScraping = createStep({
  id: "execute-job-scraping",
  description: "Executes the job scraper agent to find, filter, and notify about new job postings",

  inputSchema: z.object({}).optional(),

  outputSchema: z.object({
    agentResponse: z.string(),
    success: z.boolean(),
  }),

  execute: async ({ mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🚀 [executeJobScraping] Starting job scraping workflow");

    try {
      // Define the job roles to search for
      const jobRoles = [
        "bioinformatics intern",
        "ML intern",
        "AI intern",
        "clinical data analyst",
        "clinical programmer",
        "statistical programmer",
        "computational biology intern",
        "computational biologist",
        "genomic data analyst",
        "transcriptomic data analyst",
      ];

      const prompt = `
Please perform a complete job scraping cycle:

1. First, use the linkedin-scraper tool to search for jobs with these roles:
${jobRoles.map((role) => `   - ${role}`).join("\n")}

2. Then, use the job-database tool with action "filter_new_jobs" to filter out any jobs we've already seen.

3. If there are new jobs found:
   - Use the telegram-notification tool to send them to the user
   - Use the job-database tool with action "store_jobs" to save them to the database

4. If no new jobs are found, still send a brief update via Telegram saying no new opportunities were found.

Please proceed with these steps now.
`;

      logger?.info("🤖 [executeJobScraping] Calling job scraper agent");

      // Call the agent using generateLegacy for AI SDK v4 compatibility
      const response = await jobScraperAgent.generateLegacy([
        { role: "user", content: prompt },
      ]);

      logger?.info("✅ [executeJobScraping] Agent execution complete", {
        responseLength: response.text.length,
      });

      return {
        agentResponse: response.text,
        success: true,
      };
    } catch (error: any) {
      logger?.error("❌ [executeJobScraping] Error during job scraping", {
        error: error.message,
      });

      return {
        agentResponse: `Error: ${error.message}`,
        success: false,
      };
    }
  },
});

/**
 * Step 2: Log Results
 * Log the completion status and results
 */
const logResults = createStep({
  id: "log-results",
  description: "Logs the final results of the job scraping workflow",

  inputSchema: z.object({
    agentResponse: z.string(),
    success: z.boolean(),
  }),

  outputSchema: z.object({
    summary: z.string(),
    timestamp: z.string(),
    success: z.boolean(),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("📊 [logResults] Workflow complete", {
      success: inputData.success,
    });

    const timestamp = new Date().toISOString();
    const summary = inputData.success
      ? "Job scraping workflow completed successfully"
      : "Job scraping workflow encountered an error";

    logger?.info(`✅ [logResults] ${summary} at ${timestamp}`);

    return {
      summary,
      timestamp,
      success: inputData.success,
    };
  },
});

/**
 * Create the workflow
 * For time-based triggers, the workflow must have an empty input schema
 */
export const linkedinJobWorkflow = createWorkflow({
  id: "linkedin-job-workflow",

  // Empty input schema for time-based triggers
  inputSchema: z.object({}) as any,

  outputSchema: z.object({
    summary: z.string(),
    timestamp: z.string(),
    success: z.boolean(),
  }),
})
  .then(executeJobScraping as any)
  .then(logResults as any)
  .commit();
