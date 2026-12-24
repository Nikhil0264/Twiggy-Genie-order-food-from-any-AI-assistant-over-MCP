
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { ChatCompletionTool } from "groq-sdk/resources/chat/completions";

export async function getMCPTools(
  client: Client
): Promise<ChatCompletionTool[]> {
  const response = await client.listTools();

  return response.tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description ?? `Execute ${tool.name}`,
      parameters: tool.inputSchema as unknown as Record<string, unknown>,
    },
  }));
}

export async function executeMCPTool(
  client: Client,
  toolName: string,
  args: Record<string, unknown>
): Promise<string> {
  const result = await client.callTool({
    name: toolName,
    arguments: args,
  });

  if (result.isError) {
    throw new Error(`MCP tool failed: ${toolName}`);
  }

  return JSON.stringify(result);
}
