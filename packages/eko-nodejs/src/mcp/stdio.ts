/**
 * @file This file implements a simple stdio client for the Model Context Protocol (MCP).
 * @author Jules
 * @see {@link https://mcpservers.org/ | MCP Servers}
 */

import { Log, uuidv4 } from "@eko-ai/eko";
import {
  IMcpClient,
  McpCallToolParam,
  McpListToolParam,
  McpListToolResult,
  ToolResult,
} from "@eko-ai/eko/types";
import {
  spawn,
  SpawnOptionsWithoutStdio,
  ChildProcessWithoutNullStreams,
} from "child_process";

/**
 * A simple stdio client for the Model Context Protocol (MCP).
 * This class communicates with an MCP server by spawning a child process
 * and using its standard input/output streams.
 */
export class SimpleStdioMcpClient implements IMcpClient {
  private command: string;
  private args?: string[];
  private options?: SpawnOptionsWithoutStdio;
  private process: ChildProcessWithoutNullStreams | null = null;
  private requestMap: Map<string, (messageData: any) => void>;

  /**
   * Creates an instance of SimpleStdioMcpClient.
   * @param command The command to execute to start the MCP server.
   * @param args The arguments to pass to the command.
   * @param options The options for spawning the child process.
   */
  constructor(
    command: string,
    args?: string[],
    options?: SpawnOptionsWithoutStdio
  ) {
    this.command = command;
    this.args = args || [];
    this.options = options || {
      stdio: ["pipe", "pipe", "pipe"],
    };
    this.requestMap = new Map();
  }

  /**
   * Connects to the MCP server by spawning the child process.
   * @param signal An optional AbortSignal to cancel the operation.
   */
  async connect(signal?: AbortSignal): Promise<void> {
    if (this.process) {
      try {
        this.process.kill();
      } catch (e) {}
    }
    this.process = spawn(this.command, this.args, this.options);
    this.process.stdout.on("data", (data) => {
      const response = data.toString().trim();
      Log.debug("MCP Client, onmessage", this.command, this.args, response);
      if (!response.startsWith("{")) {
        return;
      }
      const message = JSON.parse(response);
      if (message.id) {
        const callback = this.requestMap.get(message.id);
        if (callback) {
          callback(message);
        }
      }
    });
    this.process.on("error", (error) => {
      Log.error("MCP process error:", this.command, this.args, error);
    });
    Log.info("MCP Client, connection successful:", this.command, this.args);
  }

  /**
   * Sends a JSON-RPC message to the MCP server through the child process's stdin.
   * @param method The name of the MCP method to call.
   * @param params The parameters for the method.
   * @param signal An optional AbortSignal to cancel the request.
   * @returns A promise that resolves to the response from the server.
   */
  async sendMessage(
    method: string,
    params: Record<string, any> = {},
    signal?: AbortSignal
  ) {
    if (!this.process) {
      await this.connect();
      if (!this.process) {
        throw new Error("Failed to connect to MCP server");
      }
    }
    const id = uuidv4();
    try {
      const callback = new Promise<any>((resolve, reject) => {
        if (signal) {
          signal.addEventListener("abort", () => {
            reject(new Error("AbortError"));
          });
        }
        this.requestMap.set(id, resolve);
      });
      const message = JSON.stringify({
        jsonrpc: "2.0",
        id: id,
        method: method,
        params: {
          ...params,
        },
      });
      Log.debug(`MCP Client, ${method}`, id, params);
      const suc = this.process.stdin.write(message + "\n", "utf-8");
      if (!suc) {
        throw new Error("SseClient Response Exception: " + message);
      }
      return await callback;
    } finally {
      this.requestMap.delete(id);
    }
  }

  /**
   * Retrieves the list of available tools from the server.
   * @param param The parameters for the 'tools/list' request.
   * @param signal An optional AbortSignal to cancel the request.
   * @returns A promise that resolves to the list of tools.
   */
  async listTools(
    param: McpListToolParam,
    signal?: AbortSignal
  ): Promise<McpListToolResult> {
    const message = await this.sendMessage(
      "tools/list",
      {
        ...param,
      },
      signal
    );
    if (message.error) {
      Log.error("McpClient listTools error: ", param, message);
      throw new Error("listTools Exception");
    }
    return message.result.tools || [];
  }

  /**
   * Calls a specific tool on the server.
   * @param param The parameters for the 'tools/call' request.
   * @param signal An optional AbortSignal to cancel the request.
   * @returns A promise that resolves to the result of the tool call.
   */
  async callTool(
    param: McpCallToolParam,
    signal?: AbortSignal
  ): Promise<ToolResult> {
    const message = await this.sendMessage(
      "tools/call",
      {
        ...param,
      },
      signal
    );
    if (message.error) {
      Log.error("McpClient callTool error: ", param, message);
      throw new Error("callTool Exception");
    }
    return message.result;
  }

  /**
   * Checks if the client is connected to the server.
   * @returns True if the client is connected, false otherwise.
   */
  isConnected(): boolean {
    return (
      this.process != null && !this.process.killed && !this.process.exitCode
    );
  }

  /**
   * Closes the connection to the server by killing the child process.
   */
  async close(): Promise<void> {
    this.process && this.process.kill();
  }
}
