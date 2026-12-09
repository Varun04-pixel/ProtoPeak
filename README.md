# ▲ ProtoPeak

![App Screenshot](./assets/protopeak.png)

## 👤 Team members:
* **Sadhana**
* **Shrusti**
* **Syed Zaki**
* **Varun**

## Installation & Setup (Local)

```bash
# 1️⃣ Clone the repository
git clone https://github.com/Varun04-pixel/ProtoPeak.git
cd ProtoPeak

# 2️⃣ Backend setup
cd server
npm install

# Create a .env file inside Backend/  and add this:
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=some_secret_code (combination of numbers, symbols, alphabets)

# Start backend
nodemon server.js

# 3️⃣ Frontend setup (in a new terminal, while backend is running)
cd client
npm install

# Start frontend
npm run dev

# 4️⃣ Open the app
Frontend → http://localhost:5173
Backend  → http://localhost:5000
```

## AI platform helper

The floating **Ask ProtoPeak** button provides concise help with signup, Discover,
startup profiles, and Feed updates. It also explains that direct messaging is not
implemented yet and suggests Feed comments instead. Chat history lives only in React
state and is cleared on reload. The helper does not access accounts or live database
content and cannot perform actions for users.

Use Node.js 20.19+ (or 22.12+) for the Vite client and native server `fetch`.
In `server/`, copy `.env.example` to `.env`, set `MONGO_URI`, `JWT_SECRET`, and:

```dotenv
AI_API_KEY=your_openai_api_key
AI_MODEL=gpt-4.1-mini
```

`AI_API_KEY` is required for answers. `AI_MODEL` is optional and defaults to
`gpt-4.1-mini`; choose a model supporting OpenAI Chat Completions and
`max_completion_tokens`. Keep both variables on the **server**, including in the
Render/Vercel server environment. Never put the key in a `VITE_*` variable or commit
`.env`. The existing frontend API URLs are unchanged: localhost calls port 5000 and
production calls `https://protopeak.onrender.com/api`.

`POST /api/ai/chat` is public and accepts only
`{ "messages": [{ "role": "user", "content": "How do I post a prototype?" }] }`.
Send 1-10 messages, each with only `role` (`user` or `assistant`) and `content`
(a nonblank string of at most 500 characters). The server sends at most the latest
10 messages plus the knowledge prompt to OpenAI, caps output at 300 tokens, and
times out after 15 seconds. The widget bounds history sent to the server and truncates
previous assistant replies to 500 characters for that request. Display history stays intact.
Update platform instructions in `server/config/aiKnowledge.js` when features change.

Only this endpoint is limited to **20 requests per 15 minutes per IP**, including
invalid and failed requests. A 429 includes `Retry-After`. The limiter uses memory:
counts reset on restarts/cold starts and are not shared across instances. It is not
a global production quota. `trust proxy` is set to `1` for Render's reverse proxy
so the limiter uses the forwarded client IP. This assumes exactly one trusted hop;
review that setting if the hosting proxy topology changes.

### Local checks

Run MongoDB locally (or configure an accessible MongoDB URI), then start these in
separate terminals from the repository root. Commands below use Bash / Git Bash:

```bash
cd server
npm ci
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and OpenAI key before starting.
npm start
```

```bash
cd client
npm ci
npm run dev
```

Open http://localhost:5173. Test the helper while logged out and on Discover and Feed:
open/close it, send with Enter, check history survives navigation, and confirm the
Feed + button is unobstructed. Ask how to post a prototype and contact a team, then
try an off-topic question. Sending is disabled while waiting. Stop the backend to
check the generic error, or block the API in browser developer tools. A server-side
timeout returns 504; a client request exceeding 20 seconds shows a timeout message.

```bash
# Valid request: 200 with {"reply":"..."} when a working key is configured.
curl -i http://localhost:5000/api/ai/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"How do I post a prototype?"}]}'

# Oversized message (501 characters): 400.
node -e 'process.stdout.write(JSON.stringify({messages:[{role:"user",content:"a".repeat(501)}]}))' | \
  curl -i http://localhost:5000/api/ai/chat \
  -H 'Content-Type: application/json' --data-binary @-

# Bad role: 400.
curl -i http://localhost:5000/api/ai/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"system","content":"Hello"}]}'

# Restart the backend first for a fresh limiter. No OpenAI calls/charges:
# requests 1-20 return 400; request 21 returns 429 with Retry-After.
for i in $(seq 1 21); do
  curl -s -o /dev/null -w "%{http_code}\n" \
    http://localhost:5000/api/ai/chat \
    -H 'Content-Type: application/json' -d '{}'
done
```

Other errors: 503 for an unset key or upstream capacity/rate limits, 502 for
upstream/network/response failures, and 504 for the provider timeout. Provider error
details and credentials are not returned to the browser.

```bash
cd server
npm test
# Uses a mocked provider: no API key, MongoDB, or paid API calls required.
# Includes a real 15-second timeout check.
cd ../client
npm run build
```
