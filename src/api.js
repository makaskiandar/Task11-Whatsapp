import {Client,Account,TablesDB,Storage,Functions,ID,Query,Permission,Role} from 'appwrite'
const env=import.meta.env
export const client=new Client().setEndpoint(env.VITE_ENDPOINT).setProject(env.VITE_PROJECT_ID)
export const account=new Account(client), db=new TablesDB(client), storage=new Storage(client)
const fns=new Functions(client)
export {ID,Query,Permission,Role}
export const D='chat'
export async function call(body){
  const r=await fns.createExecution({functionId:'chat',body:JSON.stringify(body),async:false})
  const out=JSON.parse(r.responseBody||'{}')
  if(r.responseStatusCode>=400||r.status==='failed') throw new Error(out.error||'Could not send. Try again.')
}
const cache={}
export function mediaUrl(fileId){
  return cache[fileId]??=fetch(storage.getFileView({bucketId:'media',fileId}).toString(),{credentials:'include',
    headers:{'X-Appwrite-Project':env.VITE_PROJECT_ID,'X-Fallback-Cookies':localStorage.getItem('cookieFallback')||''}})
    .then(r=>{if(!r.ok){delete cache[fileId];throw new Error('media')}return r.blob()}).then(b=>URL.createObjectURL(b))
}
export const upload=(file,permissions)=>storage.createFile({bucketId:'media',fileId:ID.unique(),file,permissions}).then(f=>f.$id)