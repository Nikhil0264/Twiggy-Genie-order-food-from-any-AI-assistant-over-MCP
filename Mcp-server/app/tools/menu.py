
import os
import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)


async def get_restaurant_menu(
    restaurant_id: str,
    ctx: Context,
) -> dict:
    """Retrieve the menu for a restaurant."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/restaurants/{restaurant_id}/menu",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()
