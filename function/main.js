import {Client,TablesDB,Storage,Permission as P,Role,ID} from 'node-appwrite'
const run = async ({req,res})=>{
  const c=new Client().setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT).setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(req.headers['x-appwrite-key'])
  const db=new TablesDB(c), st=new Storage(c), me=req.headers['x-appwrite-user-id']
  if(!me) return res.json({error:'login required'},401)
  const t={databaseId:'chat',tableId:'messages'}, b=req.bodyJson
  if(b.action==='send'){
    const blocked=await db.getRow({databaseId:'chat',tableId:'blocks',rowId:me}).then(()=>true,()=>false)
    if(blocked) return res.json({error:'You are blocked from sending messages.'},403)
    const {to,type,text='',fileId=''}=b
    if(!['text','image','video','file','sticker'].includes(type)) return res.json({error:'bad type'},400)
    const read=[P.read(Role.user(me)),P.read(Role.user(to))]
    if(fileId){
      const f=await st.getFile({bucketId:'media',fileId})
      if(!f.$permissions.includes(P.read(Role.user(me)))) return res.json({error:'not your file'},403)
      await st.updateFile({bucketId:'media',fileId,permissions:[...new Set([...f.$permissions,...read])]})
    }
    await db.createRow({...t,rowId:ID.unique(),permissions:read,data:{chatId:[me,to].sort().join('_'),from:me,to,type,text:text.slice(0,4000),fileId,status:'sent',reactions:'{}'}})
  }
  for(const rowId of (b.ids||[]).slice(0,50)){
    const m=await db.getRow({...t,rowId})
    if(b.action==='status' && m.to===me && ['delivered','read'].includes(b.status) && m.status!=='read')
      await db.updateRow({...t,rowId,data:{status:b.status}})
    if(b.action==='react' && [m.to,m.from].includes(me)){
      const r=JSON.parse(m.reactions||'{}')
      if(r[me]===b.emoji) delete r[me]; else r[me]=String(b.emoji).slice(0,8)
      await db.updateRow({...t,rowId,data:{reactions:JSON.stringify(r)}})
    }
  }
  return res.json({ok:true})
}
export default async ctx=>{
  try{return await run(ctx)}
  catch(e){ctx.error(e.stack||e.message);return ctx.res.json({error:'Server: '+e.message},500)}
}
