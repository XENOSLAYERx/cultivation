# Real-client test

`e2e.js` is a small player without a screen. It speaks the real network protocol, joins a server, opens the Codex, is examined by Su Lan, meditates, changes settings, buys herbs and tries the slash commands.

```bash
npm install --prefix /tmp/client bedrock-protocol     # not part of this project's dependencies
# start a Bedrock Dedicated Server 1.26.51 with the add-on, online-mode=false, on port 29132,
# and connect file descriptor 9 of this script to the server's console
NODE_PATH=/tmp/client/node_modules node tests/client/e2e.js 9> server-console-fifo
```

| Variable | Effect |
|---|---|
| `AGAIN=1` | Second visit after a restart: checks that everything was saved |
| `LEAVE=1` | Disconnects politely instead of vanishing |
| `WORLDS=1` | Travels through all four custom worlds |

The protocol library cannot yet join servers from 1.26.70 on, because those only accept NetherNet connections. Use 1.26.51.
