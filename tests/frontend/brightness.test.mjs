import assert from "node:assert/strict";
import test from "node:test";
import { brightnessControl } from "../../custom_components/smart_led_manager/frontend/rule-controls.mjs";
import {
  brightnessPercent, brightnessRaw, editedBrightness,
} from "../../custom_components/smart_led_manager/frontend/visual-editor-model.mjs";

test("all technical brightness levels map monotonically to the approved percentage", () => {
  let previous = 0;
  for (let raw = 1; raw <= 255; raw++) {
    const percent = brightnessPercent(raw);
    assert.equal(percent, Math.max(1, Math.round(raw * 100 / 255)));
    assert.ok(percent >= previous && percent <= 100);
    previous = percent;
  }
  assert.deepEqual([1, 2, 3, 64, 127, 128, 191, 254, 255].map(brightnessPercent), [1, 1, 1, 25, 50, 50, 75, 100, 100]);
});

test("all editable percentages round positive halves up and redisplay without drift", () => {
  let previous = 0;
  for (let percent = 1; percent <= 100; percent++) {
    const raw = brightnessRaw(percent);
    assert.equal(raw, Math.round(percent * 255 / 100));
    assert.equal(brightnessPercent(raw), percent);
    assert.ok(raw > previous && raw <= 255);
    previous = raw;
  }
  assert.deepEqual([1, 10, 25, 30, 50, 70, 75, 90, 100].map(brightnessRaw), [3, 26, 64, 77, 128, 179, 191, 230, 255]);
});

test("returning to the original percentage keeps every exact raw value across repeated edits", () => {
  for (let original = 1; original <= 255; original++) {
    const percent = brightnessPercent(original);
    assert.equal(editedBrightness(original, percent), original);
    assert.equal(editedBrightness(original, percent === 1 ? 2 : 1), percent === 1 ? 5 : 3);
    assert.equal(editedBrightness(original, percent), original);
    assert.equal(editedBrightness(editedBrightness(original, percent), percent), original);
  }
});

test("null and omitted brightness are separate from invalid numeric inputs", () => {
  for (const invalid of [null, undefined, NaN, Infinity, true, "50", 0, -1, 1.5]) {
    assert.throws(() => brightnessRaw(invalid), RangeError);
    assert.throws(() => brightnessPercent(invalid), RangeError);
  }
  assert.throws(() => brightnessPercent(256), RangeError);
  assert.throws(() => brightnessRaw(101), RangeError);
  assert.equal(editedBrightness(undefined, 100), undefined);
  assert.equal(editedBrightness(undefined, 50), 128);
  assert.equal(editedBrightness(null, 100), 255);
});

test("the shared slider exposes percentage units and can disable editing while preserving brightness", () => {
  const t = { brightness: "Brillo", brightnessUnset: "Conservar brillo de la luz", brightnessUnchanged: "Sin modificar" };
  const normal = brightnessControl(t, 50);
  assert.match(normal, /type="range" min="1" max="100" step="1" value="50"/);
  assert.match(normal, /aria-label="Brillo" aria-valuetext="50 %"/);
  assert.match(normal, /aria-hidden="true".*1 %.*50 %.*100 %/);
  assert.doesNotMatch(normal, /disabled/);
  const preserved = brightnessControl(t, 50, { mode: true, keep: true });
  assert.match(preserved, /aria-valuetext="Conservar brillo de la luz"/);
  assert.match(preserved, /data-brightness-value>Sin modificar/);
  assert.match(preserved, /disabled/);
});
