/**
 * @file This file is the main entry point for the Eko MCP server.
 * @author Jules
 * @see {@link https://mcpservers.org/ | MCP Servers}
 */

import express, { Request, Response } from 'express';
import { Eko, Agent, LLMs, Tool } from '@eko-ai/eko';
import { BrowserAgent, FileAgent } from '@eko-ai/eko-nodejs';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

// Load environment variables from a .env file if it exists.
dotenv.config();

// Initialize the Express application.
const app = express();
// Define the port the server will listen on. Use the PORT environment variable if available, otherwise default to 3000.
const port = process.env.PORT || 3000;

// Use the express.json middleware to parse incoming JSON requests.
app.use(express.json());

// --- Eko Framework Initialization ---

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
    provider: 'anthropic',
    model: 'claude-sonnet-4-20250514',
    apiKey: claudeApiKey || '',
    config: {
      baseURL: claudeBaseURL,
    },
  },
  openai: {
    provider: 'openai',
    model: 'gpt-4.1-mini',
    apiKey: openaiApiKey || '',
    config: {
      baseURL: openaiBaseURL,
    },
  },
};

/**
 * An array of agents that will be available to the Eko instance.
 * These agents provide the tools that can be called through the MCP server.
 */
const agents: Agent[] = [new BrowserAgent(), new FileAgent()];

/**
 * The main Eko instance.
 * This instance is configured with the LLMs and agents defined above.
 */
const eko = new Eko({ llms, agents });

// --- MCP Server Implementation ---

/**
 * A simple in-memory session management map.
 * In a production environment, you would likely use a more robust session store.
 */
const sessions = new Map<string, any>();

/**
 * The main endpoint for the MCP server.
 * It handles all incoming JSON-RPC 2.0 requests.
 */
app.post('/', async (req: Request, res: Response) => {
  const { jsonrpc, method, params, id } = req.body;
  const sessionId = req.headers['mcp-session-id'] as string;

  // Validate the JSON-RPC version.
  if (jsonrpc !== '2.0') {
    return res.status(400).json({
      jsonrpc: '2.0',
      error: { code: -32600, message: 'Invalid Request' },
      id: id || null,
    });
  }

  // A simple router for the different MCP methods.
  switch (method) {
    /**
     * The 'initialize' method is called by the client to start a new session.
     * The server responds with a new session ID and its capabilities.
     */
    case 'initialize':
      const newSessionId = uuidv4();
      sessions.set(newSessionId, {}); // Store session data if needed.
      res.setHeader('Mcp-Session-Id', newSessionId);
      return res.json({
        jsonrpc: '2.0',
        result: {
          protocolVersion: '2025-06-18',
          serverInfo: {
            name: 'Eko MCP Server',
            version: '1.0.0',
          },
        },
        id: id,
      });

    /**
     * The 'tools/list' method returns a list of all available tools.
     * The tools are collected from all the agents registered with the Eko instance.
     */
    case 'tools/list':
      const allTools: Tool[] = [];
      if (eko.config.agents) {
        for (const agent of eko.config.agents) {
          if (agent.Tools) {
            allTools.push(...agent.Tools);
          }
        }
      }
      return res.json({
        jsonrpc: '2.0',
        result: {
          tools: allTools,
        },
        id: id,
      });

    /**
     * The 'tools/call' method is used to execute a specific tool.
     * The server constructs a natural language prompt to guide the Eko instance
     * to use the requested tool with the provided arguments.
     */
    case 'tools/call':
      const { tool, args } = params;

      // Construct a prompt that is likely to trigger the desired tool.
      const prompt = `Use the "${tool}" tool with the following arguments: ${JSON.stringify(args)}`;

      try {
        // Execute the prompt using the Eko instance.
        const result = await eko.run(prompt);
        return res.json({
          jsonrpc: '2.0',
          result: {
            // The result from eko.run is a complex object.
            // We extract the main result string to return to the client.
            output: result.result,
          },
          id: id,
        });
      } catch (error: any) {
        // Handle any errors that occur during the execution of the tool.
        return res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32000, message: error.message },
          id: id,
        });
      }

    /**
     * Handle any unknown methods.
     */
    default:
      return res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32601, message: 'Method not found' },
        id: id,
      });
  }
});

// Start the Express server.
app.listen(port, () => {
  console.log(`Eko MCP Server listening on port ${port}`);
});
