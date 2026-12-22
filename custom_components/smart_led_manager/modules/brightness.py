"""Convert brightness at input boundaries without changing its stored form."""

from __future__ import annotations

import re

_INTEGER_TEXT = re.compile(r"[0-9]{1,3}")


def brightness_percent(raw: int) -> int:
    """Display a configured brightness using half-up rounding."""
    if type(raw) is not int or not 1 <= raw <= 255:
        raise ValueError("brightness must be an integer from 1 to 255")
    return max(1, (200 * raw + 255) // 510)


def parse_brightness_percent(value: object) -> int:
    """Accept exact integers from JSON, number selectors or templates."""
    if isinstance(value, str) and _INTEGER_TEXT.fullmatch(value.strip()):
        value = int(value)
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    if type(value) is not int or not 1 <= value <= 100:
        raise ValueError("brightness percentage must be an integer from 1 to 100")
    return value


def brightness_raw(value: object) -> int:
    """Convert an explicitly entered percentage to the historical scale."""
    return (255 * parse_brightness_percent(value) + 50) // 100


def edited_brightness(original: int | None, value: object) -> int:
    """Keep the exact stored integer when the displayed percentage matches."""
    percent = parse_brightness_percent(value)
    if original is not None and percent == brightness_percent(original):
        return original
    return brightness_raw(percent)
