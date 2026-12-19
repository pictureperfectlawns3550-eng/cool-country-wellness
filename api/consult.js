import { put } from '@vercel/blob'
import { randomUUID } from 'node:crypto'

const choices={
  "source": [
    "Google",
    "Instagram",
    "Friend or family",
    "Health professional",
    "Other"
  ],
  "goal": [
    "Gut health & digestion",
    "Energy throughout the day",
    "Everyday nutrition",
    "I’d like to talk it through"
  ],
  "support": [
    "Meal planning",
    "Making sense of food choices",
    "Building a routine",
    "I’m open to suggestions"
  ],
  "contact": [
    "Email",
    "Phone"
  ],
  "time": [
    "Morning",
    "Afternoon",
    "Either works"
  ]
}
choices.source.push('')
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST')return res.status(405).end()
  if(req.headers.origin!=='https://'+req.headers.host)return res.status(403).end()
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return res.status(415).end()
  const d=req.body
  if(!d || JSON.stringify(d).length>2500 || d.consent!=='on')return res.status(400).end()
  for(const [key,options] of Object.entries(choices)){
    if(!options.includes(d[key]))return res.status(400).end()
  }
  for(const key of ['first','last','email','phone']){
    if(typeof d[key]!=='string'||/[\x00-\x1f]/.test(d[key]))return res.status(400).end()
    d[key]=d[key].trim()
  }
  if(!d.first||!d.last||d.first.length>60||d.last.length>60||
    d.email.length>200||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||
    (d.contact==='Phone'&&!d.phone)||d.phone.length>24||
    (d.phone&&!/^(?:\+?61 ?0?|0)[23478](?: ?[0-9]){8}$/.test(d.phone)))return res.status(400).end()
  const received=new Date().toISOString()
  const {first,last,email,phone,source,goal,support,contact,time}=d
  const record={received,first,last,email,phone,source,goal,support,contact,time,consent:true}
  try{
    await put('consults/'+received.replace(/:/g,'-')+'-'+randomUUID()+'.json',JSON.stringify(record,null,2),
      {access:'private',contentType:'application/json'})
    return res.status(201).json({saved:true})
  }catch{
    return res.status(503).json({saved:false})
  }
}
