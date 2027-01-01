// Optional CC0 skyline models. Original WebGL renderer remains the fallback.
(async()=>{
 try {
 const THREE=await import('https://esm.sh/three@0.170.0');
 const {GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js');
 const loader=new GLTFLoader();
 const base='https://screenrove.com/assets/files/kenney-city-kit-commercial/';
 const models=await Promise.allSettled(['a','i','m'].map(k=>loader.loadAsync(base+'building-'+k+'-city-kit-commercial-kenney.glb')));
 const valid=models.filter(m=>m.status==='fulfilled').map(m=>m.value.scene); if(!valid.length)return;
 const b=new Builder();makeBuildings(b);
 for(let i=0;i<12;i++){
 const obj=valid[i%valid.length];obj.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(obj),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const scale=15/Math.max(size.x,size.z),x=-66+(i%6)*26,z=i<6?-83:83;
 obj.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry,p=g.attributes.position,idx=g.index;const v=new THREE.Vector3();const count=idx?idx.count:p.count;const col=mesh.material?.color;const rgb=col?[Math.max(.12,col.r*.55),Math.max(.15,col.g*.65),Math.max(.19,col.b*.8)]:[.23,.32,.42];const point=j=>{v.fromBufferAttribute(p,idx?idx.getX(j):j).applyMatrix4(mesh.matrixWorld);return [x+(v.x-center.x)*scale,(v.y-bounds.min.y)*scale,z+(v.z-center.z)*scale]};for(let j=0;j+2<count;j+=3)b.tri(point(j),point(j+1),point(j+2),rgb);});
 }
 const old=scene.staticMesh;scene.staticMesh=uploadMesh(b.toBuffer());gl.deleteBuffer(old.buf);gl.deleteBuffer(old.col);
 }catch(e){console.warn('Optional skyline unavailable; original city retained',e);}
})();
