
import os
import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)


async def search_restaurants(
    city: str,
    cuisine: str = "",
    ctx: Context = None,
) -> dict:
    """Search available restaurants by city and optional cuisine."""

    authorization = get_user_token(ctx)

    params = {"city": city}

    if cuisine:
        params["cuisine"] = cuisine

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/restaurants",
            params=params,
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()
