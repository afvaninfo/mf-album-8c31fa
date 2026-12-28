// Wedding album — book mode.
// Demo data: 30 sample photos. In the real build the page list is built from the
// storage listing (R2 bucket / Cloudinary), still with no database.
(async function(){
'use strict';

const DEMO = Array.from({length:30}, (_,i)=>({
  src:`img/p${String(i+1).padStart(2,'0')}.jpg`,
  n:i+1, w:1600, h:1067,
  name:`photo-${String(i+1).padStart(2,'0')}.jpg`
}));

// In production the album is the bucket listing: no database, no page list to
// keep in sync. If the API is not there (static preview), fall back to samples.
async function loadPhotos(){
  try{
    const r = await fetch('/api/photos', {headers:{'accept':'application/json'}});
    if(!r.ok) throw new Error(r.status);
    const j = await r.json();
    if(!j.photos || !j.photos.length) return DEMO;
    return j.photos.map((p, i)=>({
      src: '/p/' + encodeURIComponent(p.key),
      n: i+1,
      w: p.width || 1600,
      h: p.height || 1067,
      name: p.name,
      size: p.size
    }));
  }catch(e){
    return DEMO;
  }
}

const PHOTOS = await loadPhotos();

// The couple's own programme (from their invitation): nikkah at 3 PM,
// reception from 7 PM. The last chapter gathers everything else.
const CHAPTERS = [
  {num:'01', title:'The Nikkah',   from:0,  to:9,
   when:'3:00 PM', place:'Syed Nagar Juma Masjid, Taliparamba'},
  {num:'02', title:'The Reception', from:10, to:21,
   when:'7:00 PM onwards', place:'Aysha Manzil, Chenayannor'},
  {num:'03', title:'Just Married',  from:22, to:29,
   when:'After the reception', place:'Kannur'}
];
const COUPLE = {a:'Midlaj', b:'Fathima', full:'Midlaj Majeed & Fathima Thaqqiya'};
const DATE = '27 December 2026';
const PLACE = 'Kannur, Kerala';
const COVER_SRC = 'img/p09.jpg';
const CAPTIONS = {9:'Kannur · 27 December 2026', 21:'Aysha Manzil, Chenayannor'};

const book = document.getElementById('book');
const label = document.getElementById('pgLabel');
const btnPrev = [document.getElementById('btnPrev'), document.getElementById('btnPrev2')];
const btnNext = [document.getElementById('btnNext'), document.getElementById('btnNext2')];
document.getElementById('btCount').textContent = PHOTOS.length;

/* ---------- page builders ---------- */
const el = (tag, cls, html) => {
  const d = document.createElement(tag);
  if(cls) d.className = cls;
  if(html != null) d.innerHTML = html;
  return d;
};

function coverPage(){
  const p = el('div','page pg-cover');
  p.append(el('img','', ''));
  p.querySelector('img').src = COVER_SRC;
  p.querySelector('img').alt = '';
  p.append(el('div','veil'));
  p.append(el('div','cov-in', `
    <p class="k">The Wedding Album</p>
    <h2 class="n">${COUPLE.a}<em>&amp;</em>${COUPLE.b}</h2>
    <p class="m">${DATE}</p>`));
  return p;
}

function titlePage(){
  return el('div','page pg-title', `
    <div class="rule"></div>
    <h2>${COUPLE.a}<em>&amp;</em>${COUPLE.b}</h2>
    <p class="sub">${DATE} · ${PLACE}</p>
    <p class="count">${PHOTOS.length} photographs in three chapters</p>`);
}

function chapterPage(ch, n, total){
  const p = el('div','page pg-ch', `
    <p class="num">${ch.num}</p>
    <h2>${ch.title}</h2>
    <div class="bar"></div>
    <p class="where">${ch.when}<br>${ch.place}</p>
    <p class="c">${ch.to - ch.from + 1} photographs</p>`);
  p.append(pageNum(n));
  return p;
}

function pageNum(n){
  return el('p','pgnum', String(n));
}

function photoPage(items, ch, n){
  // the widest photo takes the wide slot at the top, so crops stay gentle
  const order = items.slice().sort((a,b)=> (b.photo.w/b.photo.h) - (a.photo.w/a.photo.h));
  const p = el('div','page pg-photos');
  p.append(el('div','runhead', `<span>${ch.title}</span><span>${ch.num}</span>`));
  const grid = el('div','shots g' + Math.min(items.length,3));
  order.forEach(({photo, i})=>{
    const fig = el('figure','ph');
    const box = el('div','ph-img');
    const img = el('img');
    img.src = photo.src;
    img.alt = `Wedding photograph ${photo.n}`;
    img.decoding = 'async';
    img.dataset.i = i;
    if(photo.h > photo.w) img.style.objectPosition = 'center 32%';
    box.append(img);
    const bar = el('figcaption','ph-bar',
      `<span class="no">${String(photo.n).padStart(2,'0')}</span>`);
    const a = el('a','get','<span class="ar">↓</span> Download');
    a.href = photo.src;
    a.download = photo.name;
    a.title = `Download photo ${photo.n}`;
    a.addEventListener('click', e => e.stopPropagation());
    bar.append(a);
    fig.append(box, bar);
    grid.append(fig);
  });
  p.append(grid);
  const cap = CAPTIONS[items[0].i];
  if(items.length === 1 && cap) p.append(el('p','cap', cap));
  p.append(pageNum(n));
  return p;
}

function closingPage(n){
  const p = el('div','page pg-close', `
    <p class="line">Thank you for letting us keep the day for you.</p>
    <p class="credit">Photographs &amp; album by Afvan</p>`);
  p.append(pageNum(n));
  return p;
}

function backPage(){
  const p = el('div','page pg-back', `
    <p class="mono">M &amp; F</p>
    <p class="who">${DATE}</p>`);
  const b = el('button','dlbtn','Download all photos');
  b.type = 'button';
  b.addEventListener('click', downloadAll);
  p.append(b);
  return p;
}

/* ---------- build the page list ---------- */
const pages = [];
pages.push(coverPage());
pages.push(titlePage());

let pn = 3;
CHAPTERS.forEach(ch=>{
  const list = [];
  for(let i=ch.from; i<=ch.to && i<PHOTOS.length; i++) list.push({photo:PHOTOS[i], i});
  pages.push(chapterPage(ch, pn++, pages.length));
  for(let k=0; k<list.length; k+=3){
    pages.push(photoPage(list.slice(k, k+3), ch, pn++));
  }
});
pages.push(closingPage(pn++));
pages.push(backPage());

/* ---------- sheets ---------- */
let sheets = [];
let cur = 0;

function isSpread(){ return window.matchMedia('(min-width:901px)').matches; }

function build(){
  book.innerHTML = '';
  sheets = [];
  const spread = isSpread();
  const faces = [];
  pages.forEach(p=>{
    const f = el('div','face front');
    f.append(p);
    faces.push(f);
  });
  if(spread){
    for(let i=0; i<faces.length; i+=2){
      const s = el('div','sheet');
      s.append(faces[i]);
      const back = el('div','face back' + (faces[i+1] ? '' : ' blank'));
      if(faces[i+1]) back.append(faces[i+1]);
      s.append(back);
      book.append(s);
      sheets.push(s);
    }
  }else{
    faces.forEach(f=>{
      const s = el('div','sheet');
      s.append(f);
      const back = el('div','face back blank');
      s.append(back);
      book.append(s);
      sheets.push(s);
    });
  }
  cur = Math.min(cur, sheets.length);
  render();
}

function render(){
  sheets.forEach((s,k)=>{
    s.classList.toggle('flipped', k < cur);
    s.style.zIndex = (k < cur) ? String(100 + k) : String(500 + (sheets.length - k));
  });
  book.classList.toggle('closed', isSpread() && cur === 0);
  book.classList.toggle('ended', isSpread() && cur === sheets.length);

  const total = sheets.length;
  let text;
  if(cur === 0) text = 'Cover';
  else if(cur === total) text = 'The End';
  else text = `${cur} / ${total - 1}`;
  label.textContent = text;

  btnPrev.forEach(b=>b.disabled = cur === 0);
  btnNext.forEach(b=>b.disabled = cur === total);
}

function go(n){
  n = Math.max(0, Math.min(sheets.length, n));
  if(n === cur) return;
  const dir = n > cur;
  // mark the sheet that is moving so it stays above the others
  for(let k=Math.min(cur,n); k<Math.max(cur,n); k++){
    const s = sheets[k];
    s.classList.add('turning');
    setTimeout(()=>s.classList.remove('turning'), 1000);
  }
  cur = n;
  render();
}

const next = ()=>go(cur+1);
const prev = ()=>go(cur-1);

btnNext.forEach(b=>b.addEventListener('click', next));
btnPrev.forEach(b=>b.addEventListener('click', prev));

document.addEventListener('keydown', e=>{
  if(document.getElementById('lightbox').classList.contains('open')) return;
  if(e.key === 'ArrowRight') next();
  if(e.key === 'ArrowLeft') prev();
});

// tap the paper to turn, tap a photo to open it
book.addEventListener('click', e=>{
  const img = e.target.closest('img[data-i]');
  if(img){ openViewer(Number(img.dataset.i)); return; }
  if(e.target.closest('.dlbtn')) return;
  const r = book.getBoundingClientRect();
  if(!isSpread()) { (e.clientX > r.left + r.width/2) ? next() : prev(); return; }
  (e.clientX > r.left + r.width/2) ? next() : prev();
});

// swipe
let tx = null, ty = null;
book.addEventListener('touchstart', e=>{
  if(e.touches.length !== 1) return;
  tx = e.touches[0].clientX; ty = e.touches[0].clientY;
}, {passive:true});
book.addEventListener('touchend', e=>{
  if(tx === null) return;
  const dx = e.changedTouches[0].clientX - tx;
  const dy = e.changedTouches[0].clientY - ty;
  tx = null;
  if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? next() : prev();
}, {passive:true});

/* ---------- single photo viewer ---------- */
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCount = document.getElementById('lbCount');
const lbDl = document.getElementById('lbDownload');
let vi = 0;

function openViewer(i){
  vi = i;
  paintViewer();
  lb.classList.add('open');
  lb.setAttribute('aria-hidden','false');
}
function paintViewer(){
  const p = PHOTOS[vi];
  lbImg.src = p.src;
  lbCount.textContent = `${vi+1} / ${PHOTOS.length}`;
  lbDl.href = p.src;
  lbDl.download = p.name;
}
function closeViewer(){ lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); }

document.getElementById('lbClose').addEventListener('click', closeViewer);
document.getElementById('lbPrev').addEventListener('click', e=>{
  e.stopPropagation(); vi = (vi - 1 + PHOTOS.length) % PHOTOS.length; paintViewer();
});
document.getElementById('lbNext').addEventListener('click', e=>{
  e.stopPropagation(); vi = (vi + 1) % PHOTOS.length; paintViewer();
});
lb.addEventListener('click', e=>{ if(e.target === lb) closeViewer(); });
document.addEventListener('keydown', e=>{
  if(!lb.classList.contains('open')) return;
  if(e.key === 'Escape') closeViewer();
  if(e.key === 'ArrowRight'){ vi = (vi + 1) % PHOTOS.length; paintViewer(); }
  if(e.key === 'ArrowLeft'){ vi = (vi - 1 + PHOTOS.length) % PHOTOS.length; paintViewer(); }
});

/* ---------- download all: build a zip in the browser (demo) ----------
   Real build: a Worker streams the zip from the bucket, so 500 full-size
   originals never have to pass through the page. */
const CRC_TABLE = (()=>{
  const t = new Uint32Array(256);
  for(let n=0;n<256;n++){
    let c = n;
    for(let k=0;k<8;k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8){
  let c = 0xFFFFFFFF;
  for(let i=0;i<u8.length;i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function dosTime(d){
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return {time, date};
}
function buildZip(files){
  const enc = new TextEncoder();
  const stamp = dosTime(new Date(2026,11,29,18,0,0));
  const chunks = [];
  const central = [];
  let offset = 0;
  files.forEach(f=>{
    const nameBytes = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0, true);
    dv.setUint16(8, 0, true);
    dv.setUint16(10, stamp.time, true);
    dv.setUint16(12, stamp.date, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, f.data.length, true);
    dv.setUint32(22, f.data.length, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    chunks.push(local, f.data);

    const cen = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, stamp.time, true);
    cv.setUint16(14, stamp.date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, f.data.length, true);
    cv.setUint32(24, f.data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(nameBytes, 46);
    central.push(cen);

    offset += local.length + f.data.length;
  });
  const cdSize = central.reduce((a,b)=>a+b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, eocd], {type:'application/zip'});
}

let busy = false;
async function downloadAll(){
  if(busy) return;
  busy = true;
  const label = document.getElementById('dlLabel');
  const old = label.textContent;
  const btn = document.getElementById('dlAll');
  btn.disabled = true;
  label.textContent = 'Packing 0 / ' + PHOTOS.length;
  try{
    const files = [];
    for(let i=0;i<PHOTOS.length;i++){
      const p = PHOTOS[i];
      const res = await fetch(p.src);
      const buf = new Uint8Array(await res.arrayBuffer());
      files.push({name:`Bride-and-Groom/${p.name}`, data:buf});
      label.textContent = `Packing ${i+1} / ${PHOTOS.length}`;
    }
    const blob = buildZip(files);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bride-and-groom-album.zip';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 20000);
    label.textContent = old;
  }catch(err){
    label.textContent = 'Download failed — try again';
    setTimeout(()=>{ label.textContent = old; }, 4000);
  }finally{
    btn.disabled = false;
    busy = false;
  }
}
document.getElementById('dlAll').addEventListener('click', downloadAll);

/* ---------- go ---------- */
build();
let resizeTimer = null;
window.addEventListener('resize', ()=>{
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(()=>{
    const wasSpread = sheets.length && book.dataset.spread === '1';
    build();
  }, 220);
});
book.dataset.spread = isSpread() ? '1' : '0';
})();
