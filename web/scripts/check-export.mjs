import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { MANIFEST_KEYS } from '../src/chain.mjs';
const d = JSON.parse(await readFile('../dist/imd-deployment.json', 'utf8'));
const { site, network } = JSON.parse(await readFile('deployment/network.json', 'utf8'));
assert.deepEqual(Object.keys(d).sort(), [...MANIFEST_KEYS].sort());
assert.equal(d.version, 1);
for (const field of ['launchId', 'sourceCommit', 'attestationHash']) assert.equal(d[field], site[field], field);
assert.equal(d.chainId, 1); assert.equal(d.chainId, network.chainId);
assert.deepEqual(d.contracts, []);
assert.deepEqual(d.network, network);
async function walk(dir, prefix = '') { const out = []; for (const e of await readdir(dir, { withFileTypes: true })) { assert(!e.isSymbolicLink()); if (e.isDirectory()) out.push(...await walk(`${dir}/${e.name}`, prefix + e.name + '/')); else if (prefix + e.name !== 'imd-deployment.json') out.push(prefix + e.name); } return out.sort(); }
const paths = await walk('../dist');
// No testnet trace ships: every text asset and the manifest itself are scanned (the manifest's empty `faucets` list is IMD's network schema, not a trace).
const banned = /sepolia|11155111|test value|faucet(?!s": \[\])/i;
for (const p of [...paths, 'imd-deployment.json']) if (/\.(html|js|css|json)$/.test(p)) assert(!banned.test(await readFile(`../dist/${p}`, 'utf8')), `Banned string in ${p}`);
assert.deepEqual(d.assets.map(a => a.path).sort(), paths); assert(d.assets.length <= 128);
let bytes = 0;
for (const a of d.assets) { assert(/^[a-zA-Z0-9_./-]+$/.test(a.path) && !a.path.startsWith('/') && !a.path.split('/').includes('..') && !a.path.startsWith('abi/'), a.path); const b = await readFile(`../dist/${a.path}`); bytes += b.length; assert(b.length <= 8388608); assert.equal(createHash('sha256').update(b).digest('hex'), a.sha256); }
assert(bytes < 30 * 1024 * 1024);
console.log(`PASS: mainnet manifest, ${d.assets.length} assets, ${bytes} export bytes.`);
