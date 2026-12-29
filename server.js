const http = require('http');
const WebSocket = require('ws');

const page = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>DoorGuard</title></head>
<body style="margin:0;background:#111;color:#fff;text-align:center;font-family:sans-serif">
<h2>DoorGuard Live</h2><p id="s">Connecting...</p>
<img id="v" style="width:100%;max-width:800px">
<br><br>
<button id="b" style="font-size:20px;padding:14px 28px;border-radius:10px;border:0">💡 Light ON</button>
<script>
let img=document.getElementById('v'),s=document.getElementById('s'),b=document.getElementById('b'),old='',light=false;
let ws=new WebSocket('wss://'+location.host+'/app');
ws.binaryType='blob';
ws.onopen=()=>s.textContent='Connected, waiting for camera...';
ws.onmessage=e=>{
  if(typeof e.data==='string'){s.textContent=e.data;return;}
  s.textContent='LIVE';
  let u=URL.createObjectURL(e.data);img.src=u;
  if(old)URL.revokeObjectURL(old);old=u;
};
ws.onclose=()=>s.textContent='Disconnected. Refresh page.';
b.onclick=()=>{
  light=!light;
  ws.send(light?'FLASH_ON':'FLASH_OFF');
  b.textContent=light?'💡 Light OFF':'💡 Light ON';
};
</script></body></html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type':'text/html'});
  res.end(page);
});
const wss = new WebSocket.Server({ server });
let camera = null;
let apps = new Set();

wss.on('connection', (ws, req) => {
  if (req.url === '/camera') {
    camera = ws;
    console.log('Camera connected');
    ws.on('message', (data, isBinary) => {
      apps.forEach(a => { if (a.readyState === 1) a.send(data, {binary: isBinary}); });
    });
    ws.on('close', () => { camera = null; });
  } else {
    apps.add(ws);
    console.log('App connected');
    ws.on('message', data => {
      if (camera && camera.readyState === 1) camera.send(data.toString());
    });
    ws.on('close', () => apps.delete(ws));
  }
});

server.listen(process.env.PORT || 8080, () => console.log('Relay started'));
