
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { withPanelBrowser } from "./slm-r2-existing-session.mjs";
import { withCiTrace } from "../../../../../../tests/frontend/ha-ci-trace.mjs";
import { waitFor } from "../../../../../../tests/frontend/ha-browser-session.mjs";
import { checkModeDeletion } from "./slm-r2-mode-regression.mjs";
const [chrome,output,stage] = process.argv.slice(2);
await mkdir(output,{recursive:true});
const origin="http://127.0.0.1:18130";
const evidence={core:"2026.12.2",fixture:"HAOS 18.4, VirtualBox, luz Demo",tests:{}};
try {
 await withCiTrace(join(output,"browser-trace.json"), trace=>withPanelBrowser({chrome,origin,trace},async({api,run,send,entryId,panelUrl})=>{
  await send("Emulation.setFocusEmulationEnabled",{enabled:true});
  const ws=(name,more={})=>run("deepFind('home-assistant').hass.callWS("+JSON.stringify({type:"smart_led_manager/"+name,entry_id:entryId,...more})+")");
  const get=()=>ws("admin/get");
  const ready=()=>waitFor(async()=>{try{const r=await ws("editor/status");return r.status==="ready"&&r.applied_revision;}catch{return false;}},"ready coordinator",30);
  const apply=async(name,data)=>{
   const res=await ws(name,{revision:await ready(),...data});
   await waitFor(async()=>await ready()===res.revision,"mutated revision applied");
   return res;
  };
  const saveAdmin=async(kind,item)=>(await apply("admin/mutate",{kind,operation:"create",item})).item;
  const mutate=async(operation,fields)=>(await apply("smart_rules/mutate",{operation,...fields})).rule;
  const click=(selector)=>run("click("+JSON.stringify(selector)+")");
  const visible=(selector)=>waitFor(()=>run("!!pick("+JSON.stringify(selector)+")"),selector);
  async function openPanel(){
   await send("Page.navigate",{url:panelUrl});
   await visible(".slm-tile");
  }
  const first=(await get()).admin;
  const zone=first.zones[0], a=zone.targets[0];
  for (const mode of first.modes.filter(mode=>["Cine B.4","Lectura B.4","Apagada B.4"].includes(mode.name))){
   const {admin}=await get();
   await apply("admin/mutate",{kind:"mode",operation:"delete",item_id:mode.mode_id,selected:admin.status[zone.zone_id]?.selected_mode_id===mode.mode_id});
  }

  if (stage!=="focus-only") {
  const registry=()=>run("deepFind('home-assistant').hass.callWS({type:'config/entity_registry/list'})");
  const mode=await saveAdmin("mode",{name:"Control interruptor R.2",zone_id:zone.zone_id,targets:[a],priority:60,
     brightness:127,rgb_color:[40,80,90],expose_switch:true});
  const uniqueId=entryId+"_mode_"+mode.mode_id;
  const switchId=await waitFor(async()=>(await registry()).find(entity=>entity.unique_id===uniqueId)?.entity_id,"the optional mode switch");
  await openPanel();
  await click("[data-admin-view=modes]");
  const del='[data-mode-delete="'+mode.mode_id+'"]';
  const confirm='[data-mode-delete-confirm]';
  await visible(del+":enabled");
  await click(del);
  await visible(confirm+":enabled");
  await saveAdmin("mode",{name:"Cambio concurrente R.2",zone_id:zone.zone_id,targets:[a],priority:50,
     brightness:127,rgb_color:[0,60,90]});
  await visible(confirm+":enabled");
  await click(confirm);
  await waitFor(()=>run("pick('.message.error')?.textContent.includes('cambió')"),"stale revision conflict");
  assert.ok((await get()).admin.modes.some(m=>m.mode_id===mode.mode_id));
  await visible(del+":enabled");
  await click(del);
  await visible(confirm+":enabled");
  await click(confirm);
  await waitFor(()=>run("pick('.notice')?.textContent.includes('Guardado permanente sin confirmar')"),"deliberate second deletion");
  await waitFor(async()=>!(await registry()).some(entity=>entity.unique_id===uniqueId),"optional switch retired");
  evidence.tests.revisionConflict={explicitRetry:true,switchId,noLongerRegistered:true};

  await openPanel();
  await click("[data-admin-view=zones]");
  const edit='[data-admin-edit="'+zone.zone_id+'"]';
  await visible(edit+":enabled");
  await click(edit);
  await visible("[data-path=name]");
  await run("change('[data-path=name]','Sala de prueba R.2','input')");
  await visible("[data-save]:enabled");
  await click("[data-save]");
  await waitFor(()=>run("pick('.notice')?.textContent.trim() === 'Cambios aplicados.\\nGuardado permanente sin confirmar por Home Assistant.'"),"generic applied message");
  assert.equal((await get()).admin.zones.find(row=>row.zone_id===zone.zone_id).name,"Sala de prueba R.2");
  evidence.tests.genericConfirmation=true;

  }
  await checkModeDeletion({api,run,send,ws,mutate,saveAdmin,openPanel,a,zone,output});
  evidence.tests.priorModeRegression=true;
 }));
} catch (error) {
 evidence.error=String(error.message);
 throw error;
} finally {
 await writeFile(join(output,"installed-regression.json"),JSON.stringify(evidence,null,2)+"\n");
}
