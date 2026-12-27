import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog, checked, providers} from '../src/catalog.ts';
import {TASKS} from '../src/domain.ts';
import {optimizeLine,segmentCost} from '../src/engine.ts';
import {workload} from './fixtures.ts';
import {readFileSync} from 'node:fs';

test('catalog covers six providers with unique IDs, documented pricing and task ratings',()=>{
  assert.equal(new Set(catalog.map(m=>m.id)).size,catalog.length);
  assert.equal(Object.keys(providers).length,6);
  const pricing=readFileSync('PRICING_SOURCES.md','utf8').replaceAll('\r', '');
  const tiers=readFileSync('MODEL_TIERS.md','utf8');
  assert.ok(pricing.includes('checked '+checked));
  for(const p of Object.keys(providers)) {
    const rows=catalog.filter(m=>m.provider===p);
    assert.ok(rows.length>=(p==='deepseek'?2:3));
    for(const m of rows){
      const {input, output, cache, batch} = m.standard;
      const section = pricing.split('## ' + providers[m.provider] + '\n')[1]?.split('\n## ')[0];
      assert.ok(section, m.provider);
      const entry = section.split('\n- ').filter(row => row.startsWith(m.name + ': '));
      assert.equal(entry.length, 1, m.name);
      const expected = [m.name + ': input $' + input + ' / output $' + output + ' per 1M tokens'];
      if (cache) {
        expected.push('  - Prompt caching: write $' + cache.write + ' / read $' + cache.read + ' per 1M tokens');
        expected.push('  - Minimum prefix used in the estimate: ' + cache.minPrefixTokens + ' tokens.');
      }
      if (batch) expected.push('  - Batch: input $' + batch.input + ' / output $' + batch.output + ' per 1M tokens');
      assert.ok(entry[0], m.name);
      const lines = entry[0].trimEnd().split('\n');
      assert.equal(lines.length, expected.length, m.name);
      for (const [index, label] of expected.entries()) {
        const line = lines[index];
        assert.ok(line, m.name);
        const [price, url, date] = line.split(' — ');
        assert.equal(price, label, m.name);
        if (label.includes('per 1M tokens')) {
          assert.match(url ?? '', /^<https:\/\/[^\s<>]+>$/, m.name);
          assert.equal(date, 'checked ' + checked, m.name);
        }
      }
      if (batch?.stackWithCache) assert.equal(batch.input / input, batch.output / output);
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
test('Mistral counts only full 64-token blocks including exact percentage boundaries', () => {
  const model = catalog.find(m => m.id === 'mistral-large-4')!;
  for (const [inputTokens, share, prefix] of [[63,1,0],[64,1,64],[127,1,64],[128,1,128],[6400,.29,1856]] as const) {
    const cost = segmentCost({...workload,inputTokens,repeatedPrefixShare:share},model,100);
    assert.ok(Math.abs(cost.list - cost.cached - 80 * prefix * (.7 - .07) / 1e6) < 1e-10);
  }
});
