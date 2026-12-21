function explorer(matrix, annotations, artwork, invalidate, view = "") {
  // Five observations cover the egg, one-cell stage, and three cell divisions.
  // The egg and ABCD are successive observations, NOT a bifurcation.
  const levels = [
    ["Egg"], ["ABCD"], ["AB","CD"], ["A","B","C","D"],
    ["1a","1A","1b","1B","1c","1C","1d","1D"]
  ];
  const names = ["Egg","1-cell","2-cell","4-cell","8-cell"];
  const cells = levels.flat();
  const stage = k => levels.findIndex(group => group.includes(k));
  const parent = Object.fromEntries(levels.flatMap((group,i) =>
    i === 0 ? [] : group.map((key,j) => [key, levels[i-1][Math.floor(j/2)]])));
  function lineage(key) {
    const path = [];
    for (let k=key; k; k=parent[k]) path.unshift(k);
    return path;
  }
  function check(ok,msg) { if (!ok) throw Error(msg); }
  // The source table has tab separators and an unnamed transcript column.
  const [head,...lines] = matrix.replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/);
  const columns = head.split("\t");
  check(columns.length === 17 && cells.every(k => columns.includes(k)), "Expected 16 named measurements, from Egg to 1D.");
  const lookup = new Map(annotations.map(([id,...other]) => [id,other]));
  check(annotations.length === lookup.size && lookup.size === lines.length, "Check the transcript index for missing or duplicate rows.");
  let globalMax = 0;
  const records = lines.map((line,n) => {
    const fields = line.split("\t"), id=fields[0];
    const meta = lookup.get(id);
    check(meta && fields.length === columns.length, "Incomplete row for " + id);
    const [gene,hit,species,match] = meta;
    const value = Object.create(null), raw = Object.create(null);
    for (let i=1; i<columns.length; i++) {
      const k=columns[i], s=fields[i], v=Number(s);
      check(s.trim() !== "" && Number.isFinite(v) && v>=0, "Invalid measurement for "+id+" / "+k);
      value[k]=v;
      raw[k]=s;
      globalMax=Math.max(globalMax,v);
    }
    const peak=cells.reduce((p,k)=>value[k]>value[p]?k:p);
    return {id,n,gene,hit,species,match,value,raw,peak,max:value[peak],
      search:[id,gene,match,hit].map(x=>x.toLowerCase())};
  });
  const byId = new Map(records.map(r=>[r.id,r]));
  check(byId.size===records.length, "Duplicate transcript identifiers.");
  // Inkscape stored each stage as one outline with an interior subpath per
  // cell. After z the next relative m uses the LAST subpath start as origin.
  const drawing = new DOMParser().parseFromString(artwork,"image/svg+xml");
  const layers = [
    ["path4199-5",33.67,269.40,["Egg"]],
    ["path4199",84.89,269.21,["ABCD"]],
    ["path4199-3",134.20,269.41,["AB","CD"]],
    ["path4199-3-6",179.76,269.30,["B","A","D","C"]],
    ["path4199-3-6-5",228.42,268.73,["1D","1C","1c","1b","1d","1a","1B","1A"]]
  ].map(([id,x,y,order])=>{
    const d = drawing.getElementById(id)?.getAttribute("d") || "";
    const parts = d.trim().split(/z\s*/).filter(Boolean);
    check(parts.length===order.length+1,"Check the original spiral.svg for "+id);
    let a=0,b=0;
    const paths = parts.map(s=>s.replace(/^m\s*([-\d.]+)[,\s]+([-\d.]+)/,(_,u,v)=>{
      a+=Number(u); b+=Number(v);
      return "M"+a+","+b+" ";
    })+"z");
    return {x,y,order,paths};
  });
  // Anchors correspond to the original labels, with slight optical shifts.
  const label = {Egg:[33.67,269.4],ABCD:[84.89,269.21],AB:[127.1,264.2],CD:[138.8,273.1],
    A:[169.9,268.6],B:[175.5,260.5],C:[186.5,264],D:[180.1,277.6],
    "1a":[222.9,265.1],"1b":[229.2,262.8],"1c":[233.7,269.1],"1d":[225.1,272.5],
    "1A":[216.6,267.5],"1B":[223.8,257.6],"1C":[238.9,262.1],"1D":[232.8,279.5]};
  // Monotone lightness. Both panels always use the same linear domain.
  const palette=["#f3f6ef","#c4e9dc","#78ccbf","#35a5ac","#197a95","#13516e","#102d4c"];
  function pigment(t) {
    const point=Math.min(1,Math.max(0,t))*(palette.length-1);
    const lo=Math.floor(point), hi=Math.min(lo+1,palette.length-1);
    const rgb=[1,3,5].map(i=>{
      const v=j=>parseInt(palette[j].slice(i,i+2),16);
      return Math.round(v(lo)+(point-lo)*(v(hi)-v(lo)));
    });
    const [r,g,b]=rgb.map(v=>v/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
    const lum=0.2126*r+0.7152*g+0.0722*b;
    return {fill:"rgb("+rgb.join(",")+")",ink:lum<0.179?"white":"#02090c"};
  }
  function number(v) { return !v ? "0" : v < 0.01 ? "<0.01" : v.toFixed(2); }
  function tick(v) { return v===0 ? "0" : v<0.1 ? +v.toPrecision(3)+"" : v.toFixed(2); }
  const container=document.createElement("div");
  container.style.cssText="display:block;width:100%;min-width:0;max-width:1060px;margin:0 auto";
  const ui=container.attachShadow({mode:"open"});
  ui.innerHTML=`<style>
__STYLE__
  </style>
__HTML__
  `;
  const el=id=>ui.getElementById(id);
  const field=el("query"), result=el("options"), chart=el("drawing");
  const ns="http://www.w3.org/2000/svg";
  function svg(parent,tag,attrs,text) {
    const item=document.createElementNS(ns,tag);
    for(const [name,v] of Object.entries(attrs||{})) item.setAttribute(name,v);
    if (text!=null) item.textContent=text;
    parent.append(item); return item;
  }
  function html(parent,tag,cls,text) {
    const item=document.createElement(tag);
    if(cls) item.className=cls;
    if(text!=null) item.textContent=text;
    parent.append(item); return item;
  }
  const count=records.length.toLocaleString("en-US");
  el("count").textContent=count+" transcripts";
  el("strip").style.background="linear-gradient(to right,"+palette.join(",")+")";
  let selected=byId.get("PB.13569.1") || records[0], scope="local", locked=null, hover=null;
  const homepage="https://jqwhite.github.io/platynereis-explorer/";
  function restore(link) {
    const params=new URLSearchParams(link.replace(/^#/,""));
    const key=params.get("cell");
    selected=byId.get(params.get("transcript")) || byId.get("PB.13569.1") || records[0];
    locked=cells.includes(key) ? key : null;
    scope=params.get("scale")==="global" ? "global" : "local";
  }
  restore(view);
  function viewLink() {
    const params=new URLSearchParams({transcript:selected.id});
    if (locked) params.set("cell",locked);
    if (scope==="global") params.set("scale","global");
    return homepage+"#"+params;
  }
  let lastWidth=0, matches=[], cursor=0, displayed=0;
  let activeList=records, activeQuery="", listIndex=selected.n;
  function domain() { return scope==="global" ? globalMax : selected.max; }
  function scale(k) { return pigment(domain() ? selected.value[k]/domain() : 0); }
  function selectedLabel(r) { return (r.gene ? r.gene+" · " : "")+r.id; }
  function protein(r) { return r.hit ? r.hit+" · "+r.species+(r.match && r.match.toUpperCase()!==r.gene.toUpperCase() ? " · "+r.match : "") : "No protein match listed"; }
  function status() {
    const r=selected;
    el("symbol").textContent=r.gene||"Unassigned";
    el("symbol").classList.toggle("unknown",!r.gene);
    el("symbol").classList.toggle("longName",r.gene.length>9);
    el("accession").textContent=r.id;
    el("protein").textContent=protein(r);
    listIndex=activeList===records ? r.n : activeList.indexOf(r);
    el("prev").disabled=listIndex<=0;
    el("next").disabled=listIndex>=activeList.length-1;
    el("ordinal").textContent=(listIndex+1).toLocaleString("en-US")+" / "+activeList.length.toLocaleString("en-US");
    el("filter").hidden=!activeQuery;
    el("filterName").textContent=activeQuery ? "Browsing "+activeList.length.toLocaleString("en-US")+" matches for “"+activeQuery+"”" : "";
    el("announce").textContent="Showing "+selectedLabel(r)+". "+protein(r);
    el("peak").textContent=r.max ? "Peak at "+cells.filter(k=>r.value[k]===r.max).join(", ")+" · "+tick(r.max) : "All 16 values are zero";
    el("local").setAttribute("aria-pressed",String(scope==="local"));
    el("global").setAttribute("aria-pressed",String(scope==="global"));
    el("strip").style.opacity=domain()?1:0;
    el("high").textContent=domain()?tick(domain()):"all zero";
    el("mid").textContent=domain()?tick(domain()/2):"";
    for (const b of ui.querySelectorAll("[data-example]")) b.setAttribute("aria-pressed",String(b.dataset.example===r.id));
  }
  function select(r,list=records,query="") {
    if (!r) return;
    activeList=list;activeQuery=query;
    selected=r; hover=null;
    field.value=""; closeResults(); status(); render();
  }
  function choose(r) {
    const q=field.value.trim();
    if(q && matches.length>1)select(r,matches,q);
    else select(r);
    field.blur();
  }
  function closeResults() {
    el("popup").hidden=true;field.setAttribute("aria-expanded","false");
    field.removeAttribute("aria-activedescendant");
    el("clear").hidden=!field.value;
  }
  function option(r,idx) {
    const row=html(result,"div","option");
    row.setAttribute("aria-selected","false");
    row.setAttribute("role","option"); row.id="opt-"+idx;
    row.dataset.index=idx;
    html(row,"span","oid",r.id);
    html(row,"b","",r.gene||"—");
    html(row,"span","ohit",protein(r));
    row.addEventListener("click",()=>choose(r));
  }
  function appendOptions() {
    const stop=Math.min(displayed+40,matches.length);
    while(displayed<stop) {option(matches[displayed],displayed); displayed++;}
    el("more").hidden=displayed>=matches.length;
  }
  function activate(i,scroll) {
    if(!matches.length) return;
    const old=el("opt-"+cursor);
    if(old) old.setAttribute("aria-selected","false");
    cursor=Math.min(matches.length-1,Math.max(0,i));
    while (cursor>=displayed) appendOptions();
    const row=el("opt-"+cursor);
    row.setAttribute("aria-selected","true");
    field.setAttribute("aria-activedescendant",row.id);
    if(scroll) {
      const y=row.offsetTop;
      if(y<result.scrollTop)result.scrollTop=y;
      else if(y+row.offsetHeight>result.scrollTop+result.clientHeight)result.scrollTop=y+row.offsetHeight-result.clientHeight;
    }
  }
  function search() {
    const q=field.value.toLowerCase().trim();
    el("clear").hidden=!field.value;
    const groups=Array.from({length:7},()=>[]);
    for(const r of records){
      const [id,gene,alias,title]=r.search;
      const score=!q ? 0 : id===q?0:gene===q?1:alias===q||title===q?2:
        id.startsWith(q)||gene.startsWith(q)?3:alias.startsWith(q)||title.startsWith(q)?4:
        id.includes(q)||gene.includes(q)?5:title.includes(q)||alias.includes(q)?6:-1;
      if(score>=0)groups[score].push(r);
    }
    matches=groups.flat();cursor=displayed=0;
    el("popup").hidden=false;field.setAttribute("aria-expanded","true");
    field.removeAttribute("aria-activedescendant");
    const total=matches.length;
    const exact=groups[1].length;
    const help=exact && exact<total ? exact+" exact gene "+(exact===1?"match":"matches")+" first" : "Choose a transcript";
    el("hits").textContent=total?total.toLocaleString("en-US")+(total===1?" match":" matches")+" · "+help:"No matches. Try a PB ID, predicted gene, or protein name.";
    result.replaceChildren();result.scrollTop=0;
    appendOptions();activate(0,false);
  }
  field.addEventListener("input",search);
  field.addEventListener("click",()=>{if(el("popup").hidden) search();});
  field.addEventListener("keydown",e=>{
    if(e.isComposing)return;
    if(e.key==="Escape"){e.preventDefault();field.value="";closeResults();return;}
    if(e.key==="Tab"){closeResults();return;}
    if(e.key==="Enter"){
      e.preventDefault();
      if(el("popup").hidden)search();
      else if(matches.length)choose(matches[cursor]);
    }
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();
      if(el("popup").hidden) search();
      else activate(cursor+(e.key==="ArrowUp"?-1:1),true);
    }
  });
  result.addEventListener("scroll",()=>{if(result.scrollHeight-result.scrollTop-result.clientHeight<48)appendOptions();});
  el("more").onclick=()=>{appendOptions();field.focus({preventScroll:true});};
  el("clear").onclick=()=>{field.value="";closeResults();field.focus({preventScroll:true});};
  el("search").addEventListener("focusout",e=>{
    if(!el("search").contains(e.relatedTarget))closeResults();
  });
  el("popup").addEventListener("mousedown",e=>e.preventDefault());
  ui.addEventListener("pointerdown",e=>{if(!el("search").contains(e.target))closeResults();});
  for(const b of ui.querySelectorAll("[data-example]"))b.onclick=()=>select(byId.get(b.dataset.example));
  el("prev").onclick=()=>select(activeList[listIndex-1],activeList,activeQuery);
  el("next").onclick=()=>select(activeList[listIndex+1],activeList,activeQuery);
  el("resetFilter").onclick=()=>select(selected);
  for (const mode of ["local","global"]) el(mode).onclick=()=>{scope=mode; hover=null;status();render();};

  function inspect() {
    el("permalink").href=viewLink();
    const key=hover||locked;
    const path=key?lineage(key):[];
    for(const item of chart.querySelectorAll("[data-cell]")){
      const active=item.dataset.cell===key;
      item.setAttribute("aria-pressed",String(item.dataset.cell===locked));
      const ring=item.querySelector(".outline");
      ring.setAttribute("stroke",active?"#cf541f":path.includes(item.dataset.cell)?"#d9804f":"none");
      ring.setAttribute("stroke-width",active?"2.8":"1.5");
    }
    for(const link of chart.querySelectorAll("[data-link]")){
      const active=path.includes(link.dataset.link);
      if(active)link.parentNode.append(link);
      link.setAttribute("stroke",active?"#c3602c":"#91a9b1");
      link.setAttribute("stroke-width",active?2.4:1.45);
    }
    el("inspect").hidden=!key;
    el("guide").hidden=!!key;
    el("release").hidden=!locked;
    el("detail").textContent=key?key+"   ·   "+selected.raw[key]:"";
    el("trail").textContent=key?path.join("  →  "):"";
  }
  function pin(k) {
    locked=locked===k?null:k;
    hover=null; inspect();
  }
  el("release").onclick=()=>{locked=hover=null;inspect();};
  function cellGroup(group,k,kind) {
    const g=svg(group,"g",{"data-cell":k,role:"button",tabindex:0,
      "aria-label":kind+", "+k+", "+names[stage(k)]+", mean expression "+selected.raw[k]});
    svg(g,"title",{},k+" · "+selected.raw[k]);
    g.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch"&&!locked){hover=k;inspect();}});
    g.addEventListener("pointerleave",()=>{if(hover===k){hover=null;inspect();}});
    g.addEventListener("focus",()=>{if(!locked){hover=k;inspect();}});
    g.addEventListener("blur",()=>{hover=null;inspect();});
    g.addEventListener("click",()=>pin(k));
    g.addEventListener("keydown",e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();pin(k);}
      if(e.key==="Escape"){locked=hover=null;inspect();}
    });
    return g;
  }
  function diagram(target,w,portable=false) {
    const compact=w<640, small=w<420;
    const color="#102f40", sub="#44616d";
    const text=(g,x,y,s,size=13,weight=500,fill=color,anchor="middle")=>
      svg(g,"text",{x,y,"font-size":size,"font-weight":weight,fill,"text-anchor":anchor,"pointer-events":"none"},s);
    const rule=(x1,y1,x2,y2)=>svg(target,"line",{x1,y1,x2,y2,stroke:"#d4e0df","stroke-width":1});
    const top = portable ? 90 : 0;
    const xcol=[.084,.256,.445,.651,.886].map(x=>x*w);
    const figH=compact?(small?118:141):Math.min(176,w*.18);
    const treeY=top+(compact?figH*2+62:figH+52);
    const row=compact?64:Math.min(46,Math.max(36,w*.047));
    const treeH=compact?5*row:8*row;
    const h=treeY+treeH+5;
    target.setAttribute("viewBox",`0 0 ${w} ${h}`);
    target.setAttribute("width",portable?w:"100%");
    target.setAttribute("height",h);
    target.setAttribute("font-family","-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif");
    target.setAttribute("aria-label","Mean expression for "+selectedLabel(selected)+" from egg through eight cells."+(portable?"":" Select a cell to trace its ancestry."));
    svg(target,"title",{},"Platynereis · "+selectedLabel(selected));
    if(portable) {
      svg(target,"rect",{x:0,y:0,width:w,height:h,fill:"white"});
      text(target,18,31,"Platynereis     /     "+selectedLabel(selected),21,650,color,"start");
      text(target,18,58,"Mean expression · "+(scope==="local"?"transcript":"dataset")+" scale",14,500,sub,"start");
      const defs=svg(target,"defs"),grad=svg(defs,"linearGradient",{id:"means"});
      palette.forEach((col,i)=>svg(grad,"stop",{offset:i/(palette.length-1),"stop-color":col}));
      svg(target,"rect",{x:w-263,y:24,width:236,height:12,rx:2,fill:domain()?"url(#means)":palette[0]});
      text(target,w-263,58,"0",13,500,color,"start");
      text(target,w-27,58,tick(domain()),13,500,color,"end");
      rule(12,77,w-12,77);
    }
    const point={};
    for (const [i,layer] of layers.entries()) {
      const cx=compact?(i<3?(i+.5)*w/3:(i===3?.245:.736)*w):xcol[i];
      const y=top+(compact&&i>=3 ? figH+26:3);
      const dim=compact?(i<3?Math.min(w*.255,figH-22):Math.min(w*.39,figH-8)):Math.min(figH*(i===4?.98:.82),w*(i===4?.208:.152));
      const cy=y+figH*.55+14;
      text(target,cx,y+14,names[i],compact?13:14,650,sub);
      const transform=`translate(${cx} ${cy}) scale(${dim/32}) translate(${-layer.x} ${-layer.y})`;
      const embryo=svg(target,"g",{transform});
      svg(embryo,"path",{d:layer.paths[0],fill:i===0?"#c4d4d5":"#516d78",stroke:"#526d76","stroke-width":.24});
      if(i===0)svg(embryo,"path",{d:layer.paths[1],fill:"#ffffff",stroke:"#526d76","stroke-width":.25});
      for (const [j,k] of layer.order.entries()){
        const {fill,ink}=scale(k);
        const g=cellGroup(embryo,k,"Embryo");
        const path=layer.paths[j+1];
        svg(g,"path",{d:path,fill});
        svg(g,"path",{d:path,fill:"none",class:"outline","pointer-events":"none","vector-effect":"non-scaling-stroke"});
        const size=i===4?2.92:i===3?4.25:4.15;
        text(g,label[k][0],label[k][1]+size*.34,k,size,650,ink);
      }
    }
    const breakY=treeY-13;
    rule(0,breakY,w,breakY);
    const bw=compact?Math.min(61,w/8-3):Math.min(116,Math.max(89,w*.130));
    const bh=compact?43:row-9;
    const padX=compact?0:2;
    levels.forEach((keys,i)=>keys.forEach((k,j)=>{
      const ratio=(j+.5)/keys.length;
      point[k]=compact?[ratio*(w-2*padX)+padX,treeY+row*(i+.5)] : [xcol[i],treeY+treeH*ratio];
    }));
    // Elbow connectors. A dashed edge separates pre-cleavage stages.
    const connectors=svg(target,"g");
    for (const [k,p] of Object.entries(parent)){
      const [x,y]=point[k], [u,v]=point[p];
      const joint=compact?(y+v)/2:(x+u)/2;
      const d=compact?`M${u} ${v} V${joint} H${x} V${y}`:`M${u} ${v} H${joint} V${y} H${x}`;
      svg(connectors,"path",{d,fill:"none","data-link":k,"stroke-linejoin":"round",stroke:"#91a9b1","stroke-width":1.45,
        "stroke-dasharray":p==="Egg"?"4 3":"none"});
    }
    for(const key of cells) {
      const [x,y]=point[key], g=cellGroup(target,key,"Lineage"),{fill,ink}=scale(key);
      const wide=compact&&stage(key)<4;
      const W=wide?Math.min(90,w/4-6):bw;
      const shape={x:x-W/2,y:y-bh/2,width:W,height:bh,rx:compact?5:6};
      svg(g,"rect",{...shape,fill,stroke:"#0a3649","stroke-opacity":.26,"stroke-width":1});
      svg(g,"rect",{...shape,fill:"none",class:"outline","pointer-events":"none","vector-effect":"non-scaling-stroke"});
      const val=number(selected.value[key]);
      if(compact){
        text(g,x,y-2,key,13,680,ink);
        text(g,x,y+13,val,small&&!wide?(w<348?10:11):12,500,ink);
      }else{
        text(g,x-W/2+8,y+4.5,key,w<720?12:14,700,ink,"start");
        text(g,x+W/2-8,y+4.5,val,w<720||val.length>4?11:13,470,ink,"end");
      }
    }
    if(!compact) {
      text(target,xcol[0]-bw/2,treeY+21,"Cell lineage",15,650,color,"start");
      text(target,xcol[0]-bw/2,treeY+42,"Mean expression",12,460,sub,"start");
    }else{
      text(target,5,treeY+row/2+4,"Cell lineage",small?12:14,660,sub,"start");
    }
    return h;
  }
  function render() {
    const w=Math.max(265,Math.floor(chart.parentElement.getBoundingClientRect().width)||800);
    lastWidth=w;chart.replaceChildren();diagram(chart,w);inspect();
  }
  const resize=new ResizeObserver(([e])=>{if(e.contentRect.width>0 && Math.floor(e.contentRect.width)!==lastWidth)render();});
  resize.observe(chart.parentElement);
  if(invalidate) invalidate.then(()=>resize.disconnect());
  function download(content,type,ext){
    const url=URL.createObjectURL(new Blob([content],{type}));
    const a=html(ui,"a");a.href=url;a.download="Platynereis-"+selected.id+ext;
    a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  el("saveTable").onclick=()=>download(["Transcript\tCell\tStage\tMean_expression",
    ...cells.map(k=>[selected.id,k,names[stage(k)],selected.raw[k]].join("\t"))].join("\n")+"\n","text/tab-separated-values;charset=utf-8",".tsv");
  el("saveFigure").onclick=()=>{
    const sheet=document.createElementNS(ns,"svg");
    diagram(sheet,980,true);
    for(const node of sheet.querySelectorAll("[role]")){
      node.removeAttribute("role");node.removeAttribute("tabindex");
    }
    download(new XMLSerializer().serializeToString(sheet),"image/svg+xml",".svg");
  };
  if(!invalidate) window.addEventListener("hashchange",()=>{
    restore(window.location.hash);
    select(selected);
  });
  status(); render();
  return container;
}
