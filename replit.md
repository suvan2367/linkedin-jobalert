# Overview

This is an agent-based automation system built with Mastra, a TypeScript framework for building AI-powered applications and workflows. The project enables users to create durable, event-driven automations that combine AI agents, workflows, and tools to accomplish complex tasks. The system is specifically configured for the Replit environment with custom UI integration and deployment capabilities.

The primary use case appears to be LinkedIn job monitoring and notification, with extensible architecture for adding additional automation triggers and workflows.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Framework
- **Mastra Framework**: Built on `@mastra/core` v0.20.0, providing the foundation for agents, workflows, and tools
- **TypeScript**: ES2022 with bundler module resolution for modern JavaScript features
- **Node.js**: Requires version >=20.9.0

## AI & LLM Integration
- **Multi-Provider Model Support**: Unified interface via Mastra's model router supporting 40+ providers (OpenAI, Anthropic, Google, xAI, OpenRouter)
- **AI SDK Integration**: Uses Vercel AI SDK v4.3.16 with compatibility for both v4 (legacy) and v5 (modern) APIs
- **Agent Architecture**: Autonomous agents with tool calling, memory, and guardrails for reasoning and task execution
- **Legacy Compatibility**: Maintains `generateLegacy()` and `streamLegacy()` methods for Replit Playground UI backwards compatibility

## Workflow & Execution Engine
- **Inngest Integration**: Durable workflow execution with automatic retries, step memoization, and suspend/resume capabilities via `@mastra/inngest`
- **Graph-Based Workflows**: Explicit control over multi-step processes with branching, parallel execution, and conditional logic
- **Human-in-the-Loop**: Suspend/resume functionality for workflows requiring user approval or input
- **Workflow Snapshots**: Serializable state capture enabling resume from exact execution points

## Memory & Context Management
- **Three-Tier Memory System**:
  - **Conversation History**: Last N messages from current thread (default 10)
  - **Semantic Recall**: RAG-based vector search for relevant past messages
  - **Working Memory**: Persistent structured data (schema or template-based) across conversations
- **Memory Scoping**: Thread-scoped (per conversation) or resource-scoped (across all user threads)
- **Thread Management**: Automatic title generation and organization of conversation contexts

## Data Storage
- **Primary Database**: PostgreSQL with Drizzle ORM v0.44.7
- **Schema Management**: Drizzle Kit v0.31.6 for migrations
- **Storage Adapters**: Pluggable storage via `@mastra/pg`, `@mastra/libsql`, or `@mastra/upstash`
- **Vector Capabilities**: pgvector extension support for semantic recall
- **Job Tracking**: `linkedin_jobs` table to prevent duplicate notifications with fields for job metadata and relevance

## Trigger System
- **Time-Based Triggers**: Cron-based workflow scheduling via Inngest
- **Webhook Triggers**: Custom handlers for third-party services (Slack, Telegram, Linear, etc.)
- **Trigger Pattern**: Standardized `registerApiRoute()` pattern for webhook handlers that validate payloads and invoke workflows
- **Examples Provided**: Slack message monitoring, Telegram bot integration, generic connector templates

## Tool & Integration System
- **Tool Creation**: Zod-based schema validation for inputs/outputs
- **Tool Composition**: Tools callable from agents, workflows, or other tools
- **Abort Signal Support**: Graceful cancellation of long-running operations
- **MCP (Model Context Protocol)**: Support for external tool integrations via `@mastra/mcp`

## Logging & Observability
- **Pino Logger**: Structured JSON logging via `pino` v9.9.4
- **Custom Logger**: Production-optimized `ProductionPinoLogger` extending Mastra's base logger
- **Log Levels**: Configurable levels (DEBUG, INFO, WARN, ERROR)
- **Structured Output**: Consistent timestamp and level formatting

## Development & Deployment
- **Mastra CLI**: Development server (`mastra dev`), build process (`mastra build`)
- **Replit Playground**: Custom UI for workflow visualization and agent testing (user-only interaction, not agent-accessible)
- **Hot Reload**: SSE-based auto-refresh during development
- **TypeScript Compilation**: Type checking via `tsc` with strict mode enabled
- **Code Formatting**: Prettier v3.6.2 for consistent style

## API & Communication
- **HTTP Client**: Axios v1.13.2 for external API calls
- **Web Scraping**: Cheerio v1.1.2 for HTML parsing
- **Slack Integration**: `@slack/web-api` v7.9.3 for Slack API interactions
- **Streaming**: Server-Sent Events (SSE) for real-time agent/workflow responses

## Key Architectural Decisions

### 1. Inngest for Durability
**Problem**: Workflows need to survive failures and resume from exact stopping points  
**Solution**: Inngest middleware layer providing step memoization and state persistence  
**Rationale**: Enables production-grade reliability without custom infrastructure management

### 2. Dual Memory Architecture
**Problem**: Agents need both short-term context and long-term recall  
**Solution**: Hybrid system combining conversation history, semantic search, and structured working memory  
**Rationale**: Balances immediate context needs with efficient long-term information retrieval

### 3. Legacy API Compatibility
**Problem**: Replit Playground UI requires older AI SDK patterns  
**Solution**: Maintain `generateLegacy()` alongside modern `.generate()` methods  
**Rationale**: Ensures UI compatibility while supporting future migrations

### 4. Webhook Trigger Standardization
**Problem**: Each integration requires custom webhook handling  
**Solution**: Standardized `registerApiRoute()` pattern with consistent error handling  
**Rationale**: Reduces boilerplate and ensures consistent behavior across integrations

### 5. Pluggable Storage
**Problem**: Different deployment environments have different database requirements  
**Solution**: Storage adapter pattern supporting PostgreSQL, LibSQL, Upstash  
**Rationale**: Maximizes deployment flexibility without code changes

# External Dependencies

## AI & LLM Providers
- **OpenAI**: GPT models via `@ai-sdk/openai` (requires `OPENAI_API_KEY`)
- **Anthropic**: Claude models (requires `ANTHROPIC_API_KEY`)
- **Google**: Gemini models
- **xAI**: Grok models
- **OpenRouter**: Multi-provider gateway via `@openrouter/ai-sdk-provider`

## Database Services
- **PostgreSQL**: Primary storage with pgvector extension (requires `DATABASE_URL`)
- **LibSQL**: Alternative lightweight storage (Turso-compatible)
- **Upstash**: Redis and Vector services (requires `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `UPSTASH_VECTOR_REST_URL`, `UPSTASH_VECTOR_REST_TOKEN`)

## Workflow & Job Execution
- **Inngest**: Durable workflow execution platform
- **Inngest CLI**: Local development server (`inngest-cli`)
- **Inngest Realtime**: Real-time workflow monitoring via `@inngest/realtime`

## Communication Platforms
- **Slack**: Webhook triggers and message sending via Slack Web API (requires `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`)
- **Telegram**: Bot messaging (requires `TELEGRAM_BOT_TOKEN`)
- **WhatsApp**: Business API integration (requires `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_BUSINESS_PHONE_NUMBER_ID`)

## Data & Search
- **Exa**: Web search capabilities via `exa-js` (requires `EXA_API_KEY`)

## Development Tools
- **TypeScript**: Type safety and compilation
- **tsx**: TypeScript execution runtime
- **ts-node**: Alternative TypeScript runtime
- **Prettier**: Code formatting
- **dotenv**: Environment variable management

## Critical Environment Variables
- Model providers: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`
- Database: `DATABASE_URL` (PostgreSQL connection string)
- Inngest: Auto-configured in dev, requires setup for production
- Integration-specific tokens as needed per trigger/tool used