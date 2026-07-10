import type { JobHandler } from "./index";
import { shopifySyncHandler } from "@/server/services/shopify";
import {
  competitorFetchHandler,
  competitorAnalyzeHandler,
} from "@/server/services/competitors";

/** Job type → handler. Imported lazily by drainJobs to avoid load-time cycles. */
export const JOB_HANDLERS: Record<string, JobHandler> = {
  shopify_sync: shopifySyncHandler,
  competitor_fetch: competitorFetchHandler,
  competitor_analyze: competitorAnalyzeHandler,
};
