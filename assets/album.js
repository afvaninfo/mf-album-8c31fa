// Album view — demo data. In the real build the photo list comes from the
// storage listing (R2 bucket / Cloudinary), there is no database.
const SIZES = [[1600,1067],[1067,1600],[1600,1067],[1600,1200],[1067,1600],[1600,1067],
               [1067,1600],[1600,1067],[1600,1067],[1067,1600],[1600,1200],[1600,1067]];

const PHOTOS = window.PHOTOS_OVERRIDE || Array.from({length:30}, (_,i)=>{
  const [w,h] = SIZES[i % SIZES.length];
  const n = String(i+1).padStart(2,'0');
  return {src:`img/p${n}.jpg`, w, h};
});

const CHAPTERS = [
  {num:'01', title:'The Morning',   from:0,  to:9},
  {num:'02', title:'The Ceremony',  from:10, to:21},
  {num:'03', title:'The Celebration', from:22, to:29}
];
const FEATURES = [
  {after:9,  index:9,  caption:'Kannur · 29 December 2026'},
  {after:21, index:21, caption:'The nikkah'}
];

const gallery = document.getElementById('gallery');
const mode = new URLSearchParams(location.search).get('view');

document.getElementById('heroCount').textContent = `${PHOTOS.length} photographs`;

function cols(){
  return window.innerWidth <= 980 ? 2 : 3;
}

function masonry(list){
  const n = cols();
  const grid = document.createElement('div');
  grid.className = 'grid';
  const buckets = Array.from({length:n}, ()=>{
    const c = document.createElement('div');
    c.className = 'col';
    grid.append(c);
    return {el:c, h:0};
  });
  list.forEach(({photo, i})=>{
    const t = buckets.reduce((a,b)=> a.h <= b.h ? a : b);
    const fig = document.createElement('figure');
    fig.className = 'shot reveal';
    fig.dataset.i = i;
    const img = document.createElement('img');
    img.src = photo.src;
    img.width = photo.w; img.height = photo.h;
    img.loading = 'eager';
    img.decoding = 'async';
    img.alt = `Wedding photograph ${i+1}`;
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(i+1).padStart(2,'0');
    fig.append(img, num);
    t.el.append(fig);
    t.h += photo.h / photo.w;
  });
  return grid;
}

function build(){
  gallery.innerHTML = '';
  const total = PHOTOS.length;
  const shown = new Set();

  CHAPTERS.forEach(ch=>{
    const from = Math.min(ch.from, total-1);
    const to = Math.min(ch.to, total-1);
    if(from > to) return;
    const section = document.createElement('section');
    section.className = 'chapter';
    const head = document.createElement('div');
    head.className = 'chapter-head reveal';
    head.innerHTML = `<span class="ch-num">${ch.num}</span>
      <h2>${ch.title}</h2>
      <span class="ch-count">${to-from+1} photographs</span>`;
    section.append(head);

    const items = [];
    for(let i=from;i<=to;i++){
      if(FEATURES.some(f=>f.index===i)) continue;
      items.push({photo:PHOTOS[i], i});
      shown.add(i);
    }
    if(items.length) section.append(masonry(items));
    gallery.append(section);

    const feat = FEATURES.find(f=>f.index>=from && f.index<=to);
    if(feat){
      const fig = document.createElement('figure');
      fig.className = 'feature reveal';
      fig.innerHTML = `<img src="${PHOTOS[feat.index].src}" alt="">
        <figcaption>${feat.caption}</figcaption>`;
      gallery.append(fig);
      shown.add(feat.index);
    }
  });

  // anything not placed in a chapter (e.g. more than 30 photos later)
  const rest = PHOTOS.map((p,i)=>({photo:p,i})).filter(x=>!shown.has(x.i));
  if(rest.length){
    const section = document.createElement('section');
    section.className = 'chapter';
    section.append(masonry(rest));
    gallery.append(section);
  }

  observe();
}

function observe(){
  const els = document.querySelectorAll('.reveal');
  if(mode === 'grid' || !('IntersectionObserver' in window)){
    els.forEach(e=>e.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(entries=>{
    entries.forEach(en=>{
      if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, {rootMargin:'-8% 0px -12% 0px'});
  els.forEach(e=>io.observe(e));
}

/* lightbox */
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCount = document.getElementById('lbCount');
const lbDownload = document.getElementById('lbDownload');
const lbStrip = document.getElementById('lbStrip');
let cur = 0;

PHOTOS.forEach((p,i)=>{
  const t = document.createElement('button');
  t.className = 'lb-thumb';
  t.dataset.i = i;
  t.innerHTML = `<img src="${p.src}" alt="">`;
  lbStrip.append(t);
});

function open(i){
  cur = i;
  const p = PHOTOS[cur];
  lbImg.src = p.src;
  lbImg.alt = `Wedding photograph ${cur+1}`;
  lbCount.textContent = `${cur+1} / ${PHOTOS.length}`;
  lbDownload.href = p.src;
  lbDownload.setAttribute('download', `wedding-${String(cur+1).padStart(2,'0')}.jpg`);
  [...lbStrip.children].forEach((el,n)=> el.classList.toggle('on', n===cur));
  const active = lbStrip.children[cur];
  if(active && active.scrollIntoView) active.scrollIntoView({block:'nearest', inline:'center', behavior:'smooth'});
  lb.classList.add('open');
  lb.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
}
function close(){
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden','true');
  document.body.style.overflow = '';
}
function step(d){ open((cur + d + PHOTOS.length) % PHOTOS.length); }

gallery.addEventListener('click', e=>{
  const fig = e.target.closest('.shot');
  if(fig) open(Number(fig.dataset.i));
});
lbStrip.addEventListener('click', e=>{
  const t = e.target.closest('.lb-thumb');
  if(t) open(Number(t.dataset.i));
});
document.getElementById('lbClose').addEventListener('click', close);
document.getElementById('lbPrev').addEventListener('click', e=>{e.stopPropagation(); step(-1);});
document.getElementById('lbNext').addEventListener('click', e=>{e.stopPropagation(); step(1);});
lb.addEventListener('click', e=>{ if(e.target === lb) close(); });
document.addEventListener('keydown', e=>{
  if(!lb.classList.contains('open')) return;
  if(e.key === 'Escape') close();
  if(e.key === 'ArrowRight') step(1);
  if(e.key === 'ArrowLeft') step(-1);
});

/* sticky bar */
const bar = document.getElementById('albumBar');
addEventListener('scroll', ()=>{
  bar.classList.toggle('show', window.scrollY > window.innerHeight * 0.75);
}, {passive:true});

build();
let rt;
addEventListener('resize', ()=>{ clearTimeout(rt); rt = setTimeout(build, 250); });

/* demo helpers for screenshots */
const qp = new URLSearchParams(location.search).get('photo');
if(qp) open(Math.max(0, Math.min(PHOTOS.length-1, Number(qp)-1)));
if(mode === 'grid'){
  document.querySelector('.hero').style.display = 'none';
  document.querySelector('.demo-flag').style.display = 'none';
}
