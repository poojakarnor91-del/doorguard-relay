const http = require('http');
const WebSocket = require('ws');
const server = http.createServer((req, res) => { res.end('DoorGuard Relay ON'); });
const wss = new WebSocket.Server({ server });
let camera = null;
let apps = new Set();

wss.on('connection', (ws, req) => {
  if (req.url === '/camera') {
    camera = ws;
    console.log('Camera connected');
    ws.on('message', data => {
      apps.forEach(a => { if (a.readyState === 1) a.send(data); });
    });
    ws.on('close', () => { camera = null; console.log('Camera disconnected'); });
  } else {
    apps.add(ws);
    console.log('App connected');
    ws.on('close', () => apps.delete(ws));
  }
});

server.listen(process.env.PORT || 8080, () => console.log('Relay started'));
