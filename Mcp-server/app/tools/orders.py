
import os
from urllib.parse import quote

import httpx
from mcp.server.fastmcp import Context

from app.auth import get_user_token

BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:5000"
)

ACCEPTED_CONFIRMATIONS = {
    "yes",
    "yes, place the order",
    "confirm",
    "confirm order",
    "place the order",
}


async def preview_order(ctx: Context) -> dict:
    """Preview the authenticated user's cart before placing an order."""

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
    extra_confirmation: bool,
    ctx: Context,
) -> dict:
    """Place an order using the original valid preview confirmation."""

    if not confirmation_id or not confirmation_id.strip():
        raise ValueError("A valid preview confirmation ID is required.")

    normalized_confirmation = (
        user_confirmation.strip().lower()
        if user_confirmation
        else ""
    )

    if normalized_confirmation not in ACCEPTED_CONFIRMATIONS:
        raise ValueError("Explicit customer confirmation is required.")

    authorization = get_user_token(ctx)

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/orders/place",
            json={
                "confirmationId": confirmation_id,
                "confirm": True,
                "extraConfirmation": extra_confirmation,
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

    if not order_id or not order_id.strip():
        raise ValueError("Order ID is required.")

    authorization = get_user_token(ctx)
    encoded_order_id = quote(order_id, safe="")

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            f"{BACKEND_URL}/api/orders/{encoded_order_id}/track",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()


async def cancel_order(
    order_id: str,
    ctx: Context,
) -> dict:
    """Cancel an eligible order belonging to the authenticated user."""

    if not order_id or not order_id.strip():
        raise ValueError("Order ID is required.")

    authorization = get_user_token(ctx)
    encoded_order_id = quote(order_id, safe="")

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/api/orders/{encoded_order_id}/cancel",
            headers={"Authorization": authorization},
        )

    response.raise_for_status()
    return response.json()
