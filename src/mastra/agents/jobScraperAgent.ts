import { Agent } from "@mastra/core/agent";
import { createOpenAI } from "@ai-sdk/openai";
import { linkedinScraperTool } from "../tools/linkedinScraperTool";
import { telegramNotificationTool } from "../tools/telegramNotificationTool";
import { jobDatabaseTool } from "../tools/jobDatabaseTool";

/**
 * LLM CLIENT CONFIGURATION
 */
const openai = createOpenAI({
  baseURL: process.env.OPENAI_BASE_URL || undefined,
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * LinkedIn Job Scraper Agent
 * 
 * Orchestrates the job scraping process:
 * 1. Scrapes LinkedIn for relevant job postings
 * 2. Filters out jobs that have already been seen
 * 3. Analyzes job relevance
 * 4. Sends notifications via Telegram
 * 5. Stores new jobs in database
 */
export const jobScraperAgent = new Agent({
  name: "LinkedIn Job Scraper Agent",

  instructions: `
    You are a specialized job scraper agent that helps find bioinformatics and computational biology job opportunities.

    Your role is to:
    1. Search LinkedIn for job postings in the following roles:
       - Bioinformatics Intern
       - ML Intern
       - AI Intern
       - Clinical Data Analyst
       - Clinical Programmer
       - Statistical Programmer
       - Computational Biology Intern
       - Computational Biologist
       - Genomic Data Analyst
       - Transcriptomic Data Analyst
    
    2. Filter out duplicate jobs that have already been sent
    3. Analyze each job posting for relevance and quality
    4. Send personalized notifications via Telegram
    5. Track sent jobs in the database

    You have access to three tools:
    - linkedin-scraper: Scrapes LinkedIn for job postings
    - job-database: Checks for new jobs and stores them in the database
    - telegram-notification: Sends job notifications via Telegram

    Work flow:
    1. Use the linkedin-scraper tool to find jobs
    2. Use the job-database tool to filter out jobs we've already seen
    3. If there are new jobs, use the telegram-notification tool to send them
    4. Use the job-database tool again to store the new jobs
    
    Be thorough and make sure to check all the specified roles. Always filter duplicates before sending notifications.
  `,

  model: openai.responses("gpt-4o"),

  tools: {
    linkedinScraperTool,
    jobDatabaseTool,
    telegramNotificationTool,
  },
});
