
import os
import httpx
from mcp.server.fastmcp import Context

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)


def get_user_token(ctx: Context) -> str:
    """Read the user's Bearer token from the MCP HTTP request."""

    if ctx is None:
        raise ValueError("Authentication context is required")
    request_context = ctx.request_context

    if request_context is None or request_context.request is None:
        raise ValueError("Authentication requires an HTTP connection.")

    authorization = request_context.request.headers.get("authorization", "")

    if not authorization.startswith("Bearer "):
        raise ValueError("Missing Bearer token. Please authenticate first.")

    return authorization


async def verify_user(ctx: Context) -> dict:
    """Validate the user's token through the Commerce API."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/me",
            headers={"Authorization": authorization},
        )

    if response.status_code == 401:
        raise ValueError("Invalid or expired user token.")

    if response.status_code != 200:
        raise RuntimeError(
            f"Backend authentication failed: {response.status_code}"
        )

    return response.json()
