import { catalog, providers } from './catalog.ts';
import { optimizeWorkload } from './engine.ts';
import { validateIntake, MAX_LINES } from './intake.ts';

const tasks = {chat:'Chat',classification:'Classification / extraction',summarisation:'Summarisation',
  code:'Code generation',rag:'RAG / Q&A',agentic:'Agentic / multi-step'};
const quality = {frontier:'Must stay frontier','good-enough':'Good enough is fine',cheapest:'Cheapest that works'};
const key = 'spendlens.manual.v1';
const form = document.querySelector('form')!;
const lines = document.getElementById('lines')!;
const status = document.getElementById('status')!;
const report = document.getElementById('report')!;
const add = document.querySelector<HTMLButtonElement>('#add')!;
const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd = (v:number)=> v>0 && v<.01 ? '<$0.01' : currency.format(v);
const nameOf = (id:string)=>catalog.find(m=>m.id===id)!.name;
const options = (entries:Record<string,string>) => Object.entries(entries)
  .map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('');
const defaults = {label:'Support chat',provider:'openai',modelId:'gpt-6.2-sol',requests:'40000',
  inputTokens:'2000',outputTokens:'350',task:'chat',requirement:'good-enough',prefix:'0',batch:'0'};
type Draft = Record<string,string>;
function drafts(){
  return Array.from(lines.children, row => Object.fromEntries(
    Array.from(row.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'), el=>[el.name,el.value])
  ) as Draft);
}
function save(){
  report.hidden=true;
  try {localStorage.setItem(key,JSON.stringify(drafts()));status.textContent='Draft saved in this browser.';}
  catch {status.textContent='Browser storage unavailable. Changes will be lost on reload.';}
}
function refresh(){
  add.disabled=lines.children.length>=MAX_LINES;
  Array.from(lines.children).forEach((row,i)=>{
    row.querySelector('h2')!.textContent='Workload '+(i+1);
    row.querySelector('button')!.hidden=lines.children.length===1;
  });
}
function append(data:Draft){
  const row=document.createElement('article');
  const number=(field:string,label:string,max:number,min=0)=>
    '<label>'+label+'<input type="number" required step="1" min="'+min+'" max="'+max+'" name="'+field+'"></label>';
  // Only constant labels and catalog entries enter markup. Stored inputs are assigned as values.
  row.innerHTML='<div class="row"><h2></h2><button type="button" class="remove">Remove</button></div>'+
    '<div class="grid"><label>Workload name<input required maxlength="100" name="label"></label>'+
    '<label>Provider<select name="provider">'+options(providers)+'</select></label>'+
    '<label>Current model<select required name="modelId"></select></label>'+
    number('requests','Requests per month',1e9,1)+number('inputTokens','Input tokens / request',64000)+
    number('outputTokens','Output tokens / request',8192)+
    '<label>Task<select name="task">'+options(tasks)+'</select></label>'+
    '<label>Quality<select name="requirement">'+options(quality)+'</select></label>'+
    number('prefix','Repeated prefix (%)',100)+number('batch','Can wait 24 hours (%)',100)+'</div>';
  const provider=row.querySelector<HTMLSelectElement>('[name=provider]')!;
  const model=row.querySelector<HTMLSelectElement>('[name=modelId]')!;
  function populate(){
    model.innerHTML=options(Object.fromEntries(catalog.filter(m=>m.provider===provider.value).map(m=>[m.id,m.name])));
  }
  for(const field of row.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select')){
    if(field===model) populate();
    field.value=data[field.name]??'';
    if(field instanceof HTMLSelectElement && !field.value) throw Error('Invalid saved selection');
  }
  provider.onchange=()=>{populate();save();};
  row.querySelector('button')!.onclick=()=>{row.remove();refresh();save();add.focus();};
  lines.append(row);
  refresh();
}
try{
  const restored=JSON.parse(localStorage.getItem(key)??'null');
  if(restored===null){append(defaults);status.textContent='Sample workload · edit the figures to match your usage.';}
  else{
    if(!Array.isArray(restored)||!restored.length||restored.length>MAX_LINES) throw Error();
    restored.forEach(append);
    status.textContent='Saved draft restored.';
  }
}catch{lines.replaceChildren();append(defaults);status.textContent='Could not restore draft. Showing sample figures.';}
form.oninput=save;
add.onclick=()=>{
  if(add.disabled)return;
  append({...defaults,label:'Task '+(lines.children.length+1)});
  lines.lastElementChild!.querySelector('input')!.focus();save();
};
document.getElementById('reset')!.onclick=()=>{
  if(!confirm('Discard all workloads and restore the example?'))return;
  lines.replaceChildren();append(defaults);report.hidden=true;
  try{localStorage.removeItem(key);status.textContent='Cleared. Showing sample figures.';}
  catch{status.textContent='Unable to remove saved data.';}
};
function output(tag:string,value:string,parent=report){
  const element=document.createElement(tag);element.textContent=value;parent.append(element);return element;
}
form.onsubmit=event=>{
  event.preventDefault();report.hidden=true;
  try{
    const raw=drafts().map(d=>({...d,requests:Number(d.requests),inputTokens:Number(d.inputTokens),
      outputTokens:Number(d.outputTokens),repeatedPrefixShare:Number(d.prefix)/100,batchableShare:Number(d.batch)/100,inferred:[]}));
    const workloads=validateIntake({lines:raw},catalog.map(m=>m.id)).map(l=>l.workload);
    const result=optimizeWorkload(workloads,catalog);
    report.replaceChildren();output('h2','Estimated costs');
    const grid=output('div','');grid.className='grid';
    const saved=result.current-result.beforeCommitment;
    for(const [label,value] of [['Current / month',result.current],['Optimised / month',result.beforeCommitment],
      ['Annual savings',saved*12]] as const){
      output('strong',usd(value),output('div',label,grid)).className='stat';
    }
    output('p',usd(saved)+' saved monthly before commitment. A hypothetical 20% Meterline discount would bring spend to '+usd(result.optimized)+'/month.');
    result.reports.forEach((r,i)=>{
      output('h3',workloads[i]!.label+' · '+nameOf(r.currentModelId));
      output('p',r.allocations.map(a=>Math.round(a.share*100)+'% '+nameOf(a.modelId)).join(' + ')+
        ' · '+usd(r.current)+' → '+usd(r.beforeCommitment)+' per month');
      output('p',r.reason);
      output('p','Replacement '+usd(r.savings.downgrade)+' · Routing '+usd(r.savings.routing)+
        ' · Cache '+usd(r.savings.cache)+' · Batch '+usd(r.savings.batch));
      const list=output('ol','');
      for(const option of r.alternatives)output('li',nameOf(option.modelId)+' · Tier '+option.tier+' · '+usd(option.estimatedMonthlyCost)+'/month',list);
    });
    status.textContent='Review model quality on representative examples before switching.';
    report.hidden=false;report.focus();
  }catch(error){status.textContent=error instanceof Error?error.message:'Review the workload values.';}
};
