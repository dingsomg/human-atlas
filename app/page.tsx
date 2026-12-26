import {flushSync} from 'react-dom';
import {registerAtlasTools} from './agent-tools';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Activity,ArrowUpRight,Bookmark,Camera,ChevronRight,Eye,EyeOff,Focus,GraduationCap,Info,Keyboard,Layers3,Moon,Pause,Plus,RotateCcw,RotateCw,Ruler,Scissors,Search,SlidersHorizontal,Sun,Tag,Trash2,Undo2,Volume2,X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Slider} from '@/components/ui/slider';
import {Switch} from '@/components/ui/switch';
import {Sheet,SheetContent,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import {Combobox,ComboboxInput,ComboboxContent,ComboboxList,ComboboxItem,ComboboxEmpty} from '@/components/ui/combobox';
import AnatomyScene from './scene';
import StudyPanel, {type StudyFocusRequest, type StudyMode} from './study-panel';
import {findSpatialNeighbors,getDossier} from './anatomy-dossier';
import {createCard,deleteSceneBookmark,getSavedScenes,getStructureNote,saveCard,saveSceneBookmark,saveStructureNote,type SavedScene} from './study-db';
import {DEFAULT_CLIPPING,DEFAULT_VISIBLE,SYSTEMS,EXPLANATIONS,explanation,type Atlas,type ClippingState,type Concept,type SceneState,type StudioTheme,type SystemId,type View} from './anatomy';

/** Model files from this number on hold the pieces adapted from Z-Anatomy. */
const Z_ANATOMY_CHUNK=15;
const THEME_KEY='human-atlas-theme';
// Storage can be blocked in private windows, so a failure just means the choice is not remembered.
const savedTheme=():StudioTheme=>{try{return localStorage.getItem(THEME_KEY)==='light'?'light':'dark';}catch{return 'dark';}};
const initial:SceneState={explode:0,visible:DEFAULT_VISIBLE,selected:[],hiddenIds:[],isolate:false,ghost:false,showLabels:false,measureMode:false,snapshotSeq:0,theme:'dark',clipping:DEFAULT_CLIPPING,pathwayRoutes:[],lesionPoint:null,focusPoint:null,quiz:null,marks:null,view:'three-quarter',rotate:false,reset:0};

function speakTerm(text:string){
 if(typeof window==='undefined'||!('speechSynthesis' in window))return;
 try{
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.rate=0.92;
  window.speechSynthesis.speak(u);
 }catch{}
}

export default function Home(){
 const detailTitle=useRef<HTMLHeadingElement>(null);
 const [atlas,setAtlas]=useState<Atlas|null>(null),[state,setState]=useState<SceneState>(()=>({...initial,theme:savedTheme()})),[progress,setProgress]=useState(0),[error,setError]=useState(''),[panel,setPanel]=useState<'layers'|'search'|'clipping'|'scenes'|'tools'|null>(null),[details,setDetails]=useState(false),[about,setAbout]=useState(false),[shortcutsOpen,setShortcutsOpen]=useState(false),[query,setQuery]=useState(''),[chosen,setChosen]=useState<Concept|null>(null);
 const [studyMode,setStudyMode]=useState<StudyMode|null>(null);
 const lastStudyMode=useRef<StudyMode>('lessons'),lastStudyFocus=useRef<StudyFocusRequest|null>(null),sceneBeforeStudy=useRef<Partial<SceneState>|null>(null);
 const [studyPick,setStudyPick]=useState<Concept|null>(null),[concealNames,setConcealNames]=useState(false);
 const [lastClickedPartId,setLastClickedPartId]=useState<string|null>(null);
 const [clickSeq,setClickSeq]=useState(0),[quizHidden,setQuizHidden]=useState(0);
 const [hideHistory,setHideHistory]=useState<string[][]>([]);
 const [noteText,setNoteText]=useState('');
 const [noteSaved,setNoteSaved]=useState(false);
 const [cardAddedToast,setCardAddedToast]=useState(false);
 const [savedScenes,setSavedScenes]=useState<SavedScene[]>([]);
 const [sceneName,setSceneName]=useState('');

 useEffect(()=>{const abort=new AbortController();setProgress(0);setError('');setAtlas(null);setChosen(null);setDetails(false);setState(s=>({...initial,theme:s.theme,visible:DEFAULT_VISIBLE,clipping:DEFAULT_CLIPPING}));fetch('/models/atlas.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error('The anatomy catalogue could not be loaded.');return r.json();}).then(data=>setAtlas(data as Atlas)).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>abort.abort();},[]);

 useEffect(()=>{getSavedScenes().then(setSavedScenes);},[]);

 useEffect(()=>{
  if(!chosen){setNoteText('');return;}
  let active=true;
  setNoteSaved(false);
  setCardAddedToast(false);
  getStructureNote(chosen.id).then(text=>{if(active)setNoteText(text);});
  return()=>{active=false;};
 },[chosen?.id]);

 const parts=useMemo(()=>new Map(atlas?.parts.map(p=>[p.id,p])),[atlas]);
 const counts=useMemo(()=>Object.fromEntries(SYSTEMS.map(s=>[s.id,atlas?.parts.filter(p=>p.system===s.id).length??0])),[atlas]);
 const activeSystems=SYSTEMS.filter(s=>counts[s.id]>0);
 const selectedParts=state.selected.map(id=>parts.get(id)).filter(p=>!!p),selected=selectedParts[0],system=SYSTEMS.find(s=>s.id===selected?.system);
 const hiddenSet=useMemo(()=>new Set(state.hiddenIds??[]),[state.hiddenIds]);
 const visibleCount=atlas?.parts.filter(p=>!hiddenSet.has(p.id)&&(state.isolate?state.selected.includes(p.id):state.visible.includes(p.system)||state.selected.includes(p.id))).length??0;

 const dossier=useMemo(()=>chosen&&selected?getDossier(chosen.name):null,[chosen,selected]);
 const neighbors=useMemo(()=>atlas&&state.selected.length>0?findSpatialNeighbors(atlas,state.selected,6):[],[atlas,state.selected]);

 const results=useMemo(()=>{if(!atlas)return[];const term=query.toLowerCase().trim();if(!term)return ['heart','brain','cerebellum','liver','stomach','spleen','pancreas','urinary bladder','trachea'].map(name=>atlas.concepts.find(c=>c.name.toLowerCase()===name)).filter((x):x is Concept=>!!x);return atlas.concepts.filter(c=>c.name.toLowerCase().includes(term)||c.id.toLowerCase().includes(term)).sort((a,b)=>a.name.length-b.name.length).slice(0,80);},[atlas,query]);

 const choose=(c:Concept)=>{setChosen(c);setState(s=>({...s,selected:c.elements,isolate:false,rotate:false}));setDetails(true);setPanel(null);};
 useEffect(()=>{if(!atlas)return;return registerAtlasTools(atlas,c=>flushSync(()=>choose(c)));},[atlas]);

 const choosePart=(id:string)=>{
  setLastClickedPartId(id);
  setClickSeq(n=>n+1);
  if(concealNames)return;
  const p=parts.get(id);
  // Labels can name a whole organ, which has its own id.
  if(!p){const c=atlas?.concepts.find(c=>c.id===id);if(c){if(studyMode)setStudyPick(c);else choose(c);}return;}
  // While studying, name the structure without disturbing the lesson.
  if(studyMode){setStudyPick({id:p.conceptId,name:p.name,elements:[id]});return;}
  setChosen({id:p.conceptId,name:p.name,elements:[id]});
  setState(s=>({...s,selected:[id],isolate:false,rotate:false}));
  setDetails(true);
  setPanel(null);
 };

 const hideSelected=()=>{
  if(state.selected.length===0||concealNames||state.quiz)return;
  const toHide=state.selected;
  setHideHistory(h=>[...h,toHide]);
  setState(s=>({...s,hiddenIds:[...(s.hiddenIds??[]),...toHide],selected:[],isolate:false}));
  setDetails(false);
 };

 const undoHide=()=>{
  setHideHistory(prev=>{
   if(prev.length===0)return prev;
   const last=prev[prev.length-1];
   const restoreSet=new Set(last);
   setState(s=>({...s,hiddenIds:(s.hiddenIds??[]).filter(id=>!restoreSet.has(id))}));
   return prev.slice(0,-1);
  });
 };

 const handleSaveNote=async()=>{
  if(!chosen)return;
  await saveStructureNote(chosen.id,noteText);
  setNoteSaved(true);
 };

 const handleQuickAddCard=async()=>{
  if(!chosen||!selected)return;
  await saveCard(createCard(chosen.id,chosen.name,selected.system,chosen.elements));
  setCardAddedToast(true);
 };

 const handleSaveScene=async()=>{
  const label=sceneName.trim()||chosen?.name||`Dissection ${savedScenes.length+1}`;
  const bookmark:SavedScene={
   id:`scene:${Date.now()}`,
   name:label,
   createdAt:Date.now(),
   visible:state.visible,
   hiddenIds:state.hiddenIds??[],
   selected:state.selected,
   isolate:state.isolate,
   ghost:Boolean(state.ghost),
   clipping:state.clipping??DEFAULT_CLIPPING,
   view:state.view,
  };
  await saveSceneBookmark(bookmark);
  setSavedScenes(await getSavedScenes());
  setSceneName('');
 };

 const handleLoadScene=(sc:SavedScene)=>{
  setState(s=>({
   ...s,
   visible:sc.visible,
   hiddenIds:sc.hiddenIds,
   selected:sc.selected,
   isolate:sc.isolate,
   ghost:sc.ghost,
   clipping:sc.clipping,
   pathwayRoutes:[],
   lesionPoint:null,focusPoint:null,quiz:null,marks:null,
   view:sc.view,
   explode:0,
   rotate:false,
   reset:s.reset+1,
  }));
  setPanel(null);
 };

 const handleDeleteScene=async(id:string)=>{
  await deleteSceneBookmark(id);
  setSavedScenes(await getSavedScenes());
 };

 /** Opens the study suite on a clean scene and remembers what to restore afterwards. */
 const enterStudy=()=>{
  sceneBeforeStudy.current={visible:state.visible,hiddenIds:state.hiddenIds,ghost:state.ghost,clipping:state.clipping,view:state.view};
  setDetails(false);setPanel(null);
  setState(s=>({...s,hiddenIds:[],clipping:DEFAULT_CLIPPING,measureMode:false}));
  setStudyMode(lastStudyMode.current);
 };
 const exitStudy=()=>{
  if(!studyMode)return;
  const before=sceneBeforeStudy.current??{};
  setStudyMode(null);setStudyPick(null);
  setState(s=>({...s,...before,selected:[],isolate:false,pathwayRoutes:[],lesionPoint:null,focusPoint:null,quiz:null,marks:null,explode:0,rotate:false,reset:s.reset+1}));
 };

 const toggle=(id:SystemId)=>{setDetails(false);setState(s=>({...s,selected:[],isolate:false,visible:s.visible.includes(id)?s.visible.filter(x=>x!==id):[...s.visible,id]}));};
 const reset=()=>{
  // Inside the study suite, reset returns to the current lesson, case or card.
  if(studyMode&&lastStudyFocus.current){handleStudyFocus({...lastStudyFocus.current,view:lastStudyFocus.current.view??state.view});return;}
  setHideHistory([]);setState(s=>({...initial,theme:s.theme??'dark',visible:DEFAULT_VISIBLE,clipping:DEFAULT_CLIPPING,pathwayRoutes:[],lesionPoint:null,focusPoint:null,reset:s.reset+1}));setChosen(null);setDetails(false);setPanel(null);};
 const openPanel=(next:'layers'|'search'|'clipping'|'scenes'|'tools')=>{setDetails(false);exitStudy();setPanel(p=>p===next?null:next);};
 const toggleStudy=()=>{if(studyMode)exitStudy();else enterStudy();};
 const toggleTheme=()=>{setState(s=>({...s,theme:(s.theme??'dark')==='dark'?'light':'dark' as StudioTheme}));};
 const takeSnapshot=()=>{setState(s=>({...s,snapshotSeq:(s.snapshotSeq??0)+1}));};

 const handleStudyFocus=(req:StudyFocusRequest)=>{
  lastStudyFocus.current=req;
  setStudyPick(null);
  setState(s=>({
   ...s,
   selected:req.selected,
   hiddenIds:[],
   visible:req.visible,
   isolate:req.isolate,
   ghost:req.ghost??false,
   pathwayRoutes:req.pathwayRoutes??[],
   lesionPoint:req.lesionPoint??null,
   focusPoint:req.focusPoint??null,
   quiz:req.quiz??null,
   marks:req.marks??null,
   explode:0,
   rotate:false,
   view:req.view??s.view,
   reset:req.view?s.reset+1:s.reset,
  }));
 };

 const handleStudyModeChange=(next:StudyMode)=>{
  lastStudyMode.current=next;
  setStudyPick(null);
  setState(s=>({...s,pathwayRoutes:[],lesionPoint:null,focusPoint:null,quiz:null,marks:null}));
  setStudyMode(next);
 };

 const openPickedDetails=()=>{
  if(!studyPick)return;
  const picked=studyPick;
  exitStudy();
  choose(picked);
 };

 const updateClip=(axis:keyof ClippingState,value:number|null)=>{
  setState(s=>({...s,clipping:{...(s.clipping??DEFAULT_CLIPPING),[axis]:value}}));
 };

 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;
   // Leave browser shortcuts such as Ctrl+P and Ctrl+R alone.
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='/'){e.preventDefault();exitStudy();setPanel('search');setDetails(false);}
   else if(e.key==='?'){e.preventDefault();setShortcutsOpen(o=>!o);}
   else if(e.key==='r'||e.key==='R'){reset();}
   else if(e.key==='g'||e.key==='G'){setState(s=>({...s,ghost:!s.ghost}));}
   else if(e.key==='l'||e.key==='L'){setState(s=>({...s,showLabels:!s.showLabels}));}
   else if(e.key==='m'||e.key==='M'){if(!state.quiz)setState(s=>({...s,measureMode:!s.measureMode}));}
   else if(e.key==='p'||e.key==='P'){takeSnapshot();}
   else if(e.key==='t'||e.key==='T'){toggleTheme();}
   else if(e.key==='h'||e.key==='H'){hideSelected();}
   else if(e.key==='z'||e.key==='Z'){undoHide();}
   else if(e.key==='i'||e.key==='I'){if(!concealNames&&!state.quiz)setState(s=>s.selected.length>0?{...s,isolate:!s.isolate,explode:0}:s);}
   else if(e.key==='Escape'){setPanel(null);setShortcutsOpen(false);exitStudy();setState(s=>({...s,measureMode:false}));}
  };
  window.addEventListener('keydown',key);
  return()=>window.removeEventListener('keydown',key);
 },[state.selected,studyMode,state.visible,state.hiddenIds,state.view,state.quiz,concealNames]);

 const clipping=state.clipping??DEFAULT_CLIPPING;
 const clipActive=clipping.sagittal!==null||clipping.coronal!==null||clipping.transverse!==null;
 const toolsActive=clipActive||Boolean(state.measureMode)||Boolean(state.showLabels);
 const theme=state.theme??'dark';
 const hiddenCount=(state.hiddenIds??[]).length;
 // Panels that render outside the studio (details, search results) need the theme too.
 useLayoutEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem(THEME_KEY,theme);}catch{/* not remembered */}},[theme]);

 return <main className={`studio ${studyMode?'studying':''} ${state.quiz?'examining':''}`}>
  {atlas&&<AnatomyScene atlas={atlas} state={{...state,inspectorOpen:details&&selectedParts.length>0,studyOpen:studyMode!==null,concealNames}} onSelect={choosePart} onQuizView={(view,hidden)=>{setQuizHidden(hidden);setState(s=>s.view===view?s:{...s,view});}} onProgress={n=>{setProgress(n);if(n===100)setError('');}} onError={setError}/>}
  <div className="vignette"/>
  <header className="identity"><div className="eyebrow"><span className="status-dot"/> INTERACTIVE ANATOMY</div><h1>Human Atlas<Badge variant="outline" className="edition">3D</Badge></h1><div className="identity-meta">{atlas?atlas.parts.length.toLocaleString():'3,175'} modeled pieces{hiddenCount>0?` · ${hiddenCount} dissected`:''}{state.measureMode?' · Caliper Active':''}</div></header>
  <nav className="top-actions" aria-label="Explorer panels">
   <Button variant="ghost" className={studyMode?'active':''} onClick={toggleStudy} aria-label="Study suite"><GraduationCap size={16}/><span>Study</span></Button>
   <Button variant="ghost" className={panel==='tools'||panel==='clipping'||panel==='scenes'||toolsActive?'active':''} onClick={()=>openPanel('tools')} aria-label="Studio tools"><SlidersHorizontal size={16}/><span>Tools</span>{toolsActive&&<i className="tools-dot"/>}</Button>
   <Button variant="ghost" className={panel==='search'?'active':''} onClick={()=>openPanel('search')} aria-label="Search anatomy"><Search size={16}/><span>Find</span><kbd>/</kbd></Button>
   <Button variant="ghost" className="icon-button" aria-label="Toggle dark or light studio" title="Studio Theme (T)" onClick={toggleTheme}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}</Button>
  </nav>
  <section className={`layers-panel glass ${panel==='layers'?'mobile-open':''}`} aria-label="Anatomical layers">
   <div className="panel-heading"><span>Systems</span><Button variant="ghost" className="mobile-only icon-button" onClick={()=>setPanel(null)} aria-label="Close systems"><X size={18}/></Button><Badge variant="secondary" className="desktop-only small-number">{activeSystems.length}</Badge></div>
   <div className="layer-presets"><Button variant="ghost" aria-pressed={activeSystems.every(x=>state.visible.includes(x.id))} onClick={()=>setState(s=>({...s,selected:[],isolate:false,visible:activeSystems.map(x=>x.id)}))}>All</Button><Button variant="ghost" aria-pressed={state.visible.length===1&&state.visible[0]==='skeletal'} onClick={()=>setState(s=>({...s,selected:[],isolate:false,visible:['skeletal']}))}>Skeleton</Button><Button variant="ghost" aria-pressed={state.visible.length===1&&state.visible[0]==='nervous'} onClick={()=>setState(s=>({...s,selected:[],isolate:false,visible:['nervous']}))}>Neuro</Button><Button variant="ghost" aria-pressed={state.visible.length===6&&['cardiac','respiratory','digestive','urinary','endocrine','reproductive'].every(id=>state.visible.includes(id as SystemId))} onClick={()=>setState(s=>({...s,selected:[],isolate:false,visible:['cardiac','respiratory','digestive','urinary','endocrine','reproductive']}))}>Organs</Button></div>
   <div className="system-list">{activeSystems.map(s=><div className={`system-row ${state.visible.includes(s.id)?'enabled':''}`} key={s.id}><Button variant="ghost" className="system-name" title={`Show only ${s.name.toLowerCase()}`} onClick={()=>setState(v=>({...v,visible:[s.id],isolate:false,selected:[]}))}><span className="system-dot" style={{background:s.color}}/>{s.name}<span className="system-count">{counts[s.id]}</span></Button><Switch checked={state.visible.includes(s.id)} onCheckedChange={()=>toggle(s.id)} aria-label={`Show ${s.name.toLowerCase()}`} /></div>)}</div>
   <div className="panel-foot"><span>{visibleCount.toLocaleString()} visible</span>{hideHistory.length>0?<Button variant="ghost" onClick={undoHide} title="Undo dissection (Z)"><Undo2 size={14}/> Undo</Button>:<Button variant="ghost" onClick={()=>setState(s=>({...s,visible:[],selected:[],isolate:false}))}>Hide all</Button>}</div>
  </section>
  {panel==='tools'&&<section className="search-panel glass" aria-label="Studio tools" style={{width:320}}>
   <div className="panel-heading"><span>Studio Tools</span><Button variant="ghost" className="icon-button" onClick={()=>setPanel(null)} aria-label="Close tools"><X size={16}/></Button></div>
   <div className="tools-grid">
    <Button variant={clipActive?'default':'outline'} className="tools-tile" onClick={()=>setPanel('clipping')}><Scissors size={15}/> Slice Planes</Button>
    <Button variant="outline" className="tools-tile" onClick={()=>setPanel('scenes')}><Bookmark size={15}/> Saved Scenes</Button>
    <Button variant={state.measureMode?'default':'outline'} className="tools-tile" onClick={()=>{setState(s=>({...s,measureMode:!s.measureMode}));setPanel(null);}}><Ruler size={15}/> 3D Caliper</Button>
    <Button variant={state.showLabels?'default':'outline'} className="tools-tile" onClick={()=>setState(s=>({...s,showLabels:!s.showLabels}))}><Tag size={15}/> 3D Labels</Button>
    <Button variant="outline" className="tools-tile" onClick={()=>{takeSnapshot();setPanel(null);}}><Camera size={15}/> Snapshot PNG</Button>
    <Button variant="outline" className="tools-tile" onClick={()=>{setPanel(null);setShortcutsOpen(true);}}><Keyboard size={15}/> Shortcuts</Button>
    <Button variant="outline" className="tools-tile" style={{gridColumn:'1 / -1'}} onClick={()=>{setPanel(null);setAbout(true);}}><Info size={15}/> About & Credits</Button>
   </div>
  </section>}
  {panel==='search'&&<section className="search-panel glass" aria-label="Find anatomy"><div className="panel-heading"><span>Find a structure</span><Button variant="ghost" className="icon-button" onClick={()=>setPanel(null)} aria-label="Close search"><X size={18}/></Button></div><Combobox<Concept> items={results} value={null} onValueChange={value=>{if(value)choose(value);}} inputValue={query} onInputValueChange={setQuery} itemToStringLabel={c=>c.name} filter={null} open onOpenChange={open=>{if(!open)setPanel(null);}}><ComboboxInput autoFocus placeholder="Cerebellum, vagus nerve, heart, femur…" aria-label="Search named anatomical structures" showTrigger={false}/><ComboboxContent className="anatomy-search-results"><ComboboxEmpty>No structures match your search.</ComboboxEmpty><ComboboxList>{(c:Concept)=><ComboboxItem key={c.id} value={c}><span className="search-result-name">{c.name}</span><span className="small-number">{c.elements.length} {c.elements.length===1?'piece':'pieces'}</span></ComboboxItem>}</ComboboxList></ComboboxContent></Combobox><p className="search-note">{query?'Showing up to 80 matches. Refine your search to find smaller structures.':'Start with a major organ, or search every named structure.'}</p></section>}
  {panel==='scenes'&&<section className="search-panel glass" aria-label="Saved dissection scenes" style={{maxWidth:360}}>
   <div className="panel-heading"><span>Saved Dissection Scenes</span><Button variant="ghost" className="icon-button" onClick={()=>setPanel(null)} aria-label="Close scenes"><X size={18}/></Button></div>
   <div style={{display:'flex',gap:6,marginTop:10,marginBottom:12}}>
    <input value={sceneName} onChange={e=>setSceneName(e.target.value)} placeholder="e.g., Neuro + Thoracic Slice" className="study-select" style={{flex:1}} />
    <Button size="sm" onClick={handleSaveScene}>Save</Button>
   </div>
   {savedScenes.length===0?<p className="search-note">Save your current layers, dissected structures, clipping planes, and camera angle to restore anytime.</p>:<div style={{display:'flex',flexDirection:'column',gap:6}}>
    {savedScenes.map(sc=><div key={sc.id} style={{display:'flex',alignItems:'center',gap:6}}>
     <Button variant="outline" size="sm" style={{flex:1,justifyContent:'space-between'}} onClick={()=>handleLoadScene(sc)}>
      <span>{sc.name}</span>
      <span style={{fontSize:11,opacity:.7}}>{sc.visible.length} sys</span>
     </Button>
     <Button variant="ghost" className="icon-button" onClick={()=>handleDeleteScene(sc.id)} aria-label="Delete scene"><Trash2 size={14}/></Button>
    </div>)}
   </div>}
  </section>}
  {panel==='clipping'&&<section className="search-panel glass" aria-label="Anatomical cross-section planes" style={{maxWidth:340}}>
   <div className="panel-heading"><span>Cross-Section Planes</span><Button variant="ghost" className="icon-button" onClick={()=>setPanel(null)} aria-label="Close clipping"><X size={18}/></Button></div>
   <div style={{display:'flex',flexDirection:'column',gap:14,padding:'10px 2px 2px'}}>
    <div>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
      <span style={{fontSize:13,fontWeight:600}}>Sagittal (X)</span>
      <Switch checked={clipping.sagittal!==null} onCheckedChange={on=>updateClip('sagittal',on?0:null)} aria-label="Toggle sagittal plane"/>
     </div>
     {clipping.sagittal!==null&&<Slider min={-45} max={45} step={1} value={[Math.round(clipping.sagittal*100)]} onValueChange={v=>updateClip('sagittal',(Array.isArray(v)?v[0]:v)/100)}/>}
    </div>
    <div>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
      <span style={{fontSize:13,fontWeight:600}}>Coronal (Z)</span>
      <Switch checked={clipping.coronal!==null} onCheckedChange={on=>updateClip('coronal',on?0:null)} aria-label="Toggle coronal plane"/>
     </div>
     {clipping.coronal!==null&&<Slider min={-25} max={25} step={1} value={[Math.round(clipping.coronal*100)]} onValueChange={v=>updateClip('coronal',(Array.isArray(v)?v[0]:v)/100)}/>}
    </div>
    <div>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
      <span style={{fontSize:13,fontWeight:600}}>Transverse (Y)</span>
      <Switch checked={clipping.transverse!==null} onCheckedChange={on=>updateClip('transverse',on?0.9:null)} aria-label="Toggle transverse plane"/>
     </div>
     {clipping.transverse!==null&&<Slider min={0} max={175} step={1} value={[Math.round(clipping.transverse*100)]} onValueChange={v=>updateClip('transverse',(Array.isArray(v)?v[0]:v)/100)}/>}
    </div>
    <Button variant="outline" size="sm" onClick={()=>setState(s=>({...s,clipping:DEFAULT_CLIPPING}))}>Reset Planes</Button>
   </div>
  </section>}
  {atlas&&<StudyPanel atlas={atlas} mode={studyMode} onChangeMode={handleStudyModeChange} selectedConcept={studyPick??chosen} lastClickedPartId={lastClickedPartId} clickSeq={clickSeq} quizHidden={quizHidden} onFocus={handleStudyFocus} onConceal={setConcealNames} onClose={exitStudy}/>}
  {studyMode&&studyPick&&<div className="study-pick glass" role="status"><span>{studyPick.name}</span>{!state.quiz&&<Button size="sm" variant="outline" onClick={openPickedDetails}>Details</Button>}<Button size="icon-sm" variant="ghost" onClick={()=>setStudyPick(null)} aria-label="Dismiss structure name"><X size={14}/></Button></div>}
  <nav className="view-controls glass" aria-label="Camera controls">{(['three-quarter','front','side','right','back','top','bottom'] as View[]).map((v,i)=><Button variant="ghost" key={v} className={state.view===v?'active':''} aria-pressed={state.view===v} disabled={state.explode>.8&&v!=='front'} onClick={()=>setState(s=>({...s,view:v,reset:s.reset+1,rotate:false}))} title={`${v==='side'?'left side':v==='right'?'right side':v} view`} aria-label={`${v==='side'?'left side':v==='right'?'right side':v} view`}><span>{['¾','A','L','R','P','S','I'][i]}</span></Button>)}<i/><Button variant="ghost" aria-label="Toggle X-ray ghost mode" title="Ghost mode (G)" className={state.ghost?'active':''} onClick={()=>setState(s=>({...s,ghost:!s.ghost}))} aria-pressed={Boolean(state.ghost)}><Eye size={17}/></Button><Button variant="ghost" disabled={state.explode>=.4} aria-label={state.rotate?'Pause rotation':'Rotate body'} title="Auto rotate" className={state.rotate?'active':''} onClick={()=>setState(s=>({...s,rotate:!s.rotate}))}>{state.rotate?<Pause size={17}/>:<RotateCw size={18}/>}</Button><Button variant="ghost" aria-label="Reset view and layers" title="Reset (R)" onClick={reset}><RotateCcw size={17}/></Button></nav>
  <div className="scene-caption"><span className="caption-line"/><span>{state.measureMode?'3D CALIPER · CLICK TWO POINTS':state.isolate?(chosen?.name??'SELECTED STRUCTURE'):state.explode>.95?'ANATOMICAL INVENTORY':state.explode>.05?'SEPARATED STRUCTURES':'ADULT HUMAN · MALE'}</span><span className="caption-line"/></div>
  <div className="bottom-dock glass"><Button variant="ghost" className="mobile-only dock-layers" onClick={()=>openPanel('layers')} aria-label="Open system layers"><Layers3 size={20}/><span>Systems</span></Button><div className="explode-control"><div className="explode-label"><label id="explode-label">Explode anatomy</label><output>{Math.round(state.explode*100)}<span>%</span></output></div><Slider aria-labelledby="explode-label" min={0} max={100} step={1} value={[state.explode*100]} onValueChange={v=>setState(s=>({...s,explode:(Array.isArray(v)?v[0]:v)/100,view:(Array.isArray(v)?v[0]:v)>80?'front':s.view,rotate:false}))}/><div className="slider-endpoints"><span>Assembled</span><span>Every piece</span></div></div><Button variant="ghost" className="dock-reset" onClick={reset} aria-label="Assemble and reset"><RotateCcw size={18}/><span>Reset</span></Button></div>
  <footer className="studio-footer"><span>M Caliper <b>·</b> H Dissect <b>·</b> G Ghost <b>·</b> ? Shortcuts</span><Button variant="ghost" onClick={()=>{setDetails(false);setPanel(null);setAbout(true);}}>Source & credits <ArrowUpRight size={12}/></Button></footer>
  {progress<100&&!error&&<div className="loading glass" role="status"><Activity size={18}/><div><strong>Preparing the anatomy</strong><span>{progress}% · Loading {atlas?.parts.length.toLocaleString()??'3,175'} pieces</span><div className="loading-track"><i style={{width:`${progress}%`}}/></div></div></div>}
  {error&&<div className="loading glass error" role="alert"><p>{error}</p><Button variant="ghost" onClick={()=>location.reload()}>Reload viewer</Button></div>}
  {shortcutsOpen&&<div className="shortcuts-backdrop" onClick={()=>setShortcutsOpen(false)}><div className="shortcuts-modal glass" onClick={e=>e.stopPropagation()}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><strong>Keyboard Shortcuts</strong><Button variant="ghost" className="icon-button" onClick={()=>setShortcutsOpen(false)}><X size={16}/></Button></div>
   {[['Search structures','/'],['Isolate selected','I'],['Ghost / X-ray mode','G'],['Hide / Dissect selected','H'],['Undo last dissection','Z'],['3D Caliper measure tool','M'],['Download PNG snapshot','P'],['Toggle 3D callout labels','L'],['Switch Dark / Light studio','T'],['Reset camera & layers','R'],['Close panels / exit caliper','Esc']].map(([label,k])=><div key={k} className="shortcut-row"><span>{label}</span><span className="shortcut-key">{k}</span></div>)}
  </div></div>}
  <Sheet open={details&&selectedParts.length>0} modal={false} disablePointerDismissal onOpenChange={setDetails}><SheetContent initialFocus={detailTitle} className={`detail-sheet glass ${state.isolate?'is-isolated':''}`} showCloseButton={true}><div className="detail-header"><div className="detail-accent" style={{background:system?.color}}/><div className="eyebrow">{system?.name??'ANATOMY'}{dossier?` · ${dossier.region}`:''}</div><div style={{display:'flex',alignItems:'center',gap:6}}><SheetTitle ref={detailTitle} tabIndex={-1} className="structure-title">{chosen?.name}</SheetTitle>{chosen&&<Button variant="ghost" className="icon-button" onClick={()=>speakTerm(dossier?`${chosen.name}. ${dossier.latin}`:chosen.name)} aria-label="Pronounce structure name" title="Pronounce"><Volume2 size={15}/></Button>}</div>{dossier&&<div style={{fontSize:12,fontStyle:'italic',opacity:.82,marginTop:2}}>{dossier.latin}</div>}</div><div className="detail-scroll" key={`${chosen?.id}-${state.isolate}`}>
   <SheetDescription className="structure-description">{dossier?.functionSummary??(chosen&&selected?explanation(chosen.name,selected.system):'')}</SheetDescription>
   {dossier&&<>
    <div className="dossier-card"><div className="dossier-label">Blood Supply</div><div className="dossier-value">{dossier.bloodSupply}</div></div>
    <div className="dossier-card"><div className="dossier-label">Innervation</div><div className="dossier-value">{dossier.innervation}</div></div>
    <div className="dossier-card is-clinical"><div className="dossier-label">Clinical Relevance</div><div className="dossier-value">{dossier.clinicalPearl}</div></div>
   </>}
   {chosen&&!dossier&&!EXPLANATIONS[chosen.name.toLowerCase()]&&<span className="context-note">System overview · structure identified from source anatomy</span>}
   <div className="structure-meta"><span>Atlas reference<strong>{chosen?.id}</strong></span><span>Selected pieces<strong>{state.selected.length.toLocaleString()}</strong></span></div>
   <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:12}}>
    <Button size="sm" variant="outline" onClick={hideSelected}><EyeOff size={14}/> Dissect (H)</Button>
    <Button size="sm" variant="outline" onClick={()=>setState(s=>({...s,ghost:!s.ghost}))}><Eye size={14}/> {state.ghost?'Solid':'Ghost (G)'}</Button>
    <Button size="sm" variant="outline" onClick={handleQuickAddCard}><Plus size={14}/> {cardAddedToast?'Added!':'Flashcard'}</Button>
   </div>
   {neighbors.length>0&&<div className="member-list"><h3>Nearby 3D structures</h3>{neighbors.map(n=><Button variant="ghost" key={n.part.id} onClick={()=>choosePart(n.part.id)}><span>{n.part.name}</span><span style={{fontSize:11,opacity:.72}}>{n.distanceCm} cm</span></Button>)}</div>}
   <div style={{marginTop:12,marginBottom:12}}>
    <div className="dossier-label" style={{marginBottom:6}}>Personal Study Notes (Saved Locally)</div>
    <textarea className="notes-area" value={noteText} onChange={e=>{setNoteText(e.target.value);setNoteSaved(false);}} placeholder="Add exam notes, lesion patterns, mnemonics…" />
    <Button size="sm" variant="outline" style={{marginTop:6}} onClick={handleSaveNote}>{noteSaved?'Saved':'Save Note'}</Button>
   </div>
   {selectedParts.length>1&&<div className="member-list"><h3>Included structures</h3>{selectedParts.slice(0,50).map(p=><Button variant="ghost" key={p.id} onClick={()=>choosePart(p.id)}><span>{p.name}</span><ChevronRight size={14}/></Button>)}{selectedParts.length>50&&<p>And {selectedParts.length-50} more modeled pieces.</p>}</div>}
   <a className="source-link" href={selected&&selected.chunk>=Z_ANATOMY_CHUNK?'https://github.com/LluisV/Z-Anatomy':'https://lifesciencedb.jp/bp3d/'} target="_blank" rel="noreferrer">View anatomical source <ArrowUpRight size={14}/></a></div><div className="detail-actions"><Button className={`primary-action ${state.isolate?'active':''}`} onClick={()=>setState(s=>({...s,isolate:!s.isolate,explode:0}))}><Focus size={18}/>{state.isolate?'Show surrounding anatomy':'Isolate structure'}<ChevronRight size={16}/></Button><Button variant="ghost" className="secondary-action" onClick={()=>{setState(s=>({...s,selected:[],isolate:false}));setDetails(false);}}>Clear selection</Button></div></SheetContent></Sheet>
  <Sheet open={about} onOpenChange={setAbout}><SheetContent className="about-sheet glass"><div className="eyebrow">SOURCE & SCOPE</div><SheetTitle className="structure-title">A body, revealed.</SheetTitle><SheetDescription>Explore an adult male reference anatomy built from BodyParts3D and Z-Anatomy.</SheetDescription><div className="about-copy"><p><strong>Adult male</strong><br/>3,175 individual meshes and 4,806 named concepts. BodyParts3D provides 2,234 of the pieces. The other 941, such as peripheral nerves, brainstem nuclei and ligaments, are adapted from Z-Anatomy. A computer aligned them to this body and no anatomist has reviewed the fit, so their exact position can be a few millimetres off.</p><p>This reference does not contain every human structure or variation. Named concepts can contain multiple pieces; each source mesh is rendered once.</p><p>Colors and system groupings are designed for exploration. The geometry is simplified for the web, and short explanations provide general educational context. This is an anatomical reference, not a diagnostic or surgical tool.</p><h3>Sources</h3><p>BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.</p><a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">Dataset license <ArrowUpRight size={14}/></a><a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noreferrer">Original geometry & metadata <ArrowUpRight size={14}/></a><a href="https://academic.oup.com/nar/article/37/suppl_1/D782/1000752" target="_blank" rel="noreferrer">Read the source publication <ArrowUpRight size={14}/></a><p>Models from the Z-Anatomy project, published with the Z-Anatomy app by Lluís Vinent Juanico, licensed under CC Attribution-ShareAlike 4.0 International. Selected, aligned, mirrored and simplified for this atlas; the adapted pieces keep the same license.</p><a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy project <ArrowUpRight size={14}/></a><a href="https://github.com/stanisic-dev/anatomy-3d" target="_blank" rel="noreferrer">Z-Anatomy geometry used here <ArrowUpRight size={14}/></a><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0 license <ArrowUpRight size={14}/></a></div></SheetContent></Sheet>
 </main>;
}
