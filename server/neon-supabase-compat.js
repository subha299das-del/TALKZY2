'use strict';
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false }, max: Number(process.env.PG_POOL_MAX || 10), idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 });
function id(v){ if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(v))) throw new Error('Invalid SQL identifier'); return '"' + String(v) + '"'; }
function tableName(v){ const p=String(v).split('.'); if(p.length===1)return '"public".'+id(p[0]); if(p.length===2)return id(p[0])+'.'+id(p[1]); throw new Error('Invalid table'); }
function cols(v){ const s=String(v||'*').trim(); if(s==='*'||!s)return '*'; return s.split(',').map(x=>{const a=x.trim().split(/\s+as\s+/i); if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(a[0]))throw new Error('Unsupported projection: '+x); return id(a[0])+(a[1]?' AS '+id(a[1]):'');}).join(','); }
class Query{
 constructor(t){this.table=tableName(t);this.action='select';this.projection='*';this.values=null;this.filters=[];this.orders=[];this.limitValue=null;this.offsetValue=null;this.returning=false;this.singleMode=null;this.countMode=null;this.head=false;this.conflict=null;this.pending=null;}
 select(c='*',o={}){this.projection=cols(c);if(this.action!=='select')this.returning=true;if(o.count)this.countMode=o.count;if(o.head)this.head=true;return this;}
 insert(v){this.action='insert';this.values=Array.isArray(v)?v:[v];return this;}
 upsert(v,o={}){this.action='upsert';this.values=Array.isArray(v)?v:[v];this.conflict=o.onConflict||null;return this;}
 update(v){this.action='update';this.values=v;return this;}
 delete(){this.action='delete';return this;}
 add(c,o,v){this.filters.push({c,o,v});return this;}
 eq(c,v){return this.add(c,'=',v);} neq(c,v){return this.add(c,'<>',v);} gt(c,v){return this.add(c,'>',v);} gte(c,v){return this.add(c,'>=',v);} lt(c,v){return this.add(c,'<',v);} lte(c,v){return this.add(c,'<=',v);}
 is(c,v){return this.add(c,v===null?'IS NULL':'IS',v);} in(c,v){return this.add(c,'IN',v);} not(c,o,v){return this.add(c,'NOT '+o,v);} filter(c,o,v){return this.add(c,o,v);} match(v){for(const k of Object.keys(v||{}))this.eq(k,v[k]);return this;}
 or(v){this.filters.push({raw:String(v)});return this;}
 order(c,o={}){this.orders.push({c:c,asc:o.ascending!==false,nulls:o.nullsFirst});return this;}
 limit(n){this.limitValue=Math.max(0,Number(n)||0);return this;} range(a,b){this.offsetValue=Math.max(0,Number(a)||0);this.limitValue=Math.max(0,Number(b)-Number(a)+1);return this;}
 single(){this.singleMode='single';return this;} maybeSingle(){this.singleMode='maybe';return this;}
 then(a,b){return this.run().then(a,b);} catch(a){return this.run().catch(a);} finally(a){return this.run().finally(a);}
 where(params){const w=[];for(const f of this.filters){if(f.raw!==undefined){const terms=f.raw.split(',').map(part=>{const m=/^([A-Za-z_][A-Za-z0-9_]*)\.(is|eq|neq|gt|gte|lt|lte)\.(.*)$/.exec(part.trim());if(!m)throw new Error('Unsupported OR expression');if(m[2]==='is'&&m[3]==='null')return id(m[1])+' IS NULL';params.push(m[3]);return id(m[1])+' '+({eq:'=',neq:'<>',gt:'>',gte:'>=',lt:'<',lte:'<='}[m[2]])+' $'+params.length;});w.push('('+terms.join(' OR ')+')');continue;}
 const c=id(f.c),o=f.o;if(o==='IS NULL'){w.push(c+' IS NULL');continue;}if(o==='IS'){params.push(f.v);w.push(c+' IS NOT DISTINCT FROM $'+params.length);continue;}if(o==='IN'||o==='NOT in'){const arr=Array.isArray(f.v)?f.v:String(f.v||'').replace(/^\(|\)$/g,'').split(',');if(!arr.length){w.push(o==='IN'?'FALSE':'TRUE');continue;}params.push(arr);w.push((o==='NOT in'?'NOT ':'')+c+' = ANY($'+params.length+')');continue;}params.push(f.v);w.push(c+' '+(o==='NOT is'?'IS DISTINCT FROM':o)+' $'+params.length);}return w.length?' WHERE '+w.join(' AND '):'';}
 async run(){if(this.pending)return this.pending;this.pending=(async()=>{const p=[];const w=this.where(p);let sql='',r;
 if(this.action==='select'){sql='SELECT '+(this.head&&this.countMode==='exact'?'COUNT(*) AS count':this.projection)+' FROM '+this.table+w;if(!this.head&&this.orders.length)sql+=' ORDER BY '+this.orders.map(o=>id(o.c)+(o.asc?' ASC':' DESC')+(o.nulls===undefined?'':o.nulls?' NULLS FIRST':' NULLS LAST')).join(',');if(!this.head&&this.limitValue!==null){p.push(this.limitValue);sql+=' LIMIT $'+p.length;}if(!this.head&&this.offsetValue!==null){p.push(this.offsetValue);sql+=' OFFSET $'+p.length;}r=await pool.query(sql,p);if(this.head&&this.countMode==='exact')return {data:null,error:null,count:Number(r.rows[0].count)};}
 else if(this.action==='insert'||this.action==='upsert'){const rows=this.values||[];if(!rows.length)return {data:[],error:null};const keys=Array.from(new Set(rows.flatMap(x=>Object.keys(x||{}))));const tuples=rows.map(row=>'('+keys.map(k=>{p.push(row[k]===undefined?null:row[k]);return '$'+p.length;}).join(',')+')');sql='INSERT INTO '+this.table+' ('+keys.map(id).join(',')+') VALUES '+tuples.join(',');if(this.action==='upsert'){if(this.conflict){const cs=this.conflict.split(',');sql+=' ON CONFLICT ('+cs.map(id).join(',')+') DO UPDATE SET '+keys.filter(k=>!cs.includes(k)).map(k=>id(k)+'=EXCLUDED.'+id(k)).join(',');}else sql+=' ON CONFLICT DO NOTHING';}if(this.returning)sql+=' RETURNING '+this.projection;r=await pool.query(sql,p);}
 else if(this.action==='update'){const set=Object.keys(this.values||{}).map(k=>{p.push(this.values[k]);return id(k)+'=$'+p.length;});sql='UPDATE '+this.table+' SET '+set.join(',')+w+(this.returning?' RETURNING '+this.projection:'');r=await pool.query(sql,p);}
 else {sql='DELETE FROM '+this.table+w+(this.returning?' RETURNING '+this.projection:'');r=await pool.query(sql,p);}
 let data=this.head?null:(r.rows||[]);if(this.singleMode==='single'){if(!data||data.length!==1)return {data:null,error:{message:'Expected exactly one row',code:'PGRST116'}};data=data[0];}else if(this.singleMode==='maybe'){if(data&&data.length>1)return {data:null,error:{message:'Multiple rows returned',code:'PGRST116'}};data=data&&data.length?data[0]:null;}return {data,error:null,count:r.rowCount};
 })().catch(e=>({data:null,error:e,count:null}));return this.pending;}
}
function createClient(){return {
 from:t=>new Query(t),
 rpc:async(name,args={})=>{try{if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))throw new Error('Invalid RPC name');const keys=Object.keys(args);const named=keys.map((k,i)=>id(k)+' => $'+(i+1)).join(',');const r=await pool.query('SELECT * FROM "public".'+id(name)+'('+named+')',keys.map(k=>args[k]));return {data:r.rows,error:null};}catch(e){return {data:null,error:e};}},
 auth:{getUser:async(token)=>{try{const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');const r=await fetch(endpoint+'/account',{headers:{'X-Appwrite-Project':process.env.APPWRITE_PROJECT_ID||'talkzy-backup','X-Appwrite-JWT':String(token)}});if(!r.ok)return {data:{user:null},error:{message:'Invalid Appwrite session'}};const u=await r.json();return {data:{user:{id:u.$id,email:u.email,user_metadata:{name:u.name}}},error:null};}catch(e){return {data:{user:null},error:e};}}},
 storage:{from:()=>({remove:async()=>({data:null,error:new Error('Appwrite media object mapping is not migrated; storage deletion is disabled safely')})})}
};}
module.exports={createClient,pool};