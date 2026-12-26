
import os
import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5000")


async def search_restaurants(
    city: str,
    cuisine: str = "",
    ctx: Context = None,
    veg_only: bool | None = None,
    max_price: float | None = None,
    min_rating: float | None = None,
    max_eta_minutes: int | None = None,
    spice_level: int | None = None,
) -> dict:
    """Search available restaurants by city and optional cuisine."""

    authorization = get_user_token(ctx)

    params = {"city": city}

    for key, value in {"veg_only":veg_only,"max_price":max_price,"min_rating":min_rating,"max_eta_minutes":max_eta_minutes,"spice_level":spice_level}.items():
        if value is not None:
            params[key] = str(value).lower()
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
