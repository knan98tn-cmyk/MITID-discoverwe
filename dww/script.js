// ------------------ ADAFRUIT IO CONNECTION ------------------

// Replace with your Adafruit IO credentials
const USERNAME = "kaname";
const AIO_KEY = "aio_kJKk516tiR4WhJAVb8ylEROHA6Oq";

// Initialize the connection
const io = new AdafruitIO(USERNAME, AIO_KEY);

let moistText;
/* ------------------------- Helper + Lucide rendering------------------------- */
function ready(fn){
  if (document.readyState !== 'loading') return fn();
  document.addEventListener('DOMContentLoaded', fn);
}
function renderLucide(root=document){
  if (window.lucide && typeof lucide.createIcons === 'function'){
    // ensure newly-inserted <i data-lucide="..."> are replaced
    lucide.createIcons({parent: root});
  }
}

/* ------------------------- Color helpers (gradient) ------------------------- */
function hexToRgb(hex){
  hex = hex.replace('#','');
  return [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)];
}
function rgbToHex(rgb){
  return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
}
function lerp(a,b,t){ return Math.round(a + (b-a)*t); }
function lerpRgb(a,b,t){ return [ lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t) ]; }

/* base gradients */
const BASE = {
  '1': { top: '#EEAC54', bottom: '#A81815' },
  '2': { top: '#FFFB8D', bottom: '#D89D81' },
  '3': { top: '#BEE0FF', bottom: '#C7FEAA' }
};

/* compute gradient using simple formula (can be replaced by Java later) */
function computeGradientHex(type, moisture, light){
  const base = BASE[String(type)] || BASE['3'];
  const topRgb = hexToRgb(base.top);
  const bottomRgb = hexToRgb(base.bottom);
  const white = [255,255,255];
  const black = [0,0,0];

  const topT = Math.min(1, (light/100) * 0.6);
  const bottomT = Math.min(1, ((100 - moisture)/100) * 0.6);

  const newTop = lerpRgb(topRgb, white, topT);
  const newBottom = lerpRgb(bottomRgb, black, bottomT);

  return { top: rgbToHex(newTop), bottom: rgbToHex(newBottom) };
}
function applyGradientToCard(card){
  const moistEl = card.querySelector('.moist');
  const lightEl = card.querySelector('.light');
  const moisture = moistEl ? Number(moistEl.value || 0) : 50;
  const light = lightEl ? Number(lightEl.value || 0) : 50;

  // // moisture + light changes the background
  // const total = moisture + light;
  // let type = '3'; // デフォルト
  // if (total >= 150) type = '3';
  // else if (total >= 80) type = '2';
  // else type = '1';

  // // 背景だけ更新
  // const g = computeGradientHex(type, moisture, light);
  // card.style.background = `linear-gradient(to bottom, ${g.top}, ${g.bottom})`;

  
}



/* ------------------------- Card creation & modal flow ------------------------- */
let nextIndex = 1; // id counter
let pendingCardEl = null;

function createCardElement(index, type = 3){
  const id = `card-${index}`;
  const art = document.createElement('article');
  art.className = `card type-${type}`;
  art.dataset.type = String(type);
  art.dataset.id = id;
  art.id = id;
  art.innerHTML = `
    <div class="card-left">
      <div class="photo-circle" id="photo-${id}">
        <i data-lucide="image" class="icon-image" aria-hidden="true"></i>
      </div>
    </div>
    <div class="card-body">
      <div class="top"><div class="title" contenteditable="true">New Plant</div></div>
      <div class="metrics">
        <div class="metric">
          <div class="metric-label">Moisture:</div>
          <div class="metric-value">
            <input type="number"   class="metric-input moist"  id="moist-${id}" />
            <i data-lucide="droplet" class="icon-droplet" aria-hidden="true"></i>
          </div>
        </div>
        <div class="metric metric-light">
          <div class="metric-label">Light:</div>
          <div class="metric-value">
            <input type="number" class="metric-input id="light-${id}" />
            <i data-lucide="sun" class="icon-sun" aria-hidden="true"></i>
          </div>
        </div>
      </div>
    </div>
  `;
  return art;
}

function attachCardListeners(card){
  renderLucide(card);
  // input changes -> gradient
  card.querySelectorAll('.moist, .light, .metric-input').forEach(inp=>{
    inp.addEventListener('input', ()=> applyGradientToCard(card));
  });
  // delete button (create if missing)
  if (!card.querySelector('.card-delete')){
    const del = document.createElement('button');
    del.className = 'card-delete';
    del.type = 'button';
    del.title = 'Delete card';
    del.innerHTML = '<i data-lucide="trash-2"></i>';
    del.style.cssText = 'position:absolute;right:10px;top:10px;background:transparent;border:none;cursor:pointer;padding:6px';
    card.style.position = 'relative';
    card.appendChild(del);
    renderLucide(del);
    del.addEventListener('click', (ev)=>{
      ev.stopPropagation();
      if (!confirm('Delete this card?')) return;
      card.remove();
    });
  }
  // photo click opens modal
  const photo = card.querySelector('.photo-circle');
  if (photo){
    photo.addEventListener('click', ()=> openModalFor(card));
  }
  applyGradientToCard(card);
}

/* -------------------------Modal behavior ------------------------- */
function openModalFor(cardEl){
  pendingCardEl = cardEl;
  const modal = document.getElementById('add-modal');
  const nameInput = document.getElementById('modal-name');
  const existingPreview = modal.querySelector('.modal-preview');
  if (existingPreview) existingPreview.remove();
  modal.querySelector('.modal-plus-wrap').style.display = 'flex';
  // prefill name
  const title = cardEl ? (cardEl.querySelector('.title')?.textContent || '') : '';
  nameInput.value = title;
  // if card has image, copy preview
  if (cardEl){
    const pc = cardEl.querySelector('.photo-circle img');
    if (pc){
      modal.querySelector('.modal-plus-wrap').style.display = 'none';
      const img = document.createElement('img');
      img.className = 'modal-preview';
      img.src = pc.src;
      img.alt = 'preview';
      img.style.width = '218px';
      img.style.height = '218px';
      img.style.objectFit = 'cover';
      document.getElementById('modal-picture-area').appendChild(img);
    }
  }
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
  renderLucide(modal);
}

function closeModal(){
  const modal = document.getElementById('add-modal');
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden','true');
  document.body.style.overflow = '';
  const preview = modal.querySelector('.modal-preview');
  if (preview) preview.remove();
  modal.querySelector('.modal-plus-wrap').style.display = 'flex';
  const f = document.getElementById('modal-file-input');
  if (f) f.value = '';
  pendingCardEl = null;
}

/* -------------------------Initialize on DOM ready------------------------- */
ready(()=> {
  renderLucide();

  const addBtn = document.getElementById('add-card-btn');
  const cards = document.getElementById('cards');
  const modal = document.getElementById('add-modal');
  const closeBtn = document.getElementById('modal-close');
  const saveBtn = document.getElementById('modal-save');
  const fileInput = document.getElementById('modal-file-input');
  const plusWrap = document.getElementById('modal-plus-wrap');
  const nameInput = document.getElementById('modal-name');
  const pictureArea = document.getElementById('modal-picture-area');

  // Add -> create empty card (type-3) then open modal to edit it
  addBtn.addEventListener('click', ()=>{

    const el = createCardElement(nextIndex++, 3);
    cards.appendChild(el);
    renderLucide(el);
    attachCardListeners(el);

      setInterval( function(){
        io.getData("moisture", function(data) {
          console.log("select", el.querySelector("input"));
      el.querySelector("input").placeholder = data.json[0].value

        })

        io.getData("light", function(data) {
          console.log("select", data.json[0], el.querySelectorAll("input")[1]);
          el.querySelectorAll("input")[1].placeholder = data.json[0].value

        })



      }, 2000)

    openModalFor(el);
  });

  // plus icon triggers file input
  plusWrap.addEventListener('click', ()=> fileInput.click());
  plusWrap.addEventListener('keydown', (e)=> { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });

  // file selection -> preview in modal
  fileInput.addEventListener('change', (ev)=>{
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = function(e){
      const existing = modal.querySelector('.modal-preview');
      if (existing) existing.remove();
      modal.querySelector('.modal-plus-wrap').style.display = 'none';
      const img = document.createElement('img');
      img.className = 'modal-preview';
      img.src = e.target.result;
      img.alt = 'preview';
      img.style.width = '218px';
      img.style.height = '218px';
      img.style.objectFit = 'cover';
      pictureArea.appendChild(img);
    };
    reader.readAsDataURL(f);
  });

  // Save -> write name + preview into pendingCardEl, compute gradient, close
  saveBtn.addEventListener('click', ()=>{
    if (!pendingCardEl){ closeModal(); return; }
    const newName = nameInput.value.trim() || 'Untitled';
    const titleEl = pendingCardEl.querySelector('.title');
    if (titleEl) titleEl.textContent = newName;
  // Delete (modal内の削除ボタン)
  const modalDeleteBtn = document.querySelector('.modal-delete');
  modalDeleteBtn.addEventListener('click', () => {
    if (!pendingCardEl) { 
      closeModal();
      return;
    }
    if (confirm('Delete this card?')) {
      pendingCardEl.remove(); // カード削除
    }
    closeModal();
  });


    // preview -> card photo
    const preview = modal.querySelector('.modal-preview');
    const photoCircle = pendingCardEl.querySelector('.photo-circle');
    const oldImg = photoCircle.querySelector('img');
    const iconEl = photoCircle.querySelector('i[data-lucide="image"]');

    if (preview){
      if (oldImg) oldImg.remove();
      if (iconEl) iconEl.remove();
      const cardImg = document.createElement('img');
      cardImg.src = preview.src;
      cardImg.alt = 'plant photo';
      cardImg.style.width = '100%';
      cardImg.style.height = '100%';
      cardImg.style.objectFit = 'cover';
      photoCircle.appendChild(cardImg);
    } else {
      // ensure icon exists
      if (!iconEl){
        const i = document.createElement('i');
        i.setAttribute('data-lucide','image');
        i.className = 'icon-image';
        photoCircle.appendChild(i);
        renderLucide(photoCircle);
      }
    }

    // compute gradient using moisture/light inputs of the card
    applyGradientToCard(pendingCardEl);

    closeModal();
  });

  // close modal
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e)=> { if (e.target === modal) closeModal(); });
}); // ready



