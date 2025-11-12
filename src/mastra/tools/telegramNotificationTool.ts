import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import axios from "axios";

/**
 * Telegram Notification Tool
 * 
 * Sends formatted job notifications to a Telegram chat.
 */
export const telegramNotificationTool = createTool({
  id: "telegram-notification",
  description:
    "Sends formatted job notifications to Telegram chat. Supports rich markdown formatting for job details.",

  inputSchema: z.object({
    jobs: z.array(
      z.object({
        title: z.string(),
        company: z.string(),
        location: z.string(),
        jobUrl: z.string(),
        postingDate: z.string(),
        description: z.string(),
      })
    ).describe("Array of job objects to send"),
  }),

  outputSchema: z.object({
    success: z.boolean(),
    messagesSent: z.number(),
    errors: z.array(z.string()),
  }),

  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("📱 [telegramNotificationTool] Starting Telegram notifications", {
      jobCount: context.jobs.length,
    });

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      logger?.error("❌ [telegramNotificationTool] Missing Telegram credentials");
      throw new Error("TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be set");
    }

    const errors: string[] = [];
    let messagesSent = 0;

    try {
      if (context.jobs.length === 0) {
        // Send a "no new jobs" message
        const noJobsMessage = `🔍 *LinkedIn Job Update*\n\nNo new job postings found in this scan.\n\n_Next check in 1 hour._`;

        await axios.post(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            chat_id: chatId,
            text: noJobsMessage,
            parse_mode: "Markdown",
          }
        );

        logger?.info("📨 [telegramNotificationTool] Sent 'no new jobs' message");
        messagesSent = 1;
      } else {
        // Send header message
        const headerMessage = `🎯 *LinkedIn Job Update*\n\nFound *${context.jobs.length}* new job ${context.jobs.length === 1 ? "opportunity" : "opportunities"}!\n\n━━━━━━━━━━━━━━━━━━`;

        await axios.post(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            chat_id: chatId,
            text: headerMessage,
            parse_mode: "Markdown",
          }
        );

        messagesSent++;
        logger?.info("📨 [telegramNotificationTool] Sent header message");

        // Send each job as a separate message
        for (const job of context.jobs) {
          try {
            // Escape markdown special characters
            const escapeMarkdown = (text: string) => {
              return text.replace(/([_*\[\]()~`>#+\-=|{}.!])/g, "\\$1");
            };

            const title = escapeMarkdown(job.title);
            const company = escapeMarkdown(job.company);
            const location = escapeMarkdown(job.location);
            const description = escapeMarkdown(
              job.description.length > 200
                ? job.description.substring(0, 200) + "..."
                : job.description
            );

            const jobMessage = `
💼 *${title}*

🏢 Company: ${company}
📍 Location: ${location}
📅 Posted: ${job.postingDate}

📝 _${description}_

🔗 [Apply Here](${job.jobUrl})

━━━━━━━━━━━━━━━━━━
`;

            await axios.post(
              `https://api.telegram.org/bot${botToken}/sendMessage`,
              {
                chat_id: chatId,
                text: jobMessage,
                parse_mode: "Markdown",
                disable_web_page_preview: false,
              }
            );

            messagesSent++;
            logger?.info(`📨 [telegramNotificationTool] Sent job: ${job.title}`);

            // Rate limiting: wait 1 second between messages
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (jobError: any) {
            const errorMsg = `Failed to send job "${job.title}": ${jobError.message}`;
            errors.push(errorMsg);
            logger?.warn(`⚠️ [telegramNotificationTool] ${errorMsg}`);
          }
        }
      }

      logger?.info(
        `✅ [telegramNotificationTool] Notifications complete. Sent ${messagesSent} messages`
      );

      return {
        success: errors.length === 0,
        messagesSent,
        errors,
      };
    } catch (error: any) {
      logger?.error(
        `❌ [telegramNotificationTool] Fatal error: ${error.message}`
      );
      throw error;
    }
  },
});
