"""Preserve Lobby's prototype scene: swap its inline wallet script and music blob for the shell's wallet bridge and the asset file."""
from pathlib import Path
import re, base64
root=Path(__file__).resolve().parents[2]
s=(root/'prototype/index.html').read_text()
def once(old,new):
 global s
 assert s.count(old)==1,old;s=s.replace(old,new)
s=re.sub(r'<link[^>]+https://fonts\.[^>]+>','',s)
once('<title>GenkiAI — Agent Harness</title>','<title>Pepe Arcade Scene</title><link rel="stylesheet" href="./fonts.css">')
# Extract the embedded medallion without changing its bytes.
m=re.search(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',s)
(root/'web/public/assets/medallion.webp').write_bytes(base64.b64decode(m[1]))
s=s.replace(m[0],'./assets/medallion.webp')
# The scene's own MetaMask script goes (the shell owns the wallet); the music blob becomes the asset file.
s,n=re.subn(r'<script>\s*/\* =+ MetaMask connect =+.*?</script>\s*','',s,count=1,flags=re.S);assert n==1
s,n=re.subn(r'<script type="text/plain" id="bgmData">[A-Za-z0-9+/=\s]*</script>\s*','',s,count=1);assert n==1
a=s.index("  var raw=document.getElementById('bgmData')");b=s.index("  function fadeTo(",a);s=s[:a]+"  audio.src='assets/bgm.mp3';\n\n"+s[b:]
for k in ('wpEth','wpIce','wpImd'):once('<b id="%s">…</b>'%k,'<b id="%s">—</b>'%k)
# Game keyboard handlers must not trap browser shortcuts or editable controls.
once("window.addEventListener('keydown',function(e){\n    if(!hero.active)return;","window.addEventListener('keydown',function(e){\n    if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;\n    if(!hero.active)return;")
once("if((e.key==='m'||e.key==='M')&&!e.repeat","if((e.key==='m'||e.key==='M')&&!e.repeat&&!/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)")
once("window.addEventListener('keyup',function(e){","window.addEventListener('keyup',function(e){\n    if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;")
# Wallet pill: the shell owns the wallet; the scene renders the view and seeds its play balances from the holdings once per account.
once('  // ---- loop ----','''  // ---- wallet pill: the shell owns the wallet (window.pepe in the parent); the scene renders pepeScene.wallet(view) ----
  function bridge(){try{return window.parent.pepe||null;}catch(e){return null;}}
  var WV={wrong:false,busy:false}, seeded={};
  var wBox=document.getElementById('wallet'), wBtn=document.getElementById('walletBtn'), wPop=document.getElementById('walletPop');
  function walletOpen(on){
    wPop.hidden=!on;wBtn.setAttribute('aria-expanded',on?'true':'false');
    if(on&&bridge())bridge().wallet.refresh();
  }
  wBtn.addEventListener('click',function(e){
    e.stopPropagation();wBtn.blur();
    var w=bridge()&&bridge().wallet;
    if(!w||WV.busy)return;
    if(!WV.account)w.connect();else if(WV.wrong)w.switchChain();else walletOpen(wPop.hidden);
  });
  document.getElementById('wpOut').addEventListener('click',function(e){e.stopPropagation();e.currentTarget.blur();walletOpen(false);if(bridge())bridge().wallet.disconnect();});
  wPop.addEventListener('click',function(e){e.stopPropagation();});
  document.addEventListener('click',function(){if(!wPop.hidden)walletOpen(false);});
  window.addEventListener('blur',function(){if(!wPop.hidden)walletOpen(false);});   // a click on the page outside the scene
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!wPop.hidden)walletOpen(false);});
  // Play balances start from the real holdings: once per account per page load, per field that read; play moves them from there.
  function seedPlay(v){
    if(!v.account||!v.amounts)return;
    var done=seeded[v.account]||(seeded[v.account]={}), a=v.amounts;
    if(a.ice!=null&&!done.ice){done.ice=true;showBalance(Math.floor(a.ice)-balance);}
    if(a.imd!=null&&!done.imd){done.imd=true;JS.imd=r6(a.imd);renderSign();}
    if(a.eth!=null&&!done.eth){done.eth=true;TH.wallet=r6(a.eth);thRender();}
  }
  window.pepeScene={
    wallet:function(v){
      var on=!!v.account, short=on?v.account.slice(0,6)+'…'+v.account.slice(-4):'—', h=v.holdings;
      WV=v;
      wBox.classList.toggle('on',on);wBox.classList.toggle('wrong',on&&v.wrong);wBox.classList.toggle('busy',!!v.busy);
      document.getElementById('walletLbl').textContent=!on?'connect':v.wrong?'switch to '+v.network:short;
      wBtn.setAttribute('aria-label',!on?'Connect wallet':v.wrong?'Wrong network, switch to '+v.network:'Wallet '+short);
      document.getElementById('wpAddr').textContent=short;
      document.getElementById('wpNet').textContent=on&&v.wrong?'wrong network':v.network;
      document.getElementById('wpEth').textContent=h.eth;
      document.getElementById('wpIce').textContent=h.ice;
      document.getElementById('wpImd').textContent=h.imd;
      var msg=document.getElementById('walletMsg');msg.textContent=v.message||'';msg.classList.toggle('show',!!v.message);
      seedPlay(v);
      if(!on)walletOpen(false);
    }
  };
  // ---- loop ----''')
# Skip frames while the tab is hidden; keep transitions to opacity; headings and landmarks for assistive tech.
once("var dt=Math.min((now-last)/1000,1/30);last=now;","var dt=Math.min((now-last)/1000,1/30);last=now;\n    if(document.hidden){requestAnimationFrame(frame);return;}")
s=s.replace('transition:all ','transition:opacity ').replace('h5','h2').replace('h4','h2')
# Skip SVGs inside CSS data URIs (the greek key ground): a double quote there ends the url() and drops the rule.
s=re.sub(r'(?<!utf8,)<svg(?![^>]*aria-hidden)','<svg aria-hidden="true"',s)
once('role="dialog" aria-label="Golden throne: swap ETH for $IMD"','role="region" aria-label="Golden throne: swap ETH for $IMD"')
(root/'web/public/game.html').write_text(s)
