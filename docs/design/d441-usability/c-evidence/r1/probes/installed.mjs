// Installed HAOS fixture for DEF-D441-C-01. Never point this probe at a real home.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitFor, withPanelBrowser } from "../../../../../../tests/frontend/ha-browser-session.mjs";
import { withCiTrace } from "../../../../../../tests/frontend/ha-ci-trace.mjs";

const [chrome, output, vbox, vm, phase = "all"] = process.argv.slice(2);
assert.ok(["all", "recovery", "ordered-only", "abrupt-only", "native-only"].includes(phase));
const runId=randomUUID().slice(0,8);
const origin = "http://127.0.0.1:18128";
const candidate = "dab1c5e47c059128683573c060bcf80fa783e8ba";
const tree = "1de2fd0726d74941ebbccd0af535c0ba4128f2ef";
assert.match(vm, /^[a-f0-9-]{36}$/);
const info = execFileSync(vbox, ["showvminfo", vm, "--machinereadable"], { encoding: "utf8" });
assert.match(info, /^name="SLM-D441R1-Lab"$/m);
assert.match(info, /127\.0\.0\.1,18128,,80/);
assert.equal(execFileSync("git", ["rev-parse", candidate + ":custom_components/smart_led_manager"]).toString().trim(), tree);
await mkdir(output, { recursive:true });

const evidence = { candidate, tree, runId, fixture: "HAOS 18.4 VirtualBox, luz Demo", core:null, tests:[] };
const save = () => writeFile(join(output,"installed.json"), JSON.stringify(evidence,null,2)+"\n");
const frames = { writes:[], reads:[], closes:0 };
async function guest(command, label, mode) {
  const line = ["sh /mnt/data/slm-r1/lab.sh", command, label, mode].filter(Boolean).join(" ");
  assert.match(line, /^[a-z0-9/. -]+$/);
  for (const part of line.match(/.{1,18}/g)) {
    execFileSync(vbox, ["controlvm",vm,"keyboardputstring",part], {timeout:5000,stdio:"ignore"});
    await delay(140);
  }
  execFileSync(vbox, ["controlvm",vm,"keyboardputscancode","1c","9c"], {timeout:5000,stdio:"ignore"});
}
async function proof(label) {
  return waitFor(async () => {
    try {
      const response = await fetch(origin+"/local/slm-r1/"+label+".json",{
        cache:"no-store",signal:AbortSignal.timeout(2500),
      });
      return response.ok && await response.json();
    } catch { return false; }
  }, "guest proof "+label, 95);
}
async function mark(label, mode) {
  await guest("snapshot",runId+"-"+label,mode);
  return proof(runId+"-"+label);
}
function browserEvent({ method, params }) {
  if (method === "Network.webSocketClosed") frames.closes++;
  if (method !== "Network.webSocketFrameSent" || params.response.opcode !== 1) return;
  let messages;
  try { messages = JSON.parse(params.response.payloadData); } catch { return; }
  for (const item of Array.isArray(messages) ? messages : [messages]) {
    if (item?.type === "smart_led_manager/admin/mutate" && item.kind === "mode" && item.operation === "delete") {
      frames.writes.push({id:item.mutation_id, mode:item.item_id, socket:params.requestId});
    }
    if (item?.type === "smart_led_manager/editor/status" && item.mutation_id) frames.reads.push(item.mutation_id);
  }
}
await withCiTrace(join(output,"browser-trace.json"), (trace) => withPanelBrowser({
  chrome, origin, trace, onEvent:browserEvent,
  async prepare(api) {
    evidence.core=(await api("/api/config")).version;
    assert.equal(evidence.core,"2026.12.2");
    return waitFor(async () => {
      const states=await api("/api/states");
      const light=states.find(({entity_id,attributes})=>entity_id.startsWith("light.") &&
        attributes.supported_color_modes?.some((item)=>["hs","rgb","xy"].includes(item)));
      return light && [light.entity_id];
    },"Demo light",90);
  },
}, async ({api,run,send,entryId,panelUrl}) => {
  const ws=(name,more={})=>run("deepFind('home-assistant').hass.callWS("+JSON.stringify({
    type:"smart_led_manager/"+name,entry_id:entryId,...more,
  })+")");
  const editorStatus=(id)=>ws("editor/status",id ? {mutation_id:id} : {});
  const admin=async()=>(await ws("admin/get")).admin;
  const has=async(id)=>(await admin()).modes.some(({mode_id})=>mode_id===id);
  const ready=()=>waitFor(async()=>{
    try {
      const result=await editorStatus();
      return result.status==="ready" && result.applied_revision;
    } catch {return false;}
  },"applied coordinator",85);
  // The independent read after reboot uses an ordinary authenticated HA
  // WebSocket, with the disposable test credential held only in memory.
  const access=await run("deepFind('home-assistant').hass.auth.accessToken");
  assert.ok(typeof access==="string" && access.length>30);
  function afterRestart(name, fields={}) {
    return new Promise((resolve,reject)=>{
      const socket=new WebSocket(origin.replace(/^http/,"ws")+"/api/websocket");
      const finish=(error,result)=>{
        clearTimeout(timeout);
        socket.close();
        if(error) reject(Error(error)); else resolve(result);
      };
      const timeout=setTimeout(()=>finish("Independent Core WebSocket timed out"),5000);
      socket.addEventListener("error",()=>finish("Independent Core WebSocket disconnected"));
      socket.addEventListener("message",({data})=>{
        const message=JSON.parse(data);
        if(message.type==="auth_required") socket.send(JSON.stringify({type:"auth",access_token:access}));
        else if(message.type==="auth_ok") socket.send(JSON.stringify({
          id:1,type:"smart_led_manager/"+name,entry_id:entryId,...fields,
        }));
        else if(message.type==="auth_invalid") finish("Independent Core WebSocket auth rejected");
        else if(message.id===1) finish(message.success ? null : message.error?.code ?? "request rejected",message.result);
      });
    });
  }
  async function create(kind,item) {
    const reply=await ws("admin/mutate",{kind,item,operation:"create",revision:await ready()});
    await waitFor(async()=>(await ready())===reply.revision,"applied revision");
    return reply.item;
  }
  const click=(selector)=>run("click("+JSON.stringify(selector)+")");
  const visible=(selector)=>waitFor(()=>run("!!pick("+JSON.stringify(selector)+")"),selector);
  const draftField="[data-path=name]";
  const del=(id)=>'[data-mode-delete="'+id+'"]';
  const edit=(id)=>'[data-admin-edit="'+id+'"]';
  const confirm="[data-mode-delete-confirm]";
  async function openPanel() {
    await send("Page.navigate",{url:panelUrl});
    await waitFor(()=>run("typeof panel==='function' && !!panel()?.shadowRoot?.querySelector('main')"),"authenticated panel",65);
    if (!await run("!!pick('.slm-tile')")) {
      await click("[data-home=top]");
      if (await run("!!pick('[data-exit-dialog]')?.open")) await click("[data-exit-discard]");
    }
    await visible(".slm-tile");
  }
  async function modes() {
    if (!await run("typeof panel==='function' && !!panel()?.shadowRoot?.querySelector('main')")) await openPanel();
    else if (!await run("!!pick('.slm-tile')")) {
      await click("[data-home=top]");
      if (await run("!!pick('[data-exit-dialog]')?.open")) await click("[data-exit-discard]");
    }
    await visible(".slm-tile");
    await click("[data-admin-view=modes]");
    await visible("[data-admin-create]:enabled");
  }
  async function shot(name) {
    const reply=await send("Page.captureScreenshot",{format:"png",fromSurface:true});
    await writeFile(join(output,name+".png"),Buffer.from(reply.data,"base64"));
  }
  async function test(id,exercise) {
    const row={id};
    try {await exercise(row);row.completed=true;}
    catch(error) {
      row.completed=false;
      row.error=String(error?.message??error).replace(/options\/flow\/[a-f0-9]+/g,"options/flow/{id}").slice(0,400);
    }
    evidence.tests.push(row);
    await save();
    console.log(id,row.completed,row.error??"");
  }

  const entryModule="custom_components/smart_led_manager/frontend/visual-editor-panel.mjs";
  const path=await waitFor(()=>run("performance.getEntriesByType('resource').find(x=>x.name.includes('/visual-editor-panel.mjs'))?.name"),"loaded module");
  const bytes=await run("fetch("+JSON.stringify(path)+").then(r=>r.arrayBuffer()).then(x=>Array.from(new Uint8Array(x)))");
  const digest=(buffer)=>createHash("sha256").update(buffer).digest("hex");
  evidence.asset=digest(Buffer.from(bytes));
  assert.equal(evidence.asset,digest(execFileSync("git",["show",candidate+":"+entryModule])));
  const light=(await admin()).managed[0];
  const zone=await create("zone",{name:"Zona R1",targets:[light]});
  const mode=async(name)=> (await create("mode",{
    name,zone_id:zone.zone_id,targets:[light],brightness:127,rgb_color:[62,32,205],
  })).mode_id;
  const modesUnderTest={};
  for (const key of ["referencia","normal","ordenado","abrupto","socket","sin-envio"]) modesUnderTest[key]=await mode("R1 "+key);
  async function waitDisk(prefix,id,hasMode) {
    let n=0;
    return waitFor(async()=>{
      const result=await mark(prefix+"-"+ ++n,id);
      return result.containsMode===Number(hasMode) && result;
    },"mode state in core.config_entries "+prefix,65);
  }
  function snapshotFrames(id) {
    return frames.writes.filter(({mode})=>mode===id);
  }
  async function selectDelete(id) {
    await visible(del(id)+":enabled");
    await click(del(id));
    await visible(confirm+":enabled");
  }
  async function deletedByUI(id) {
    await click(confirm);
    await waitFor(()=>run("pick('.notice')?.textContent.trim()==='Modo eliminado correctamente.'"),"current success message");
    assert.equal(await has(id),false);
    const sent=await waitFor(()=>snapshotFrames(id)[0],"one outgoing deletion observed");
    const state=await editorStatus(sent.id);
    assert.equal(state.status,"ready");
    assert.equal(state.mutation.deleted_mode_id,id);
    return {status:state.status,receipt:state.mutation,applied:state.applied_revision,sent};
  }
  async function reboot(action,label,id) {
    const key=runId+"-"+label;
    await guest(action,key,id);
    const stopped=await proof(key+"-stopped");
    const restored=await proof(key+"-restored");
    assert.equal(stopped.coreRunning,false);
    assert.equal(restored.coreRunning,false);
    assert.equal(restored.storePath,"file");
    assert.equal(stopped.sha256,restored.sha256);
    await waitFor(async()=>{
      try {
        const entries=await api("/api/config/config_entries/entry?domain=smart_led_manager");
        return entries.some((entry)=>entry.entry_id===entryId && entry.state==="loaded");
      }
      catch {return false;}
    },"same ConfigEntry loaded after restart",100);
    await waitFor(async()=>{
      try {return (await afterRestart("editor/status")).status==="ready";}
      catch {return false;}
    },"coordinator loaded in new process",90);
    return {stopped,restored};
  }
  const systemErrors=()=>run("deepFind('home-assistant').hass.callWS({type:'system_log/list'}).then(entries=>entries.filter(e=>e.message.some(m=>m.includes('Error writing config for core.config_entries'))).map(e=>({count:e.count,error:e.message[0]})))");

  if (["all","recovery","ordered-only"].includes(phase)) await test("normal-and-ordered-restart",async(row)=>{
    const id=modesUnderTest.normal;
    row.before=await waitDisk("normal-before",id,true);
    await modes();
    await selectDelete(id);
    row.revision=await deletedByUI(id);
    row.persisted=await waitDisk("normal-disk",id,false);
    assert.notEqual(row.persisted.sha256,row.before.sha256);
    row.restart=await reboot("ordered","normal",id);
    row.catalogAfterRestart=(await afterRestart("admin/get")).admin.modes.some(({mode_id})=>mode_id===id);
    assert.equal(row.catalogAfterRestart,false);
    assert.equal(row.restart.restored.containsMode,0);
    row.writeCount=snapshotFrames(id).length;
    assert.equal(row.writeCount,1);
  });

  for (const [label,action] of [["ordenado","ordered"],["abrupto","abrupt"]]) {
    if (phase==="native-only" || (phase==="ordered-only" && action!=="ordered") ||
        (phase==="abrupt-only" && action!=="abrupt")) continue;
    await test("fault-"+label,async(row)=>{
      const id=modesUnderTest[label];
      row.before=await waitDisk(label+"-before",id,true);
      if (action==="abrupt") {
        await guest("watchdog");
        assert.equal((await proof("watchdog")).watchdog,false);
      }
      await modes();
      await click(edit(id));
      await visible(draftField);
      await run("change("+JSON.stringify(draftField)+",'Borrador local R1','input')");
      await selectDelete(id);
      row.initialFocus=await run("panel().shadowRoot.activeElement?.hasAttribute('data-mode-delete-cancel') ?? false");
      await click("[data-mode-delete-cancel]");
      row.draftAfterCancel=await run("pick('[data-path=name]').value");
      assert.equal(row.draftAfterCancel,"Borrador local R1");
      await selectDelete(id);
      const seen=(await systemErrors()).reduce((n,e)=>n+e.count,0);
      await guest("lock",runId+"-"+label,id);
      row.locked=await proof(runId+"-"+label+"-locked");
      assert.equal(row.locked.sha256,row.before.sha256);
      assert.equal(row.locked.storePath,"directory");
      row.revision=await deletedByUI(id);
      row.draftAfterFalseSuccess=await run("pick('[data-path=name]')?.value ?? null");
      assert.equal(row.draftAfterFalseSuccess,null);
      row.failure=await waitFor(async()=>{
        const current=await systemErrors();
        return current.reduce((n,e)=>n+e.count,0)>seen && current.at(-1);
      },"real ConfigEntry write failure");
      row.failure.error=row.failure.error.replace(/\/tmp[a-z0-9]+/gi,"/tmp{archivo}");
      assert.match(row.failure.error,/Is a directory/);
      await shot("false-success-"+label);
      row.restart=await reboot(action,label,id);
      assert.equal(row.restart.stopped.storePath,"directory");
      assert.equal(row.restart.stopped.sha256,row.before.sha256);
      assert.equal(row.restart.restored.containsMode,1);
      assert.equal(row.restart.stopped.exitCode===137,action==="abrupt");
      const presentAfter=async()=>(await afterRestart("admin/get")).admin.modes.some(({mode_id})=>mode_id===id);
      row.modeReappeared=await presentAfter();
      assert.equal(row.modeReappeared,true);
      const status=await afterRestart("editor/status",{mutation_id:row.revision.sent.id});
      row.deliberateRead={receiptAfterRestart:status.mutation,status:status.status,modePresent:await presentAfter()};
      assert.equal(status.mutation,null);
      row.writeCount=snapshotFrames(id).length;
      assert.equal(row.writeCount,1);
    });
  }

  async function cutSocket(transmit) {
    await run(`(() => {
      const socket=deepFind('home-assistant').hass.connection.socket;
      const send=socket.send.bind(socket);
      socket.send=function (payload) {
        const parsed=JSON.parse(payload);
        const group=Array.isArray(parsed)?parsed:[parsed];
        if (!group.some(({type,operation})=>type==='smart_led_manager/admin/mutate'&&operation==='delete')) return send(payload);
        socket.send=send;
        if (${transmit}) send(payload);
        socket.close();
      };
    })()`);
  }
  for (const transmit of phase === "all" ? [true,false] : []) {
    await test(transmit ? "disconnect-after-send" : "disconnect-before-send",async(row)=>{
      const id=modesUnderTest[transmit?"socket":"sin-envio"];
      await modes();
      await click(edit(id));
      await visible(draftField);
      await run("change("+JSON.stringify(draftField)+",'Borrador de red R1','input')");
      await selectDelete(id);
      const before=frames.closes;
      await cutSocket(transmit);
      await click(confirm);
      await waitFor(()=>frames.closes>before,"real close across Chromium WebSocket");
      await waitFor(async()=>{
        try {return (await editorStatus()).status==="ready" && await run("!panel()._pendingMutation");}
        catch {return false;}
      },"online and settled",80);
      row.frames=snapshotFrames(id);
      row.closes=frames.closes-before;
      row.draft=await run("pick('[data-path=name]')?.value ?? null");
      row.message=await run("({notice:pick('.notice')?.textContent.trim(),error:pick('.message.error')?.textContent.trim()})");
      row.modePresent=await has(id);
      if (transmit) {
        assert.equal(row.frames.length,1);
        row.queries=frames.reads.filter((id)=>id===row.frames[0].id).length;
        row.deliberateRead=await editorStatus(row.frames[0].id);
        assert.equal(snapshotFrames(id).length,1);
      } else {
        assert.equal(row.frames.length,0);
        assert.equal(row.modePresent,true);
        assert.equal(row.draft,"Borrador de red R1");
      }
    });
  }

  if (["all","recovery","native-only"].includes(phase)) await test("D441-09-http-400",async(row)=>{
    const id=modesUnderTest.referencia;
    await api("/api/services/smart_led_manager/activate_mode",{mode_id:id});
    const root="/api/config/config_entries/options/flow";
    const initial=await api(root,{handler:entryId});
    const url=root+"/"+initial.flow_id;
    await api(url,{next_step_id:"modes"});
    await api(url,{next_step_id:"edit_mode"});
    const form=await api(url,{mode_id:id});
    const data=Object.fromEntries(form.data_schema.filter((item)=>Object.hasOwn(item,"default"))
      .map(({name,default:value})=>[name,value]));
    const submit=async(extra)=>run(`deepFind('home-assistant').hass.fetchWithAuth(${JSON.stringify(url)},{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify({...data,...extra})})
    }).then(async(response)=>({http:response.status,result:await response.json()})).then(({http,result})=>({
      http, type:result.type, errors:result.errors
    }))`);
    row.controls=form.data_schema.filter(({name})=>name.startsWith("brightness")).map(({name,selector})=>({name,selector}));
    row.invalid=await submit({brightness_intent:"set",brightness_pct:125});
    assert.equal(row.invalid.http,400);
    assert.ok(row.invalid.errors.brightness_pct);
    row.beforePercent=(await admin()).modes.find(({mode_id})=>mode_id===id)?.brightness;
    assert.equal(row.beforePercent,127);
    row.percent=await submit({brightness_intent:"set",brightness_pct:75});
    await ready();
    row.afterPercent=(await admin()).modes.find(({mode_id})=>mode_id===id)?.brightness;
    if (row.percent.http===200) assert.equal(row.afterPercent,191);
    if (row.percent.http===400) {
      row.keep=await submit({brightness_intent:"keep"});
      await ready();
      row.keptRaw=(await admin()).modes.find(({mode_id})=>mode_id===id)?.brightness;
    }
  });
}));
