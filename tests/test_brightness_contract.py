"""Exact brightness conversions shared by the B.1 panel and B.2 inputs."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from custom_components.smart_led_manager.modules.brightness import (
    brightness_percent,
    brightness_raw,
    edited_brightness,
    parse_brightness_percent,
)


def test_all_brightness_conversions_and_exact_retention():
    percentages = [brightness_percent(raw) for raw in range(1, 256)]
    raw_values = [brightness_raw(percent) for percent in range(1, 101)]
    assert percentages == sorted(percentages)
    assert raw_values == sorted(set(raw_values))
    assert (percentages[0], percentages[-1], raw_values[0], raw_values[-1]) == (
        1,
        100,
        3,
        255,
    )
    assert [brightness_percent(i) for i in (1, 2, 3, 64, 127, 128, 191, 254, 255)] == [
        1,
        1,
        1,
        25,
        50,
        50,
        75,
        100,
        100,
    ]
    assert [brightness_raw(i) for i in (1, 10, 25, 30, 50, 75, 90, 100)] == [
        3,
        26,
        64,
        77,
        128,
        191,
        230,
        255,
    ]
    for original, displayed in enumerate(percentages, 1):
        assert edited_brightness(original, displayed) == original
        assert (
            edited_brightness(edited_brightness(original, displayed), displayed)
            == original
        )
    assert [brightness_percent(raw) for raw in raw_values] == list(range(1, 101))
    assert edited_brightness(None, 50) == 128


@pytest.mark.parametrize(
    "invalid",
    [
        False,
        True,
        None,
        "",
        "50.5",
        "50.0",
        0,
        -1,
        101,
        50.5,
        float("nan"),
        float("inf"),
        {},
    ],
)
def test_percentage_rejects_ambiguous_or_invalid_values(invalid):
    with pytest.raises(ValueError, match="integer"):
        brightness_raw(invalid)


def test_percentage_accepts_only_exact_template_integers():
    assert [parse_brightness_percent(value) for value in (50, 50.0, "50", " 50 ")] == [
        50
    ] * 4
    for invalid in (True, None, 0, 256, 50.5):
        with pytest.raises(ValueError, match="integer"):
            brightness_percent(invalid)


@pytest.mark.skipif(
    shutil.which("node") is None,
    reason="Node is required to compare both implementations",
)
def test_python_and_panel_javascript_agree_for_every_input():
    model = Path(
        "custom_components/smart_led_manager/frontend/visual-editor-model.mjs"
    ).resolve()
    script = """
        const { brightnessPercent, brightnessRaw, editedBrightness } = await import(process.argv[1]);
        const raw = Array.from({ length: 255 }, (_, i) => i + 1);
        console.log(JSON.stringify([
          raw.map(brightnessPercent),
          Array.from({ length: 100 }, (_, i) => brightnessRaw(i + 1)),
          raw.map(value => editedBrightness(value, brightnessPercent(value)))
        ]));
    """
    vectors = json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", script, model.as_uri()]
        )
    )
    assert vectors == [
        [brightness_percent(i) for i in range(1, 256)],
        [brightness_raw(i) for i in range(1, 101)],
        [edited_brightness(i, brightness_percent(i)) for i in range(1, 256)],
    ]
