/**
 * A small offline game shown as a sample so the app is playable before sign-in.
 * Generated games replace it in the very same iframe.
 */
export const sampleGame = {
  title: "Star Catch",
  controls: "Move: arrows / A,D / mouse · Space: start · R: restart",
  description: "Catch falling stars with a paddle, avoid grey meteors",
  html: `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:#080b1a;overflow:hidden;font:14px system-ui,sans-serif}
canvas{display:block;width:100vw;height:100vh;touch-action:none}
</style></head><body><canvas id="c" width="800" height="450"></canvas><script>
const c=document.getElementById('c'),g=c.getContext('2d');
let started=false,over=false,score=0,lives=3,px=400,vx=0,items=[],last=0,spawn=0;
const keys=new Set();
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.code==='Space'){if(!started||over){reset();started=true;over=false}}if(e.key.toLowerCase()==='r'){reset();started=true;over=false}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();px=(e.clientX-r.left)/r.width*800});
function reset(){score=0;lives=3;px=400;items=[];spawn=0}
function tick(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(started&&!over){if(keys.has('arrowleft')||keys.has('a'))px-=430*dt;if(keys.has('arrowright')||keys.has('d'))px+=430*dt;
  px=Math.max(45,Math.min(755,px));spawn-=dt;
  if(spawn<=0){spawn=Math.max(.32,.85-score*.006);items.push({x:40+Math.random()*720,y:-20,v:160+Math.random()*130+score*2,rock:Math.random()<.24,r:11})}
  for(const it of items){it.y+=it.v*dt;
   if(it.y>398&&it.y<432&&Math.abs(it.x-px)<48){if(it.rock){lives--}else{score++}it.y=999}
   if(it.y>450){if(!it.rock)lives--;it.y=999}}
  items=items.filter(it=>it.y<460);if(lives<=0)over=true}
 draw();requestAnimationFrame(tick)}
function draw(){const bg=g.createLinearGradient(0,0,0,450);bg.addColorStop(0,'#111a3a');bg.addColorStop(1,'#241033');g.fillStyle=bg;g.fillRect(0,0,800,450);
 for(let i=0;i<45;i++){g.fillStyle='rgba(255,255,255,'+(.15+(i%5)*.09)+')';g.fillRect((i*137)%800,(i*83)%390+20,2,2)}
 for(const it of items){if(it.rock){g.fillStyle='#8d93a8';g.beginPath();g.arc(it.x,it.y,it.r,0,7);g.fill();g.fillStyle='#5d6379';g.fillRect(it.x-5,it.y-3,4,3)}else{g.fillStyle='#ffe36e';g.beginPath();g.moveTo(it.x,it.y-it.r);g.lineTo(it.x+it.r,it.y);g.lineTo(it.x,it.y+it.r);g.lineTo(it.x-it.r,it.y);g.closePath();g.fill();g.fillStyle='rgba(255,227,110,.22)';g.beginPath();g.arc(it.x,it.y,it.r*2.1,0,7);g.fill()}}
 g.fillStyle='#6ee7ff';g.fillRect(px-45,406,90,12);g.fillStyle='#b6f3ff';g.fillRect(px-45,406,90,4);
 g.font='bold 24px system-ui,sans-serif';g.fillStyle='#fff';g.fillText('Score '+score,18,34);g.fillText('Lives '+lives,660,34);
 if(!started){g.fillStyle='rgba(4,6,18,.72)';g.fillRect(0,0,800,450);g.textAlign='center';g.fillStyle='#fff';g.font='bold 40px system-ui,sans-serif';g.fillText('STAR CATCH',400,190);g.font='18px system-ui,sans-serif';g.fillText('Catch gold stars. Dodge grey meteors.',400,235);g.fillText('Press Space to play',400,275);g.textAlign='left'}
 if(over){g.fillStyle='rgba(4,6,18,.75)';g.fillRect(0,0,800,450);g.textAlign='center';g.fillStyle='#fff';g.font='bold 38px system-ui,sans-serif';g.fillText('Game over',400,200);g.font='18px system-ui,sans-serif';g.fillText('Score '+score+' · press R to play again',400,245);g.textAlign='left'}}
requestAnimationFrame(tick);
</script></body></html>`,
};
