import { readFile, rm, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { MAINNET_RPCS } from '../src/chain.mjs';
// The interim site binds to Ethereum mainnet with no contracts; the manifest keeps IMD's launch identity from deployment/network.json.
const { site, network } = JSON.parse(await readFile('deployment/network.json', 'utf8'));
assert.equal(network.chainId, 1, 'network.chainId must be Ethereum mainnet');
assert.equal(network.testnet, false, 'network.testnet must be false');
assert.deepEqual(network.rpcUrls, MAINNET_RPCS, 'network.rpcUrls must equal MAINNET_RPCS');
for (const field of ['launchId', 'sourceCommit', 'attestationHash']) assert.equal(typeof site[field], 'string', `site.${field} missing`);
await rm('public/abi', { recursive: true, force: true });
const manifest = { version: 1, launchId: site.launchId, chainId: network.chainId, sourceCommit: site.sourceCommit, attestationHash: site.attestationHash, contracts: [], assets: [], network };
await writeFile('public/imd-deployment.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Manifest prepared: Ethereum mainnet, no contracts');
