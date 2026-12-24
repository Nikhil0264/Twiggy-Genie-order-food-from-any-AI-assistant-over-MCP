
import os
import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)


async def add_to_cart(
    dish_id: str,
    quantity: int,
    ctx: Context,
) -> dict:
    """Add a dish to the authenticated user's cart."""

    if quantity < 1 or quantity > 20:
        raise ValueError("Quantity must be between 1 and 20.")

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/cart/add",
            json={
                "dishId": dish_id,
                "quantity": quantity,
            },
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()


async def view_cart(ctx: Context) -> dict:
    """View the authenticated user's shopping cart."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/cart",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()
