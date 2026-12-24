// Wallet error copy for the scene's pill bubble.
export const rejected=(error:unknown)=>{const e=error as {code?:number;message?:string};return e?.code===4001 || /reject|denied/i.test(e?.message||'');};
export function errorMessage(error:unknown):string {
 const e=error as {code?:number;shortMessage?:string;message?:string;cause?:unknown};
 if(rejected(error)) return 'Wallet said no. Nothing spent; try again when ready.';
 return (e?.shortMessage||e?.message||'The chain did not answer. Try refresh.').slice(0,240);
}
