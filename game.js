(() => {
  const $ = (s) => document.querySelector(s);
  const ui = { score: $('#score'), combo: $('#combo'), distance: $('#distance'), speed: $('#speed'), bestScore: $('#bestScore'), panel: $('#startPanel'), finish: $('#finishPanel'), toast: $('#toast') };
  // Bind the main action before setting up WebGL so a graphics initialization
  // issue never leaves the visible Drop In button silently dead.
  let state='ready';
  $('#startButton').addEventListener('click', () => {
    if (window.startSnowline) window.startSnowline();
    else { ui.toast.textContent = '3D graphics could not start. Reload the page to try again.'; ui.toast.classList.add('show'); }
  });
  if (!window.THREE) { ui.toast.textContent = '3D graphics could not start — check your connection and reload.'; ui.toast.classList.add('show'); return; }
  const THREE = window.THREE, clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
  const canvas=$('#mountain');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#c8e4e7');scene.fog=new THREE.Fog('#dcebe6',75,245);
  const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,360);camera.position.set(0,8,15);camera.lookAt(0,1,-12);
  scene.add(new THREE.HemisphereLight('#eff9f4','#728e8a',2.25));const sun=new THREE.DirectionalLight('#fff0d4',3.2);sun.position.set(-26,38,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
  const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const snow=mat('#edf4ef'),snowShade=mat('#d6e7e2'),rock=mat('#a9c8c8'),rockDark=mat('#8eafb2'),pineA=mat('#466f70'),pineB=mat('#608784'),trunk=mat('#705f55'),coral=mat('#d47b5c'),navy=mat('#183d4a'),jacket=mat('#c87355'),pants=mat('#273f4a'),cream=mat('#f4f2e7'),railMetal=mat('#587984');
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,360,1,1),mat('#eaf2eb'));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-130);ground.receiveShadow=true;scene.add(ground);
  // Folded alpine peaks are true 3D geometry, with lit faces and snow caps.
  function peak(x,z,height,width,material=rock){const g=new THREE.ConeGeometry(width,height,5,1);const m=new THREE.Mesh(g,material);m.position.set(x,height/2-2,z);m.rotation.y=.35;m.castShadow=true;m.receiveShadow=true;scene.add(m);const cap=new THREE.Mesh(new THREE.ConeGeometry(width*.42,height*.47,5,1),snow);cap.position.set(x,height*.76-2,z);cap.rotation.y=.35;cap.castShadow=true;scene.add(cap)}
  for(let i=0;i<12;i++){const x=(i-5.5)*19,z=-102-(i%3)*15,h=22+(i*17%25);peak(x,z,h,13+(i%4)*2,i%2?rock:rockDark)}
  // Terrain banks frame an open, rideable center lane.
  const bankGeo=new THREE.ConeGeometry(1,1,9,5);bankGeo.rotateX(Math.PI/2);
  for(const side of [-1,1]){const bank=new THREE.Mesh(new THREE.BoxGeometry(15,2,180),snowShade);bank.position.set(side*20,-.7,-84);bank.rotation.x=-.08;bank.receiveShadow=true;scene.add(bank);}
  // Procedural evergreen clusters along both shoulders.
  function tree(x,z,s=1){const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(s);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,1.3,5),trunk);stem.position.y=.65;stem.castShadow=true;group.add(stem);for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.ConeGeometry(.9-i*.16,1.8,6),i%2?pineA:pineB);b.position.y=1.25+i*.58;b.castShadow=true;b.receiveShadow=true;group.add(b)}scene.add(group)}
  let seed=17;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  for(let z=-178;z<18;z+=5.2){for(const side of [-1,1])if(rand()>.18)tree(side*(12+rand()*13),z+rand()*3,.75+rand()*.9)}
  // A handful of ridge pine silhouettes peek above the distant snow.
  for(let i=0;i<90;i++){const x=-112+rand()*224,z=-94-rand()*20;tree(x,z,.9+rand()*2)}
  // Moving snow streaks, modeled as little flat strips over the course.
  const streaks=[];for(let i=0;i<95;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.025,.012,.35+rand()*.8),i%4? snowShade:cream);m.position.set((rand()-.5)*17,.015,-rand()*130);scene.add(m);streaks.push(m)}
  // Rider: board, boots, legs, jacket, arms, helmet and goggles are separate 3D pieces.
  const rider=new THREE.Group();scene.add(rider);rider.position.set(0,.15,3.8);rider.rotation.order='YXZ';
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.75,.12,.38),coral);board.castShadow=true;board.receiveShadow=true;rider.add(board);const boardStripe=new THREE.Mesh(new THREE.BoxGeometry(.68,.126,.39),cream);boardStripe.position.set(-.25,.012,0);rider.add(boardStripe);
  function box(parent,geo,material,x,y,z){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  box(rider,new THREE.BoxGeometry(.2,.17,.3),navy,-.38,.22,0);box(rider,new THREE.BoxGeometry(.2,.17,.3),navy,.38,.22,0);
  const leftLeg=box(rider,new THREE.CapsuleGeometry(.13,.38,4,6),pants,-.3,.48,0),rightLeg=box(rider,new THREE.CapsuleGeometry(.13,.38,4,6),pants,.3,.48,0);
  const torso=box(rider,new THREE.CapsuleGeometry(.29,.42,5,8),jacket,0,.98,0);torso.rotation.z=-.18;
  const armL=box(rider,new THREE.CapsuleGeometry(.09,.45,4,6),jacket,-.41,.95,0),armR=box(rider,new THREE.CapsuleGeometry(.09,.45,4,6),jacket,.41,.95,0);armL.rotation.z=-.65;armR.rotation.z=.55;
  box(rider,new THREE.SphereGeometry(.22,12,8),navy,0,1.52,0);box(rider,new THREE.SphereGeometry(.17,12,8),cream,.06,1.59,.02);box(rider,new THREE.BoxGeometry(.24,.07,.22),navy,.06,1.64,.02);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.45,24),new THREE.MeshBasicMaterial({color:'#607d7b',transparent:true,opacity:.2,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.025,3.8);scene.add(shadow);
  // Place rails and kickers on the actual snow surface.
  const obstacles=[];
  function obstacle(type,x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);if(type==='rail'){const bar=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,8,8),railMetal);bar.rotation.z=Math.PI/2;bar.position.y=.72;bar.castShadow=true;g.add(bar);const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,8.05,8),coral);stripe.rotation.z=Math.PI/2;stripe.position.y=.78;g.add(stripe);for(const xx of [-3.3,3.3]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.72,6),navy);post.position.set(xx,.34,0);post.castShadow=true;g.add(post)}}else if(type==='jump'){const ramp=new THREE.Mesh(new THREE.BoxGeometry(5,.65,3.8),snowShade);ramp.position.set(0,.27,0);ramp.rotation.x=-.12;ramp.castShadow=true;ramp.receiveShadow=true;g.add(ramp);const lip=new THREE.Mesh(new THREE.BoxGeometry(4.7,.15,.16),coral);lip.position.set(0,.63,-1.72);g.add(lip)}else{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,1.8,6),navy);pole.position.y=.9;g.add(pole);const flag=new THREE.Mesh(new THREE.BoxGeometry(.72,.38,.08),coral);flag.position.set(.3,1.52,0);g.add(flag)}obstacles.push({type,x,z,group:g,hit:false})}
  let playerX=0,velX=0,speed=0,dist=0,score=0,air=0,spin=0,trickText='',comboScore=0,bestCombo=0,rail=0,railTime=0,keys={},last=performance.now(),toastTimer;
  const storedBest=Number(localStorage.getItem('snowline-best')||0);ui.bestScore.textContent=String(storedBest).padStart(6,'0');
  function makeObstacles(){for(const o of obstacles)scene.remove(o.group);obstacles.length=0;for(let i=0;i<18;i++){const z=-18-i*10.5-rand()*5,type=i%5===2?'rail':i%4===1?'jump':'flag';obstacle(type,(rand()-.5)*10,z)}}makeObstacles();
  function flash(msg){ui.toast.textContent=msg;ui.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),850)}
  function start(){state='playing';ui.panel.classList.add('hidden');ui.finish.classList.add('hidden');playerX=0;velX=0;speed=24;dist=0;score=0;air=0;spin=0;comboScore=0;bestCombo=0;rail=0;railTime=0;seed=17;makeObstacles();flash('FIND YOUR LINE')}
  window.startSnowline=start;
  function jump(){if(state!=='playing'||air>0)return;air=.01;trickText='';flash('OLLIE!')}
  function doTrick(){if(state!=='playing'||air<=0)return;spin+=Math.PI*2;comboScore+=Math.floor(220+rand()*180);trickText=['360 SHOVE-IT','METHOD GRAB','MUTE GRAB','BACKSIDE 360'][Math.floor(rand()*4)];flash(trickText)}
  function finish(){if(state==='finish')return;state='finish';ui.finish.classList.remove('hidden');$('#finalScore').textContent=String(Math.floor(score)).padStart(6,'0');$('#finalDistance').textContent=Math.floor(dist)+' m';$('#bestCombo').textContent=bestCombo?bestCombo.toLocaleString()+' PTS':'—';const best=Math.max(storedBest,Math.floor(score));localStorage.setItem('snowline-best',best);ui.bestScore.textContent=String(best).padStart(6,'0');$('#finishTitle').textContent=score>storedBest&&score>1000?'New personal best.':'That was a line.'}
  function crash(){if(state!=='playing')return;state='crashed';air=0;speed=0;flash('CAUGHT AN EDGE');setTimeout(finish,950)}
  function update(dt){const steer=(keys.right||keys.arrowright?1:0)-(keys.left||keys.arrowleft?1:0)+(keys.d?1:0)-(keys.a?1:0);velX=lerp(velX,clamp(steer,-1,1)*8,dt*3.4);playerX=clamp(playerX+velX*dt,-9,9);speed=lerp(speed,keys.down?19:30,dt*.3);dist+=speed*dt*.34;score+=speed*dt*1.2;
    if(air>0){air+=dt;spin+=dt*8;if(air>.85){score+=comboScore+Math.floor(air*90);bestCombo=Math.max(bestCombo,comboScore+Math.floor(air*90));comboScore=0;air=0;spin=0;trickText='';flash('CLEAN LANDING · +'+bestCombo.toLocaleString())}}
    for(const o of obstacles){o.group.position.z+=speed*dt;if(o.group.position.z>7&&!o.hit){o.hit=true;const lateral=Math.abs(playerX-o.x);if(o.type==='rail'&&lateral<1.2&&air===0){rail=1;railTime=0;comboScore+=280;flash('RAIL SLIDE +280')}else if(o.type==='jump'&&lateral<2&&air===0){jump();comboScore+=150}else if(o.type==='flag'&&lateral<.9){score+=100;flash('GATE HIT +100')}else if(lateral<.8&&air===0)crash()}if(o.group.position.z>18){scene.remove(o.group);o.z-=190;o.group.position.set(o.x,0,o.z);o.hit=false}}
    if(rail){railTime+=dt;if(railTime>1.1){score+=comboScore;bestCombo=Math.max(bestCombo,comboScore);comboScore=0;rail=0;flash('RAIL DISMOUNT · CLEAN')}}if(dist>1200)finish();
    rider.position.x=playerX;rider.position.y=.16+(air?Math.sin(Math.min(1,air/.85)*Math.PI)*2.45:0);rider.rotation.z=clamp(-velX*.065,-.48,.48)+(air?spin:0);rider.rotation.y=clamp(-velX*.045,-.25,.25);rider.rotation.x=air?-.18:0;shadow.position.x=playerX;shadow.material.opacity=air?.08:.2;
    for(const s of streaks){s.position.z+=speed*dt*1.45;if(s.position.z>8){s.position.z=-125-rand()*30;s.position.x=(rand()-.5)*17}}
    const target=new THREE.Vector3(playerX*.33,7.5,16.2);camera.position.lerp(target,dt*1.8);camera.lookAt(playerX*.28,1.2,-14);
    ui.score.textContent=String(Math.floor(score)).padStart(6,'0');ui.distance.textContent=Math.floor(dist);ui.speed.textContent=Math.round(speed*3.6)+' km/h';ui.combo.textContent=comboScore?`${rail?'RAIL COMBO':'TRICK COMBO'} · ${comboScore.toLocaleString()}`:air?'SET UP YOUR TRICK':'FIND YOUR LINE'}
  function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;if(state==='playing')update(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
  function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);
  addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowDown',' ','ArrowUp'].includes(e.key))e.preventDefault();const k=e.key.toLowerCase();keys[k]=true;if(k===' '||k==='arrowup')jump();if(k==='z'||k==='x')doTrick();if((k==='enter'||k===' ')&&state==='ready')start();if(k==='enter'&&state==='finish')start()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);$('#againButton').onclick=start;
  document.querySelectorAll('[data-control]').forEach(b=>{const key={left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',trick:'z'}[b.dataset.control];b.addEventListener('pointerdown',e=>{e.preventDefault();if(key==='ArrowUp')jump();else if(key==='z')doTrick();else keys[key.toLowerCase()]=true});for(const ev of ['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>keys[key.toLowerCase()]=false)});
  let muted=false;$('#soundButton').onclick=()=>{muted=!muted;$('#soundButton').textContent=muted?'×':'♫';flash(muted?'SOUND OFF':'SOUND ON')};
})();
