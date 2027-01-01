// PLATEAU street camera revision. No paid terrain service.
(()=>{
const C=window.Cesium, canvas=document.getElementById('world');
const status=document.createElement('div');status.style.cssText='position:fixed;top:68px;left:8px;z-index:20;background:#102030e8;color:white;padding:5px;font:11px sans-serif;pointer-events:none';document.body.append(status);
if(!C){status.textContent='3Dエンジン取得失敗';return;}
const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;pointer-events:none;visibility:hidden';canvas.before(host);
const lon=139.70056,lat=35.65949;let viewer,tiles,ready=false,failed=0,loaded=0,look=0,drag=null,ground=40;const people=[];
const point=(x,z,h)=>C.Cartesian3.fromDegrees(lon+x/90500,lat-z/111200,h);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Existing canvas retains input even when transparent. Independent vertical angle.
canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){look=clamp(look+(e.clientY-drag.y)*.006,-1.25,1.25);drag.y=e.clientY;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
// Manual altitude calibration: PLATEAU elevations are not the ellipsoid surface.
const panel=document.createElement('div');panel.style.cssText='position:fixed;top:92px;left:8px;z-index:21;background:#102030df;color:white;padding:4px;font:11px sans-serif;display:none';
const label=document.createElement('span');function refresh(){label.textContent=` 地面高 ${ground}m `;}refresh();
for(const [name,fn] of [['−5m',()=>ground-=5],['−1m',()=>ground--],['+1m',()=>ground++],['+5m',()=>ground+=5],['視点リセット',()=>look=0]]){const b=document.createElement('button');b.textContent=name;b.style.cssText='padding:6px;color:white;background:#234354;border:1px solid #789;margin:1px';b.onclick=()=>{fn();ground=clamp(ground,-20,150);refresh();};panel.append(b);}panel.prepend(label);document.body.append(panel);
async function init(){try{
viewer=new C.Viewer(host,{baseLayer:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,animation:false,timeline:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,skyAtmosphere:false,requestRenderMode:true});viewer.resolutionScale=.8;viewer.scene.screenSpaceCameraController.enableInputs=false;viewer.scene.globe.depthTestAgainstTerrain=false;
viewer.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({url:'https://tile.plateauview.mlit.go.jp/tiles/plateau-ortho-2023/{z}/{x}/{y}.png',maximumLevel:19,credit:'Project PLATEAU'}));
viewer.camera.setView({destination:point(0,0,180),orientation:{heading:0,pitch:-.65,roll:0}});
status.textContent='PLATEAU 建物取得中';tiles=await C.Cesium3DTileset.fromUrl('https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13113-bldg-lod2-latest/tileset.json',{maximumScreenSpaceError:12,cacheBytes:128*1024*1024,maximumCacheOverflowBytes:64*1024*1024});viewer.scene.primitives.add(tiles);
tiles.tileLoad.addEventListener(()=>{loaded++;});tiles.tileFailed.addEventListener(e=>{failed++;console.warn('PLATEAU tile',e);});
for(let i=0;i<2;i++){const color=i?C.Color.CYAN:C.Color.ORANGE;people.push([viewer.entities.add({position:point(0,0,ground+.75),cylinder:{length:1.3,topRadius:.26,bottomRadius:.30,material:color}}),viewer.entities.add({position:point(0,0,ground+1.65),ellipsoid:{radii:new C.Cartesian3(.23,.23,.25),material:C.Color.BISQUE}})]);}
ready=true;panel.style.display='block';
}catch(e){status.textContent='PLATEAU取得失敗・従来都市表示';console.error(e);}}
let last=0;function tick(t){requestAnimationFrame(tick);if(!ready)return;const show=!app.interior;host.style.visibility=show?'visible':'hidden';canvas.style.opacity=show?'0':'1';panel.style.display=show?'block':'none';if(!show)return;
const p=app.players[app.active],first=app.camMode==='first',d=first?0:Math.min(app.camDist||9,12),y=app.camYaw;
// Game forward is (-sin(y),-cos(y)); Cesium heading is clockwise from north.
const pitch=clamp(look+(first?0:-.32),-1.45,1.45);
const x=p.x+Math.sin(y)*d*Math.cos(look),z=p.z+Math.cos(y)*d*Math.cos(look);
const h=ground+(first?1.7:Math.max(1.1,3.4-d*Math.sin(look)));
viewer.camera.setView({destination:point(x,z,h),orientation:{heading:-y,pitch,roll:0}});
people.forEach((parts,i)=>{const q=app.players[i];parts.forEach((e,j)=>{e.position=point(q.x,q.z,ground+(j?1.65:.75));e.show=!(first&&i===app.active);});});
if(t-last>500){last=t;status.textContent=`PLATEAU 建物タイル取得 ${loaded} / 失敗 ${failed} © 国土交通省`;}
viewer.scene.requestRender();}
init();requestAnimationFrame(tick);
})();
