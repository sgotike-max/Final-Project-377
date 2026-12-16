// Adapted from the INST377 Week 13 Express/Supabase starter.
const express = require('express');
const bodyParser = require('body-parser');
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('node:path');
const demoSchools = require('./demo-data');
dotenv.config();
const fields = ['id','school.name','school.state','school.ownership','school.degrees_awarded.predominant','latest.student.size','latest.cost.avg_net_price.public','latest.cost.avg_net_price.private','latest.aid.median_debt.completers.overall','latest.completion.rate_suppressed.overall','latest.earnings.10_yrs_after_entry.median'];
function normalize(row) {
 const number = key => typeof row[key] === 'number' ? row[key] : null;
 return {id:row.id,name:row['school.name'],state:row['school.state'],ownership:number('school.ownership'),degree:number('school.degrees_awarded.predominant'),size:number('latest.student.size'),netPrice:number(row['school.ownership']===1?'latest.cost.avg_net_price.public':'latest.cost.avg_net_price.private'),debt:number('latest.aid.median_debt.completers.overall'),graduation:number('latest.completion.rate_suppressed.overall'),earnings:number('latest.earnings.10_yrs_after_entry.median')};
}
function createApp({demo=process.env.DEMO_MODE==='true',fetcher=global.fetch,db,apiKey=process.env.COLLEGE_SCORECARD_API_KEY}={}) {
 const app=express();
 const supabase=db || (!demo && process.env.SUPABASE_URL && process.env.SUPABASE_KEY ? createClient(process.env.SUPABASE_URL,process.env.SUPABASE_KEY) : null);
 const saved=new Map();
 app.use(bodyParser.json({limit:'16kb'}));
 app.use(express.static(path.join(__dirname,'public')));
 app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
 app.get('/api/status',(req,res)=>res.json({demo,scorecardConfigured:!!apiKey,databaseConfigured:!!supabase}));
 async function schoolQuery(query) {
  const p=new URLSearchParams({api_key:apiKey||'',fields:fields.join(','),per_page:'12',page:String(query.page||0),'school.operating':'1'});
  if(query.name) p.set('school.name',query.name);
  if(query.state) p.set('school.state',query.state);
  if(query.ownership) p.set('school.ownership',query.ownership);
  if(query.degree) p.set('school.degrees_awarded.predominant',query.degree);
  if(query.id) p.set('id',query.id);
  if(query.size) p.set('latest.student.size__range',({small:'0..4999',medium:'5000..14999',large:'15000..'})[query.size]);
  if(query.sort==='earnings') p.set('sort','latest.earnings.10_yrs_after_entry.median:desc');
  if(demo){
   let rows=demoSchools.filter(s=>(!query.id||String(s.id)===query.id)&&(!query.name||s.name.toLowerCase().includes(query.name.toLowerCase()))&&(!query.state||s.state===query.state)&&(!query.ownership||String(s.ownership)===query.ownership)&&(!query.degree||String(s.degree)===query.degree)&&(!query.size||(s.size<5000?'small':s.size<15000?'medium':'large')===query.size));
   if(query.sort==='earnings') rows.sort((a,b)=>b.earnings-a.earnings);
   return {schools:rows.slice(Number(query.page||0)*12,Number(query.page||0)*12+12),total:rows.length,demo};
  }
  if(!apiKey) throw Object.assign(new Error('College Scorecard API key is not configured.'),{status:503});
  const r=await fetcher('https://api.data.gov/ed/collegescorecard/v1/schools?'+p,{signal:AbortSignal.timeout(15000)});
  if(!r.ok) throw Object.assign(new Error('College Scorecard request failed. Check API configuration or try again.'),{status:502});
  const data=await r.json();
  return {schools:(data.results||[]).map(normalize),total:data.metadata?.total||0,demo:false};
 }
 function clientId(req,res){const id=req.get('x-list-id');if(!id||!/^[a-f0-9]{32}$/i.test(id)){res.status(400).json({message:'Valid list ID required.'});return null;}return id;}
 function requireDB(){if(!supabase&&!demo)throw Object.assign(new Error('Supabase is not configured.'),{status:503});}
 app.get('/api/colleges',async(req,res)=>{
  const {name='',state='',ownership='',degree='',size='',sort='',page='0'}=req.query;
  if([name,state,ownership,degree,size,sort,page].some(v=>typeof v!=='string')||name.length>100||(state&&!/^[A-Z]{2}$/.test(state))||!['','1','2','3'].includes(ownership)||!['','1','2','3','4'].includes(degree)||!['','small','medium','large'].includes(size)||!['','earnings'].includes(sort)||!/^\d{1,4}$/.test(page))return res.status(400).json({message:'Invalid search filters.'});
  res.json(await schoolQuery({name,state,ownership,degree,size,sort,page}));
 });
 app.get('/api/saved',async(req,res)=>{
  const id=clientId(req,res);if(!id)return;requireDB();
  if(demo)return res.json({schools:[...(saved.get(id)?.values()||[])]});
  const {data,error}=await supabase.from('saved_colleges').select('school').eq('list_id',id).order('created_at',{ascending:false});
  if(error)throw new Error('Could not retrieve saved colleges.');
  res.json({schools:data.map(row=>row.school)});
 });
 app.post('/api/saved',async(req,res)=>{
  const id=clientId(req,res);if(!id)return;requireDB();
  const schoolId=req.body?.schoolId;if(!Number.isSafeInteger(schoolId)||schoolId<1)return res.status(400).json({message:'Valid school ID required.'});
  const {schools}=await schoolQuery({id:String(schoolId)});const school=schools.find(s=>s.id===schoolId);
  if(!school)return res.status(404).json({message:'School not found.'});
  if(demo){if(!saved.has(id))saved.set(id,new Map());saved.get(id).set(schoolId,school);return res.status(201).json({school});}
  const {error}=await supabase.from('saved_colleges').upsert({list_id:id,school_id:schoolId,school},{onConflict:'list_id,school_id'});
  if(error)throw new Error('Could not save college.');res.status(201).json({school});
 });
 app.delete('/api/saved/:id',async(req,res)=>{
  const id=clientId(req,res);if(!id)return;requireDB();const schoolId=Number(req.params.id);
  if(!Number.isSafeInteger(schoolId)||schoolId<1)return res.status(400).json({message:'Invalid school ID.'});
  if(demo){saved.get(id)?.delete(schoolId);return res.json({ok:true});}
  const {error}=await supabase.from('saved_colleges').delete().eq('list_id',id).eq('school_id',schoolId);
  if(error)throw new Error('Could not remove college.');res.json({ok:true});
 });
 app.use('/api',(req,res)=>res.status(404).json({message:'API route not found.'}));
 app.use((err,req,res,next)=>{console.error('Request failed:',err.status||500);res.status(err.status||500).json({message:err.status?err.message:'Server request failed. Check server configuration.'});});
 return app;
}
const app=createApp();
if(require.main===module){const port=process.env.PORT||3000;app.listen(port,()=>console.log('CollegeCompare listening on '+port));}
module.exports=app;
module.exports.createApp=createApp;
module.exports.normalize=normalize;
