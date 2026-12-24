
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export async function connectMCPServer(userToken: string) {
  const transport = new StreamableHTTPClientTransport(
    new URL("http://127.0.0.1:8000/mcp"),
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

  await client.connect(transport);

  return client;
}
