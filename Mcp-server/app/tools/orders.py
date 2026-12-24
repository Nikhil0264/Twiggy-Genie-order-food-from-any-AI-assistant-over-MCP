
import os
import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)


async def preview_order(ctx: Context) -> dict:
    """Preview the user's cart before placing an order."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/orders/preview",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()


async def place_order(
    confirmation_id: str,
    user_confirmation: str,
    ctx: Context,
) -> dict:
    """Place an order using a valid preview confirmation ID.

    Only proceed when the user has explicitly confirmed the order.
    """

    accepted_confirmations = {
        "yes",
        "yes, place the order",
        "confirm",
        "confirm order",
        "place the order",
    }

    if user_confirmation.strip().lower() not in accepted_confirmations:
        raise ValueError(
            "Explicit confirmation required. Ask the user to confirm the order."
        )

    if not confirmation_id.strip():
        raise ValueError("A valid preview confirmation ID is required.")

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/orders/place",
            json={
                "confirmationId": confirmation_id,
                "confirm": True,
            },
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()




async def track_order(
    order_id: str,
    ctx: Context,
) -> dict:
    """Track an order belonging to the authenticated user."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/orders/{order_id}/track",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()


async def cancel_order(
    order_id: str,
    ctx: Context,
) -> dict:
    """Cancel an eligible order belonging to the authenticated user."""

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/orders/{order_id}/cancel",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()
