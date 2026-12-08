"""Thin wrapper around the Gemini API for JSON-schema-constrained replies."""

from functools import lru_cache

from app.core.config import settings


class GeminiError(Exception):
    """The request failed or came back without a usable result."""

    retryable = True


class GeminiLocationError(GeminiError):
    """Google refuses requests from the server's network location.

    Google decides the location from the server's IP address and sometimes
    blocks cloud servers (for example in Singapore) even in supported
    countries. Asking again from the same server never helps.
    """

    retryable = False


LOCATION_MESSAGE = (
    "Google refused the Gemini request because it does not accept requests from "
    "this server's location. Run the backend in a supported region (for example "
    "Render's Oregon region) or from a computer on a supported network."
)


def is_configured() -> bool:
    return bool(settings.gemini_api_key)


@lru_cache
def _client():
    from google import genai

    return genai.Client(api_key=settings.gemini_api_key)


def generate_json(system_instruction: str, text: str, schema: dict) -> str:
    """One request; returns the raw JSON reply constrained to `schema`."""
    try:
        interaction = _client().interactions.create(
            model=settings.gemini_model,
            system_instruction=system_instruction,
            input=text,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": schema,
            },
        )
    except Exception as exc:
        if "location is not supported" in str(exc).lower():
            raise GeminiLocationError(LOCATION_MESSAGE) from exc
        raise GeminiError(f"Gemini request failed: {exc}") from exc
    if interaction.status != "completed" or not interaction.output_text:
        raise GeminiError(f"Gemini returned no result (status: {interaction.status})")
    return interaction.output_text
