"""ASGI entry point for the remote Streamable HTTP MCP service."""

from app.server import mcp

app = mcp.streamable_http_app()
