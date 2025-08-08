/**
 * @file This file provides an example of how to use the Eko framework in a Node.js environment.
 * @author Jules
 */

import dotenv from "dotenv";
import SimpleChatAgent from "./chat";
import { BrowserAgent, FileAgent } from "@eko-ai/eko-nodejs";
import { Eko, Agent, Log, LLMs, StreamCallbackMessage } from "@eko-ai/eko";

// Load environment variables from a .env file.
dotenv.config();

// --- LLM Configuration ---

// Retrieve API credentials and base URLs from environment variables.
const openaiBaseURL = process.env.OPENAI_BASE_URL;
const openaiApiKey = process.env.OPENAI_API_KEY;
const claudeBaseURL = process.env.ANTHROPIC_BASE_URL;
const claudeApiKey = process.env.ANTHROPIC_API_KEY;

/**
 * Configuration for the Large Language Models (LLMs).
 * This object defines the different LLMs that the Eko instance will use.
 */
const llms: LLMs = {
  default: {
    provider: "anthropic",
    model: "claude-sonnet-4-20250514",
    apiKey: claudeApiKey || "",
    config: {
      baseURL: claudeBaseURL,
    },
  },
  openai: {
    provider: "openai",
    model: "gpt-4.1-mini",
    apiKey: openaiApiKey || "",
    config: {
      baseURL: openaiBaseURL,
    },
  },
};

/**
 * A callback object to handle streaming messages from the Eko instance.
 */
const callback = {
  onMessage: async (message: StreamCallbackMessage) => {
    if (message.type == "workflow" && !message.streamDone) {
      return;
    }
    if (message.type == "text" && !message.streamDone) {
      return;
    }
    if (message.type == "tool_streaming") {
      return;
    }
    // Log the message to the console.
    console.log("message: ", JSON.stringify(message, null, 2));
  },
};

/**
 * The main function that runs the Eko instance.
 */
async function run() {
  // Set the log level for the Eko framework.
  Log.setLevel(0);
  // Create an array of agents to be used by the Eko instance.
  let agents: Agent[] = [new SimpleChatAgent(), new BrowserAgent(), new FileAgent()];
  // Create a new Eko instance with the configured LLMs, agents, and callback.
  let eko = new Eko({ llms, agents, callback });
  // Run the Eko instance with a natural language prompt.
  // let result = await eko.run("How is the weather in Beijing?");
  let result = await eko.run("Search for the latest news about Musk, summarize and save to the desktop as Musk.md");
  // Log the final result to the console.
  console.log("result: ", result.result);
}

// Execute the run function and catch any errors.
run().catch(e => {
  console.log(e)
});
