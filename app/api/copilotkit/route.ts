import {
  CopilotRuntime,
  OpenAIAdapter,
  copilotRuntimeNextJSAppRouterEndpoint
} from "@copilotkit/runtime";
import OpenAI from "openai";

// 1. Initialize the OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 2. Initialize the adapter.
// Note: We cast 'openai' to 'any' because of a version mismatch between
// the project's 'openai' v5 and the one expected by '@copilotkit/runtime' (v4).
const serviceAdapter = new OpenAIAdapter({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  openai: openai as any,
  model: "gpt-4o-mini",
});

// 3. Initialize the runtime
const runtime = new CopilotRuntime();

// 4. Define the handler outside the request to maintain stability and context
const handler = copilotRuntimeNextJSAppRouterEndpoint({
  runtime,
  serviceAdapter,
  endpoint: "/api/copilotkit",
});

export const POST = async (req: Request) => {
  return handler.handleRequest(req);
};