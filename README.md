# PingChat user panel
1. Appwrite Console: create a project, add a Web platform with hostname `localhost`.
2. Create an API key with database, table, column, bucket write scopes.
3. Fill `.env`, then `npm install` and `npm run setup` (run once).
4. Functions > create function, **ID `chat`**, Node runtime. Upload the `function` folder
   (entrypoint `main.js`, build command `npm install`).
   Settings: Execute access = Users. Scopes: rows.read, rows.write, files.read, files.write.
5. `npm run dev`. Test with two accounts, one in a normal window and one in incognito.
6. Delete the API key from `.env` after setup.

Limits: newest 500 messages and 500 users load. Created stickers are saved per browser.
Notifications work while the site is open.