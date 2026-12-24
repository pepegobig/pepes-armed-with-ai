import {type Page} from '@playwright/test';
import {encodeFunctionResult,erc20Abi,toHex,type Hex} from 'viem';
import {MAINNET_RPCS,MAINNET_TOKENS} from '../src/holdings';
// Anvil / Hardhat test account #0: a published development address that holds nothing on real chains.
export const player='0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
export type WalletCall={method:string;params:unknown[]};
const lc=(a:unknown)=>String(a).toLowerCase();
// Aborts every request that leaves the test server, answers the read-only mainnet holdings, and installs an injected wallet.
export async function fixture(page:Page,{wallet=true,wrong=false}={}){
 const external:string[]=[];
 await page.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),async route=>{external.push(route.request().url());await route.abort();});
 // The player holds 1.5 ETH, 1,234.5 $ICE and 42 $IMD on Ethereum mainnet; everyone else holds nothing.
 const mainnet=(req:{id:number;method:string;params:unknown[]})=>{
  const [first]=req.params as [string|{to:string;data:Hex}];
  const who=typeof first==='string'?first:`0x${first.data.slice(-40)}`;const mine=lc(who)===lc(player);
  const value=req.method==='eth_getBalance'?(mine?15n*10n**17n:0n)
   :req.method==='eth_call'&&typeof first!=='string'&&first.data.startsWith('0x70a08231')?(!mine?0n:lc(first.to)===lc(MAINNET_TOKENS.ice)?12345n*10n**17n:lc(first.to)===lc(MAINNET_TOKENS.imd)?42n*10n**18n:0n):undefined;
  return value===undefined?{jsonrpc:'2.0',id:req.id,error:{code:-32601,message:`Unmocked mainnet RPC: ${req.method}`}}
   :{jsonrpc:'2.0',id:req.id,result:req.method==='eth_getBalance'?toHex(value):encodeFunctionResult({abi:erc20Abi,functionName:'balanceOf',result:value})};
 };
 await page.route(url=>MAINNET_RPCS.some(rpc=>url.href.startsWith(rpc)),async route=>{
  const body=route.request().postDataJSON();
  await route.fulfill({contentType:'application/json',body:JSON.stringify(Array.isArray(body)?body.map(mainnet):mainnet(body))});
 });
 // The injected wallet starts on `chain`; every request is recorded in window.__walletCalls for the no-chain-writes assertions.
 if(wallet)await page.addInitScript(({player,chain})=>{
  let chainId=chain;let connected=false;const listeners:Record<string,((value:unknown)=>void)[]>={};const calls:{method:string;params:unknown[]}[]=[];
  (window as unknown as {__walletCalls:typeof calls}).__walletCalls=calls;
  const provider={isMetaMask:true,on:(name:string,fn:(value:unknown)=>void)=>{(listeners[name]??=[]).push(fn);},removeListener:(name:string,fn:(value:unknown)=>void)=>{listeners[name]=(listeners[name]||[]).filter(f=>f!==fn);},request:async({method,params=[]}:{method:string;params?:unknown[]})=>{
   calls.push({method,params});
   if(method==='eth_chainId')return chainId;
   if(method==='eth_requestAccounts'){connected=true;return [player];}
   if(method==='eth_accounts')return connected?[player]:[];
   if(method==='wallet_switchEthereumChain'){chainId=(params[0] as {chainId:string}).chainId;(listeners.chainChanged||[]).forEach(fn=>fn(chainId));return null;}
   if(method==='wallet_addEthereumChain')return null;
   if(method==='wallet_requestPermissions')return [{parentCapability:'eth_accounts'}];
   if(method==='wallet_revokePermissions')return null;
   throw {code:-32601,message:`Unsupported wallet method: ${method}`};
  }};
  Object.defineProperty(window,'ethereum',{value:provider});
 },{player,chain:wrong?'0x89':'0x1'});
 return {external,calls:()=>page.evaluate(()=>(window as unknown as {__walletCalls?:WalletCall[]}).__walletCalls??[])};
}
