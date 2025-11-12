import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import axios from "axios";
import * as cheerio from "cheerio";

/**
 * LinkedIn Job Scraper Tool
 * 
 * Scrapes LinkedIn for job postings related to bioinformatics and computational biology roles.
 * Returns structured job data including title, company, location, and URL.
 */
export const linkedinScraperTool = createTool({
  id: "linkedin-scraper",
  description:
    "Scrapes LinkedIn job postings for bioinformatics, computational biology, and related roles. Returns a list of job opportunities with details like title, company, location, and direct links.",

  inputSchema: z.object({
    roles: z
      .array(z.string())
      .describe(
        "Array of job role keywords to search for (e.g., 'bioinformatics intern', 'ML intern')"
      ),
  }),

  outputSchema: z.object({
    jobs: z.array(
      z.object({
        jobId: z.string().describe("Unique job identifier"),
        title: z.string().describe("Job title"),
        company: z.string().describe("Company name"),
        location: z.string().describe("Job location"),
        jobUrl: z.string().describe("Direct link to job posting"),
        postingDate: z.string().describe("When the job was posted"),
        description: z.string().describe("Job description snippet"),
      })
    ),
    totalFound: z.number().describe("Total number of jobs found"),
    searchedRoles: z.array(z.string()).describe("Roles that were searched"),
  }),

  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🔍 [linkedinScraperTool] Starting LinkedIn job scrape", {
      roles: context.roles,
    });

    const allJobs: Array<{
      jobId: string;
      title: string;
      company: string;
      location: string;
      jobUrl: string;
      postingDate: string;
      description: string;
    }> = [];

    const seenJobIds = new Set<string>();

    try {
      // Search for each role
      for (const role of context.roles) {
        logger?.info(`🔎 [linkedinScraperTool] Searching for: ${role}`);

        // LinkedIn public job search URL
        const searchUrl = `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(role)}&location=Worldwide&position=1&pageNum=0`;

        try {
          const response = await axios.get(searchUrl, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
              Accept:
                "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.5",
              "Accept-Encoding": "gzip, deflate, br",
              Connection: "keep-alive",
              "Upgrade-Insecure-Requests": "1",
            },
            timeout: 15000,
          });

          const $ = cheerio.load(response.data);

          // LinkedIn job cards
          const jobCards = $(".base-card");

          logger?.info(
            `📄 [linkedinScraperTool] Found ${jobCards.length} job cards for "${role}"`
          );

          jobCards.each((_, element) => {
            try {
              const $card = $(element);

              // Extract job details
              const titleElement = $card.find(".base-search-card__title");
              const companyElement = $card.find(".base-search-card__subtitle");
              const locationElement = $card.find(
                ".job-search-card__location"
              );
              const linkElement = $card.find(".base-card__full-link");
              const dateElement = $card.find("time");

              const title = titleElement.text().trim();
              const company = companyElement.text().trim();
              const location = locationElement.text().trim();
              const jobUrl = linkElement.attr("href")?.trim() || "";
              const postingDate =
                dateElement.attr("datetime") || dateElement.text().trim();

              // Extract job ID from URL
              const jobIdMatch = jobUrl.match(/\/view\/(\d+)/);
              const jobId = jobIdMatch ? jobIdMatch[1] : "";

              // Get description snippet if available
              const descriptionElement = $card.find(
                ".base-search-card__snippet"
              );
              const description = descriptionElement.text().trim();

              // Only add if we have essential data and haven't seen this job before
              if (
                title &&
                company &&
                jobUrl &&
                jobId &&
                !seenJobIds.has(jobId)
              ) {
                seenJobIds.add(jobId);
                allJobs.push({
                  jobId,
                  title,
                  company,
                  location: location || "Not specified",
                  jobUrl,
                  postingDate: postingDate || "Recently",
                  description: description || "No description available",
                });
              }
            } catch (cardError) {
              logger?.warn(
                `⚠️ [linkedinScraperTool] Error parsing job card: ${cardError}`
              );
            }
          });

          // Add a small delay between requests to be respectful
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (searchError) {
          logger?.error(
            `❌ [linkedinScraperTool] Error searching for "${role}": ${searchError}`
          );
        }
      }

      logger?.info(
        `✅ [linkedinScraperTool] Scraping complete. Found ${allJobs.length} unique jobs`
      );

      return {
        jobs: allJobs,
        totalFound: allJobs.length,
        searchedRoles: context.roles,
      };
    } catch (error) {
      logger?.error(
        `❌ [linkedinScraperTool] Fatal error during scraping: ${error}`
      );
      throw error;
    }
  },
});
