import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createExplosionLayout} from './explosion-layout';
import {decodeModelResponse} from './model-download';
import {PointerTap} from './pointer-tap';
import {planView} from './exam-view';
import {SYSTEMS,type AnchorPoint,type Atlas,type PathwayRoute,type SceneState,type View} from './anatomy';

interface Props {atlas:Atlas;state:SceneState;onSelect:(id:string)=>void;/** Reports the side chosen for an exam question and how many covering pieces were hidden. */onQuizView?:(view:View,hidden:number)=>void;onProgress:(n:number)=>void;onError:(s:string)=>void}

const TISSUE_PBR:Record<string,{roughness:number;metalness:number;clearcoat:number;clearcoatRoughness:number;sheen:number;sheenRoughness:number}>={
 skeletal:{roughness:.76,metalness:.02,clearcoat:.08,clearcoatRoughness:.6,sheen:.22,sheenRoughness:.7},
 muscular:{roughness:.58,metalness:.04,clearcoat:.14,clearcoatRoughness:.45,sheen:.55,sheenRoughness:.45},
 cardiac:{roughness:.24,metalness:.06,clearcoat:.85,clearcoatRoughness:.14,sheen:.35,sheenRoughness:.35},
 arterial:{roughness:.26,metalness:.08,clearcoat:.74,clearcoatRoughness:.16,sheen:.28,sheenRoughness:.35},
 venous:{roughness:.3,metalness:.07,clearcoat:.68,clearcoatRoughness:.18,sheen:.24,sheenRoughness:.4},
 nervous:{roughness:.38,metalness:.05,clearcoat:.42,clearcoatRoughness:.28,sheen:.38,sheenRoughness:.42},
 respiratory:{roughness:.32,metalness:.04,clearcoat:.62,clearcoatRoughness:.22,sheen:.3,sheenRoughness:.45},
 digestive:{roughness:.28,metalness:.05,clearcoat:.78,clearcoatRoughness:.18,sheen:.28,sheenRoughness:.4},
 urinary:{roughness:.3,metalness:.05,clearcoat:.72,clearcoatRoughness:.2,sheen:.25,sheenRoughness:.4},
 lymphatic:{roughness:.4,metalness:.04,clearcoat:.45,clearcoatRoughness:.3,sheen:.3,sheenRoughness:.5},
 endocrine:{roughness:.32,metalness:.05,clearcoat:.64,clearcoatRoughness:.22,sheen:.28,sheenRoughness:.42},
 reproductive:{roughness:.36,metalness:.04,clearcoat:.52,clearcoatRoughness:.26,sheen:.26,sheenRoughness:.45},
 sensory:{roughness:.26,metalness:.08,clearcoat:.75,clearcoatRoughness:.15,sheen:.2,sheenRoughness:.35},
 connective:{roughness:.46,metalness:.03,clearcoat:.32,clearcoatRoughness:.38,sheen:.4,sheenRoughness:.5},
 integumentary:{roughness:.68,metalness:.01,clearcoat:.05,clearcoatRoughness:.7,sheen:.18,sheenRoughness:.75},
};

export default function AnatomyScene({atlas,state,onSelect,onQuizView,onProgress,onError}:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(state),select=useRef(onSelect),quizView=useRef(onQuizView);
 latest.current=state;select.current=onSelect;quizView.current=onQuizView;
 useEffect(()=>{
  const el=host.current!;let disposed=false,frame=0,dirty=true,ready=false,lastView='',lastReset=-1,lastStudyOpen=false,lastIsolate='',layoutKey='',amount=0;
  let lastState:SceneState|null=null;
  let lastClipKey='';
  let lastTheme='';
  let lastHoverCheck=0;
  let lastSnapshotSeq=latest.current.snapshotSeq??0;
  let flyActive=false;
  const camGoalPos=new T.Vector3(1.4,1.05,3.6);
  const camGoalTarget=new T.Vector3(0,.85,0);

  const abort=new AbortController();
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,stencil:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});}catch{onError('This browser could not start the 3D viewer. Please try a browser with WebGL enabled.');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<768?1.5:2));renderer.setClearColor('#0b1119');renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.localClippingEnabled=true;el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Interactive human anatomy. Drag to orbit, pinch or scroll to zoom, and tap a structure to inspect it.');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.005,100),controls=new OrbitControls(camera,renderer.domElement);
  camera.position.set(1.4,1.05,3.6);controls.target.set(0,.85,0);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=.07;controls.maxDistance=40;controls.maxPolarAngle=Math.PI*.98;
  controls.addEventListener('start',()=>{flyActive=false;});
  controls.addEventListener('change',()=>{dirty=true;});

  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
  const hemi=new T.HemisphereLight(0xf0f6ff,0x2a3441,1.1);scene.add(hemi);
  const key=new T.DirectionalLight(0xfffaf4,2.45);key.position.set(-2,4,3);scene.add(key);
  const rim=new T.DirectionalLight(0x9dd8ff,2.15);rim.position.set(2.2,2.2,-3.2);scene.add(rim);
  const bounce=new T.DirectionalLight(0x7dd3fc,.55);bounce.position.set(0,-2.5,1.8);scene.add(bounce);

  // Matte materials: a glossy floor turns white when seen from a low angle.
  const groundMat=new T.MeshLambertMaterial({color:0x0f1720,transparent:true,depthWrite:false,vertexColors:true});
  // The floor fades out towards its edge so it never meets the background in a hard line.
  const groundGeo=new T.RingGeometry(.001,5,96,14),groundPos=groundGeo.attributes.position,groundColor=new Float32Array(groundPos.count*4);
  for(let i=0;i<groundPos.count;i++){const r=Math.hypot(groundPos.getX(i),groundPos.getY(i))/5;groundColor.set([1,1,1,Math.pow(Math.max(0,1-r),1.6)],i*4);}
  groundGeo.setAttribute('color',new T.BufferAttribute(groundColor,4));
  const ground=new T.Mesh(groundGeo,groundMat);ground.renderOrder=-1;ground.rotation.x=-Math.PI/2;ground.position.y=-.019;scene.add(ground);
  const platformMat=new T.MeshLambertMaterial({color:0x17212c});
  const platform=new T.Mesh(new T.CylinderGeometry(.68,.7,.028,100),platformMat);platform.position.y=-.016;scene.add(platform);
  const ringMat=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.32,side:T.DoubleSide});
  const ring=new T.Mesh(new T.RingGeometry(.63,.633,128),ringMat);ring.rotation.x=-Math.PI/2;ring.position.y=.001;scene.add(ring);
  const innerRingMat=new T.MeshBasicMaterial({color:0x64748b,transparent:true,opacity:.2,side:T.DoubleSide});
  const innerRing=new T.Mesh(new T.RingGeometry(.55,.552,128),innerRingMat);innerRing.rotation.x=-Math.PI/2;innerRing.position.y=.001;scene.add(innerRing);

  const sagittalPlane=new T.Plane(new T.Vector3(-1,0,0),0);
  const coronalPlane=new T.Plane(new T.Vector3(0,0,-1),0);
  const transversePlane=new T.Plane(new T.Vector3(0,-1,0),0);

  const planeGuideMat=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false});
  const sagittalGuide=new T.Mesh(new T.PlaneGeometry(1.1,1.9),planeGuideMat);sagittalGuide.rotation.y=Math.PI/2;sagittalGuide.position.y=.9;sagittalGuide.visible=false;scene.add(sagittalGuide);
  const coronalGuide=new T.Mesh(new T.PlaneGeometry(1.1,1.9),planeGuideMat);coronalGuide.position.y=.9;coronalGuide.visible=false;scene.add(coronalGuide);
  const transverseGuide=new T.Mesh(new T.PlaneGeometry(1.1,1.1),planeGuideMat);transverseGuide.rotation.x=Math.PI/2;transverseGuide.visible=false;scene.add(transverseGuide);

  // 3D Caliper Measurement Tool
  const caliperPts:T.Vector3[]=[];
  const pinGeo=new T.SphereGeometry(.009,16,16);
  const pinMat=new T.MeshBasicMaterial({color:0x38bdf8,depthTest:false});
  const pinA=new T.Mesh(pinGeo,pinMat);pinA.visible=false;pinA.renderOrder=20;scene.add(pinA);
  const pinB=new T.Mesh(pinGeo,pinMat);pinB.visible=false;pinB.renderOrder=20;scene.add(pinB);
  const caliperLineGeo=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);
  const caliperLineMat=new T.LineBasicMaterial({color:0x38bdf8,depthTest:false});
  const caliperLine=new T.Line(caliperLineGeo,caliperLineMat);caliperLine.visible=false;caliperLine.renderOrder=19;scene.add(caliperLine);
  const caliperBadge=document.createElement('div');
  caliperBadge.className='caliper-badge';
  caliperBadge.hidden=true;
  el.appendChild(caliperBadge);

  const width=T.MathUtils.ceilPowerOfTwo(atlas.parts.length),data=new Float32Array(width*4),partTexture=new T.DataTexture(data,width,1,T.RGBAFormat,T.FloatType);partTexture.needsUpdate=true;
  // Red channel: 1 selected, 2 wrong, 3 right, 4 asked about (in quarters of 255). Green: under the pointer. Blue: opacity of a faded piece, or 0 when solid.
  const selectedData=new Uint8Array(width*4),selectionTexture=new T.DataTexture(selectedData,width,1);selectionTexture.needsUpdate=true;
  const materials:T.MeshPhysicalMaterial[]=[],geometries:T.BufferGeometry[]=[],pickers:(T.Mesh|undefined)[]=[],centers=atlas.parts.map(p=>new T.Vector3().fromArray(p.bounds[0]).add(new T.Vector3().fromArray(p.bounds[1])).multiplyScalar(.5));
  const offsets:T.Vector3[]=[],bounds=atlas.parts.map(p=>new T.Box3(new T.Vector3().fromArray(p.bounds[0]),new T.Vector3().fromArray(p.bounds[1])));
  let packingWidth=1,packingHeight=1;

  // Animated 3D Pathway Flow Tubes & Traveling Beads
  const pathwayGroup=new T.Group();pathwayGroup.renderOrder=15;scene.add(pathwayGroup);
  const pathwayBeadGeo=new T.SphereGeometry(.0042,14,14);
  const pathwayBeadMat=new T.MeshBasicMaterial({color:0xffffff,depthTest:false});
  const pathwayStationGeo=new T.SphereGeometry(.007,16,16);
  const pathwayMats:T.Material[]=[],pathwayTubes:T.BufferGeometry[]=[];
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastPathwayKey='',lastRoutes:PathwayRoute[]|undefined;
  let pathwayBeads:{mesh:T.Mesh;offset:number;curve:T.CatmullRomCurve3;length:number}[]=[];
  let pathwayTravel=0;

  // Pulsing 3D Clinical Lesion Beacon
  const lesionGroup=new T.Group();lesionGroup.visible=false;scene.add(lesionGroup);
  const lesionCoreGeo=new T.SphereGeometry(.015,20,20);
  const lesionCoreMat=new T.MeshBasicMaterial({color:0xef4444,transparent:true,opacity:.95,depthTest:false});
  const lesionCore=new T.Mesh(lesionCoreGeo,lesionCoreMat);lesionCore.renderOrder=22;lesionGroup.add(lesionCore);
  const lesionHaloGeo=new T.RingGeometry(.018,.026,36);
  const lesionHaloMat1=new T.MeshBasicMaterial({color:0xf87171,transparent:true,opacity:.75,side:T.DoubleSide,depthTest:false,depthWrite:false});
  const lesionHalo1=new T.Mesh(lesionHaloGeo,lesionHaloMat1);lesionHalo1.renderOrder=21;lesionGroup.add(lesionHalo1);
  const lesionHaloMat2=new T.MeshBasicMaterial({color:0xfca5a5,transparent:true,opacity:.45,side:T.DoubleSide,depthTest:false,depthWrite:false});
  const lesionHalo2=new T.Mesh(lesionHaloGeo,lesionHaloMat2);lesionHalo2.renderOrder=21;lesionGroup.add(lesionHalo2);
  let lastLesionKey='';
  let lesionPulse=0;

  const partIndex=new Map(atlas.parts.map((p,i)=>[p.id,i]));
  const partIndexByName=new Map<string,number>(atlas.parts.map((p,i)=>[p.name,i]));
  const anchorPosition=(anchor:AnchorPoint)=>{
   const point=new T.Vector3().fromArray(anchor.at),i=partIndexByName.get(anchor.part);
   if(i!==undefined)point.add(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2]));
   return point;
  };

  const clearPathway=()=>{
   pathwayGroup.clear();pathwayBeads=[];
   pathwayTubes.splice(0).forEach(g=>g.dispose());
   pathwayMats.splice(0).forEach(m=>m.dispose());
  };

  const rebuildPathway=(routes:PathwayRoute[]=[])=>{
   clearPathway();
   for(const route of routes){
    const curve=new T.CatmullRomCurve3(route.points.map(anchorPosition),false,'centripetal'),length=curve.getLength();
    const tubeMat=new T.MeshBasicMaterial({color:route.color,transparent:true,opacity:.6,depthTest:false,depthWrite:false});
    const stationMat=new T.MeshBasicMaterial({color:route.color,depthTest:false});
    const tubeGeo=new T.TubeGeometry(curve,route.points.length*16,.0026,10,false);
    pathwayMats.push(tubeMat,stationMat);pathwayTubes.push(tubeGeo);
    const tube=new T.Mesh(tubeGeo,tubeMat);tube.renderOrder=15;pathwayGroup.add(tube);
    for(const station of route.stations){
     const node=new T.Mesh(pathwayStationGeo,stationMat);node.position.copy(anchorPosition(station));node.renderOrder=16;pathwayGroup.add(node);
    }
    const count=Math.max(2,Math.round(length/.05));
    for(let i=0;i<count;i++){
     const mesh=new T.Mesh(pathwayBeadGeo,pathwayBeadMat);mesh.renderOrder=17;pathwayGroup.add(mesh);
     pathwayBeads.push({mesh,offset:i/count,curve,length});
    }
   }
  };

  const markerPositions=new Float32Array(atlas.parts.length*3),markerGeometry=new T.BufferGeometry();markerGeometry.setAttribute('position',new T.BufferAttribute(markerPositions,3));
  const markerMaterial=new T.PointsMaterial({color:0x38bdf8,size:5,sizeAttenuation:false,transparent:true,opacity:.72,depthTest:false});
  markerMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;');};
  const markers=new T.Points(markerGeometry,markerMaterial);markers.frustumCulled=false;markers.renderOrder=10;markers.visible=false;scene.add(markers);

  const hover=document.createElement('div');hover.className='part-hover';hover.setAttribute('role','tooltip');hover.hidden=true;el.appendChild(hover);

  const calloutOverlay=document.createElement('div');
  calloutOverlay.className='callout-overlay';
  const calloutSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  calloutSvg.setAttribute('class','callout-svg');
  calloutOverlay.appendChild(calloutSvg);
  const calloutLabelsHost=document.createElement('div');
  calloutLabelsHost.className='callout-labels-host';
  calloutOverlay.appendChild(calloutLabelsHost);
  el.appendChild(calloutOverlay);

  type Target={index:number;x:number;y:number;left:number;right:number;top:number;bottom:number};let targets:Target[]=[];
  const projected=new T.Vector3();
  const findTarget=(x:number,y:number,radius:number)=>{
   let best=-1,score=Infinity;
   for(const t of targets){const dx=Math.max(t.left-x,0,x-t.right),dy=Math.max(t.top-y,0,y-t.bottom),distance=Math.hypot(dx,dy);if(distance>radius)continue;const candidate=distance+Math.hypot(t.x-x,t.y-y)*.025;if(candidate<score){score=candidate;best=t.index;}}
   return best;
  };
  // The structure asked about in a naming question glows in a colour no tissue has. It is set with the theme.
  const askColor={value:new T.Color()},askGlow={value:0};
  /**
   * The structure asked about, and the answer once it is shown, also get an outline drawn over everything else. A
   * nerve two pixels wide, or one lying behind the ribs, is otherwise easy to miss. The stencil keeps every pixel to
   * a single layer: the mask marks the shape, the ring fills only around it and the fill tints only inside it, lightly,
   * so the shading that gives the structure its form still shows.
   */
  const outlineView={value:new T.Vector2(1,1)},outlineGrow={value:2.6};
  const outlineTint={ask:{value:new T.Color()},right:{value:new T.Color()}};
  const outlineMaterial=(pass:'mask'|'ring'|'fill',kind:'ask'|'right')=>new T.ShaderMaterial({
   uniforms:{tint:outlineTint[kind],strength:{value:pass==='ring'?.95:.16},viewport:outlineView,grow:outlineGrow},
   defines:pass==='ring'?{RING:''}:{},
   vertexShader:'#include <clipping_planes_pars_vertex>\n#ifdef RING\nattribute vec2 shift; uniform vec2 viewport; uniform float grow;\n#endif\nvoid main() {\n vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n #include <clipping_planes_vertex>\n gl_Position = projectionMatrix * mvPosition;\n #ifdef RING\n gl_Position.xy += shift * grow * 2.0 / viewport * gl_Position.w;\n #endif\n}',
   fragmentShader:'uniform vec3 tint; uniform float strength;\n#include <clipping_planes_pars_fragment>\nvoid main() {\n #include <clipping_planes_fragment>\n gl_FragColor = vec4(tint, strength);\n}',
   side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,colorWrite:pass!=='mask',clipping:true,toneMapped:false,
   stencilWrite:true,stencilFunc:pass==='mask'?T.AlwaysStencilFunc:T.EqualStencilFunc,stencilRef:pass==='ring'?0:2,stencilZPass:pass==='mask'?T.ReplaceStencilOp:T.IncrementStencilOp,
  });
  const outlineMats={mask:outlineMaterial('mask','ask'),ask:{ring:outlineMaterial('ring','ask'),fill:outlineMaterial('fill','ask')},right:{ring:outlineMaterial('ring','right'),fill:outlineMaterial('fill','right')}};
  // Sixteen copies nudged around two circles widen the shape by the same number of pixels whatever its normals are like.
  const outlineShift=new T.InstancedBufferAttribute(new Float32Array(Array.from({length:16},(_,k)=>{const angle=k*Math.PI/4+(k<8?0:Math.PI/8),reach=k<8?1:.5;return [Math.cos(angle)*reach,Math.sin(angle)*reach];}).flat()),2);
  const outlines:{group:T.Group;part:number}[]=[];let outlineKey='';
  // Every outline shares buffers with the others, so they are always thrown away and rebuilt together.
  const clearOutlines=()=>{outlines.splice(0).forEach(o=>{scene.remove(o.group);o.group.children.forEach(m=>(m as T.Mesh).geometry.dispose());});outlineKey='';};
  const syncOutlines=(wanted:[number,'ask'|'right'][])=>{
   // Past this many pieces an outline stops pointing at something and becomes clutter.
   const list=wanted.length>60?[]:wanted,key=list.map(([part,kind])=>`${part}${kind[0]}`).join(',');
   if(key!==outlineKey){
    clearOutlines();outlineKey=key;
    list.forEach(([part,kind])=>{
     const source=pickers[part]?.geometry;if(!source)return;
     const plain=new T.BufferGeometry(),ring=new T.InstancedBufferGeometry();
     [plain,ring].forEach(g=>{g.setAttribute('position',source.getAttribute('position'));g.setIndex(source.getIndex());});
     ring.setAttribute('shift',outlineShift);ring.instanceCount=16;
     const group=new T.Group();
     ([[outlineMats.mask,plain],[outlineMats[kind].ring,ring],[outlineMats[kind].fill,plain]] as const).forEach(([material,geometry],order)=>{const mesh=new T.Mesh(geometry,material);mesh.renderOrder=30+order;mesh.frustumCulled=false;group.add(mesh);});
     scene.add(group);outlines.push({group,part});
    });
   }
   outlines.forEach(o=>{o.group.position.set(data[o.part*4],data[o.part*4+1],data[o.part*4+2]);});
  };
  /**
   * Solid pieces are drawn first and write depth, so they shade correctly. Faded pieces of the same system are
   * drawn afterwards by a second mesh. The skin is always see-through and keeps a single pass.
   */
  const materialFor=(system:string,pass:'solid'|'faded'|'skin')=>{
   const pbr=TISSUE_PBR[system]??{roughness:.5,metalness:.05,clearcoat:.25,clearcoatRoughness:.35,sheen:.2,sheenRoughness:.5};
   const baseColor=SYSTEMS.find(s=>s.id===system)?.color??'#aebbb8';
   const m=new T.MeshPhysicalMaterial({
    color:baseColor,
    metalness:pbr.metalness,
    roughness:pbr.roughness,
    clearcoat:pbr.clearcoat,
    clearcoatRoughness:pbr.clearcoatRoughness,
    sheen:pbr.sheen,
    sheenRoughness:pbr.sheenRoughness,
    sheenColor:new T.Color(baseColor).lerp(new T.Color(0xffffff),.35),
    side:T.DoubleSide,
    transparent:pass!=='solid',
    opacity:pass==='skin'?.12:1,
    depthWrite:pass==='solid',
   });
   if(pass!=='skin')m.defines={...m.defines,[pass==='solid'?'SOLID_PASS':'FADED_PASS']:''};
   m.onBeforeCompile=shader=>{
    shader.uniforms.partState={value:partTexture};shader.uniforms.selectionState={value:selectionTexture};shader.uniforms.stateWidth={value:width};shader.uniforms.askColor=askColor;shader.uniforms.askGlow=askGlow;
    shader.vertexShader='attribute float partIndex; uniform sampler2D partState; uniform sampler2D selectionState; uniform float stateWidth; varying float partVisible; varying vec3 partMark;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); transformed += state.xyz; partVisible = state.w; partMark = texture2D(selectionState, stateUv).rgb;');
    shader.fragmentShader='varying float partVisible; varying vec3 partMark; uniform vec3 askColor; uniform float askGlow;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (partVisible < 0.5) discard;\n#ifdef SOLID_PASS\nif (partMark.b > 0.002) discard;\n#endif\n#ifdef FADED_PASS\nif (partMark.b <= 0.002) discard;\n#endif');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif (partMark.r > 0.875) { diffuseColor.rgb = mix(diffuseColor.rgb, askColor, 0.94); totalEmissiveRadiance += askColor * askGlow; }\nelse if (partMark.r > 0.625) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.5, 0.1), 0.88);\nelse if (partMark.r > 0.375) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.02, 0.02), 0.88);\nelse if (partMark.r > 0.125) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.42, 0.46), 0.82);\nelse if (partMark.g > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.5, 0.95), 0.6);\nif (partMark.b > 0.002) diffuseColor.a *= partMark.b;');
   };materials.push(m);return m;
  };
  const mats=new Map(SYSTEMS.map(s=>[s.id as string,materialFor(s.id,s.id==='integumentary'?'skin':'solid')]));
  const fadedMats=new Map(SYSTEMS.filter(s=>s.id!=='integumentary').map(s=>[s.id as string,materialFor(s.id,'faded')]));
  const systemMeshes=new Map<string,{solid:T.Mesh[];faded:T.Mesh[]}>();
  // Double-sided, so thin sheets can be clicked from behind too.
  const pickMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
  let loaded=0;
  const loadChunk=async(ci:number)=>{
   const chunk=atlas.chunks[ci],compressed=!!chunk.gzip&&typeof DecompressionStream!=='undefined';const response=await fetch(compressed?chunk.gzip!:chunk.url,{signal:abort.signal});const buffer=await decodeModelResponse(response,chunk.bytes,compressed);if(disposed)return;
   const groups=new Map<string,T.BufferGeometry[]>();
   atlas.parts.forEach((p,i)=>{
    if(p.chunk!==ci)return;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,p.positions,p.vertexCount*3),3));
    g.setAttribute('normal',new T.BufferAttribute(new Int16Array(buffer,p.normals,p.vertexCount*3),3,true));g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,p.indices,p.indexCount),1));
    g.boundingBox=bounds[i].clone();g.computeBoundingSphere();const pick=new T.Mesh(g,pickMaterial);pick.matrixAutoUpdate=false;pickers[i]=pick;geometries.push(g);
    g.setAttribute('partIndex',new T.BufferAttribute(new Float32Array(p.vertexCount).fill(i),1));
    const list=groups.get(p.system)??[];list.push(g);groups.set(p.system,list);
   });
   groups.forEach((gs,system)=>{
    const geometry=mergeGeometries(gs,false);if(!geometry)throw new Error('Could not assemble anatomy geometry.');geometries.push(geometry);
    const list=systemMeshes.get(system)??{solid:[],faded:[]};systemMeshes.set(system,list);
    const mesh=new T.Mesh(geometry,mats.get(system));mesh.frustumCulled=false;scene.add(mesh);list.solid.push(mesh);
    const fadedMat=fadedMats.get(system);
    if(fadedMat){const faded=new T.Mesh(geometry,fadedMat);faded.frustumCulled=false;faded.visible=false;scene.add(faded);list.faded.push(faded);}
   });
   lastState=null;loaded++;onProgress(Math.round(loaded/atlas.chunks.length*100));dirty=true;
  };
  (async()=>{try{let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<atlas.chunks.length){const i=cursor++;await loadChunk(i);}}));if(!disposed){ready=true;dirty=true;}}catch(e){if(!disposed)onError(e instanceof Error?e.message:'Could not load the anatomy.');}})();

  /** The rectangle of the viewport that panels leave uncovered, in CSS pixels. */
  const freeArea=(s:SceneState)=>{
   const w=el.clientWidth,h=el.clientHeight,mobile=w<768,landscape=w>h&&h<=600;
   const rect=(query:string)=>{const r=document.querySelector(query)?.getBoundingClientRect();return r&&r.width>0?r:null;};
   let left=20,right=w-20,top=mobile?175:110,bottom=h-170;
   if(s.studyOpen){
    const panel=rect('.study-panel'),controls=rect('.view-controls'),header=rect('.identity');
    const stacked=controls&&controls.width>controls.height;
    if(panel&&panel.width>w*.7){
     top=(controls?.bottom??header?.bottom??80)+10;bottom=panel.top-14;
    }else if(panel){
     right=(controls&&!stacked?controls.left:panel.left)-16;
     left=(rect('.layers-panel')?.right??0)+20;
     top=w<1200?Math.max(header?.bottom??80,stacked?controls.bottom:0)+10:36;bottom=h-40;
    }
   }else if(s.inspectorOpen){
    if(landscape){right=w-335;top=100;bottom=h-125;}
    else if(mobile){const sheet=rect('.detail-sheet'),header=rect('.identity');top=(header?.bottom??94)+16;bottom=(sheet?.top??h*.58-139)-16;}
    else{right=w-395;left=w>1100?285:25;}
   }
   const banner=rect('.quiz-banner');if(banner)top=Math.max(top,banner.bottom+12);
   return {left,right,top,bottom,width:Math.max(150,right-left),height:Math.max(40,bottom-top)};
  };
  /** Centres the picture on the free area instead of behind the panels. */
  const centreOnFreeArea=(area:ReturnType<typeof freeArea>)=>{
   const w=el.clientWidth,h=el.clientHeight;
   camera.setViewOffset(w,h,w/2-(area.left+area.right)/2,h/2-(area.top+area.bottom)/2,w,h);
  };
  const viewDirection=(view:string)=>
   view==='front'?new T.Vector3(0,.02,1):
   view==='back'?new T.Vector3(0,.02,-1):
   view==='side'?new T.Vector3(1,.02,0):
   view==='right'?new T.Vector3(-1,.02,0):
   view==='top'?new T.Vector3(0,1,.08).normalize():
   view==='bottom'?new T.Vector3(0,-1,.08).normalize():
   new T.Vector3(.35,.06,1).normalize();
  // Re-aims the angle chosen by fit() at one point.
  const focusOn=(focus:NonNullable<SceneState['focusPoint']>)=>{
   const direction=camGoalPos.clone().sub(camGoalTarget).normalize();
   const area=freeArea(latest.current);
   camGoalTarget.copy(anchorPosition(focus.anchor));
   camGoalPos.copy(camGoalTarget).addScaledVector(direction,focus.distance*Math.max(1,.62*el.clientHeight/area.height));
   flyActive=true;dirty=true;
  };
  const fit=(view:string,extent=0,instant=false)=>{
   const mobile=el.clientWidth<768,study=latest.current.studyOpen?freeArea(latest.current):null,normalDistance=study?Math.max(1.86*el.clientHeight/study.height,.86*el.clientWidth/study.width/camera.aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))):mobile?Math.max(4.5,1.8*el.clientHeight/Math.max(160,el.clientHeight-(el.clientWidth>el.clientHeight?262:350))/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))):4.2;
   const reservedHeight=mobile?350:270;const availableAspect=Math.max(.35,(el.clientWidth-(mobile?40:340))/Math.max(160,el.clientHeight-reservedHeight));const atlasDistance=Math.max(packingHeight,packingWidth/availableAspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))*(el.clientHeight/Math.max(160,el.clientHeight-reservedHeight))*1.08;
   const distance=T.MathUtils.lerp(normalDistance,Math.max(.2,atlasDistance),extent);if(extent>.8)view='front';
   const direction=viewDirection(view);
   camGoalTarget.set(extent>.1&&el.clientWidth>767?-packingWidth*.12:0,extent>.1||mobile||study?.85:.68,0);
   camGoalPos.copy(camGoalTarget).addScaledVector(direction,distance);
   if(instant){
    controls.target.copy(camGoalTarget);
    camera.position.copy(camGoalPos);
    controls.update();
    flyActive=false;
   }else{
    flyActive=true;
   }
   dirty=true;
  };
  /** Frames the current view, then the active lesion or pathway station if there is one. */
  const reframe=(view:string,extent:number,instant=false)=>{
   const s=latest.current;
   if(!s.isolate){if(s.studyOpen)centreOnFreeArea(freeArea(s));else camera.clearViewOffset();}
   fit(view,extent,instant);
   if(s.focusPoint&&s.explode<.05&&!s.isolate)focusOn(s.focusPoint);
  };
  /** Where the camera goes to fill the free area with a box. Without a view it keeps looking from the current side. */
  const placement=(box:T.Box3,view:View|null)=>{
   const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),area=freeArea(latest.current);
   const sideways=view==='side'||view==='right',vertical=view==='top'||view==='bottom';
   const distance=Math.max(.07,Math.max((vertical?size.z:size.y)*el.clientHeight/area.height,(sideways?size.z:size.x)*el.clientWidth/area.width/camera.aspect,sideways?size.x:vertical?size.y:size.z)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))*1.35);
   const direction=view===null?camera.position.clone().sub(controls.target).normalize():view==='three-quarter'?new T.Vector3(.2,.1,1).normalize():viewDirection(view).normalize();
   return {area,center,distance,position:center.clone().addScaledVector(direction,distance)};
  };
  const flyTo=(box:T.Box3,view:View|null)=>{
   const {area,center,distance,position}=placement(box,view);
   centreOnFreeArea(area);controls.maxDistance=Math.max(40,distance*2);camGoalTarget.copy(center);camGoalPos.copy(position);flyActive=true;dirty=true;
  };

  // Exam questions
  let quizKey='',quizBox:T.Box3|null=null,quizAim:View|null=null,quizFaded=false,hovered=-1,revealed=false,plannedAt=0;
  const lifted=new Set<number>(),backdrop=new Set<number>(),answer=new Set<number>();
  const indexOf=(ids:string[])=>ids.flatMap(id=>partIndex.get(id)??[]);
  const boxOf=(ids:Iterable<number>)=>{const box=new T.Box3();for(const i of ids)box.union(bounds[i]);return box;};
  /**
   * Picks the part of the pool to frame. For finding, the picture stays wide and off-centre, so a small target can
   * be clicked without its place being given away. For naming, it closes in on the highlighted structure.
   */
  const quizFrame=(pool:T.Box3,target:T.Box3,find:boolean,seed:string)=>{
   const size=pool.getSize(new T.Vector3()),want=target.getSize(new T.Vector3()),centre=target.getCenter(new T.Vector3());
   const widest=Math.max(size.x,size.y,size.z);
   const frame=T.MathUtils.clamp((find?14:3.5)*Math.max(want.x,want.y,want.z),(find?.4:.2)*widest,widest);
   if(frame>=widest)return pool;
   let hash=7;for(const c of seed)hash=(hash*31+c.charCodeAt(0))%9973;
   const half=new T.Vector3();
   (['x','y','z'] as const).forEach((axis,k)=>{
    half[axis]=Math.min(size[axis],frame)/2;
    const shift=find?((hash>>k*3)%7-3)/3*half[axis]*.45:0;
    const low=pool.min[axis]+half[axis],high=pool.max[axis]-half[axis];
    centre[axis]=low>high?(low+high)/2:T.MathUtils.clamp(centre[axis]+shift,low,high);
   });
   return new T.Box3(centre.clone().sub(half),centre.clone().add(half));
  };
  const startQuestion=(quiz:NonNullable<SceneState['quiz']>,poolIds:string[])=>{
   const pool=indexOf(poolIds),target=indexOf(quiz.elements),poolBox=boxOf(pool);
   quizKey=quiz.key;lifted.clear();backdrop.clear();answer.clear();revealed=false;
   target.forEach(i=>answer.add(i));indexOf(quiz.backdrop).forEach(i=>backdrop.add(i));
   quizBox=quiz.aim||!quiz.find?quizFrame(poolBox,boxOf(target),quiz.find,quiz.key):poolBox;
   const plan=planView(pickers,bounds,pool,target,view=>placement(quizBox!,view).position);
   // For naming, a deep structure is shown through faded neighbours. For finding, the pieces covering it are hidden.
   quizFaded=!quiz.find&&(plan.hide.length>0||plan.seen<.35);
   if(quiz.find)plan.hide.forEach(i=>lifted.add(i));
   quizAim=quiz.aim||!quiz.find?plan.view:null;plannedAt=performance.now();
   quizView.current?.(quizAim??latest.current.view,lifted.size);
  };
  const setHovered=(index:number)=>{
   if(index===hovered)return;
   if(hovered>=0)selectedData[hovered*4+1]=0;
   if(index>=0)selectedData[index*4+1]=255;
   hovered=index;selectionTexture.needsUpdate=true;dirty=true;
  };
  const sideMarks=(['right','left'] as const).map(side=>{const mark=document.createElement('div');mark.className='side-mark';mark.textContent=`Body’s ${side}`;mark.hidden=true;el.appendChild(mark);return mark;});
  /** Shows which side of the picture is the body's left and right, except when they line up in a side view. */
  const renderSideMarks=(s:SceneState)=>{
   if(!s.quiz||!quizBox){sideMarks.forEach(m=>{m.hidden=true;});return;}
   const area=freeArea(s),centre=quizBox.getCenter(new T.Vector3()),reach=.1*camera.position.distanceTo(centre);
   const xs=[-1,1].map(d=>(projected.copy(centre).setX(centre.x+d*reach).project(camera).x+1)*el.clientWidth/2);
   const spread=xs[1]-xs[0],flat=Math.abs(spread)<reach*300;
   sideMarks.forEach((mark,k)=>{
    mark.hidden=flat;
    const atRight=(k===1)===(spread>0);
    mark.style.left=`${atRight?area.right:area.left}px`;mark.style.top=`${area.bottom}px`;mark.style.transform=`translate(${atRight?'-100%':'0'},-100%)`;
   });
  };
  const resize=()=>{layoutKey='';lastState=null;renderer.setPixelRatio(Math.min(devicePixelRatio,el.clientWidth<768||el.clientHeight<600?1.5:2));camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);renderer.getDrawingBufferSize(outlineView.value);outlineGrow.value=2.6*renderer.getPixelRatio();if(!latest.current.quiz)reframe(latest.current.view,amount,true);dirty=true;};const observer=new ResizeObserver(resize);observer.observe(el);
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),tap=new PointerTap(),worldBox=new T.Box3(),hitPoint=new T.Vector3();

  const pickHit=(clientX:number,clientY:number):{index:number;point:T.Vector3|null}=>{
   const rect=renderer.domElement.getBoundingClientRect();
   pointer.set((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);
   raycaster.setFromCamera(pointer,camera);
   let nearest=Infinity,found=-1;
   let bestPt:T.Vector3|null=null;
   const hasSolid=atlas.parts.some((p,i)=>p.system!=='integumentary'&&data[i*4+3]>.5);
   pickers.forEach((mesh,i)=>{
    if(!mesh||data[i*4+3]<.5||backdrop.has(i)||(hasSolid&&atlas.parts[i].system==='integumentary'))return;
    worldBox.copy(bounds[i]).translate(mesh.position);
    if(!raycaster.ray.intersectBox(worldBox,hitPoint))return;
    const hits=raycaster.intersectObject(mesh,false);
    if(hits[0]&&hits[0].distance<nearest){nearest=hits[0].distance;found=i;bestPt=hits[0].point.clone();}
   });
   return {index:found,point:bestPt};
  };

  /** Looks in a ring around the pointer, so near misses on thin pieces still count. */
  const pickNear=(x:number,y:number,radius:number,accept:(i:number)=>boolean)=>{
   for(const r of [radius*.4,radius*.7,radius])for(let k=0;k<8;k++){
    const i=pickHit(x+Math.cos(k*Math.PI/4)*r,y+Math.sin(k*Math.PI/4)*r).index;
    if(i>=0&&accept(i))return i;
   }
   return -1;
  };
  const down=(e:PointerEvent)=>{hover.hidden=true;tap.down(e.pointerId,e.clientX,e.clientY,e.pointerType==='touch'?12:5);};
  const move=(e:PointerEvent)=>{
   tap.move(e.pointerId,e.clientX,e.clientY);
   if(e.buttons||e.pointerType==='touch'||!ready){hover.hidden=true;setHovered(-1);return;}
   const rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   let index=-1;
   if(amount>=.5){
    index=findTarget(x,y,12);
   }else{
    const now=performance.now();
    if(now-lastHoverCheck<65)return;
    lastHoverCheck=now;
    index=pickHit(e.clientX,e.clientY).index;
   }
   // While looking for a structure, the piece under the pointer lights up but is not named.
   if(latest.current.concealNames&&latest.current.quiz?.find){
    if(index<0)index=pickNear(e.clientX,e.clientY,6,()=>true);
    setHovered(index);hover.hidden=true;renderer.domElement.style.cursor=index<0?'grab':'pointer';return;
   }
   setHovered(-1);
   if(latest.current.concealNames)index=-1;
   hover.hidden=index<0;
   renderer.domElement.style.cursor=latest.current.measureMode?'crosshair':(index<0?'grab':'pointer');
   if(index>=0){
    hover.textContent=latest.current.measureMode?`Measure: ${atlas.parts[index].name}`:atlas.parts[index].name;
    hover.style.left=`${Math.max(8,Math.min(x+14,el.clientWidth-260))}px`;
    hover.style.top=`${Math.max(8,Math.min(y+18,el.clientHeight-55))}px`;
   }
  };
  const cancel=(e:PointerEvent)=>tap.cancel(e.pointerId);
  const leave=()=>{hover.hidden=true;setHovered(-1);};
  const up=(e:PointerEvent)=>{
   const validTap=tap.up(e.pointerId,e.clientX,e.clientY);if(!validTap||!ready)return;
   const rect=renderer.domElement.getBoundingClientRect();
   const hit=pickHit(e.clientX,e.clientY);
   if(latest.current.measureMode){
    if(hit.point){
     if(caliperPts.length>=2){caliperPts.length=0;}
     caliperPts.push(hit.point);
     pinA.visible=caliperPts.length>=1;
     if(caliperPts[0])pinA.position.copy(caliperPts[0]);
     pinB.visible=caliperPts.length>=2;
     if(caliperPts[1]){
      pinB.position.copy(caliperPts[1]);
      caliperLineGeo.setFromPoints([caliperPts[0],caliperPts[1]]);
      caliperLine.visible=true;
     }else{
      caliperLine.visible=false;
     }
     dirty=true;
    }
    return;
   }
   let found=hit.index;
   const quiz=latest.current.quiz;
   if(quiz?.find&&latest.current.concealNames){
    const touch=e.pointerType==='touch';
    if(!answer.has(found)){
     const near=pickNear(e.clientX,e.clientY,quiz.slack+(touch?8:0),i=>answer.has(i));
     // A mouse click on empty space counts for the piece that was lit up. A tap that hits nothing costs nothing.
     if(near>=0)found=near;else if(found<0&&!touch)found=hovered;
    }
   }
   if(found<0&&amount>.45)found=findTarget(e.clientX-rect.left,e.clientY-rect.top,e.pointerType==='touch'?24:16);
   if(found>=0){hover.hidden=true;select.current(atlas.parts[found].id);}
  };
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('pointerleave',leave);

  const renderCaliperBadge=(s:SceneState)=>{
   if(!s.measureMode||caliperPts.length<2){
    caliperBadge.hidden=true;
    return;
   }
   const mid=caliperPts[0].clone().add(caliperPts[1]).multiplyScalar(.5).project(camera);
   if(mid.z<-1||mid.z>1){caliperBadge.hidden=true;return;}
   const distM=caliperPts[0].distanceTo(caliperPts[1]);
   const cm=(distM*100).toFixed(2);
   const mm=Math.round(distM*1000);
   caliperBadge.textContent=`${cm} cm (${mm} mm)`;
   caliperBadge.style.left=`${(mid.x+1)*el.clientWidth/2}px`;
   caliperBadge.style.top=`${(1-mid.y)*el.clientHeight/2}px`;
   caliperBadge.hidden=false;
  };

  const landmarks=['brain','heart','liver','stomach','left kidney','right kidney','trachea','spleen','pancreas','aorta','diaphragm','urinary bladder','left femur'].flatMap(name=>{
   const c=atlas.concepts.find(c=>c.name.toLowerCase()===name);
   return c?[{id:c.id,name:name.charAt(0).toUpperCase()+name.slice(1),parts:c.elements.flatMap(id=>partIndex.get(id)??[])}]:[];
  });
  const renderCallouts=(s:SceneState)=>{
   calloutSvg.innerHTML='';
   calloutLabelsHost.innerHTML='';
   if(!s.showLabels||s.concealNames)return;
   const w=el.clientWidth,h=el.clientHeight;
   calloutSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
   // Middle of the visible pieces, so organs made of many pieces get one label.
   const middle=(ids:Iterable<number>)=>{
    const lo=new T.Vector3(Infinity,Infinity,Infinity),hi=new T.Vector3(-Infinity,-Infinity,-Infinity),v=new T.Vector3();
    for(const i of ids){
     if(!(data[i*4+3]>.5))continue;
     for(const corner of atlas.parts[i].bounds){v.set(corner[0]+data[i*4],corner[1]+data[i*4+1],corner[2]+data[i*4+2]);lo.min(v);hi.max(v);}
    }
    return lo.x===Infinity?null:lo.add(hi).multiplyScalar(.5);
   };
   const items:{id:string;name:string;ax:number;ay:number}[]=[],seenNames=new Set<string>();
   const add=(id:string,name:string,point:T.Vector3|null)=>{
    if(!point||seenNames.has(name))return;
    projected.copy(point).project(camera);
    if(projected.z<-1||projected.z>1)return;
    const ax=(projected.x+1)*w/2,ay=(1-projected.y)*h/2;
    if(ax<20||ax>w-20||ay<60||ay>h-90)return;
    seenNames.add(name);items.push({id,name,ax,ay});
   };
   if(s.selected.length>0){
    const chosen=new Set(s.selected);
    atlas.parts.forEach((p,i)=>{if(items.length<10&&chosen.has(p.id))add(p.id,p.name,middle([i]));});
   }else for(const mark of landmarks.slice(0,w<768?6:landmarks.length))add(mark.id,mark.name,middle(mark.parts));
   // Placing labels from top to bottom keeps their lines from crossing.
   items.sort((a,b)=>a.ay-b.ay);
   const placedBoxes:{x:number;y:number}[]=[],lw=150,lh=26;
   for(const {id,name,ax,ay} of items){
    const rightSide=ax>=w*0.5,lx=rightSide?Math.min(w-170,ax+48):Math.max(18,ax-198);
    let ly=Math.max(78,Math.min(h-115,ay-14));
    for(let tries=0;tries<12&&placedBoxes.some(b=>Math.abs(lx-b.x)<=lw&&Math.abs(ly-b.y)<=lh);tries++)ly+=30;
    placedBoxes.push({x:lx,y:ly});
    const line=document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1',`${ax}`);line.setAttribute('y1',`${ay}`);
    line.setAttribute('x2',`${rightSide?lx:lx+lw}`);line.setAttribute('y2',`${ly+12}`);
    line.setAttribute('class','callout-line');
    calloutSvg.appendChild(line);
    const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
    dot.setAttribute('cx',`${ax}`);dot.setAttribute('cy',`${ay}`);dot.setAttribute('r','3');
    dot.setAttribute('class','callout-dot');
    calloutSvg.appendChild(dot);
    const pill=document.createElement('button');
    pill.type='button';
    pill.className='callout-pill';
    pill.textContent=name;
    if(rightSide)pill.style.left=`${lx}px`;else pill.style.right=`${w-lx-lw}px`;
    pill.style.top=`${ly}px`;
    pill.onclick=()=>select.current(id);
    calloutLabelsHost.appendChild(pill);
   }
  };

  const clock=new T.Clock();let lastExtent=-1;
  const animate=()=>{
   if(disposed)return;frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.1),s=latest.current;
   const theme=s.theme??'dark';
   if(theme!==lastTheme){
    if(theme==='dark'){
     renderer.setClearColor('#0b1119');
     hemi.color.setHex(0xe2eeff);hemi.groundColor.setHex(0x1f2a37);hemi.intensity=1.08;
     groundMat.color.setHex(0x0d151e);platformMat.color.setHex(0x15202b);ringMat.color.setHex(0x38bdf8);
     askColor.value.setRGB(.02,.62,1);askGlow.value=.42;outlineTint.ask.value.setRGB(.15,.81,1);outlineTint.right.value.setRGB(.2,.86,.47);
    }else{
     renderer.setClearColor('#f2f3f3');
     hemi.color.setHex(0xffffff);hemi.groundColor.setHex(0xa7acb2);hemi.intensity=1.05;
     groundMat.color.setHex(0xd5d9dc);platformMat.color.setHex(0xeeeeec);ringMat.color.setHex(0x8c969f);
     askColor.value.setRGB(0,.2,.9);askGlow.value=.18;outlineTint.ask.value.setRGB(0,.42,.95);outlineTint.right.value.setRGB(.03,.5,.2);
    }
    lastTheme=theme;dirty=true;
   }
   if(!s.measureMode&&caliperPts.length>0){
    caliperPts.length=0;pinA.visible=false;pinB.visible=false;caliperLine.visible=false;caliperBadge.hidden=true;dirty=true;
   }
   const changed=lastState?.visible!==s.visible||lastState?.selected!==s.selected||lastState?.isolate!==s.isolate||lastState?.ghost!==s.ghost||lastState?.hiddenIds!==s.hiddenIds||lastState?.showLabels!==s.showLabels||lastState?.concealNames!==s.concealNames||lastState?.quiz!==s.quiz||lastState?.marks!==s.marks;
   const moving=Math.abs(amount-s.explode)>.0001;
   const quiz=s.quiz??null;
   let replanned=false;
   if(!quiz&&quizKey){quizKey='';quizBox=null;quizAim=null;quizFaded=false;lifted.clear();backdrop.clear();answer.clear();setHovered(-1);replanned=true;}
   if(quiz&&quiz.key!==quizKey&&ready&&!moving){startQuestion(quiz,s.selected);replanned=true;}
   const clipKey=`${s.clipping?.sagittal??''}|${s.clipping?.coronal??''}|${s.clipping?.transverse??''}`;
   if(clipKey!==lastClipKey){
    const activePlanes:T.Plane[]=[];
    if(s.clipping?.sagittal!=null){sagittalPlane.constant=s.clipping.sagittal;activePlanes.push(sagittalPlane);sagittalGuide.position.x=s.clipping.sagittal;sagittalGuide.visible=true;}else{sagittalGuide.visible=false;}
    if(s.clipping?.coronal!=null){coronalPlane.constant=s.clipping.coronal;activePlanes.push(coronalPlane);coronalGuide.position.z=s.clipping.coronal;coronalGuide.visible=true;}else{coronalGuide.visible=false;}
    if(s.clipping?.transverse!=null){transversePlane.constant=s.clipping.transverse;activePlanes.push(transversePlane);transverseGuide.position.y=s.clipping.transverse;transverseGuide.visible=true;}else{transverseGuide.visible=false;}
    renderer.clippingPlanes=activePlanes;
    lastClipKey=clipKey;dirty=true;
   }
   if(moving){amount=T.MathUtils.damp(amount,s.explode,8,dt);dirty=true;}
   if(changed||replanned||moving||lastExtent<0){
    const visible=new Set(s.visible),selection=new Set(s.selected),hidden=new Set(s.hiddenIds??[]),right=new Set(s.marks?.right),wrong=new Set(s.marks?.wrong);
    const faded=quiz?Boolean(s.marks?.reveal)||quizFaded:Boolean(s.ghost)&&s.selected.length>0&&!s.isolate,solidSystems=new Set<string>(),fadedSystems=new Set<string>(),outlined:[number,'ask'|'right'][]=[];
    const visibleParts=atlas.parts.filter(p=>!hidden.has(p.id)&&(s.isolate?selection.has(p.id):visible.has(p.system)||selection.has(p.id)));
    const nextLayoutKey=visibleParts.map(p=>p.id).join(',')+':'+camera.aspect.toFixed(3);
    if(nextLayoutKey!==layoutKey){const layout=createExplosionLayout(visibleParts,camera.aspect);packingWidth=layout.width;packingHeight=layout.height;atlas.parts.forEach((p,i)=>{const cell=layout.cells.get(p.id);offsets[i]=cell?new T.Vector3(cell.x,cell.y+.85,0):centers[i].clone();});layoutKey=nextLayoutKey;if(amount>.05&&!s.isolate)reframe(s.view,Math.max(0,(amount-.3)/.7),true);}
    atlas.parts.forEach((p,i)=>{
     const c=centers[i],destination=offsets[i];let dx=0,dy=0,dz=0;
     if(amount<=.45){const t=amount/.45;const group=SYSTEMS.findIndex(sys=>sys.id===p.system);const angle=group/SYSTEMS.length*Math.PI*2;dx=Math.sin(angle)*t*.48;dy=(c.y-.85)*t*.28;dz=Math.cos(angle)*t*.48;}
     else {const t=(amount-.45)/.55,group=SYSTEMS.findIndex(sys=>sys.id===p.system),angle=group/SYSTEMS.length*Math.PI*2;dx=T.MathUtils.lerp(Math.sin(angle)*.48,destination.x-c.x,t);dy=T.MathUtils.lerp((c.y-.85)*.28,destination.y-c.y,t);dz=T.MathUtils.lerp(Math.cos(angle)*.48,-c.z,t);}
     const selected=selection.has(p.id);
     const bone=backdrop.has(i),marked=right.has(p.id)||wrong.has(p.id);
     const isShown=!hidden.has(p.id)&&(bone||marked||!lifted.has(i)&&(s.isolate?selected:visible.has(p.system)||selected));
     const mark=right.has(p.id)?3:wrong.has(p.id)?2:quiz?(!quiz.find&&answer.has(i)?4:0):selected&&!s.isolate?1:0;
     // Bones behind a naming question are fainter, so a thin highlighted structure is not lost against them. When they
     // are there to show where a covered structure lies, its neighbours step back, or the layers add up to a haze.
     const opacity=mark?0:bone?(faded?.1:quiz&&!quiz.find?.2:.26):faded?(quiz&&!quiz.find&&backdrop.size?.07:.13):0;
     if(isShown)(opacity?fadedSystems:solidSystems).add(p.system);
     if(isShown&&mark>=3)outlined.push([i,mark===4?'ask':'right']);
     data.set([dx,dy,dz,isShown?1:0],i*4);selectedData[i*4]=Math.round(mark*63.75);selectedData[i*4+2]=Math.round(opacity*255);
     markerPositions.set(isShown?[c.x+dx,c.y+dy,c.z+dz]:[10000,10000,10000],i*3);const mesh=pickers[i];if(mesh){mesh.position.set(dx,dy,dz);mesh.updateMatrix();mesh.updateMatrixWorld(true);}
    });
    // Each system is drawn only in the passes it has pieces for.
    systemMeshes.forEach((list,system)=>{
     const anySolid=solidSystems.has(system),anyFaded=fadedSystems.has(system);
     list.solid.forEach(m=>{m.visible=anySolid||(anyFaded&&list.faded.length===0);});
     list.faded.forEach(m=>{m.visible=anyFaded;});
    });
    syncOutlines(outlined);
    partTexture.needsUpdate=true;selectionTexture.needsUpdate=true;markerGeometry.attributes.position.needsUpdate=true;lastState=s;lastExtent=amount;dirty=true;
   }
   const pathwayKey=amount.toFixed(3);
   if(s.pathwayRoutes!==lastRoutes||pathwayKey!==lastPathwayKey){
    rebuildPathway(s.pathwayRoutes);lastRoutes=s.pathwayRoutes;lastPathwayKey=pathwayKey;dirty=true;
   }
   if(pathwayBeads.length>0&&(dirty||!reducedMotion)){
    if(!reducedMotion)pathwayTravel+=dt*.09;
    for(const b of pathwayBeads)b.curve.getPointAt((pathwayTravel/b.length+b.offset)%1,b.mesh.position);
    dirty=true;
   }
   const lesionKey=s.lesionPoint?`${s.lesionPoint.at.join(',')}@${amount.toFixed(3)}`:'';
   if(lesionKey!==lastLesionKey){
    lesionGroup.visible=Boolean(s.lesionPoint);
    if(s.lesionPoint)lesionGroup.position.copy(anchorPosition(s.lesionPoint));
    lastLesionKey=lesionKey;dirty=true;
   }
   if(lesionGroup.visible){
    if(!reducedMotion){lesionPulse=(lesionPulse+dt*.7)%1;dirty=true;}
    lesionHalo1.quaternion.copy(camera.quaternion);
    lesionHalo2.quaternion.copy(camera.quaternion);
    // Keep the beacon a readable, constant size on screen at any zoom.
    lesionGroup.scale.setScalar(camera.position.distanceTo(lesionGroup.position)*.55);
    lesionCore.scale.setScalar(.92+Math.sin(lesionPulse*Math.PI*2)*.18);
    const p2=(lesionPulse+.5)%1;
    lesionHalo1.scale.setScalar(1+lesionPulse*2.6);lesionHaloMat1.opacity=(1-lesionPulse)*.78;
    lesionHalo2.scale.setScalar(1+p2*2.6);lesionHaloMat2.opacity=(1-p2)*.78;
   }
   const studyOpen=Boolean(s.studyOpen);
   if(s.view!==lastView||s.reset!==lastReset||studyOpen!==lastStudyOpen){if(!quiz)reframe(s.view,amount,lastReset<0);lastView=s.view;lastReset=s.reset;lastStudyOpen=studyOpen;}
   if(moving&&!s.isolate)reframe(amount>.5?'front':s.view,Math.max(0,(amount-.3)/.7),true);
   if(quizAim===s.view||performance.now()-plannedAt>600)quizAim=null;
   const isolateKey=s.isolate?[s.selected.join(','),s.view,s.reset,s.inspectorOpen,studyOpen,camera.aspect,quizKey].join(':'):'';
   // A new question waits for its side of the body to be chosen, so the camera moves only once.
   const waiting=Boolean(quiz)&&ready&&(quiz!.key!==quizKey||quizAim!==null);
   if(!waiting&&(isolateKey!==lastIsolate||(s.isolate&&moving))){
    if(s.isolate){
     const box=quiz&&quizBox?quizBox:new T.Box3();
     if(box!==quizBox){const chosen=new Set(s.selected);atlas.parts.forEach((p,i)=>{if(chosen.has(p.id))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
     if(!box.isEmpty())flyTo(box,s.view);
    }else if(lastIsolate)reframe(s.view,amount);
    lastIsolate=isolateKey;
   }
   if(s.marks?.reveal&&!revealed&&!waiting&&answer.size){
    // Bring the answer into the picture if it has been zoomed or turned out of it.
    revealed=true;
    const area=freeArea(s),box=boxOf(answer);projected.copy(box.getCenter(new T.Vector3())).project(camera);
    const x=(projected.x+1)*el.clientWidth/2,y=(1-projected.y)*el.clientHeight/2;
    if(quizBox&&(projected.z>1||x<area.left||x>area.right||y<area.top||y>area.bottom))flyTo(quizBox,null);
   }
   if(flyActive){
    camera.position.x=T.MathUtils.damp(camera.position.x,camGoalPos.x,7.5,dt);
    camera.position.y=T.MathUtils.damp(camera.position.y,camGoalPos.y,7.5,dt);
    camera.position.z=T.MathUtils.damp(camera.position.z,camGoalPos.z,7.5,dt);
    controls.target.x=T.MathUtils.damp(controls.target.x,camGoalTarget.x,7.5,dt);
    controls.target.y=T.MathUtils.damp(controls.target.y,camGoalTarget.y,7.5,dt);
    controls.target.z=T.MathUtils.damp(controls.target.z,camGoalTarget.z,7.5,dt);
    if(camera.position.distanceToSquared(camGoalPos)<.00005&&controls.target.distanceToSquared(camGoalTarget)<.00005){
     camera.position.copy(camGoalPos);
     controls.target.copy(camGoalTarget);
     flyActive=false;
    }
    dirty=true;
   }
   if((s.snapshotSeq??0)!==lastSnapshotSeq){
    lastSnapshotSeq=s.snapshotSeq??0;
    renderer.render(scene,camera);
    try{
     const link=document.createElement('a');
     link.download=`human-atlas-${Date.now()}.png`;
     link.href=renderer.domElement.toDataURL('image/png');
     link.click();
    }catch{}
   }
   controls.enableRotate=amount<.8;controls.mouseButtons.LEFT=amount<.8?T.MOUSE.ROTATE:T.MOUSE.PAN;controls.touches.ONE=amount<.8?T.TOUCH.ROTATE:T.TOUCH.PAN;ground.visible=platform.visible=ring.visible=innerRing.visible=amount<.5&&!s.isolate&&!s.focusPoint;markers.visible=amount>.75;controls.autoRotate=s.rotate&&!s.isolate&&amount<.4;controls.autoRotateSpeed=.65;controls.update();if(controls.autoRotate)dirty=true;
   if(dirty){renderer.render(scene,camera);renderCallouts(s);renderCaliperBadge(s);renderSideMarks(s);targets=[];if(amount>.45){const hasSolid=atlas.parts.some((p,i)=>p.system!=='integumentary'&&data[i*4+3]>.5);atlas.parts.forEach((p,i)=>{if(data[i*4+3]<.5||(hasSolid&&p.system==='integumentary'))return;let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;for(let corner=0;corner<8;corner++){projected.set(p.bounds[(corner&1)?1:0][0]+data[i*4],p.bounds[(corner&2)?1:0][1]+data[i*4+1],p.bounds[(corner&4)?1:0][2]+data[i*4+2]).project(camera);const x=(projected.x+1)*el.clientWidth/2,y=(1-projected.y)*el.clientHeight/2;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}projected.copy(centers[i]).add(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])).project(camera);if(projected.z<-1||projected.z>1)return;targets.push({index:i,x:(projected.x+1)*el.clientWidth/2,y:(1-projected.y)*el.clientHeight/2,left,right,top,bottom});});}dirty=false;}
  };animate();
  const contextLost=(e:Event)=>{e.preventDefault();onError('The 3D session was paused by your device. Reload to continue.');};renderer.domElement.addEventListener('webglcontextlost',contextLost);
  return()=>{disposed=true;abort.abort();cancelAnimationFrame(frame);observer.disconnect();controls.dispose();clearPathway();pathwayBeadGeo.dispose();pathwayBeadMat.dispose();pathwayStationGeo.dispose();lesionCoreGeo.dispose();lesionCoreMat.dispose();lesionHaloGeo.dispose();lesionHaloMat1.dispose();lesionHaloMat2.dispose();clearOutlines();[outlineMats.mask,outlineMats.ask.ring,outlineMats.ask.fill,outlineMats.right.ring,outlineMats.right.fill].forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.traverse(o=>{if(o instanceof T.Mesh&&!geometries.includes(o.geometry)){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});pickMaterial.dispose();sideMarks.forEach(m=>m.remove());pinGeo.dispose();pinMat.dispose();caliperLineGeo.dispose();caliperLineMat.dispose();env.dispose();partTexture.dispose();selectionTexture.dispose();markerGeometry.dispose();markerMaterial.dispose();hover.remove();caliperBadge.remove();calloutOverlay.remove();renderer.dispose();renderer.domElement.remove();};
 },[atlas]);
 return <div className="scene" ref={host}/>;
}
