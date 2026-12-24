// imd-deployment.json follows IMD's version 1 schema, which refuses keys it does not define.
export const MANIFEST_KEYS = ['version', 'launchId', 'chainId', 'sourceCommit', 'attestationHash', 'contracts', 'assets', 'network'];

// Public Ethereum mainnet RPCs: the wagmi transport, the read-only holdings and deployment/network.json use the same list.
export const MAINNET_RPCS = ['https://ethereum-rpc.publicnode.com', 'https://1rpc.io/eth', 'https://eth.drpc.org'];
