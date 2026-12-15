import assert from "node:assert/strict";
import { test } from "node:test";
import { TIMING_TEXT, simulateTiming, timingControls, validTiming } from "../../custom_components/smart_led_manager/frontend/timing-views.mjs";

const rule = {type:"notice", duration:10, temporary_policy:"resume", max_wait:300, pause_unavailable:true};

test("timing editor shows five allowed wait presets only when resuming", () => {
  const t = TIMING_TEXT.es;
  assert.doesNotMatch(timingControls({type:"notice", duration:0.125}, t), /data-path="max_wait"/);
  assert.match(timingControls(rule, t), /310 s/);
  assert.deepEqual([...timingControls(rule, t).matchAll(/<option value="(\d+)"/g)].map(match => Number(match[1])), [60,300,900,1800,3600]);
  assert.equal(validTiming({...rule,max_wait:120}), false);
  assert.equal(validTiming({...rule,duration:null}), false);
});

test("manual simulation pauses only eligible destinations and finishes at the absolute limit", () => {
  let run = simulateTiming(null, "start", rule);
  for (let i = 0; i < 3; i++) run = simulateTiming(run, "advance", rule);
  run = simulateTiming(run, "interrupt", rule);
  for (let i = 0; i < 15; i++) run = simulateTiming(run, "advance", rule);
  assert.deepEqual(run.remaining, [7,0]);
  run = simulateTiming(run, "offline", rule);
  run = simulateTiming(run, "expire", rule);
  assert.equal(run.elapsed, 310);
  assert.deepEqual(run.remaining, [0,0]);
  assert.deepEqual(simulateTiming(run, "offline", rule).remaining, [0,0]);
});

test("fractional draft ends at its exact maximum even when both lights are paused", () => {
  const fractional = {...rule, duration:0.1004};
  let run = simulateTiming(null, "start", fractional);
  run = simulateTiming(run, "interrupt", fractional);
  run = simulateTiming(run, "offline", fractional);
  run = simulateTiming(run, "expire", fractional);
  assert.equal(run.elapsed, 300.1004);
  assert.deepEqual(run.remaining, [0,0]);
});
