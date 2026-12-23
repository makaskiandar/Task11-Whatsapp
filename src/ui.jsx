import {useEffect,useState} from 'react'
import {mediaUrl} from './api'
export const Logo=({size=72})=>(<svg width={size} height={size} viewBox="0 0 64 64" aria-label="PingChat">
  <path fill="#25d366" d="M32 4C16 4 4 15 4 29c0 8 4 14 10 19l-2 12 13-7c2 .5 5 1 7 1 16 0 28-11 28-25S48 4 32 4z"/>
  <g fill="#fff"><circle cx="19" cy="29" r="4"/><circle cx="32" cy="29" r="4"/><circle cx="45" cy="29" r="4"/></g></svg>)
export function useMedia(id){
  const [url,set]=useState('')
  useEffect(()=>{set('');if(id)mediaUrl(id).then(set,()=>{})},[id])
  return url
}
export function Avatar({user,size=44}){
  const url=useMedia(user?.avatar), s={width:size,height:size}
  return url?<img src={url} alt="" style={s} className="rounded-full object-cover shrink-0"/>
    :<div style={s} className="rounded-full bg-[#dfe5e7] text-[#54656f] grid place-items-center shrink-0 font-semibold">{user?.name?.[0]?.toUpperCase()}</div>
}