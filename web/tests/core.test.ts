import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicClient, custom, decodeFunctionData, encodeAbiParameters, erc20Abi, getAddress, toHex, type Address, type Hex} from 'viem';
import {mainnet} from 'viem/chains';
import {readFileSync} from 'node:fs';
import {MAINNET_RPCS,MAINNET_TOKENS,amountsOf,readHoldings,showHoldings} from '../src/holdings';
import {MANIFEST_KEYS} from '../src/chain.mjs';
import {errorMessage,rejected} from '../src/protocol';

const player='0x0000000000000000000000000000000000001234' as Address;
test('mainnet holdings pin checksummed tokens and HTTPS RPCs',()=>{
 for(const a of Object.values(MAINNET_TOKENS))assert.equal(getAddress(a),a);
 assert.ok(MAINNET_RPCS.length>=2&&MAINNET_RPCS.every(u=>u.startsWith('https://')));
});
test('mainnet holdings read ETH, ICE and IMD; a failed read leaves only that field empty',async t=>{
 const warn=t.mock.method(console,'warn',()=>{});
 const word=(v:bigint)=>encodeAbiParameters([{type:'uint256'}],[v]);
 const client=(failImd:boolean)=>createPublicClient({chain:mainnet,transport:custom({async request({method,params}:{method:string;params?:unknown}){
  if(method==='eth_getBalance'){assert.equal((params as [string])[0].toLowerCase(),player.toLowerCase());return toHex(15n*10n**17n);}
  if(method==='eth_call'){const {to,data}=(params as [{to:string;data:Hex}])[0];assert.equal(decodeFunctionData({abi:erc20Abi,data}).args[0],getAddress(player));
   if(to.toLowerCase()===MAINNET_TOKENS.ice.toLowerCase())return word(12345n*10n**17n);
   if(failImd)throw Error('rpc down');return word(42n*10n**18n);}
  throw Error(`unexpected ${method}`);
 }})});
 assert.deepEqual(await readHoldings(player,client(false)),{eth:15n*10n**17n,ice:12345n*10n**17n,imd:42n*10n**18n});
 assert.equal(warn.mock.callCount(),0);
 assert.deepEqual(await readHoldings(player,client(true)),{eth:15n*10n**17n,ice:12345n*10n**17n});
 assert.equal(warn.mock.callCount(),1);assert.equal(warn.mock.calls[0].arguments[0],'mainnet holdings read failed');assert.equal((warn.mock.calls[0].arguments[1] as {field:string}).field,'imd');
});
test('mainnet holdings display: dash when disconnected, ellipsis while loading, ? on a failed read, 4 decimals truncated',()=>{
 assert.deepEqual(showHoldings(undefined),{eth:'—',ice:'—',imd:'—'});
 assert.deepEqual(showHoldings('loading'),{eth:'…',ice:'…',imd:'…'});
 assert.deepEqual(showHoldings({eth:15n*10n**17n,ice:12345n*10n**17n}),{eth:'1.5',ice:'1,234.5',imd:'?'});
 assert.deepEqual(showHoldings({eth:0n,ice:1234567n*10n**18n+123456789n*10n**9n,imd:42n*10n**18n}),{eth:'0',ice:'1,234,567.1234',imd:'42'});
});
test('holdings as numbers: present fields convert, a failed read stays undefined',()=>{
 assert.deepEqual(amountsOf({eth:15n*10n**17n,ice:12345n*10n**17n,imd:42n*10n**18n}),{eth:1.5,ice:1234.5,imd:42});
 assert.deepEqual(amountsOf({eth:15n*10n**17n}),{eth:1.5});
});
test('wallet error copy: rejections, short messages and the 240-character cap',()=>{
 assert.equal(rejected({code:4001}),true);assert.equal(rejected({message:'User denied the request'}),true);assert.equal(rejected({message:'timeout'}),false);
 assert.equal(errorMessage({code:4001,message:'x'}),'Wallet said no. Nothing spent; try again when ready.');
 assert.equal(errorMessage({shortMessage:'short',message:'long'}),'short');
 assert.equal(errorMessage({message:'a'.repeat(300)}).length,240);
 assert.equal(errorMessage(undefined),'The chain did not answer. Try refresh.');
});
test('manifest binds the site to Ethereum mainnet with no contracts',()=>{
 const m=JSON.parse(readFileSync('public/imd-deployment.json','utf8'));
 assert.deepEqual(Object.keys(m).sort(),[...MANIFEST_KEYS].sort());
 assert.equal(m.version,1);assert.equal(m.chainId,1);assert.deepEqual(m.contracts,[]);
 assert.equal(m.network.chainId,1);assert.equal(m.network.testnet,false);assert.deepEqual(m.network.rpcUrls,MAINNET_RPCS);
});

