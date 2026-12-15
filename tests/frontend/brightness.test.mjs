import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_TEXT, renderAdministration } from "../../custom_components/smart_led_manager/frontend/admin-views.mjs";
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

test("the shared slider exposes percentage units for rules and notices", () => {
  const normal = brightnessControl({ brightness: "Brillo" }, 50);
  assert.match(normal, /type="range" min="1" max="100" step="1" value="50"/);
  assert.match(normal, /aria-label="Brillo" aria-valuetext="50 %"/);
  assert.match(normal, /aria-hidden="true".*1 %.*50 %.*100 %/);
  assert.doesNotMatch(normal, /disabled/);
  assert.match(normal, /data-template-brightness/);
  assert.doesNotMatch(normal, /slm-mode-brightness-help/);
});

test("the mode editor presents fixed, unchanged and off separately in Spanish and English", () => {
  const languages = [
    ["es", "Brillo", "Sin modificar", "Cada luz mantiene su brillo al activar este modo.",
      "Intensidad que aplicará este modo al activarse.", "Vista previa ilustrativa · sin brillo configurado"],
    ["en", "Brightness", "Unchanged", "Each light keeps its brightness when you activate this mode.",
      "Brightness this mode applies when activated.", "Illustrative preview · no brightness configured"],
  ];
  for (const [locale, label, unchanged, keepHelp, setHelp, preview] of languages) {
    const t = { ...ADMIN_TEXT[locale], brightness: label };
    const render = (brightness, turn_on = true) => renderAdministration({
      t, view: "modes", kind: "mode", status: "",
      draft: { name: "Demo", zone_id: "test", targets: [], brightness, turn_on },
      data: { zones: [{ zone_id: "test", name: "Demo", targets: [] }], managed: [], lights: [] },
    });
    const preserved = render(null);
    assert.ok(preserved.includes(`<span>${label}`));
    assert.ok(preserved.includes(`data-brightness-value>${unchanged}`));
    assert.ok(preserved.includes(keepHelp));
    assert.ok(preserved.includes(preview));
    assert.match(preserved, /data-admin-boolean="keep_brightness" checked/);
    assert.doesNotMatch(preserved, /type="range"|slm-brightness-scale|[0-9] %/);
    for (const [raw, percent] of [[1, 1], [2, 1], [127, 50], [128, 50], [191, 75], [254, 100], [255, 100]]) {
      const fixed = render(raw);
      assert.ok(fixed.includes(`aria-label="${label}" aria-valuetext="${percent} %"`));
      assert.match(fixed, /aria-describedby="slm-mode-brightness-help"/);
      assert.ok(fixed.includes(setHelp));
      assert.doesNotMatch(fixed, /keep_brightness" checked/);
    }
    const off = render(1, false);
    assert.match(off, /slm-strip-off/);
    assert.doesNotMatch(off, /type="range"|keep_brightness/);
  }
});
