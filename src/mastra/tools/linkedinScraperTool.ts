// tools/linkedinScraperTool.ts - UPDATE THIS
import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import axios from "axios";
import * as cheerio from "cheerio";

export const linkedinScraperTool = createTool({
  id: "linkedin-scraper",
  description:
    "Scrapes LinkedIn job postings for bioinformatics, computational biology, and related roles.",

  inputSchema: z.object({
    roles: z
      .array(z.string())
      .describe("Array of job role keywords to search for"),
  }),

  outputSchema: z.object({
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
    ),
    totalFound: z.number(),
    searchedRoles: z.array(z.string()),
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

    // ===== OPTION 1: Using ScraperAPI (Recommended) =====
    const SCRAPER_API_KEY = process.env.SCRAPER_API_KEY;
    
    if (SCRAPER_API_KEY) {
      try {
        for (const role of context.roles) {
          logger?.info(`🔎 [linkedinScraperTool] Searching for: ${role}`);

          const linkedinUrl = `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(role)}&location=Worldwide&f_TPR=r86400&position=1&pageNum=0`;
          
          // Use ScraperAPI to bypass LinkedIn's blocking
          const scraperApiUrl = `http://api.scraperapi.com?api_key=${SCRAPER_API_KEY}&url=${encodeURIComponent(linkedinUrl)}&render=true`;

          try {
            const response = await axios.get(scraperApiUrl, {
              timeout: 30000, // ScraperAPI can take longer
            });

            const $ = cheerio.load(response.data);
            const jobCards = $(".base-card");

            logger?.info(
              `📄 [linkedinScraperTool] Found ${jobCards.length} job cards for "${role}"`
            );

            jobCards.each((_, element) => {
              try {
                const $card = $(element);
                const titleElement = $card.find(".base-search-card__title");
                const companyElement = $card.find(".base-search-card__subtitle");
                const locationElement = $card.find(".job-search-card__location");
                const linkElement = $card.find(".base-card__full-link");
                const dateElement = $card.find("time");

                const title = titleElement.text().trim();
                const company = companyElement.text().trim();
                const location = locationElement.text().trim();
                const jobUrl = linkElement.attr("href")?.trim() || "";
                const postingDate = dateElement.attr("datetime") || dateElement.text().trim();

                const jobIdMatch = jobUrl.match(/\/view\/(\d+)/);
                const jobId = jobIdMatch ? jobIdMatch[1] : "";

                const descriptionElement = $card.find(".base-search-card__snippet");
                const description = descriptionElement.text().trim();

                if (title && company && jobUrl && jobId && !seenJobIds.has(jobId)) {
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
                logger?.warn(`⚠️ [linkedinScraperTool] Error parsing job card`);
              }
            });

            await new Promise((resolve) => setTimeout(resolve, 3000));
          } catch (searchError: any) {
            logger?.error(
              `❌ [linkedinScraperTool] Error searching for "${role}": ${searchError.message}`
            );
          }
        }
      } catch (error: any) {
        logger?.error(`❌ [linkedinScraperTool] Fatal error: ${error.message}`);
      }
    }
    
    // ===== OPTION 2: Using RapidAPI (Fallback) =====
    else if (process.env.RAPIDAPI_KEY) {
      logger?.info("🔑 Using RapidAPI LinkedIn Data API");
      
      for (const role of context.roles) {
        try {
          const response = await axios.get(
            'https://linkedin-data-api.p.rapidapi.com/search-jobs',
            {
              params: {
                keywords: role,
                locationId: '103644278', // Worldwide
                datePosted: 'past24Hours',
                sort: 'mostRecent'
              },
              headers: {
                'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
                'X-RapidAPI-Host': 'linkedin-data-api.p.rapidapi.com'
              },
              timeout: 10000
            }
          );

          const jobs = response.data.data || [];
          
          jobs.forEach((job: any) => {
            const jobId = job.id || job.jobId || '';
            
            if (jobId && !seenJobIds.has(jobId)) {
              seenJobIds.add(jobId);
              allJobs.push({
                jobId,
                title: job.title || '',
                company: job.company || job.companyName || '',
                location: job.location || 'Not specified',
                jobUrl: job.url || job.link || '',
                postingDate: job.postedDate || 'Recently',
                description: job.description || 'No description available'
              });
            }
          });

          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (error: any) {
          logger?.error(`❌ RapidAPI error for "${role}": ${error.message}`);
        }
      }
    } else {
      logger?.error("❌ No API key found! Set SCRAPER_API_KEY or RAPIDAPI_KEY");
      throw new Error("LinkedIn scraping requires SCRAPER_API_KEY or RAPIDAPI_KEY");
    }

    logger?.info(
      `✅ [linkedinScraperTool] Scraping complete. Found ${allJobs.length} unique jobs`
    );

    return {
      jobs: allJobs,
      totalFound: allJobs.length,
      searchedRoles: context.roles,
    };
  },
});