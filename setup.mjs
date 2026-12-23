import {Client,TablesDB,Storage,Permission as P,Role} from 'node-appwrite'
const c=new Client().setEndpoint(process.env.VITE_ENDPOINT).setProject(process.env.VITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY)
const db=new TablesDB(c), st=new Storage(c), databaseId='chat'
await db.create({databaseId,name:'chat'})
await db.createTable({databaseId,tableId:'users',name:'users',permissions:[P.read(Role.users()),P.create(Role.users())],rowSecurity:true})
await db.createTable({databaseId,tableId:'messages',name:'messages',permissions:[],rowSecurity:true})
const str=(tableId,key,size)=>db.createStringColumn({databaseId,tableId,key,size,required:false})
for(const [k,s] of [['name',64],['phone',20],['avatar',64],['typingTo',64]]) await str('users',k,s)
for(const k of ['lastSeen','typingAt']) await db.createDatetimeColumn({databaseId,tableId:'users',key:k,required:false})
for(const [k,s] of [['chatId',80],['from',36],['to',36],['type',10],['text',4000],['fileId',64],['status',10],['reactions',500]]) await str('messages',k,s)
await db.createTable({databaseId,tableId:'blocks',name:'blocks',permissions:[P.read(Role.users())],rowSecurity:false})
await st.createBucket({bucketId:'media',name:'media',permissions:[P.create(Role.users())],fileSecurity:true,maximumFileSize:30000000})
console.log('done')