import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
const {send, evaluate} = browser;
async function wait(expression) {
  for (let i = 0; i < 300; i++) {
    if (await evaluate(expression)) return;
    await delay(50);
  }
  assert.fail('Timed out: ' + expression);
}
try {
  await send('Page.enable');
  for (const width of [390, 1100]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: width === 390});
    await send('Page.navigate', {url: process.env.GAME_URL});
    await wait('document.readyState === "complete" && Boolean(document.getElementById("new-game"))');
    await evaluate('document.getElementById("new-game").click()');
    assert.equal(await evaluate('!document.getElementById("character-creation").hidden && document.querySelector("main.shell").hidden'), true);
    assert.equal(await evaluate('performance.getEntriesByType("resource").some(entry => new URL(entry.name).pathname.endsWith("/src/main.mjs"))'), false, 'No gameplay starts behind character creation');
    assert.equal(await evaluate('document.querySelectorAll(".attribute-row").length'), 6);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    await evaluate('document.getElementById("randomize-attributes").click()');
    assert.equal(await evaluate('document.getElementById("attribute-points").textContent'), '0');
    assert.equal(await evaluate(`(() => {
      const levels = [...document.querySelectorAll('.attribute-controls output')].map(output => output.textContent);
      const random = document.getElementById('randomize-attributes').getBoundingClientRect();
      const reset = document.getElementById('reset-attributes').getBoundingClientRect();
      return levels.length === 6 && levels.every(level => ['Low','Avg','High'].includes(level))
        && levels.reduce((sum,level) => sum + ['Low','Avg','High'].indexOf(level) - 1,0) === 1
        && Math.abs(random.top-reset.top) < 1 && random.right <= reset.left;
    })()`), true);
    await evaluate('document.getElementById("reset-attributes").click()');
    assert.equal(await evaluate('document.getElementById("attribute-points").textContent'), '1');

    await evaluate('document.querySelector("[aria-label=\\\"Raise Eloquence\\\"]").click()');
    assert.equal(await evaluate('document.getElementById("attribute-points").textContent'), '0');
    assert.equal(await evaluate('document.querySelector("[aria-label=\\\"Raise Intelligence\\\"]").disabled'), true);
    await evaluate('document.querySelector("[aria-label=\\\"Lower Might\\\"]").click()');
    assert.equal(await evaluate('document.getElementById("attribute-points").textContent'), '1');
    const screenshot = await send('Page.captureScreenshot', {format:'png', captureBeyondViewport:true});
    writeFileSync(`/tmp/attributes-${width}.png`, Buffer.from(screenshot.data, 'base64'));
    await evaluate('document.getElementById("reset-attributes").click(); document.querySelector("[aria-label=\\\"Raise Eloquence\\\"]").click(); document.getElementById("confirm-attributes").click()');
    await wait('!document.getElementById("conversation").hidden && document.getElementById("conversation-title").textContent === "Elias"');
    assert.equal(await evaluate('(async()=> (await import("./src/attributes.mjs")).characterAttributes.eloquence)()'), 'High');
    await evaluate('(async()=> (await import("./src/main.mjs")).health.change(-100))()');
    await wait('!document.getElementById("game-over").hidden');
    await evaluate('document.getElementById("respec-character").click()');
    await wait('document.getElementById("restart-game-frame")?.style.visibility === "visible" && !document.getElementById("restart-game-frame").contentDocument.getElementById("character-creation").hidden');
    assert.equal(await evaluate('document.getElementById("restart-game-frame").contentDocument.getElementById("attribute-eloquence").textContent'), 'High');
    await evaluate(`(() => {const doc = document.getElementById('restart-game-frame').contentDocument; doc.getElementById('reset-attributes').click(); doc.querySelector('[aria-label="Raise Dexterity"]').click(); doc.getElementById('confirm-attributes').click();})()`);
    await wait('document.getElementById("restart-game-frame").contentDocument.getElementById("conversation-title").textContent === "Elias" && document.getElementById("restart-game-frame").contentDocument.getElementById("conversation")?.hidden === false');
    assert.equal(await evaluate(`document.getElementById('restart-game-frame').contentWindow.eval("import('./src/attributes.mjs').then(module => module.characterAttributes.dexterity)")`), 'High');
    await evaluate(`document.getElementById('restart-game-frame').contentWindow.eval("import('./src/main.mjs').then(module => module.health.change(-100))")`);
    await evaluate('document.getElementById("restart-game-frame").contentDocument.getElementById("restart-game").click()');
    await wait('document.getElementById("restart-game-frame").contentWindow.location.search.includes("club-restart") && !document.getElementById("restart-game-frame").contentWindow.location.search.includes("club-respec") && document.getElementById("restart-game-frame").contentDocument.getElementById("conversation")?.hidden === false');
    assert.equal(await evaluate(`document.getElementById('restart-game-frame').contentWindow.eval("import('./src/attributes.mjs').then(module => module.characterAttributes.dexterity)")`), 'High');
    console.log(`Allocation, reset, confirm, respec and restart passed at ${width}px.`);
  }
} finally { browser.close(); }
