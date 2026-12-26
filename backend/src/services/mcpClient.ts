
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const MCP_SERVER_URL =
  process.env.MCP_SERVER_URL || "http://127.0.0.1:8000/mcp";

export async function connectMCPServer(userToken: string) {
  if (!userToken || !userToken.trim()) {
    throw new Error("A valid user authentication token is required.");
  }

  const transport = new StreamableHTTPClientTransport(
    new URL(MCP_SERVER_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      },
    }
  );

  const client = new Client({
    name: "twiggy-genie-backend",
    version: "1.0.0",
  });

  try {
    await client.connect(transport);
    return client;
  } catch (error) {
    await transport.close().catch(() => {});
    throw error;
  }
}
