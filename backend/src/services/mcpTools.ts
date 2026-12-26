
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
    const content = Array.isArray(result.content) ? result.content : [];
    const textContent = content
      .flatMap((item) => {
        if (
          typeof item === "object" &&
          item !== null &&
          "type" in item &&
          item.type === "text" &&
          "text" in item &&
          typeof item.text === "string"
        ) {
          return [item.text];
        }
        return [];
      })
      .join("\n");

    if (result.isError) {
      throw new Error(
        textContent || `MCP tool failed: ${toolName}`
      );
    }

    if (result.structuredContent) {
      return JSON.stringify(result.structuredContent);
    }

    return textContent || JSON.stringify(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown MCP error";

    throw new Error(`Tool "${toolName}" failed: ${message}`);
  }
}
