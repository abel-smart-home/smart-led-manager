
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { once } from "node:events";
import { withChromium } from "../../../../../../tests/frontend/ha-chromium.mjs";
import { withCiTrace } from "../../../../../../tests/frontend/ha-ci-trace.mjs";
import { waitFor } from "../../../../../../tests/frontend/ha-browser-session.mjs";
const [chrome, output] = process.argv.slice(2);
await mkdir(output,{recursive:true});
const original = "dab1c5e47c059128683573c060bcf80fa783e8ba";
const source = await readFile("tests/frontend/browser-smoke.mjs","utf8");
let html=source.split("const fixture = "+String.fromCharCode(96))[1].split("try {\n  pick")[0];
html=html.replace('      if (message.kind === "lights") {', '      if (message.kind === "mode" && message.operation === "delete") {\n        admin.modes = admin.modes.filter(({mode_id}) => mode_id !== message.item_id);\n        revision = applied = "r" + (++mutations);\n        return { revision, deleted_mode_id: message.item_id, item: null };\n      }\n      if (message.kind === "lights") {');
html+=[
 "try {",
 "  pick('[data-admin-view=modes]').click();",
 "  await waitFor(()=>pick('[data-mode-delete=cinema]:enabled'), 'delete button');",
 "  pick('[data-mode-delete=cinema]').click();",
 "  check(root.activeElement?.matches('[data-mode-delete-cancel]'), 'initial focus');",
 "  await waitFor(()=>pick('[data-mode-delete-confirm]:enabled'), 'confirmation');",
 "  pick('[data-mode-delete-confirm]').click();",
 "  await waitFor(()=>pick('.notice') && !pick('[data-mode-delete-dialog]'), 'applied revision');",
 "  check(mutations===1, 'one outgoing deletion');",
 "  check(root.activeElement?.dataset.adminEdit === 'reading','neighbor focus');",
 "  result.textContent='READY';",
 "} catch (error) { result.textContent='FAILED: '+error.message; }",
 "</script>",
].join("\n");
const prefix="custom_components/smart_led_manager/";
let baseline;
const server=createServer(async (req,res)=>{
  try {
    const resource=new URL(req.url,"http://localhost").pathname;
    if(resource==="/smart-led-manager-editor"){
      res.setHeader("Content-Type","text/html; charset=utf-8");
      res.end(html);
    }else if(/^\/frontend\/[a-z0-9-]+\.mjs$/.test(resource)){
      res.setHeader("Content-Type","text/javascript; charset=utf-8");
      res.setHeader("Cache-Control","no-store");
      res.end(baseline ? execFileSync("git",["show",original+":"+prefix+resource.slice(1)]) :
        await readFile(prefix+resource.slice(1)));
    }else{res.writeHead(404).end();}
  } catch { res.writeHead(500).end(); }
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
try {
  const origin="http://127.0.0.1:"+server.address().port;
  await withCiTrace(join(output,"trace.json"),async(trace)=>withChromium(chrome,trace,async({run,send})=>{
    await send("Page.enable");
    await send("Network.enable");
    await send("Network.setCacheDisabled",{cacheDisabled:true});
    for(const [device,width,height,theme] of [["desktop",1280,900,"light"],["mobile",390,844,"dark"]]){
      await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
      for(const state of ["before","after"]){
        baseline=state==="before";
        await send("Page.navigate",{url:origin+"/smart-led-manager-editor?"+device+"-"+state});
        await waitFor(async()=>{
          const state=await run("document.querySelector('#result')?.textContent");
          if(state?.startsWith("FAILED")) throw Error(state);
          return state==="READY";
        },"mock WebSocket received and applied");
        await run("document.documentElement.dataset.theme="+JSON.stringify(theme));
        const stateText=await run("document.querySelector('smart-led-manager-visual-editor').shadowRoot.querySelector('.notice').textContent.trim()");
        const expected=baseline?"Modo eliminado correctamente.":"Modo retirado de la configuración actual.\nGuardado permanente sin confirmar por Home Assistant.";
        assert.equal(stateText,expected);
        await run("document.querySelector('smart-led-manager-visual-editor').shadowRoot.querySelector('.notice').scrollIntoView({block:'center'})");
        const {data}=await send("Page.captureScreenshot",{format:"png",fromSurface:true});
        await writeFile(join(output,state+"-"+device+".png"),Buffer.from(data,"base64"));
      }
    }
  }));
  console.log("Chromium comparison: before/after, 1280x900 light and 390x844 dark, identity, one write and neighbor focus (simulated WS).");
} finally {server.close();}
