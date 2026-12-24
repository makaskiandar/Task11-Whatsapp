import {useEffect,useState} from 'react'
import {Camera,UserRound} from 'lucide-react'
import {account,db,D,ID,Permission as P,Role,upload} from './api'
import {Logo} from './ui'
import Chat from './Chat'

const getMe=async()=>{
  const a=await account.get()
  return db.getRow({databaseId:D,tableId:'users',rowId:a.$id})
}

export default function App(){
  const [me,setMe]=useState()
  const [signup,setSignup]=useState(false)
  const [err,setErr]=useState('')
  const [busy,setBusy]=useState(false)
  const [preview,setPreview]=useState('')

  useEffect(()=>{
    Promise.all([
      getMe().catch(()=>null),
      new Promise(r=>setTimeout(r,1500))
    ]).then(([u])=>setMe(u))
  },[])

  useEffect(()=>{
    return ()=>{
      if(preview)URL.revokeObjectURL(preview)
    }
  },[preview])

  async function submit(e){
    e.preventDefault()
    setErr('')
    setBusy(true)

    const f=new FormData(e.target)
    const phone=f.get('phone').replace(/\D/g,'')
    const password=f.get('password')
    const email=`${phone}@phone.example.com`

    try{
      if(signup){
        const userId=ID.unique()

        await account.create({
          userId,email,password,name:f.get('name')
        })

        await account.createEmailPasswordSession({email,password})

        const pic=f.get('pic')
        const avatar=pic?.size
          ?await upload(pic,[P.read(Role.users())])
          :''

        await db.createRow({
          databaseId:D,
          tableId:'users',
          rowId:userId,
          data:{
            name:f.get('name'),
            phone:'+'+phone,
            avatar
          },
          permissions:[
            P.read(Role.users()),
            P.update(Role.user(userId))
          ]
        })
      }else{
        await account.createEmailPasswordSession({email,password})
      }

      setMe(await getMe())
    }catch(x){
      setErr(x.message.replace(/email/gi,'phone number'))
    }

    setBusy(false)
  }

  if(me===undefined)return (
    <div className="h-full grid place-items-center bg-[#f0f2f5]">
      <div className="flex flex-col items-center gap-6">
        <Logo/>
        <div className="w-52 h-1 bg-gray-300 overflow-hidden">
          <div className="h-full w-1/2 bg-[#25d366] animate-pulse"/>
        </div>
      </div>
    </div>
  )

  if(me)return (
    <Chat
      me={me}
      onLogout={async()=>{
        await account.deleteSession({sessionId:'current'})
        setMe(null)
      }}
    />
  )

  return (
    <div className="min-h-full bg-[#f0f2f5] grid place-items-center p-4">
      <form
        onSubmit={submit}
        className="bg-white w-full max-w-sm rounded-xl p-8 space-y-4 flex flex-col items-center shadow"
      >
        <Logo size={56}/>

        <h1 className="text-xl">
          {signup?'Create your account':'Log in to PingChat'}
        </h1>

        {signup&&(
          <>
            {/* WhatsApp-style profile picture picker */}
            <label className="flex flex-col items-center gap-2 cursor-pointer">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-[#dfe5e7] flex items-center justify-center overflow-hidden">
                  {preview?(
                    <img
                      src={preview}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ):(
                    <UserRound
                      size={52}
                      className="text-[#8696a0]"
                      strokeWidth={1.5}
                    />
                  )}
                </div>

                <span className="absolute bottom-0 right-0 bg-[#00a884] text-white rounded-full p-2 border-2 border-white">
                  <Camera size={18}/>
                </span>
              </div>

              <span className="text-sm text-[#008069]">
                {preview?'Change profile picture':'Add profile picture'}
              </span>

              <input
                name="pic"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e=>{
                  const file=e.target.files[0]
                  setPreview(file?URL.createObjectURL(file):'')
                }}
              />
            </label>

            <input
              name="name"
              required
              maxLength={64}
              placeholder="Your name"
              className="field"
            />
          </>
        )}

        <input
          name="phone"
          type="tel"
          required
          pattern="\+?[0-9 ]{10,16}"
          placeholder="Phone with country code, +92 300 1234567"
          className="field"
        />

        <input
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="Password (8+ characters)"
          className="field"
        />

        {err&&<p className="text-red-600 text-sm">{err}</p>}

        <button disabled={busy} className="btn">
          {busy?'Please wait…':signup?'Create account':'Log in'}
        </button>

        <button
          type="button"
          className="text-[#008069] text-sm"
          onClick={()=>{
            setSignup(!signup)
            setPreview('')
          }}
        >
          {signup?'I already have an account':'Create a new account'}
        </button>
      </form>
    </div>
  )
}