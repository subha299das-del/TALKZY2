'use strict';
const crypto = require('crypto');
const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false },
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});
function id(v) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(v))) throw new Error('Invalid SQL identifier');
  return '"' + String(v) + '"';
}
function tableName(v) {
  const p = String(v).split('.');
  if (p.length === 1) return '"public".' + id(p[0]);
  if (p.length === 2) return id(p[0]) + '.' + id(p[1]);
  throw new Error('Invalid table');
}
function splitTop(value) {
  const out = []; let depth = 0; let start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (value[i] === ',' && depth === 0) { out.push(value.slice(start, i).trim()); start = i + 1; }
  }
  if (value.slice(start).trim()) out.push(value.slice(start).trim());
  return out;
}
function returningProjectionSql(raw) {
  return splitTop(String(raw || '*')).map(field => {
    if (field === '*') return '*';
    const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s+as\s+([A-Za-z_][A-Za-z0-9_]*))?$/i.exec(field);
    if (!m) throw new Error('Unsupported RETURNING projection: ' + field);
    return id(m[1]) + (m[2] ? ' AS ' + id(m[2]) : '');
  }).join(', ');
}
async function projectionSql(raw, baseTable) {
  const fields = splitTop(String(raw || '*'));
  const base = String(baseTable).split('.').pop().replace(/"/g, '');
  const out = [];
  for (const field of fields) {
    if (field === '*') { out.push('b.*'); continue; }
    const rel = /^(?:([A-Za-z_][A-Za-z0-9_]*):)?([A-Za-z_][A-Za-z0-9_]*)\(([^()]*)\)$/.exec(field);
    if (rel) {
      const alias = rel[1] || rel[2], related = rel[2];
      const names = rel[3].split(',').map(x => x.trim()).filter(Boolean);
      if (!names.length || names.some(x => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(x))) throw new Error('Unsupported nested select');
      const fk = await pool.query(
        'SELECT kcu.column_name FROM information_schema.key_column_usage kcu JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name=kcu.constraint_name AND ccu.constraint_schema=kcu.constraint_schema WHERE kcu.table_schema=$1 AND kcu.table_name=$2 AND ccu.table_schema=$1 AND ccu.table_name=$3 AND ccu.column_name=$4 LIMIT 1',
        ['public', base, related, 'id']
      );
      if (!fk.rows.length) throw new Error('Missing foreign key for nested relation ' + related);
      const obj = names.map(n => "'" + n + "', r." + id(n)).join(',');
      out.push('(SELECT jsonb_build_object(' + obj + ') FROM ' + tableName(related) + ' r WHERE r.' + id('id') + '=b.' + id(fk.rows[0].column_name) + ' LIMIT 1) AS ' + id(alias));
      continue;
    }
    const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s+as\s+([A-Za-z_][A-Za-z0-9_]*))?$/i.exec(field);
    if (!m) throw new Error('Unsupported select expression: ' + field);
    out.push('b.' + id(m[1]) + (m[2] ? ' AS ' + id(m[2]) : ''));
  }
  return out.join(', ');
}
class Query {
  constructor(table) {
    this.table = tableName(table); this.action = 'select'; this.projection = '*'; this.values = null;
    this.filters = []; this.orders = []; this.limitValue = null; this.offsetValue = null;
    this.returning = false; this.singleMode = null; this.countMode = null; this.head = false; this.conflict = null; this.pending = null;
  }
  select(columns='*', options={}) { this.projection = String(columns || '*'); if (this.action !== 'select') this.returning = true; if (options.count) this.countMode = options.count; if (options.head) this.head = true; return this; }
  insert(values) { this.action='insert'; this.values=Array.isArray(values)?values:[values]; return this; }
  upsert(values, options={}) { this.action='upsert'; this.values=Array.isArray(values)?values:[values]; this.conflict=options.onConflict||null; return this; }
  update(values) { this.action='update'; this.values=values; return this; }
  delete() { this.action='delete'; return this; }
  add(column, operator, value) { this.filters.push({column,operator,value}); return this; }
  eq(c,v){return this.add(c,'=',v);} neq(c,v){return this.add(c,'<>',v);} gt(c,v){return this.add(c,'>',v);} gte(c,v){return this.add(c,'>=',v);} lt(c,v){return this.add(c,'<',v);} lte(c,v){return this.add(c,'<=',v);}
  is(c,v){return this.add(c,v===null?'IS NULL':'IS',v);} in(c,v){return this.add(c,'IN',v);} ilike(c,v){return this.add(c,'ILIKE',v);} not(c,o,v){return this.add(c,'NOT '+o,v);} filter(c,o,v){return this.add(c,o,v);}
  match(values){for(const k of Object.keys(values||{}))this.eq(k,values[k]);return this;}
  or(expression){this.filters.push({raw:String(expression)});return this;}
  order(column,options={}){this.orders.push({column,ascending:options.ascending!==false,nullsFirst:options.nullsFirst});return this;}
  limit(n){this.limitValue=Math.max(0,Number(n)||0);return this;}
  range(from,to){this.offsetValue=Math.max(0,Number(from)||0);this.limitValue=Math.max(0,Number(to)-Number(from)+1);return this;}
  single(){this.singleMode='single';return this;} maybeSingle(){this.singleMode='maybe';return this;}
  then(resolve,reject){return this.run().then(resolve,reject);} catch(reject){return this.run().catch(reject);} finally(fn){return this.run().finally(fn);}
  where(params) {
    const clauses=[];
    for(const f of this.filters) {
      if(f.raw!==undefined) {
        const terms=splitTop(f.raw).map(part=>{
          const m=/^([A-Za-z_][A-Za-z0-9_]*)\.(is|eq|neq|gt|gte|lt|lte|in)\.(.*)$/i.exec(part.trim());
          if(!m)throw new Error('Unsupported OR expression');
          if(m[2]==='is'&&m[3]==='null')return id(m[1])+' IS NULL';
          if(m[2]==='in') {
            const values=m[3].replace(/^\(|\)$/g,'').split(',').filter(Boolean);
            if(!values.length)return 'FALSE';
            params.push(values); return id(m[1])+' = ANY($'+params.length+')';
          }
          params.push(m[3]);
          return id(m[1])+' '+({eq:'=',neq:'<>',gt:'>',gte:'>=',lt:'<',lte:'<='}[m[2]])+' $'+params.length;
        });
        clauses.push('('+terms.join(' OR ')+')'); continue;
      }
      const c=id(f.column), op=f.operator;
      if(op==='IS NULL'){clauses.push(c+' IS NULL');continue;}
      if(op==='IS'){params.push(f.value);clauses.push(c+' IS NOT DISTINCT FROM $'+params.length);continue;}
      if(op==='IN'||op==='NOT in') {
        const arr=Array.isArray(f.value)?f.value:String(f.value||'').replace(/^\(|\)$/g,'').split(',');
        if(!arr.length){clauses.push(op==='IN'?'FALSE':'TRUE');continue;}
        params.push(arr);clauses.push((op==='NOT in'?'NOT ':'')+c+' = ANY($'+params.length+')');continue;
      }
      params.push(f.value); clauses.push(c+' '+(op==='NOT is'?'IS DISTINCT FROM':op)+' $'+params.length);
    }
    return clauses.length?' WHERE '+clauses.join(' AND '):'';
  }
  async run() {
    if(this.pending)return this.pending;
    this.pending=(async()=>{
      const params=[];const where=this.where(params);let sql='';let result;
      if(this.action==='select') {
        const projection=this.head&&this.countMode==='exact'?'COUNT(*) AS count':await projectionSql(this.projection,this.table);
        sql='SELECT '+projection+' FROM '+this.table+' b'+where;
        if(!this.head&&this.orders.length)sql+=' ORDER BY '+this.orders.map(o=>id(o.column)+(o.ascending?' ASC':' DESC')+(o.nullsFirst===undefined?'':o.nullsFirst?' NULLS FIRST':' NULLS LAST')).join(',');
        if(!this.head&&this.limitValue!==null){params.push(this.limitValue);sql+=' LIMIT $'+params.length;}
        if(!this.head&&this.offsetValue!==null){params.push(this.offsetValue);sql+=' OFFSET $'+params.length;}
        result=await pool.query(sql,params);
        if(this.head&&this.countMode==='exact')return {data:null,error:null,count:Number(result.rows[0].count)};
      } else if(this.action==='insert'||this.action==='upsert') {
        const rows=this.values||[];if(!rows.length)return {data:[],error:null};
        const keys=Array.from(new Set(rows.flatMap(x=>Object.keys(x||{}))));
        const tuples=rows.map(row=>'('+keys.map(k=>{params.push(row[k]===undefined?null:row[k]);return '$'+params.length;}).join(',')+')');
        sql='INSERT INTO '+this.table+' ('+keys.map(id).join(',')+') VALUES '+tuples.join(',');
        if(this.action==='upsert') {
          if(this.conflict) {
            const cs=this.conflict.split(',');const updates=keys.filter(k=>!cs.includes(k));
            sql+=' ON CONFLICT ('+cs.map(id).join(',')+') '+(updates.length?'DO UPDATE SET '+updates.map(k=>id(k)+'=EXCLUDED.'+id(k)).join(','):'DO NOTHING');
          } else sql+=' ON CONFLICT DO NOTHING';
        }
        if(this.returning)sql+=' RETURNING '+returningProjectionSql(this.projection);
        result=await pool.query(sql,params);
      } else if(this.action==='update') {
        const sets=Object.keys(this.values||{}).map(k=>{params.push(this.values[k]);return id(k)+'=$'+params.length;});
        sql='UPDATE '+this.table+' SET '+sets.join(',')+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      } else {
        sql='DELETE FROM '+this.table+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      }
      let data=this.head?null:(result.rows||[]);
      if(this.singleMode==='single'){if(!data||data.length!==1)return {data:null,error:{message:'Expected exactly one row',code:'PGRST116'}};data=data[0];}
      else if(this.singleMode==='maybe'){if(data&&data.length>1)return {data:null,error:{message:'Multiple rows returned',code:'PGRST116'}};data=data&&data.length?data[0]:null;}
      return {data,error:null,count:result.rowCount};
    })().catch(error=>({data:null,error,count:null}));
    return this.pending;
  }
}
async function appwriteUser(token) {
  const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
  const response=await fetch(endpoint+'/account',{headers:{'X-Appwrite-Project':process.env.APPWRITE_PROJECT_ID||'talkzy-backup','X-Appwrite-JWT':String(token)}});
  if(!response.ok)return null;
  return await response.json();
}
async function mapAppwriteIdentity(user) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const mapped=await client.query('SELECT auth_user_id FROM public.talkzy_appwrite_identity_map WHERE appwrite_user_id=$1 FOR UPDATE',[user.$id]);
    if(mapped.rows.length){await client.query('COMMIT');return mapped.rows[0].auth_user_id;}
    let authId=null;
    if(user.email) {
      const existing=await client.query('SELECT id FROM auth.users WHERE lower(email)=lower($1) ORDER BY created_at LIMIT 1',[user.email]);
      if(existing.rows.length)authId=existing.rows[0].id;
    }
    if(!authId) {
      authId=crypto.randomUUID();
      await client.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES($1,$2,$3::jsonb)',[authId,user.email||null,JSON.stringify({name:user.name||''})]);
    }
    const founderEmail=String(process.env.TALKZY_FOUNDER_EMAIL||'subha299das@gmail.com').trim().toLowerCase();
    const founderTalkzyId=String(process.env.TALKZY_FOUNDER_ID||'1357935').trim();
    const isFounder=String(user.email||'').trim().toLowerCase()===founderEmail;
    const profile=await client.query('SELECT talkzy_id FROM public.talkzy_profiles WHERE id=$1',[authId]);
    if(isFounder) {
      const occupied=await client.query('SELECT id FROM public.talkzy_profiles WHERE talkzy_id=$1 AND id<>$2 LIMIT 1',[founderTalkzyId,authId]);
      if(occupied.rows.length)throw new Error('Founder TALKZY ID is already assigned to another account; refusing to change either account.');
      if(profile.rows.length) {
        await client.query('UPDATE public.talkzy_profiles SET talkzy_id=$2 WHERE id=$1 AND talkzy_id<>$2',[authId,founderTalkzyId]);
      } else {
        await client.query(
          'INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3)',
          [authId,founderTalkzyId,String(user.name||'TALKZY Founder').slice(0,80)]
        );
      }
    } else if(!profile.rows.length) {
      let created=false;
      for(let i=0;i<20&&!created;i++) {
        const talkzyId=String(1000000+crypto.randomInt(0,9000000));
        const ins=await client.query('INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[authId,talkzyId,String(user.name||'TALKZY User').slice(0,80)]);
        created=ins.rowCount===1;
      }
      if(!created)throw new Error('Could not allocate unique TALKZY ID');
    }
    await client.query('INSERT INTO public.talkzy_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING',[authId]);
    await client.query('INSERT INTO public.talkzy_appwrite_identity_map(appwrite_user_id,auth_user_id) VALUES($1,$2)',[user.$id,authId]);
    await client.query('COMMIT');
    return authId;
  } catch(error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
function createNeonDataClient() {
  return {
    from:table=>new Query(table),
    rpc:async(name,args={})=>{
      try {
        if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))throw new Error('Invalid RPC name');
        const keys=Object.keys(args);
        const named=keys.map((k,i)=>id(k)+' => $'+(i+1)).join(',');
        const meta=await pool.query('SELECT p.proretset,t.typtype FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_type t ON t.oid=p.prorettype WHERE n.nspname=$1 AND p.proname=$2 LIMIT 1',['public',name]);
        if(!meta.rows.length)throw new Error('Function not found: '+name);
        const set=!!meta.rows[0].proretset||meta.rows[0].typtype==='c';
        const result=await pool.query((set?'SELECT * FROM ':'SELECT ')+'"public".'+id(name)+'('+named+')'+(set?'':' AS result'),keys.map(k=>args[k]));
        return {data:set?result.rows:(result.rows[0]&&result.rows[0].result),error:null};
      } catch(error) { return {data:null,error}; }
    },
    auth:{getUser:async(token)=>{
      try {
        const user=await appwriteUser(token);if(!user)return {data:{user:null},error:{message:'Invalid Appwrite session'}};
        const idValue=await mapAppwriteIdentity(user);
        return {data:{user:{id:idValue,appwrite_id:user.$id,email:user.email,user_metadata:{name:user.name}}},error:null};
      } catch(error) { return {data:{user:null},error}; }
    }},
    storage:{from:sourceBucket=>({
      createSignedUrl:async(objectPath,expiresIn=3600)=>{
        const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
        const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';
        const key=process.env.APPWRITE_API_KEY;
        const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
        if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for signed media URLs')};
        try {
          const mapped=await pool.query('SELECT appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2 LIMIT 1',[bucket,String(sourceBucket)+':'+String(objectPath)]);
          if(!mapped.rows.length)return {data:null,error:new Error('Appwrite media file mapping was not found')};
          const fileId=mapped.rows[0].appwrite_file_id;
          const lifetime=Math.max(60,Math.min(3600,Number(expiresIn)||3600));
          const expiresAt=new Date(Date.now()+lifetime*1000).toISOString();
          const response=await fetch(endpoint+'/tokens/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId),{
            method:'POST',
            headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key,'Content-Type':'application/json'},
            body:JSON.stringify({expire:expiresAt})
          });
          const token=await response.json().catch(()=>({}));
          if(!response.ok||!token.secret)throw new Error('Appwrite file token creation failed: '+response.status);
          const signedUrl=endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId)+'/view?project='+encodeURIComponent(project)+'&token='+encodeURIComponent(token.secret);
          return {data:{signedUrl},error:null};
        } catch(error) { return {data:null,error}; }
      },
      remove:async(paths)=>{
      const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
      const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';const key=process.env.APPWRITE_API_KEY;
      const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
      if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for media deletion')};
      try {
        for(const path of paths||[]) {
          const directMatch=String(path).match(/^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/([A-Za-z0-9_-]+)\/view\?project=talkzy-backup(?:&.*)?$/i);
          if(directMatch) {
            const response=await fetch(endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(directMatch[1]),{method:'DELETE',headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key}});
            if(!response.ok&&response.status!==404)throw new Error('Appwrite media deletion failed: '+response.status);
            continue;
          }
          const mapped=await pool.query('SELECT id,appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2',[bucket,String(sourceBucket)+':'+String(path)]);
          for(const file of mapped.rows) {
            const response=await fetch(endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(file.appwrite_file_id),{method:'DELETE',headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key}});
            if(!response.ok)throw new Error('Appwrite media deletion failed: '+response.status);
            await pool.query('DELETE FROM public.talkzy_appwrite_storage_map WHERE id=$1',[file.id]);
          }
        }
        return {data:paths||[],error:null};
      } catch(error) { return {data:null,error}; }
    }})}
  };
}
module.exports={createNeonDataClient,pool,Query};+params.length+')';
          }
          params.push(m[3]); return id(m[1])+' '+({eq:'=',neq:'<>',gt:'>',gte:'>=',lt:'<',lte:'<='}[m[2]])+' 
        clauses.push('('+terms.join(' OR ')+')'); continue;
      }
      const c=id(f.column), op=f.operator;
      if(op==='IS NULL'){clauses.push(c+' IS NULL');continue;}
      if(op==='IS'){params.push(f.value);clauses.push(c+' IS NOT DISTINCT FROM $'+params.length);continue;}
      if(op==='IN'||op==='NOT in') {
        const arr=Array.isArray(f.value)?f.value:String(f.value||'').replace(/^\(|\)$/g,'').split(',');
        if(!arr.length){clauses.push(op==='IN'?'FALSE':'TRUE');continue;}
        params.push(arr);clauses.push((op==='NOT in'?'NOT ':'')+c+' = ANY($'+params.length+')');continue;
      }
      params.push(f.value); clauses.push(c+' '+(op==='NOT is'?'IS DISTINCT FROM':op)+' $'+params.length);
    }
    return clauses.length?' WHERE '+clauses.join(' AND '):'';
  }
  async run() {
    if(this.pending)return this.pending;
    this.pending=(async()=>{
      const params=[];const where=this.where(params);let sql='';let result;
      if(this.action==='select') {
        const projection=this.head&&this.countMode==='exact'?'COUNT(*) AS count':await projectionSql(this.projection,this.table);
        sql='SELECT '+projection+' FROM '+this.table+' b'+where;
        if(!this.head&&this.orders.length)sql+=' ORDER BY '+this.orders.map(o=>id(o.column)+(o.ascending?' ASC':' DESC')+(o.nullsFirst===undefined?'':o.nullsFirst?' NULLS FIRST':' NULLS LAST')).join(',');
        if(!this.head&&this.limitValue!==null){params.push(this.limitValue);sql+=' LIMIT $'+params.length;}
        if(!this.head&&this.offsetValue!==null){params.push(this.offsetValue);sql+=' OFFSET $'+params.length;}
        result=await pool.query(sql,params);
        if(this.head&&this.countMode==='exact')return {data:null,error:null,count:Number(result.rows[0].count)};
      } else if(this.action==='insert'||this.action==='upsert') {
        const rows=this.values||[];if(!rows.length)return {data:[],error:null};
        const keys=Array.from(new Set(rows.flatMap(x=>Object.keys(x||{}))));
        const tuples=rows.map(row=>'('+keys.map(k=>{params.push(row[k]===undefined?null:row[k]);return '$'+params.length;}).join(',')+')');
        sql='INSERT INTO '+this.table+' ('+keys.map(id).join(',')+') VALUES '+tuples.join(',');
        if(this.action==='upsert') {
          if(this.conflict) {
            const cs=this.conflict.split(',');const updates=keys.filter(k=>!cs.includes(k));
            sql+=' ON CONFLICT ('+cs.map(id).join(',')+') '+(updates.length?'DO UPDATE SET '+updates.map(k=>id(k)+'=EXCLUDED.'+id(k)).join(','):'DO NOTHING');
          } else sql+=' ON CONFLICT DO NOTHING';
        }
        if(this.returning)sql+=' RETURNING '+returningProjectionSql(this.projection);
        result=await pool.query(sql,params);
      } else if(this.action==='update') {
        const sets=Object.keys(this.values||{}).map(k=>{params.push(this.values[k]);return id(k)+'=$'+params.length;});
        sql='UPDATE '+this.table+' SET '+sets.join(',')+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      } else {
        sql='DELETE FROM '+this.table+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      }
      let data=this.head?null:(result.rows||[]);
      if(this.singleMode==='single'){if(!data||data.length!==1)return {data:null,error:{message:'Expected exactly one row',code:'PGRST116'}};data=data[0];}
      else if(this.singleMode==='maybe'){if(data&&data.length>1)return {data:null,error:{message:'Multiple rows returned',code:'PGRST116'}};data=data&&data.length?data[0]:null;}
      return {data,error:null,count:result.rowCount};
    })().catch(error=>({data:null,error,count:null}));
    return this.pending;
  }
}
async function appwriteUser(token) {
  const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
  const response=await fetch(endpoint+'/account',{headers:{'X-Appwrite-Project':process.env.APPWRITE_PROJECT_ID||'talkzy-backup','X-Appwrite-JWT':String(token)}});
  if(!response.ok)return null;
  return await response.json();
}
async function mapAppwriteIdentity(user) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const mapped=await client.query('SELECT auth_user_id FROM public.talkzy_appwrite_identity_map WHERE appwrite_user_id=$1 FOR UPDATE',[user.$id]);
    if(mapped.rows.length){await client.query('COMMIT');return mapped.rows[0].auth_user_id;}
    let authId=null;
    if(user.email) {
      const existing=await client.query('SELECT id FROM auth.users WHERE lower(email)=lower($1) ORDER BY created_at LIMIT 1',[user.email]);
      if(existing.rows.length)authId=existing.rows[0].id;
    }
    if(!authId) {
      authId=crypto.randomUUID();
      await client.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES($1,$2,$3::jsonb)',[authId,user.email||null,JSON.stringify({name:user.name||''})]);
    }
    const founderEmail=String(process.env.TALKZY_FOUNDER_EMAIL||'subha299das@gmail.com').trim().toLowerCase();
    const founderTalkzyId=String(process.env.TALKZY_FOUNDER_ID||'1357935').trim();
    const isFounder=String(user.email||'').trim().toLowerCase()===founderEmail;
    const profile=await client.query('SELECT talkzy_id FROM public.talkzy_profiles WHERE id=$1',[authId]);
    if(isFounder) {
      const occupied=await client.query('SELECT id FROM public.talkzy_profiles WHERE talkzy_id=$1 AND id<>$2 LIMIT 1',[founderTalkzyId,authId]);
      if(occupied.rows.length)throw new Error('Founder TALKZY ID is already assigned to another account; refusing to change either account.');
      if(profile.rows.length) {
        await client.query('UPDATE public.talkzy_profiles SET talkzy_id=$2 WHERE id=$1 AND talkzy_id<>$2',[authId,founderTalkzyId]);
      } else {
        await client.query(
          'INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3)',
          [authId,founderTalkzyId,String(user.name||'TALKZY Founder').slice(0,80)]
        );
      }
    } else if(!profile.rows.length) {
      let created=false;
      for(let i=0;i<20&&!created;i++) {
        const talkzyId=String(1000000+crypto.randomInt(0,9000000));
        const ins=await client.query('INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[authId,talkzyId,String(user.name||'TALKZY User').slice(0,80)]);
        created=ins.rowCount===1;
      }
      if(!created)throw new Error('Could not allocate unique TALKZY ID');
    }
    await client.query('INSERT INTO public.talkzy_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING',[authId]);
    await client.query('INSERT INTO public.talkzy_appwrite_identity_map(appwrite_user_id,auth_user_id) VALUES($1,$2)',[user.$id,authId]);
    await client.query('COMMIT');
    return authId;
  } catch(error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
function createNeonDataClient() {
  return {
    from:table=>new Query(table),
    rpc:async(name,args={})=>{
      try {
        if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))throw new Error('Invalid RPC name');
        const keys=Object.keys(args);
        const named=keys.map((k,i)=>id(k)+' => $'+(i+1)).join(',');
        const meta=await pool.query('SELECT p.proretset,t.typtype FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_type t ON t.oid=p.prorettype WHERE n.nspname=$1 AND p.proname=$2 LIMIT 1',['public',name]);
        if(!meta.rows.length)throw new Error('Function not found: '+name);
        const set=!!meta.rows[0].proretset||meta.rows[0].typtype==='c';
        const result=await pool.query((set?'SELECT * FROM ':'SELECT ')+'"public".'+id(name)+'('+named+')'+(set?'':' AS result'),keys.map(k=>args[k]));
        return {data:set?result.rows:(result.rows[0]&&result.rows[0].result),error:null};
      } catch(error) { return {data:null,error}; }
    },
    auth:{getUser:async(token)=>{
      try {
        const user=await appwriteUser(token);if(!user)return {data:{user:null},error:{message:'Invalid Appwrite session'}};
        const idValue=await mapAppwriteIdentity(user);
        return {data:{user:{id:idValue,appwrite_id:user.$id,email:user.email,user_metadata:{name:user.name}}},error:null};
      } catch(error) { return {data:{user:null},error}; }
    }},
    storage:{from:sourceBucket=>({
      createSignedUrl:async(objectPath,expiresIn=3600)=>{
        const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
        const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';
        const key=process.env.APPWRITE_API_KEY;
        const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
        if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for signed media URLs')};
        try {
          const mapped=await pool.query('SELECT appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2 LIMIT 1',[bucket,String(sourceBucket)+':'+String(objectPath)]);
          if(!mapped.rows.length)return {data:null,error:new Error('Appwrite media file mapping was not found')};
          const fileId=mapped.rows[0].appwrite_file_id;
          const lifetime=Math.max(60,Math.min(3600,Number(expiresIn)||3600));
          const expiresAt=new Date(Date.now()+lifetime*1000).toISOString();
          const response=await fetch(endpoint+'/tokens/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId),{
            method:'POST',
            headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key,'Content-Type':'application/json'},
            body:JSON.stringify({expire:expiresAt})
          });
          const token=await response.json().catch(()=>({}));
          if(!response.ok||!token.secret)throw new Error('Appwrite file token creation failed: '+response.status);
          const signedUrl=endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId)+'/view?project='+encodeURIComponent(project)+'&token='+encodeURIComponent(token.secret);
          return {data:{signedUrl},error:null};
        } catch(error) { return {data:null,error}; }
      },
      remove:async(paths)=>{
      const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
      const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';const key=process.env.APPWRITE_API_KEY;
      const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
      if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for media deletion')};
      try {
        for(const path of paths||[]) {
          const mapped=await pool.query('SELECT id,appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2',[bucket,String(sourceBucket)+':'+String(path)]);
          for(const file of mapped.rows) {
            const response=await fetch(endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(file.appwrite_file_id),{method:'DELETE',headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key}});
            if(!response.ok)throw new Error('Appwrite media deletion failed: '+response.status);
            await pool.query('DELETE FROM public.talkzy_appwrite_storage_map WHERE id=$1',[file.id]);
          }
        }
        return {data:paths||[],error:null};
      } catch(error) { return {data:null,error}; }
    }})}
  };
}
module.exports={createNeonDataClient,pool,Query};+params.length;
        });
        clauses.push('('+terms.join(' OR ')+')'); continue;
      }
      const c=id(f.column), op=f.operator;
      if(op==='IS NULL'){clauses.push(c+' IS NULL');continue;}
      if(op==='IS'){params.push(f.value);clauses.push(c+' IS NOT DISTINCT FROM $'+params.length);continue;}
      if(op==='IN'||op==='NOT in') {
        const arr=Array.isArray(f.value)?f.value:String(f.value||'').replace(/^\(|\)$/g,'').split(',');
        if(!arr.length){clauses.push(op==='IN'?'FALSE':'TRUE');continue;}
        params.push(arr);clauses.push((op==='NOT in'?'NOT ':'')+c+' = ANY($'+params.length+')');continue;
      }
      params.push(f.value); clauses.push(c+' '+(op==='NOT is'?'IS DISTINCT FROM':op)+' $'+params.length);
    }
    return clauses.length?' WHERE '+clauses.join(' AND '):'';
  }
  async run() {
    if(this.pending)return this.pending;
    this.pending=(async()=>{
      const params=[];const where=this.where(params);let sql='';let result;
      if(this.action==='select') {
        const projection=this.head&&this.countMode==='exact'?'COUNT(*) AS count':await projectionSql(this.projection,this.table);
        sql='SELECT '+projection+' FROM '+this.table+' b'+where;
        if(!this.head&&this.orders.length)sql+=' ORDER BY '+this.orders.map(o=>id(o.column)+(o.ascending?' ASC':' DESC')+(o.nullsFirst===undefined?'':o.nullsFirst?' NULLS FIRST':' NULLS LAST')).join(',');
        if(!this.head&&this.limitValue!==null){params.push(this.limitValue);sql+=' LIMIT $'+params.length;}
        if(!this.head&&this.offsetValue!==null){params.push(this.offsetValue);sql+=' OFFSET $'+params.length;}
        result=await pool.query(sql,params);
        if(this.head&&this.countMode==='exact')return {data:null,error:null,count:Number(result.rows[0].count)};
      } else if(this.action==='insert'||this.action==='upsert') {
        const rows=this.values||[];if(!rows.length)return {data:[],error:null};
        const keys=Array.from(new Set(rows.flatMap(x=>Object.keys(x||{}))));
        const tuples=rows.map(row=>'('+keys.map(k=>{params.push(row[k]===undefined?null:row[k]);return '$'+params.length;}).join(',')+')');
        sql='INSERT INTO '+this.table+' ('+keys.map(id).join(',')+') VALUES '+tuples.join(',');
        if(this.action==='upsert') {
          if(this.conflict) {
            const cs=this.conflict.split(',');const updates=keys.filter(k=>!cs.includes(k));
            sql+=' ON CONFLICT ('+cs.map(id).join(',')+') '+(updates.length?'DO UPDATE SET '+updates.map(k=>id(k)+'=EXCLUDED.'+id(k)).join(','):'DO NOTHING');
          } else sql+=' ON CONFLICT DO NOTHING';
        }
        if(this.returning)sql+=' RETURNING '+returningProjectionSql(this.projection);
        result=await pool.query(sql,params);
      } else if(this.action==='update') {
        const sets=Object.keys(this.values||{}).map(k=>{params.push(this.values[k]);return id(k)+'=$'+params.length;});
        sql='UPDATE '+this.table+' SET '+sets.join(',')+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      } else {
        sql='DELETE FROM '+this.table+where+(this.returning?' RETURNING '+returningProjectionSql(this.projection):'');
        result=await pool.query(sql,params);
      }
      let data=this.head?null:(result.rows||[]);
      if(this.singleMode==='single'){if(!data||data.length!==1)return {data:null,error:{message:'Expected exactly one row',code:'PGRST116'}};data=data[0];}
      else if(this.singleMode==='maybe'){if(data&&data.length>1)return {data:null,error:{message:'Multiple rows returned',code:'PGRST116'}};data=data&&data.length?data[0]:null;}
      return {data,error:null,count:result.rowCount};
    })().catch(error=>({data:null,error,count:null}));
    return this.pending;
  }
}
async function appwriteUser(token) {
  const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
  const response=await fetch(endpoint+'/account',{headers:{'X-Appwrite-Project':process.env.APPWRITE_PROJECT_ID||'talkzy-backup','X-Appwrite-JWT':String(token)}});
  if(!response.ok)return null;
  return await response.json();
}
async function mapAppwriteIdentity(user) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const mapped=await client.query('SELECT auth_user_id FROM public.talkzy_appwrite_identity_map WHERE appwrite_user_id=$1 FOR UPDATE',[user.$id]);
    if(mapped.rows.length){await client.query('COMMIT');return mapped.rows[0].auth_user_id;}
    let authId=null;
    if(user.email) {
      const existing=await client.query('SELECT id FROM auth.users WHERE lower(email)=lower($1) ORDER BY created_at LIMIT 1',[user.email]);
      if(existing.rows.length)authId=existing.rows[0].id;
    }
    if(!authId) {
      authId=crypto.randomUUID();
      await client.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES($1,$2,$3::jsonb)',[authId,user.email||null,JSON.stringify({name:user.name||''})]);
    }
    const founderEmail=String(process.env.TALKZY_FOUNDER_EMAIL||'subha299das@gmail.com').trim().toLowerCase();
    const founderTalkzyId=String(process.env.TALKZY_FOUNDER_ID||'1357935').trim();
    const isFounder=String(user.email||'').trim().toLowerCase()===founderEmail;
    const profile=await client.query('SELECT talkzy_id FROM public.talkzy_profiles WHERE id=$1',[authId]);
    if(isFounder) {
      const occupied=await client.query('SELECT id FROM public.talkzy_profiles WHERE talkzy_id=$1 AND id<>$2 LIMIT 1',[founderTalkzyId,authId]);
      if(occupied.rows.length)throw new Error('Founder TALKZY ID is already assigned to another account; refusing to change either account.');
      if(profile.rows.length) {
        await client.query('UPDATE public.talkzy_profiles SET talkzy_id=$2 WHERE id=$1 AND talkzy_id<>$2',[authId,founderTalkzyId]);
      } else {
        await client.query(
          'INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3)',
          [authId,founderTalkzyId,String(user.name||'TALKZY Founder').slice(0,80)]
        );
      }
    } else if(!profile.rows.length) {
      let created=false;
      for(let i=0;i<20&&!created;i++) {
        const talkzyId=String(1000000+crypto.randomInt(0,9000000));
        const ins=await client.query('INSERT INTO public.talkzy_profiles(id,talkzy_id,display_name) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[authId,talkzyId,String(user.name||'TALKZY User').slice(0,80)]);
        created=ins.rowCount===1;
      }
      if(!created)throw new Error('Could not allocate unique TALKZY ID');
    }
    await client.query('INSERT INTO public.talkzy_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING',[authId]);
    await client.query('INSERT INTO public.talkzy_appwrite_identity_map(appwrite_user_id,auth_user_id) VALUES($1,$2)',[user.$id,authId]);
    await client.query('COMMIT');
    return authId;
  } catch(error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
function createNeonDataClient() {
  return {
    from:table=>new Query(table),
    rpc:async(name,args={})=>{
      try {
        if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))throw new Error('Invalid RPC name');
        const keys=Object.keys(args);
        const named=keys.map((k,i)=>id(k)+' => $'+(i+1)).join(',');
        const meta=await pool.query('SELECT p.proretset,t.typtype FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_type t ON t.oid=p.prorettype WHERE n.nspname=$1 AND p.proname=$2 LIMIT 1',['public',name]);
        if(!meta.rows.length)throw new Error('Function not found: '+name);
        const set=!!meta.rows[0].proretset||meta.rows[0].typtype==='c';
        const result=await pool.query((set?'SELECT * FROM ':'SELECT ')+'"public".'+id(name)+'('+named+')'+(set?'':' AS result'),keys.map(k=>args[k]));
        return {data:set?result.rows:(result.rows[0]&&result.rows[0].result),error:null};
      } catch(error) { return {data:null,error}; }
    },
    auth:{getUser:async(token)=>{
      try {
        const user=await appwriteUser(token);if(!user)return {data:{user:null},error:{message:'Invalid Appwrite session'}};
        const idValue=await mapAppwriteIdentity(user);
        return {data:{user:{id:idValue,appwrite_id:user.$id,email:user.email,user_metadata:{name:user.name}}},error:null};
      } catch(error) { return {data:{user:null},error}; }
    }},
    storage:{from:sourceBucket=>({
      createSignedUrl:async(objectPath,expiresIn=3600)=>{
        const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
        const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';
        const key=process.env.APPWRITE_API_KEY;
        const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
        if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for signed media URLs')};
        try {
          const mapped=await pool.query('SELECT appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2 LIMIT 1',[bucket,String(sourceBucket)+':'+String(objectPath)]);
          if(!mapped.rows.length)return {data:null,error:new Error('Appwrite media file mapping was not found')};
          const fileId=mapped.rows[0].appwrite_file_id;
          const lifetime=Math.max(60,Math.min(3600,Number(expiresIn)||3600));
          const expiresAt=new Date(Date.now()+lifetime*1000).toISOString();
          const response=await fetch(endpoint+'/tokens/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId),{
            method:'POST',
            headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key,'Content-Type':'application/json'},
            body:JSON.stringify({expire:expiresAt})
          });
          const token=await response.json().catch(()=>({}));
          if(!response.ok||!token.secret)throw new Error('Appwrite file token creation failed: '+response.status);
          const signedUrl=endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(fileId)+'/view?project='+encodeURIComponent(project)+'&token='+encodeURIComponent(token.secret);
          return {data:{signedUrl},error:null};
        } catch(error) { return {data:null,error}; }
      },
      remove:async(paths)=>{
      const endpoint=String(process.env.APPWRITE_ENDPOINT||'https://sgp.cloud.appwrite.io/v1').replace(/\/$/,'');
      const project=process.env.APPWRITE_PROJECT_ID||'talkzy-backup';const key=process.env.APPWRITE_API_KEY;
      const bucket=process.env.APPWRITE_MEDIA_BUCKET_ID||'talkzy_backup_media';
      if(!key)return {data:null,error:new Error('APPWRITE_API_KEY is required for media deletion')};
      try {
        for(const path of paths||[]) {
          const mapped=await pool.query('SELECT id,appwrite_file_id FROM public.talkzy_appwrite_storage_map WHERE bucket_id=$1 AND object_path=$2',[bucket,String(sourceBucket)+':'+String(path)]);
          for(const file of mapped.rows) {
            const response=await fetch(endpoint+'/storage/buckets/'+encodeURIComponent(bucket)+'/files/'+encodeURIComponent(file.appwrite_file_id),{method:'DELETE',headers:{'X-Appwrite-Project':project,'X-Appwrite-Key':key}});
            if(!response.ok)throw new Error('Appwrite media deletion failed: '+response.status);
            await pool.query('DELETE FROM public.talkzy_appwrite_storage_map WHERE id=$1',[file.id]);
          }
        }
        return {data:paths||[],error:null};
      } catch(error) { return {data:null,error}; }
    }})}
  };
}
module.exports={createNeonDataClient,pool,Query};