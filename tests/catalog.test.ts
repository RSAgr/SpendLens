import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog, providers} from '../src/catalog.ts';
import {TASKS} from '../src/domain.ts';
import {optimizeLine,segmentCost} from '../src/engine.ts';
import {workload} from './fixtures.ts';
import {readFileSync} from 'node:fs';

test('catalog covers six providers with unique IDs, documented pricing and task ratings',()=>{
  assert.equal(new Set(catalog.map(m=>m.id)).size,catalog.length);
  assert.equal(Object.keys(providers).length,6);
  const pricing=readFileSync('PRICING_SOURCES.md','utf8');
  const tiers=readFileSync('MODEL_TIERS.md','utf8');
  for(const p of Object.keys(providers)) {
    const rows=catalog.filter(m=>m.provider===p);
    assert.ok(rows.length>=(p==='deepseek'?2:3));
    for(const m of rows){
      assert.ok(pricing.includes('| '+m.name+' | '+m.standard.input+' | '+m.standard.output+' |'));
      assert.ok(tiers.includes('| '+m.name+' | '+TASKS.map(t=>m.tiers[t]).join(' | ')+' |'));
    }
  }
});
test('catalog scenarios reconcile every marginal saving on supported tasks',()=>{
  for(const model of catalog)for(const task of TASKS){
    if(!model.tiers[task])continue;
    const r=optimizeLine({...workload,modelId:model.id,task,requirement:'cheapest',
      inputTokens:10000,repeatedPrefixShare:.6,batchableShare:.7},catalog);
    assert.ok(Math.abs(r.current-r.optimized-Object.values(r.savings).reduce((a,b)=>a+b,0))<1e-7);
    assert.ok(r.optimized>=0 && r.optimized<=r.current);
  }
});
test('peak DeepSeek and Groq batch rates use different discount policies',()=>{
  const charge=(id:string)=>segmentCost({...workload,batchableShare:1},catalog.find(m=>m.id===id)!,1000);
  assert.equal(charge('deepseek-flash').batched,.54);
  assert.equal(charge('openai/gpt-oss-120b').batched,.236);
});
test('Gemini Carbon uses its 4096 token prefix threshold',()=>{
  const cost=(inputTokens:number)=>segmentCost({...workload,inputTokens,repeatedPrefixShare:1},catalog.find(m=>m.id==='gemini-4-carbon')!,200);
  assert.equal(cost(4095).cached,cost(4095).list);
  assert.ok(cost(4096).cached<cost(4096).list);
});
