import {test,expect,type Page} from '@playwright/test';
import {fixture,player} from './wallet-fixture';
// No testnet trace may reach the browser (R42).
const BANNED=/sepolia|11155111|faucet|test value/i;
const short=`${player.slice(0,6)}…${player.slice(-4)}`;
const frame=(page:Page)=>page.frameLocator('iframe');
const pill=(page:Page)=>frame(page).locator('#walletBtn');
const scene=(page:Page)=>page.frames().find(f=>f.url().endsWith('game.html'))!;
async function connect(page:Page){await expect(pill(page)).toHaveAccessibleName('Connect wallet');await pill(page).click();}
// Test-only instrumentation exposes original closure functions and pins the dice (roll 51, never the 77 jackpot) without shipping test hooks.
async function instrument(page:Page){await page.route('**/game.html',async route=>{const response=await route.fetch();const body=(await response.text()).replace('  // ---- loop ----','Math.random=function(){return 0.5;};window.__sceneTest={hitIce:hitIce,takeBow:takeBow,fridgeHit:fridgeHit};\n  // ---- loop ----');await route.fulfill({response,body});});}
type Scene={__sceneTest:{hitIce:(side:number)=>void;takeBow:()=>void;fridgeHit:(d:unknown,x:number)=>void}};
// Records the scene's music calls; its Audio element is not in the DOM.
function musicSpy(){const w=window as unknown as {music:string[]};w.music=[];const {play,pause}=HTMLMediaElement.prototype;
 HTMLMediaElement.prototype.play=function(this:HTMLMediaElement){w.music.push('play');return play.call(this).then(()=>{w.music.push('playing');});};
 HTMLMediaElement.prototype.pause=function(this:HTMLMediaElement){w.music.push('pause');return pause.call(this);};}
const pageErrors=new WeakMap<Page,string[]>();
test.beforeEach(({page})=>{const errors:string[]=[];pageErrors.set(page,errors);page.on('pageerror',e=>errors.push(e.message));});
test.afterEach(({page})=>{expect(pageErrors.get(page)).toEqual([]);});

test('game only: nothing but the scene, no testnet trace, local assets, keyboard focus, desktop screenshot',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 const fx=await fixture(page,{wallet:false});const failed:string[]=[];page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 await page.goto('/');await expect(frame(page).locator('#hero')).toBeVisible();
 await expect(page.locator('main > *')).toHaveCount(2);await expect(page.locator('main > h1.sr-only')).toHaveText('pepes armed with ai');await expect(page.locator('main > iframe')).toHaveCount(1);
 await expect(page.locator('body button, body footer, body section, body details, body a')).toHaveCount(0);
 expect(await page.locator('iframe').boundingBox()).toEqual({x:0,y:0,width:1440,height:900});const slide=await frame(page).locator('.slide').first().boundingBox();expect(slide!.width).toBeGreaterThanOrEqual(1300);expect(slide!.width).toBeLessThanOrEqual(1440);
 expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await page.locator('body').innerText()).not.toMatch(BANNED);expect(await (await page.request.get('/game.html')).text()).not.toMatch(BANNED);
 await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.activeElement?.tagName)).toBe('IFRAME');
 await pill(page).click();await expect(frame(page).locator('#walletMsg')).toContainText('No browser wallet found.');
 await page.screenshot({path:'../docs/frontend/desktop.png'});
 expect(failed).toEqual([]);expect(fx.external).toEqual([]);
});

test('connect on mainnet: address on the pill, Ethereum and holdings in the dropdown, chips seeded from holdings',async({page})=>{
 const fx=await fixture(page);await page.goto('/');await connect(page);
 const lbl=frame(page).locator('#walletLbl');await expect(lbl).toHaveText(short);await expect(frame(page).locator('#wallet')).toHaveClass(/\bon\b/);
 await expect(frame(page).locator('#balAmt')).toHaveText('1,234',{timeout:3000});await expect(frame(page).locator('#imdAmt')).toHaveText('42');await expect(frame(page).locator('#gtWallet')).toHaveText('1.500 ETH');
 const pop=frame(page).locator('#walletPop');await pill(page).click();await expect(pop).toBeVisible();
 await expect(frame(page).locator('#wpNet')).toHaveText('Ethereum');await expect(frame(page).locator('#wpEth')).toHaveText('1.5');await expect(frame(page).locator('#wpIce')).toHaveText('1,234.5');await expect(frame(page).locator('#wpImd')).toHaveText('42');
 await expect(pop).toContainText('in your wallet');await expect(pop).toContainText('the game still uses play balances for now');
 await page.keyboard.press('Escape');await expect(pop).toBeHidden();await expect(pill(page)).toHaveAttribute('aria-expanded','false');
 await pill(page).click();await expect(pop).toBeVisible();await frame(page).locator('#wpOut').click();
 await expect(lbl).toHaveText('connect');await expect(pop).toBeHidden();await expect(frame(page).locator('#balAmt')).toHaveText('1,234');
 expect(fx.external).toEqual([]);
});

test('wrong network: the pill says switch to Ethereum and asks the wallet for chain 0x1',async({page})=>{
 const fx=await fixture(page,{wrong:true});await page.goto('/');await connect(page);
 const lbl=frame(page).locator('#walletLbl');await expect(lbl).toHaveText('switch to Ethereum');await expect(frame(page).locator('#wallet')).toHaveClass(/\bwrong\b/);
 await expect(pill(page)).toHaveAccessibleName('Wrong network, switch to Ethereum');
 await pill(page).click();
 await expect(lbl).toHaveText(short);await expect(frame(page).locator('#wallet')).not.toHaveClass(/\bwrong\b/);
 const switches=(await fx.calls()).filter(c=>c.method==='wallet_switchEthereumChain');
 expect(switches.length).toBeGreaterThanOrEqual(1);expect((switches[0].params[0] as {chainId:string}).chainId).toBe('0x1');
 expect(fx.external).toEqual([]);
});

test('play mode: a fridge swap moves the chips and the pot and sends nothing to the wallet',async({page})=>{
 await instrument(page);const fx=await fixture(page);await page.goto('/');await connect(page);
 const bal=frame(page).locator('#balAmt');await expect(bal).toHaveText('1,234',{timeout:3000});
 await scene(page).evaluate(()=>{const t=(window as unknown as Scene).__sceneTest;t.hitIce(-1);t.takeBow();});
 await expect(frame(page).locator('#swapSign')).toHaveClass(/\bon\b/);await expect(bal).toHaveText('1,334');
 await scene(page).evaluate(()=>{(window as unknown as Scene).__sceneTest.fridgeHit({sid:1,x:1096,y:210},1090);});
 await expect(bal).toHaveText('1,234',{timeout:3000});await expect(frame(page).locator('#jpAmt')).toHaveText('2,501 $ICE');await expect(frame(page).locator('#imdAmt')).toHaveText(/^42\.0011/,{timeout:3000});
 const methods=(await fx.calls()).map(c=>c.method);
 for(const m of ['eth_sendTransaction','personal_sign','eth_signTypedData','eth_call'])expect(methods.filter(x=>x.startsWith(m))).toEqual([]);
 expect(fx.external).toEqual([]);
});

test('music: the first gesture plays the local track and M toggles it',async({page})=>{
 await page.addInitScript(musicSpy);const fx=await fixture(page);const hosts:string[]=[];page.on('request',r=>{if(r.url().includes('bgm.mp3'))hosts.push(new URL(r.url()).hostname);});
 await page.goto('/');const music=()=>scene(page).evaluate(()=>(window as unknown as {music:string[]}).music.at(-1));
 await frame(page).locator('#hero').focus();await page.keyboard.press('Shift');await expect.poll(music).toBe('playing');
 await page.keyboard.press('m');await expect.poll(music).toBe('pause');await page.keyboard.press('m');await expect.poll(music).toBe('playing');
 expect(hosts.length).toBeGreaterThan(0);expect(hosts.every(h=>h==='127.0.0.1')).toBe(true);expect(fx.external).toEqual([]);
});
