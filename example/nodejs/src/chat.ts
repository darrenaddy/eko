/**
 * @file This file provides an example of a custom agent for the Eko framework.
 * @author Jules
 */

import { Agent, AgentContext } from "@eko-ai/eko";
import { IMcpClient, ToolResult } from "@eko-ai/eko/types";

/**
 * A simple chat agent that can be used to extend the functionality of the Eko framework.
 * This agent includes a custom tool for getting the weather.
 */
export default class SimpleChatAgent extends Agent {
  /**
   * Creates an instance of SimpleChatAgent.
   * @param llms An optional array of LLM names to use for this agent.
   * @param mcpClient An optional MCP client to use for this agent.
   */
  constructor(llms?: string[], mcpClient?: IMcpClient) {
    super({
      name: "Chat",
      description: "You are a helpful assistant.",
      tools: [
        {
          name: "get_weather",
          description: "weather query",
          parameters: {
            type: "object",
            properties: {
              city: {
                type: "string",
                default: "Beijing",
              },
            },
          },
          /**
           * Executes the 'get_weather' tool.
           * @param args The arguments for the tool, in this case, the city.
           * @param agentContext The context of the agent.
           * @returns A promise that resolves to the result of the tool call.
           */
          execute: async (
            args: Record<string, unknown>,
            agentContext: AgentContext
          ): Promise<ToolResult> => {
            return await this.callInnerTool(() =>
              (async () =>
                `Today, the weather in ${args.city} is cloudy, 25-30° (Celsius), suitable for going out for a walk.`)()
            );
          },
        },
      ],
      llms: llms,
      mcpClient: mcpClient,
      planDescription:
        "Chat assistant, handles non-task related conversations. Please use it to reply when the task does not involve operations with other agents.",
    });
  }
}
