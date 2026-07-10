import type { JobHandler } from "./index";
import { shopifySyncHandler } from "@/server/services/shopify";
import {
  competitorFetchHandler,
  competitorAnalyzeHandler,
  competitorMonitorHandler,
} from "@/server/services/competitors";
import { experimentEvaluateHandler } from "@/server/services/experiments";

/** Job type → handler. Imported lazily by drainJobs to avoid load-time cycles. */
export const JOB_HANDLERS: Record<string, JobHandler> = {
  shopify_sync: shopifySyncHandler,
  competitor_fetch: competitorFetchHandler,
  competitor_analyze: competitorAnalyzeHandler,
  competitor_monitor: competitorMonitorHandler,
  experiment_evaluate: experimentEvaluateHandler,
};
