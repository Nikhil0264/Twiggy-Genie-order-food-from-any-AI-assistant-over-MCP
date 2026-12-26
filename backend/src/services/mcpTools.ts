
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
      description: tool.description || `Execute ${tool.name}`,
      parameters: tool.inputSchema as Record<string, unknown>,
    },
  }));
}

export async function executeMCPTool(
  client: Client,
  toolName: string,
  args: Record<string, unknown>
): Promise<string> {
  try {
    const result = await client.callTool({
      name: toolName,
      arguments: args,
    });

    if (result.isError) {
      const errorContent = result.content
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n");

      throw new Error(
        errorContent || `MCP tool failed: ${toolName}`
      );
    }

    if (result.structuredContent) {
      return JSON.stringify(result.structuredContent);
    }

    const textContent = result.content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("\n");

    return textContent || JSON.stringify(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown MCP error";

    throw new Error(`Tool "${toolName}" failed: ${message}`);
  }
}
