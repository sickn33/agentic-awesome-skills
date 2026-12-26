// The phone as remote control of @@NAME@@, written by itwalks. Only for an ESP32: it opens its own WiFi and shows one page with buttons.
// Name and password are at the top of the .ino. The page is at the end of this file.
//
// The page is served by a task of its own on the other core, and nothing in it waits. The legs never wait for the phone: loop() only
// looks into the variables below. NOT YET TRIED ON A REAL ESP32, only on a computer with stand-ins for its WiFi and its servos.
#pragma once
#include <WiFi.h>
#include <lwip/sockets.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <atomic>

const unsigned long PHONE_LOST = 1500;      // ms without a letter from the phone until a walk that it started ends
static_assert(sizeof(WIFI_PASSWORD) > 8, "The password of a WiFi needs at least 8 characters.");
static_assert(sizeof(WIFI_NAME) <= 33, "The name of a WiFi has at most 32 characters.");
extern const char PAGE[];
extern const unsigned PAGE_SIZE;

class Phone : public Print {
  static const int GUESTS = 6;              // a browser opens lines that it does not use. The oldest one makes room: STOP always gets in
  struct Guest {
    int fd = -1;
    unsigned long since = 0;                // the last time something moved on this line
    char line[96], out[1200];
    unsigned got = 0, ends = 0, size = 0, sent = 0;
    bool first = true, page = false;
  } guest[GUESTS];
  int door = -1;

  // Between the two cores: the phone's side writes `in` and the box, the legs' side writes `out`. The same with what the robot said
  std::atomic<char> box[64], said[1024];
  std::atomic<unsigned> in{0}, out{0}, before{0}, told{0};     // before: what came before the last STOP
  std::atomic<unsigned> stops{0};           // how often it was stopped. Every letter that drives carries the number its page knew when the
                                            // finger went down: what was on its way before a STOP comes too late and is not obeyed
  std::atomic<bool> halt_{false}, driving{false};
  std::atomic<unsigned long> driven{0};
  std::atomic<char> state{'o'};
  std::atomic<float> volts{0};
  bool off = false;                         // Servos off waited when STOP came. Only the legs' side uses it

  void put(char c) { if (in - out < sizeof(box)) { box[in % sizeof(box)] = c; in = in + 1; } }
  static int hex(char c) { return c <= '9' ? c - '0' : (c | 32) - 'a' + 10; }

  void letters(const char *p) {             // wa&7: these letters, and the number of stops that the page knew
    const char *and_ = strchr(p, '&');
    bool late = !and_ || (unsigned)atol(and_ + 1) != stops;
    for (; *p && *p != '&' && *p != ' '; p++) {
      char c = *p;
      if (c == '%' && isxdigit(p[1]) && isxdigit(p[2])) { c = hex(p[1]) * 16 + hex(p[2]); p += 2; }
      if (!c) continue;
      if (strchr("@@DRIVE@@", c)) {
        if (late) continue;
        driven = millis(); driving = true;
      } else if (strchr("goc", c)) { stops++; driving = false; }
      put(c);
    }
  }

  void answer(Guest &g) {
    g.page = false;
    if (!strncmp(g.line, "GET /x", 6)) stop();
    else if (!strncmp(g.line, "GET /k?", 7)) letters(g.line + 7);
    else if (strncmp(g.line, "GET /s", 6)) {
      bool known = !strncmp(g.line, "GET / ", 6);
      g.page = known;
      g.size = snprintf(g.out, sizeof(g.out), "HTTP/1.1 %s\r\nConnection: close\r\nCache-Control: no-store\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: %u\r\n\r\n",
                        known ? "200 OK" : "404 Not Found", known ? PAGE_SIZE : 0);
      return;
    }
    int n = snprintf(g.out, sizeof(g.out), "HTTP/1.1 200 OK\r\nConnection: close\r\nCache-Control: no-store\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n%c %.2f %u\n",
                     (char)state, (float)volts, (unsigned)stops);
    unsigned to = told, from = to > 600 ? to - 600 : 0;        // its last words
    if (from) while (from < to && said[from % sizeof(said)] != '\n') from++;
    for (; from < to; from++) g.out[n++] = said[from % sizeof(said)];
    g.size = n;
  }

  void leave(Guest &g) { close(g.fd); g.fd = -1; }

  void serve(Guest &g) {
    char part[256];
    if (!g.size) {
      int n = recv(g.fd, part, sizeof(part), MSG_DONTWAIT);
      if (n == 0 || (n < 0 && errno != EAGAIN && errno != EWOULDBLOCK)) return leave(g);
      for (int i = 0; i < n && g.ends < 2; i++) {
        if (part[i] == '\n') { g.ends++; g.first = false; }
        else if (part[i] != '\r') g.ends = 0;
        if (g.first && g.got < sizeof(g.line) - 1) g.line[g.got++] = part[i];
      }
      g.line[g.got] = 0;
      if (g.ends == 2) answer(g);
    }
    if (g.size) {
      unsigned all = g.size + (g.page ? PAGE_SIZE : 0);
      while (g.sent < all) {
        bool head = g.sent < g.size;
        int n = send(g.fd, head ? g.out + g.sent : PAGE + (g.sent - g.size), (head ? g.size : all) - g.sent, MSG_DONTWAIT);
        if (n <= 0) {
          if (n < 0 && errno != EAGAIN && errno != EWOULDBLOCK) return leave(g);
          break;                            // its line is full: the others first
        }
        g.sent += n; g.since = millis();
      }
      if (g.sent == all) return leave(g);
    }
    if ((long)(millis() - g.since) > 5000) leave(g);
  }

  void run() {
    door = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in at;
    memset(&at, 0, sizeof(at));
    at.sin_family = AF_INET; at.sin_port = htons(80); at.sin_addr.s_addr = htonl(INADDR_ANY);
    bind(door, (sockaddr *)&at, sizeof(at));
    listen(door, GUESTS);
    fcntl(door, F_SETFL, O_NONBLOCK);
    for (;;) {
      for (int fresh; (fresh = accept(door, 0, 0)) >= 0;) {
        int k = 0;
        for (int i = 0; i < GUESTS; i++) {
          if (guest[i].fd < 0) { k = i; break; }
          if ((long)(guest[i].since - guest[k].since) < 0) k = i;
        }
        if (guest[k].fd >= 0) leave(guest[k]);
        guest[k] = Guest();
        guest[k].fd = fresh; guest[k].since = millis();
        serve(guest[k]);
      }
      for (Guest &g : guest) if (g.fd >= 0) serve(g);
      delay(4);
    }
  }
  static void task(void *me) { ((Phone *)me)->run(); }

 public:
  void stop() { stops++; driving = false; before = (unsigned)in; halt_ = true; }
  void begin(unsigned long baud) {
    Serial.begin(baud);
    WiFi.mode(WIFI_AP);
    if (!WiFi.softAP(WIFI_NAME, WIFI_PASSWORD)) { println(F("The WiFi did not start.")); return; }
    print(F("WiFi ")); print(WIFI_NAME); print(F(", password ")); print(WIFI_PASSWORD); println(F(", page http://192.168.4.1"));
    told = 0;                               // the page need not show the password
    xTaskCreatePinnedToCore(task, "phone", 8192, this, 1, NULL, 0);        // loop() runs on core 1
  }

  // For loop(), 50 times a second. True: STOP, a finger that let go, or a phone that is gone. It goes before every letter that waits,
  // and throws them away: all but Servos off
  bool stopped() {
    if (driving && (long)(millis() - driven) > (long)PHONE_LOST) { stop(); if (state == 'w') println(F("Phone gone: stopped.")); }
    if (!halt_.exchange(false)) return false;
    for (; (int)(before - out) > 0; out = out + 1) if (box[out % sizeof(box)] == 'o') off = true;
    return true;
  }
  void tell(char mode, float v) {
    state = mode;
    volts = volts > 0 ? volts + 0.02f * (v - volts) : v;
  }
  int available() { return halt_ ? 0 : Serial.available() + (in != out) + off; }      // it may have been busy while STOP came
  int read() {
    if (off) { off = false; return 'o'; }
    if (in == out) return Serial.read();
    char c = box[out % sizeof(box)];
    out = out + 1;
    return c;
  }
  size_t write(uint8_t c) override {        // every word goes to the Serial Monitor and to the page
    said[told % sizeof(said)] = c;
    told = told + 1;
    return Serial.write(c);
  }
  using Print::write;
};
Phone phone;

const char PAGE[] = R"page(<!doctype html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<link rel=icon href="data:,"><title>@@TITLE@@</title><style>
:root{color-scheme:light dark;--bg:#e9edf1;--card:#fff;--ink:#1b1f27;--dim:#5c6471;--line:#d3dae1;--on:#1b1f27;--onink:#fff;--stop:#c62828;--good:#1b7348;--warn:#8a5300}
@media(prefers-color-scheme:dark){:root{--bg:#14171c;--card:#262c35;--ink:#edf0f4;--dim:#9aa3b0;--line:#39414b;--on:#edf0f4;--onink:#14171c;--stop:#d13b35;--good:#6fcf9b;--warn:#f0b35a}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%}
body{display:flex;flex-direction:column;gap:12px;max-width:480px;height:100dvh;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));background:var(--bg);color:var(--ink);font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}
header{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
h1{font-size:22px;line-height:1.2;letter-spacing:-.01em;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#volts{color:var(--dim);font-variant-numeric:tabular-nums;white-space:nowrap}
#state{margin:-8px 0 0;color:var(--dim)}#state::before{content:"";display:inline-block;width:9px;height:9px;border-radius:9px;margin-right:8px;background:var(--dim)}
#state.w::before,#state.s::before{background:var(--good)}#state.b::before,#state.c::before{background:var(--warn)}#state.off::before{background:var(--stop)}
#log{flex:1;min-height:58px;margin:0;padding:11px 13px;border-radius:14px;border:1px solid var(--line);color:var(--dim);font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow:auto;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
button{font:inherit;font-weight:600;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 6px;min-height:52px;touch-action:manipulation;cursor:pointer}
button:active,button.on{background:var(--on);color:var(--onink);border-color:var(--on)}
button:disabled{opacity:.4;cursor:default}
button:focus-visible,input:focus-visible{outline:3px solid var(--good);outline-offset:2px}
.two,.pad,.set{display:grid;gap:10px}.two{grid-template-columns:1fr 1fr}
.pad{grid-template-columns:repeat(3,1fr);touch-action:none}
.pad button{min-height:clamp(74px,14vh,118px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:14px;touch-action:none}
.pad svg{width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.pad.o button{color:var(--dim)}.pad.o button.on{color:var(--onink)}
.set{grid-template-columns:repeat(3,1fr)}.wide{grid-column:1/-1}
form{display:flex;gap:10px}input{flex:1;min-width:0;font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 14px;min-height:52px}form button{padding:0 20px}
#stop{background:var(--stop);border-color:var(--stop);color:#fff;min-height:92px;border-radius:20px;font-size:27px;font-weight:700;letter-spacing:.06em;touch-action:none}#stop:active{filter:brightness(.8)}
#tab{min-height:44px;margin:-6px -6px -6px 0;padding:0 6px;border:0;background:none;color:var(--dim);font-weight:500;text-decoration:underline;text-underline-offset:4px}#tab:active{color:var(--ink)}
[hidden]{display:none!important}
@media(max-height:640px){#stop{min-height:70px}.set button,.two button{min-height:46px}}
@media(max-height:480px) and (orientation:landscape){body{display:grid;max-width:none;grid-template:auto auto 1fr auto 1.6fr/1fr 1.25fr;gap:10px 14px}body>*{grid-column:1}#log{min-height:0}.pad,.set{grid-column:2;grid-row:1/6}.set{gap:8px}.set button,input{min-height:0}#state{margin:-6px 0 0}}
</style>
<header><h1>@@TITLE@@</h1><span id=volts></span><button id=tab>Set up</button></header>
<p id=state role=status>Looking for the robot</p>
<pre id=log></pre>
<div id=drive class=two><button data-k=g>Stand up</button><button data-k=o>Servos off</button></div>
<div id=pad class=pad>@@PAD@@</div>
<div id=set class=set hidden><button data-k=c class=wide>Feet in the air? All to the middle</button><button data-k="-" aria-label="Trim down">&minus;</button><button data-k="+" aria-label="Trim up">+</button><button data-k=n>Next servo</button>
<button data-k=t>Test move</button><button data-k=f>Reverse</button><button data-k=p>List</button><button data-k=S>Save</button><button data-k=o>Servos off</button><button data-k=x>Done, stand</button>
<form id=send class=wide><input id=text aria-label="Number of a servo, or letters" placeholder="Number of a servo, or letters" autocapitalize=off autocomplete=off autocorrect=off spellcheck=false><button>Send</button></form></div>
<button id=stop>STOP</button>
<script>
const $=i=>document.getElementById(i),held=new Set(),WORDS={o:'Servos are off',s:'Stands and waits',w:'Walks',u:'Gets up slowly',c:'Setup: feet in the air',b:'Battery low: charge it'};
// stops: how often the robot was stopped, as it says itself; null while a stop of ours is on its way. mine: that number when the finger went down.
let stops=null,mine=null,num=0,newest=0,from=0,ending=0;
const SAYS=[['send c for setup, or g to get up','press Set up, or Stand up'],['g: get up, c: setup','Press Stand up or Set up.'],['Send f.','Press Reverse.'],['send g.','press Stand up.'],['c: setup','Press Set up.']];      // the sketch talks to somebody with a keyboard
const show=(text,n)=>{
  if(n<newest)return;newest=n;
  const cut=text.indexOf('\n'),[s,v,c]=text.slice(0,cut).split(' '),log=SAYS.reduce((t,[a,b])=>t.replaceAll(a,b),text.slice(cut+1).trim());
  $('state').textContent=WORDS[s]||s;$('state').className=s;$('pad').className='pad '+s;$('volts').textContent=+v?(+v).toFixed(1)+' V':'';
  document.querySelectorAll('#set [data-k]').forEach(b=>b.disabled=s!=='c'&&!'co'.includes(b.dataset.k));      // the robot hears these only in the setup
  if($('log').textContent!==log){$('log').textContent=log;$('log').scrollTop=1e6}
  if(n<from)return;
  stops=+c;if(held.size&&mine!==null&&mine!==stops)release()};      // somebody else pressed STOP, or it lost us: a new press is needed
const gone=()=>{$('state').textContent='No contact with the robot';$('state').className='off'};
const ask=async(url,ms=1200)=>{const n=++num,c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(url,{cache:'no-store',signal:c.signal});show(await r.text(),n);return true}catch(e){if(n>newest)gone();return false}finally{clearTimeout(t)}};
const paint=()=>document.querySelectorAll('[data-h]').forEach(b=>b.classList.toggle('on',held.has(b.dataset.h)));
const release=()=>{held.clear();mine=null;paint()};
const stop=async()=>{release();stops=null;from=num+1;const me=++ending;for(let i=0;i<8&&me===ending;i++)if(await ask('/x',400)){go();return}};
const go=()=>{if(!held.size||stops===null)return;if(mine===null)mine=stops;ask('/k?'+[...held].join('')+'&'+mine)};
const press=k=>{if(held.has(k))return;held.add(k);paint();go()},lift=k=>{if(!held.delete(k))return;paint();held.size?go():stop()};
document.querySelectorAll('[data-h]').forEach(b=>{const k=b.dataset.h;
  b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}press(k)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>lift(k)});
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>ask('/k?'+encodeURIComponent(b.dataset.k)+'&'+stops));
$('stop').onpointerdown=e=>{e.preventDefault();stop()};$('stop').onclick=e=>{if(!e.detail)stop()};
$('send').onsubmit=e=>{e.preventDefault();if($('text').value)ask('/k?'+encodeURIComponent($('text').value.slice(0,20))+'&'+stops);$('text').value=''};
$('tab').onclick=()=>{const s=$('set').hidden;$('set').hidden=!s;$('drive').hidden=$('pad').hidden=s;$('tab').textContent=s?'Drive':'Set up'};
const away=()=>{if(held.size)stop()};onblur=onpagehide=away;document.onvisibilitychange=()=>{if(document.hidden)away()};oncontextmenu=e=>{if(e.target.closest('button'))e.preventDefault()};
onkeydown=e=>{if(e.target.id==='text'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'||e.key==='x')stop();else if(document.querySelector('[data-h="'+CSS.escape(e.key)+'"]'))press(e.key)};onkeyup=e=>lift(e.key);
setInterval(()=>held.size?go():0,300);
(async function beat(){if(!held.size)await ask('/s');setTimeout(beat,500)})();
</script></html>)page";
const unsigned PAGE_SIZE = sizeof(PAGE) - 1;
