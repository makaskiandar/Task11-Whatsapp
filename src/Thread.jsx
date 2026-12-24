import {useEffect,useRef,useState} from 'react'
import {
  Video,Phone,ArrowLeft,Smile,SmilePlus,
  Sticker as StickerIcon,Paperclip,SendHorizontal,
  Check,CheckCheck,FileText,LoaderCircle,X,
  Clock,Heart,Cat,Apple,Flower2,Search,Plus
} from 'lucide-react'

import Menu from './Menu'
import {db,D,call,upload,Permission as P,Role} from './api'
import {Avatar,useMedia} from './ui'

const CATEGORIES = [
  {
    name:'Smileys',
    icon:Smile,
    emojis:`😀 😃 😄 😁 😆 😅 😂 🤣 🥹 🥲
    ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘
    😋 😛 😜 🤪 😎 🤩 🥳 🫠 🤭 🫢
    🤫 🤔 🫡 😴 🥱 😪 😵‍💫 🥺 😢 😭
    😤 😠 😡 🤬 😱 😳 🫣 🥴 🤯 🥸
    😏 😒 😔 😩 😫 😬 🤨 🧐 😮‍💨`
  },
  {
    name:'Hearts',
    icon:Heart,
    emojis:`❤️ 🩷 🧡 💛 💚 🩵 💙 💜 🤎 🖤
    🤍 💔 ❤️‍🔥 💕 💞 💓 💗 💖 💘 💝`
  },
  {
    name:'Gestures',
    icon:Heart,
    emojis:`👋 🤚 ✋ 👌 ✌️ 🤞 🫰 🤟 🤘 🤙
    👍 👎 👏 🙌 🫶 🙏 💪 🤝 🫂 💅`
  },
  {
    name:'Nature',
    icon:Flower2,
    emojis:`🌸 🌷 🌹 🌺 🌻 🌼 🪷 🪻 💐 🦋
    ✨ ⭐ 🌟 💫 🌙 ☀️ 🌈 ☁️ ❄️ 🔥`
  },
  {
    name:'Animals',
    icon:Cat,
    emojis:`🐱 🐶 🐰 🐻 🐼 🐨 🐹 🦊 🐥 🐧
    🐈 🐇 🦄 🦢 🐣 🐾 🐝 🐬 🐢 🦩`
  },
  {
    name:'Food',
    icon:Apple,
    emojis:`🍓 🍒 🍑 🍉 🥑 🍕 🍔 🍟 🍩 🧁
    🍫 🍪 🍰 🍦 ☕ 🧋 🍵 🍿`
  },
  {
    name:'Objects',
    icon:StickerIcon,
    emojis:`🎀 🎁 🎉 💯 👀 💀 🤡 👻 🪩 🎧
    🎶 🕊️ 🧸 🪞 💎 🕯️ 🪄 🛍️ 📸 💌 🧿 🪐 🎨`
  }
]

const STICKERS = [
  '🥹','🫶','😭','💗','😎','🔥','🐱','🎀',
  '🐻','🍯','🐰','🌸','😂','💀','🥺','👉',
  '👈','🦋','✨','🌙','⭐','☕','🤎','🍓',
  '🧸','💜','😴','💤','🥳','🎉','😏','🐼',
  '🤍','🐥','💛','💐','🩷','🌷','😤','💢',
  '🤡','👀','🍿','🙈','💅','👑','💖','🫂',
  '💕','🍒','💋','🌈','☁️','🥰','🌹','🫠',
  '🐶','🦴','💌','🦊','🍂','🐹','🍪','🍰',
  '🧋','🪽','🪐','🦄','🐈‍⬛','🐧','❄️',
  '🪷','😈','🤭','😌','😮‍💨','🌺','🪻','🕊️'
]

const Sticker = ({e}) => (
  <div className="text-5xl sm:text-6xl leading-none">
    {e}
  </div>
)

function Media({m}){
  const url=useMedia(m.fileId)

  if(!url)return (
    <div className="p-3 text-sm text-[var(--sub)]">
      Loading…
    </div>
  )

  if(m.type==='video')return (
    <video src={url} controls className="max-h-72 rounded"/>
  )

  if(m.type==='file')return (
    <a href={url} download={m.text} className="underline break-all">
      <FileText className="inline mr-1" size={18}/>
      {m.text}
    </a>
  )

  return (
    <img
      src={url}
      alt={m.type}
      className={m.type==='sticker'?'w-24 sm:w-28':'max-h-72 rounded'}
    />
  )
}

function Saved({id,onClick}){
  const url=useMedia(id)

  return (
    <button
      type="button"
      onClick={onClick}
      className="aspect-square grid place-items-center rounded-lg hover:bg-white/5"
    >
      <img
        src={url}
        alt="sticker"
        className="w-full h-full max-w-16 max-h-16 object-contain"
      />
    </button>
  )
}

function Picker({
  panel,setPanel,setText,saved,makeSticker,send
}){
  const [category,setCategory]=useState(0)
  const [search,setSearch]=useState('')
  const [recent,setRecent]=useState([])
  const scrollRef=useRef(null)

  const isEmoji=panel==='emoji'
  const categories=[
    {name:'Recent',icon:Clock},
    ...CATEGORIES
  ]

  const allEmojis=CATEGORIES.flatMap(c=>
    c.emojis.trim().split(/\s+/)
  )

  const currentEmojis=search
    ? CATEGORIES.filter(c=>
        c.name.toLowerCase().includes(search.toLowerCase())
      ).flatMap(c=>c.emojis.trim().split(/\s+/))
    : category===0
      ? recent.length?recent:allEmojis.slice(0,40)
      : CATEGORIES[category-1].emojis.trim().split(/\s+/)

  const visibleStickers=search
    ? STICKERS.filter(e=>e.includes(search))
    : STICKERS

  function addEmoji(e){
    setText(t=>t+e)
    setRecent(prev=>[e,...prev.filter(x=>x!==e)].slice(0,40))
  }

  function changePanel(p){
    setPanel(p)
    setSearch('')
    setCategory(0)
  }

  return (
    <div
      className="
        absolute bottom-[70px] left-2 sm:left-4 z-30
        w-[min(390px,calc(100%-16px))]
        bg-[#202c33] text-[#e9edef]
        rounded-2xl shadow-2xl
        border border-white/10 overflow-hidden
      "
    >
      {/* Category bar */}
      <div className="flex items-center gap-1 px-3 pt-3 pb-2">
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {categories.map(({name,icon:Icon},i)=>(
            <button
              key={name}
              type="button"
              title={name}
              onClick={()=>{
                setCategory(i)
                setSearch('')
                scrollRef.current?.scrollTo({top:0})
              }}
              className={`relative shrink-0 p-2 rounded-lg
                ${category===i
                  ?'text-[#00a884]'
                  :'text-[#aebac1] hover:bg-white/5'}`}
            >
              <Icon size={19}/>
              {category===i&&(
                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#00a884]"/>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={()=>setPanel('')}
          aria-label="Close picker"
          className="p-2 rounded-full text-[#aebac1] hover:bg-white/10"
        >
          <X size={18}/>
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <div className="flex items-center gap-2 rounded-full border border-[#00a884] px-3 py-2">
          <Search size={18} className="text-[#aebac1] shrink-0"/>
          <input
            value={search}
            onChange={e=>setSearch(e.target.value)}
            placeholder={isEmoji?'Search emoji':'Search stickers'}
            className="w-full min-w-0 bg-transparent outline-none text-sm placeholder:text-[#aebac1]"
          />
          {search&&(
            <button type="button" onClick={()=>setSearch('')}>
              <X size={16}/>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable content */}
      <div
        ref={scrollRef}
        className="h-[min(280px,40vh)] overflow-y-auto px-3 pb-3"
      >
        {isEmoji?(
          <div className="grid grid-cols-8 gap-1">
            {currentEmojis.map((e,i)=>(
              <button
                key={`${e}-${i}`}
                type="button"
                onClick={()=>addEmoji(e)}
                className="aspect-square grid place-items-center rounded-lg text-xl hover:bg-white/10 active:scale-90"
              >
                {e}
              </button>
            ))}
          </div>
        ):(
          <div className="grid grid-cols-5 gap-2">
            {!search&&(
              <label className="aspect-square rounded-xl border border-[#54656f] flex flex-col items-center justify-center gap-1 text-xs text-[#aebac1] cursor-pointer hover:bg-white/5">
                <Plus size={22}/>
                Create
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={makeSticker}
                />
              </label>
            )}

            {saved.map(id=>(
              <Saved
                key={id}
                id={id}
                onClick={()=>send({
                  type:'sticker',fileId:id
                }).catch(()=>{})}
              />
            ))}

            {visibleStickers.map(e=>(
              <button
                key={e}
                type="button"
                onClick={()=>send({
                  type:'sticker',text:e
                }).catch(()=>{})}
                className="aspect-square grid place-items-center rounded-lg hover:bg-white/10 active:scale-95 transition-transform"
              >
                <Sticker e={e}/>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom tabs */}
      <div className="flex justify-center border-t border-white/10 py-2">
        <div className="flex items-center rounded-full border border-white/10 overflow-hidden">
          <button
            type="button"
            title="Emojis"
            onClick={()=>changePanel('emoji')}
            className={`px-5 py-1.5 ${
              isEmoji?'bg-[#005c4b] text-white':'text-[#aebac1]'
            }`}
          >
            <Smile size={19}/>
          </button>

          <button
            type="button"
            title="Stickers"
            onClick={()=>changePanel('sticker')}
            className={`px-5 py-1.5 ${
              !isEmoji?'bg-[#005c4b] text-white':'text-[#aebac1]'
            }`}
          >
            <StickerIcon size={19}/>
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Thread({me,peer,msgs,blocked,back}){
  const [text,setText]=useState('')
  const [panel,setPanel]=useState('')
  const [pick,setPick]=useState(null)
  const [busy,setBusy]=useState(false)

  const key='stickers_'+me.$id

  const [saved,setSaved]=useState(()=>{
    try{return JSON.parse(localStorage.getItem(key))||[]}
    catch{return []}
  })

  const end=useRef()
  const typed=useRef(0)
  const pickerRef=useRef(null)

  useEffect(()=>{
    end.current?.scrollIntoView()
  },[msgs.length])

  const fail=e=>alert(e.message)

  const send=(data)=>{
    setPanel('')
    return call({action:'send',to:peer.$id,...data})
      .catch(e=>{fail(e);throw e})
  }

  const own=()=>[P.read(Role.user(me.$id))]

  const typing=v=>{
    setText(v)
    if(blocked||Date.now()-typed.current<2000)return
    typed.current=Date.now()

    db.updateRow({
      databaseId:D,
      tableId:'users',
      rowId:me.$id,
      data:{
        typingTo:peer.$id,
        typingAt:new Date().toISOString()
      }
    }).catch(()=>{})
  }

  const sendText=e=>{
    e.preventDefault()
    const t=text.trim()
    if(!t)return
    setText('')
    send({type:'text',text:t}).catch(()=>setText(t))
  }

  async function sendFile(e){
    const f=e.target.files[0]
    e.target.value=''
    if(!f)return
    if(f.size>30e6)return alert('File is over 30 MB.')

    setBusy(true)

    const type=f.type.startsWith('image/')
      ?'image'
      :f.type.startsWith('video/')?'video':'file'

    try{
      await send({
        type,
        text:f.name,
        fileId:await upload(f,own())
      })
    }catch(x){
      if(x.message)console.error(x)
    }

    setBusy(false)
  }

  async function makeSticker(e){
    const f=e.target.files[0]
    e.target.value=''
    if(!f)return

    try{
      const img=await createImageBitmap(f)
      const c=document.createElement('canvas')
      c.width=c.height=256

      const s=Math.min(img.width,img.height)
      const x=c.getContext('2d')

      x.beginPath()
      x.roundRect(0,0,256,256,48)
      x.clip()
      x.drawImage(
        img,
        (img.width-s)/2,
        (img.height-s)/2,
        s,s,0,0,256,256
      )

      const blob=await new Promise(r=>c.toBlob(r,'image/webp'))
      const id=await upload(
        new File([blob],'sticker.webp',{type:'image/webp'}),
        own()
      )

      const next=[id,...saved]
      setSaved(next)
      localStorage.setItem(key,JSON.stringify(next))
    }catch(x){
      fail(x)
    }
  }

  const fresh=(t,ms)=>t&&Date.now()-new Date(t)<ms

  const status=
    peer.typingTo===me.$id&&fresh(peer.typingAt,4000)
      ?'typing…'
      :fresh(peer.lastSeen,45000)
        ?'online'
        :peer.lastSeen
          ?'last seen '+new Date(peer.lastSeen).toLocaleString()
          :''

  const soon=()=>alert('Feature not available right now.')

  return (
    <main className="relative flex-1 min-w-0 min-h-0 flex flex-col wall">

      {/* Chat Header */}
      <header className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-[var(--panel)]">
        <button onClick={back} className="ib md:hidden" aria-label="Back">
          <ArrowLeft size={20}/>
        </button>

        <Avatar user={peer} size={40}/>

        <div className="flex-1 min-w-0">
          <div className="truncate">{peer.name}</div>
          <div className="text-xs text-[var(--sub)]">{status}</div>
        </div>

        <button onClick={soon} aria-label="Video call" className="ib">
          <Video size={20}/>
        </button>

        <button onClick={soon} aria-label="Voice call" className="ib">
          <Phone size={20}/>
        </button>

        <Menu items={[['Close chat',back]]}/>
      </header>

      {/* Messages */}
      <div
        onClick={()=>panel&&setPanel('')}
        className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
      >
        {msgs.map(m=>{
          const mine=m.from===me.$id
          const r=Object.values(JSON.parse(m.reactions||'{}'))

          return (
            <div
              key={m.$id}
              className={`flex ${mine?'justify-end':'justify-start'}`}
            >
              <div className="relative group max-w-[75%]">
                <div
                  onDoubleClick={()=>setPick(m.$id)}
                  className={`rounded-lg px-2 py-1 ${
                    m.type==='sticker'
                      ?''
                      :mine
                        ?'bg-[var(--out)] shadow-sm'
                        :'bg-[var(--in)] shadow-sm'
                  }`}
                >
                  {m.type==='text'
                    ?<span className="whitespace-pre-wrap break-words">{m.text}</span>
                    :m.type==='sticker'&&!m.fileId
                      ?<Sticker e={m.text}/>
                      :<Media m={m}/>
                  }

                  <span className="float-right ml-2 mt-2 text-[11px] text-[var(--sub)]">
                    {new Date(m.$createdAt).toLocaleTimeString([],{
                      hour:'2-digit',
                      minute:'2-digit'
                    })}

                    {mine&&(
                      <b className={`inline-block align-middle ml-1 ${m.status==='read'?'text-[#53bdeb]':''}`}>
                        {m.status==='sent'?<Check size={15}/>:<CheckCheck size={15}/>}
                      </b>
                    )}
                  </span>
                </div>

                <button
                  onClick={()=>setPick(pick===m.$id?null:m.$id)}
                  aria-label="React"
                  className={`absolute top-0 ${mine?'-left-7':'-right-7'} opacity-60 md:opacity-0 group-hover:opacity-100 focus:opacity-100`}
                >
                  <SmilePlus size={18}/>
                </button>

                {pick===m.$id&&(
                  <div className={`absolute -top-9 ${mine?'right-0':'left-0'} z-10 bg-[var(--in)] rounded-full shadow px-2 py-1 flex gap-1 sm:gap-2 text-xl`}>
                    {['👍','❤️','😂','😮','😢','🙏'].map(e=>(
                      <button
                        key={e}
                        onClick={()=>{
                          setPick(null)
                          call({action:'react',ids:[m.$id],emoji:e}).catch(fail)
                        }}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}

                {r.length>0&&(
                  <div className="bg-[var(--in)] rounded-full shadow text-sm px-1.5 w-fit -mt-1 relative">
                    {r.join('')}
                  </div>
                )}
              </div>
            </div>
          )
        })}

        <div ref={end}/>
      </div>

      {blocked?(
        <p className="p-4 text-center bg-[var(--panel)] text-sm text-[var(--sub)]">
          You are blocked from sending messages.
        </p>
      ):(
        <>
          {/* Floating WhatsApp-style picker */}
          {panel&&(
            <div ref={pickerRef}>
              <Picker
                panel={panel}
                setPanel={setPanel}
                setText={setText}
                saved={saved}
                makeSticker={makeSticker}
                send={send}
              />
            </div>
          )}

          {/* Message Input */}
          <form
            onSubmit={sendText}
            className="flex items-center gap-1 sm:gap-2 p-2 bg-[var(--panel)] text-xl"
          >
            <button
              type="button"
              className="ib"
              aria-label="Emoji"
              onClick={()=>setPanel(panel==='emoji'?'':'emoji')}
            >
              <Smile/>
            </button>

            <button
              type="button"
              className="ib"
              aria-label="Stickers"
              onClick={()=>setPanel(panel==='sticker'?'':'sticker')}
            >
              <StickerIcon/>
            </button>

            <label className="ib cursor-pointer" aria-label="Attach">
              {busy?<LoaderCircle className="animate-spin"/>:<Paperclip/>}
              <input type="file" hidden disabled={busy} onChange={sendFile}/>
            </label>

            <input
              value={text}
              onChange={e=>typing(e.target.value)}
              maxLength={4000}
              placeholder="Type a message"
              className="flex-1 min-w-0 rounded-lg bg-[var(--in)] px-2 sm:px-4 py-2 text-base"
            />

            <button
              aria-label="Send"
              className="bg-[#00a884] text-white rounded-full p-2.5"
            >
              <SendHorizontal size={20}/>
            </button>
          </form>
        </>
      )}
    </main>
  )
}