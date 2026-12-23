import {useEffect,useRef,useState} from 'react'
import {Video,Phone,ArrowLeft,Smile,SmilePlus,Sticker as StickerIcon,Paperclip,SendHorizontal,Check,CheckCheck,FileText,LoaderCircle} from 'lucide-react'
import Menu from './Menu'
import {db,D,call,upload,Permission as P,Role} from './api'
import {Avatar,useMedia} from './ui'
const EMOJI='😀 😂 🥹 😍 😘 😎 🤔 😴 😭 😡 🥳 😅 🙃 🤝 👍 👎 👏 🙏 💪 👀 ❤️ 💔 🔥 ✨ 🎉 💯 🌹 ☕'.split(' ')
const STICKERS=['👋','😂','😍','😭','🔥','👍','🎉','😴']
const Sticker=({e})=><div className="sticker">{e}</div>
function Media({m}){
  const url=useMedia(m.fileId)
  if(!url)return <div className="p-3 text-sm text-[var(--sub)]">Loading…</div>
  if(m.type==='video')return <video src={url} controls className="max-h-72 rounded"/>
  if(m.type==='file')return <a href={url} download={m.text} className="underline break-all"><FileText className="inline mr-1" size={18}/>{m.text}</a>
  return <img src={url} alt={m.type} className={m.type==='sticker'?'w-32':'max-h-72 rounded'}/>
}
function Saved({id,onClick}){const url=useMedia(id);return <button onClick={onClick}><img src={url} alt="sticker" className="w-20 h-20 object-contain"/></button>}
export default function Thread({me,peer,msgs,blocked,back}){
  const [text,setText]=useState(''), [panel,setPanel]=useState(''), [pick,setPick]=useState(null), [busy,setBusy]=useState(false)
  const key='stickers_'+me.$id
  const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))||[]}catch{return[]}})
  const end=useRef(), typed=useRef(0)
  useEffect(()=>{end.current?.scrollIntoView()},[msgs.length])
  const fail=e=>alert(e.message)
  const send=(data)=>{setPanel('');return call({action:'send',to:peer.$id,...data}).catch(e=>{fail(e);throw e})}
  const own=()=>[P.read(Role.user(me.$id))]
  const typing=v=>{
    setText(v)
    if(blocked||Date.now()-typed.current<2000)return
    typed.current=Date.now()
    db.updateRow({databaseId:D,tableId:'users',rowId:me.$id,data:{typingTo:peer.$id,typingAt:new Date().toISOString()}}).catch(()=>{})
  }
  const sendText=e=>{e.preventDefault();const t=text.trim();if(!t)return;setText('');send({type:'text',text:t}).catch(()=>setText(t))}
  async function sendFile(e){
    const f=e.target.files[0];e.target.value='';if(!f)return
    if(f.size>30e6)return alert('File is over 30 MB.')
    setBusy(true)
    const type=f.type.startsWith('image/')?'image':f.type.startsWith('video/')?'video':'file'
    try{await send({type,text:f.name,fileId:await upload(f,own())})}catch(x){if(x.message)console.error(x)}
    setBusy(false)
  }
  async function makeSticker(e){
    const f=e.target.files[0];e.target.value='';if(!f)return
    try{
      const img=await createImageBitmap(f), c=document.createElement('canvas');c.width=c.height=256
      const s=Math.min(img.width,img.height), x=c.getContext('2d')
      x.beginPath();x.roundRect(0,0,256,256,48);x.clip()
      x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,256,256)
      const blob=await new Promise(r=>c.toBlob(r,'image/webp'))
      const id=await upload(new File([blob],'sticker.webp',{type:'image/webp'}),own())
      const next=[id,...saved];setSaved(next);localStorage.setItem(key,JSON.stringify(next))
    }catch(x){fail(x)}
  }
  const fresh=(t,ms)=>t&&Date.now()-new Date(t)<ms
  const status=peer.typingTo===me.$id&&fresh(peer.typingAt,4000)?'typing…':fresh(peer.lastSeen,45000)?'online':peer.lastSeen?'last seen '+new Date(peer.lastSeen).toLocaleString():''
  const soon=()=>alert('Feature not available right now.')
  return <main className="flex-1 min-w-0 flex flex-col wall">
    <header className="flex items-center gap-3 px-4 py-2 bg-[var(--panel)]">
      <button onClick={back} className="ib md:hidden" aria-label="Back"><ArrowLeft size={20}/></button><Avatar user={peer} size={40}/>
      <div className="flex-1 min-w-0"><div className="truncate">{peer.name}</div><div className="text-xs text-[var(--sub)]">{status}</div></div>
      <button onClick={soon} aria-label="Video call" className="ib"><Video size={20}/></button><button onClick={soon} aria-label="Voice call" className="ib"><Phone size={20}/></button><Menu items={[['Close chat',back]]}/></header>
    <div className="flex-1 overflow-y-auto p-4 space-y-3">{msgs.map(m=>{
      const mine=m.from===me.$id, r=Object.values(JSON.parse(m.reactions||'{}'))
      return <div key={m.$id} className={`flex ${mine?'justify-end':'justify-start'}`}><div className="relative group max-w-[75%]">
        <div onDoubleClick={()=>setPick(m.$id)} className={`rounded-lg px-2 py-1 ${m.type==='sticker'?'':mine?'bg-[var(--out)] shadow-sm':'bg-[var(--in)] shadow-sm'}`}>
          {m.type==='text'?<span className="whitespace-pre-wrap break-words">{m.text}</span>:m.type==='sticker'&&!m.fileId?<Sticker e={m.text}/>:<Media m={m}/>}
          <span className="float-right ml-2 mt-2 text-[11px] text-[var(--sub)]">{new Date(m.$createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
            {mine&&<b className={`inline-block align-middle ml-1 ${m.status==='read'?'text-[#53bdeb]':''}`}>{m.status==='sent'?<Check size={15}/>:<CheckCheck size={15}/>}</b>}</span></div>
        <button onClick={()=>setPick(pick===m.$id?null:m.$id)} aria-label="React" className={`absolute top-0 ${mine?'-left-7':'-right-7'} opacity-60 md:opacity-0 group-hover:opacity-100 focus:opacity-100`}><SmilePlus size={18}/></button>
        {pick===m.$id&&<div className={`absolute -top-9 ${mine?'right-0':'left-0'} z-10 bg-[var(--in)] rounded-full shadow px-2 py-1 flex gap-1 text-xl`}>
          {['👍','❤️','😂','😮','😢','🙏'].map(e=><button key={e} onClick={()=>{setPick(null);call({action:'react',ids:[m.$id],emoji:e}).catch(fail)}}>{e}</button>)}</div>}
        {r.length>0&&<div className="bg-[var(--in)] rounded-full shadow text-sm px-1.5 w-fit -mt-1 relative">{r.join('')}</div>}
      </div></div>})}<div ref={end}/></div>
    {blocked?<p className="p-4 text-center bg-[var(--panel)] text-sm text-[var(--sub)]">You are blocked from sending messages.</p>:<>
      {panel==='emoji'&&<div className="bg-[var(--in)] p-3 flex flex-wrap gap-2 text-2xl">{EMOJI.map(e=><button key={e} onClick={()=>setText(t=>t+e)}>{e}</button>)}</div>}
      {panel==='sticker'&&<div className="bg-[var(--in)] p-3 flex flex-wrap gap-3 max-h-60 overflow-y-auto">
        <label className="w-24 h-24 border-2 border-dashed rounded-2xl grid place-items-center text-sm cursor-pointer">+ Create<input type="file" accept="image/*" hidden onChange={makeSticker}/></label>
        {STICKERS.map(e=><button key={e} onClick={()=>send({type:'sticker',text:e}).catch(()=>{})}><Sticker e={e}/></button>)}
        {saved.map(id=><Saved key={id} id={id} onClick={()=>send({type:'sticker',fileId:id}).catch(()=>{})}/>)}</div>}
      <form onSubmit={sendText} className="flex items-center gap-2 p-2 bg-[var(--panel)] text-xl">
        <button type="button" className="ib" aria-label="Emoji" onClick={()=>setPanel(panel==='emoji'?'':'emoji')}><Smile/></button>
        <button type="button" className="ib" aria-label="Stickers" onClick={()=>setPanel(panel==='sticker'?'':'sticker')}><StickerIcon/></button>
        <label className="ib cursor-pointer" aria-label="Attach">{busy?<LoaderCircle className="animate-spin"/>:<Paperclip/>}<input type="file" hidden disabled={busy} onChange={sendFile}/></label>
        <input value={text} onChange={e=>typing(e.target.value)} maxLength={4000} placeholder="Type a message" className="flex-1 min-w-0 rounded-lg bg-[var(--in)] px-4 py-2 text-base"/>
        <button aria-label="Send" className="bg-[#00a884] text-white rounded-full p-2.5"><SendHorizontal size={20}/></button></form></>}
  </main>
}
