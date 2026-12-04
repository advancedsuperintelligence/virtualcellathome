import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import worker from '../src/index';
import {lookupCuratedDrug} from '../src/validation';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
function prepare(sql:string,values:any[]=[]):any {
  return {bind:(...v:any[])=>prepare(sql,v),first:async()=>db.prepare(sql).get(...values)??null,
    all:async()=>({results:db.prepare(sql).all(...values)}),run:async()=>({meta:db.prepare(sql).run(...values)})};
}
const env:any={DB:{prepare,batch:async(q:any[])=>Promise.all(q.map(s=>s.run()))}};
const ctx:any={waitUntil(){}};
const drug=['Panobinostat','Trametinib','Metformin'].find(x=>lookupCuratedDrug(x)?.canonical_smiles);
assert.ok(drug);
async function request(cell:string, dose:string, extra:Record<string,unknown>={}) {
  const response=await worker.fetch(new Request('https://fixture.invalid/api/custom-task',{method:'POST',
    body:JSON.stringify({dataset:'tahoe',cell_context:cell,mode:'single_drug',drug,dose,execution_tier:'speedrun',...extra})}),env,ctx);
  return {status:response.status,data:await response.json() as any};
}
for (const [cell,ach] of [['A-427','000757'],['A549','000681'],['PANC-1','000164'],['MIA PaCa-2','000601'],['AsPC-1','000222']]) {
  const r=await request(cell,'0.05 µM');assert.equal(r.status,201,JSON.stringify(r.data));
  const row:any=db.prepare('SELECT * FROM blocks WHERE block_id=?').get(r.data.block_id);
  assert.equal(row.cell_depmap_id,'ACH-'+ach);assert.equal(row.dose_um,0.05);
  const asset=readFileSync(new URL('../public'+row.baseline_asset,import.meta.url));
  assert.equal(createHash('sha256').update(asset).digest('hex'),row.baseline_file_sha256);
  assert.equal(row.baseline_sha256,JSON.parse(row.drugs_json)[0].baseline_sha256);
}
assert.equal((await request('A-427','100 nM')).status,400);
assert.equal((await request('PANC-1','0.5 uM',{baseline_id:'tahoe-plate5-dmso-ach-000164-v1'})).status,400);
console.log('Five normal Speedrun POST routes used the correct DepMap line, dose and asset bytes; invalid units and unsupported baseline rejected.');
const full=await request('A-427','0.15 uM',{execution_tier:'full'});
assert.ok([200,201].includes(full.status),JSON.stringify(full.data));
const fast=await request('A-427','0.15 uM');
assert.equal(fast.status,201,JSON.stringify(fast.data));
assert.equal(fast.data.execution_tier,'logit_screen_v1');
const manifest=JSON.parse(readFileSync(new URL('../public/assets/data/a427_breadth_005_manifest.json',import.meta.url),'utf8'));
env.ASSETS={fetch:async(r:Request)=>{
  try {return new Response(readFileSync(new URL('../public'+new URL(r.url).pathname,import.meta.url)));}
  catch {return new Response(null,{status:404});}
}};
const listBlocks=()=>worker.fetch(new Request('https://fixture.invalid/api/blocks'),env,ctx);
assert.equal((await listBlocks()).status,200);
const readRanges=()=>db.prepare("SELECT block_id,drug_count,drug_start_idx FROM blocks WHERE campaign_id='A427-BREADTH-005' ORDER BY drug_start_idx").all();
assert.equal(readRanges().length,1);
const base=db.prepare("SELECT * FROM blocks WHERE bounty_id=12").get()!;
db.prepare("INSERT INTO screen_entries(exp_key,block_id,mode,cell_depmap_id,cell_name,drug_name,pubchem_cid,dose_um,pathway_12_json,compact_genes_json,worker_handle,created_at,baseline_id,baseline_sha256,baseline_file_sha256,model_sha) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(
 'logit_screen_v1|ACH-000757|168312271|0.5',base.block_id,'logit_screen_v1','ACH-000757','A-427','Bisoprolol hemifumarate',168312271,0.5,'[]','{}','fixture','2026-01-01',base.baseline_id,base.baseline_sha256,base.baseline_file_sha256,'mismatched-model');
db.prepare("UPDATE blocks SET status='done' WHERE bounty_id=12").run();
await listBlocks();assert.equal(readRanges().length,1);
db.prepare("UPDATE screen_entries SET model_sha=? WHERE block_id=?").run(manifest.model_sha,base.block_id);
await Promise.all([listBlocks(),listBlocks(),listBlocks()]);
assert.deepEqual(readRanges().map(r=>[r.drug_start_idx,r.drug_count]),[[0,1],[1,112],[113,112],[225,112],[337,111]]);
await listBlocks();assert.equal(readRanges().length,5);
console.log('Existing full job leaves Speedrun available. A mismatched smoke stays gated; three concurrent refills and a retry create exactly 447 new conditions.');
