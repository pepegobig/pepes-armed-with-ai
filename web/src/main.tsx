import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WagmiProvider, createConfig, fallback, http, useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { mainnet } from 'viem/chains';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { errorMessage, rejected } from './protocol';
import { MAINNET_RPCS, amountsOf, readHoldings, showHoldings, type Amounts, type Holdings, type HoldingsView } from './holdings';
import './style.css';
// Shell → scene: the wallet pill's view (DESIGN M21). Strings for the dropdown, numbers to seed the play balances.
export type WalletView={account?:string;wrong:boolean;busy:boolean;network:'Ethereum';holdings:HoldingsView;amounts?:Amounts;message?:string};
declare global {interface Window {pepe?:{wallet:{connect():void;disconnect():void;switchChain():void;refresh():void}};pepeScene?:{wallet:(view:WalletView)=>void};}}
const NO_WALLET='No browser wallet found. Install an injected wallet, then reload.';
const NETWORK='Ethereum';
// The page is the scene; the shell only owns the injected wallet on Ethereum mainnet and the read-only holdings.
const config=createConfig({chains:[mainnet],connectors:[injected()],transports:{[mainnet.id]:fallback(MAINNET_RPCS.map(u=>http(u,{timeout:10000,retryCount:1})))},multiInjectedProviderDiscovery:true});
function Arcade() {
 const {address,chainId}=useAccount();const {connectAsync,connectors}=useConnect();const {disconnect}=useDisconnect();const {switchChainAsync}=useSwitchChain();
 const scene=useRef<HTMLIFrameElement>(null);
 const [walletBusy,setWalletBusy]=useState(false);const [holdings,setHoldings]=useState<Holdings|'loading'>();const holdingsRead=useRef(0);const [walletNote,setWalletNote]=useState<{text:string}>();
 // The scene's pill calls the latest render's wallet actions through this ref.
 const wallet=useRef({connect:connectWallet,disconnect:()=>disconnect(),switchChain,refresh:loadHoldings});wallet.current={connect:connectWallet,disconnect:()=>disconnect(),switchChain,refresh:loadHoldings};
 useEffect(()=>{window.pepe={wallet:{connect:()=>void wallet.current.connect(),disconnect:()=>wallet.current.disconnect(),switchChain:()=>void wallet.current.switchChain(),refresh:()=>void wallet.current.refresh()}};return()=>{delete window.pepe;};},[]);
 // Wallet errors show in the pill's bubble for 6 s.
 function walletError(e:unknown,cancelled:string){const text=errorMessage(e);setWalletNote({text:rejected(e)?cancelled:/provider.*not found/i.test(text)?NO_WALLET:text});}
 async function connectWallet(){setWalletBusy(true);setWalletNote(undefined);try{if(!connectors.length)throw Error(NO_WALLET);await connectAsync({connector:connectors[0]});}catch(e){walletError(e,'connection cancelled');}finally{setWalletBusy(false);}}
 async function switchChain(){setWalletBusy(true);setWalletNote(undefined);try{await switchChainAsync({chainId:mainnet.id});}catch(e){walletError(e,'network switch cancelled');}finally{setWalletBusy(false);}}
 // Read-only mainnet holdings for the pill; only the newest read lands.
 async function loadHoldings(){const read=++holdingsRead.current;if(!address){setHoldings(undefined);return;}setHoldings('loading');const next=await readHoldings(address);if(read===holdingsRead.current)setHoldings(next);}
 useEffect(()=>{void loadHoldings();},[address]);
 const wrong=!!address&&chainId!==mainnet.id;
 const walletView=():WalletView=>({account:address,wrong,busy:walletBusy,network:NETWORK,holdings:showHoldings(address?holdings:undefined),amounts:address&&holdings&&holdings!=='loading'?amountsOf(holdings):undefined,message:walletNote?.text});
 const push=()=>{scene.current?.contentWindow?.pepeScene?.wallet(walletView());};
 useEffect(push,[address,chainId,walletBusy,holdings,walletNote]);
 useEffect(()=>{if(!walletNote)return;const timer=setTimeout(()=>setWalletNote(undefined),6000);return()=>clearTimeout(timer);},[walletNote]);
 return <main><h1 className="sr-only">pepes armed with ai</h1><iframe ref={scene} title="Pepe platform game: arrows to move, space to strike or pee, E for throne, T to flip" src="./game.html" onLoad={push}/></main>;
}
createRoot(document.getElementById('root')!).render(<WagmiProvider config={config}><QueryClientProvider client={new QueryClient()}><Arcade/></QueryClientProvider></WagmiProvider>);
