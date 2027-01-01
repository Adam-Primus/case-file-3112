//localStorage.removeItem('case3112-master');
(() => {
const D = window.CASE, $ = s => document.querySelector(s), enc = new TextEncoder();
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const store = {
  get(){ try { return JSON.parse(localStorage.getItem('case3112-master')) || {} } catch { return {} } },
  set(v){ try { localStorage.setItem('case3112-master', JSON.stringify(v)) } catch {} }
};
const state = Object.assign({ answers:[] }, store.get());
if (state.salt !== D.salt) Object.assign(state, { salt:D.salt, answers:[] });

const bits = async (secret, tag) => {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt:enc.encode(D.salt + tag), iterations:D.iter }, base, 256);
};
const hex = async (s, t) => [...new Uint8Array(await bits(s, t))].map(b => b.toString(16).padStart(2,'0')).join('');
const open = async (blob, secret, tag) => {
  const raw = Uint8Array.from(atob(blob), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', await bits(secret, tag), 'AES-GCM', false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name:'AES-GCM', iv:raw.slice(0,12) }, key, raw.slice(12)));
};
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n };

function render() {
  const solved = state.answers.length;
  [4,8,12,15].forEach((n, i) => $('#window').children[i].classList.toggle('lit', solved >= n));
  $('#levels').replaceChildren(...D.checks.map((check, i) => {
    const li = el('li', {}, el('h2', { textContent:'Witness ' + (i+1) }));
    if (i < solved) { li.className = 'done'; li.append(state.answers[i].toUpperCase()) }
    else if (i > solved) li.className = 'locked';
    else {
      const input = el('input', { autocomplete:'off', ariaLabel:'Answer ' + (i+1) });
      const msg = el('p', { className:'msg', role:'status' });
      const form = el('form', {}, input, el('button', { textContent:'Submit' }), msg);
      form.onsubmit = async e => {
        e.preventDefault();
        const a = norm(input.value);
        if (await hex(a, 'level' + i) !== check) { msg.textContent = 'Hearing the answer the witness shakes their head. Try again.'; return }
        if (state.answers.length === i) { state.answers.push(a); store.set(state); render(); tell('Solved witness ' + (i+1)) }
      };
      li.append(form);
    }
    return li;
  }));
  $('#final').hidden = solved < 15;
}

$('#final').onsubmit = async e => {
  e.preventDefault();
  let v;
  try { v = JSON.parse(await open(D.vault, state.answers.join('|') + '|' + norm($('#finalInput').value), 'vault')) }
  catch { $('#final .msg').textContent = 'Not there yet.'; return }
  $('#case').hidden = true;
  const box = $('#reveal'); box.hidden = false;
  scrollTo(0, 0);
  const add = (node, t) => new Promise(r => setTimeout(() => { box.append(node); node.scrollIntoView({ block:'nearest', behavior:'smooth' }); r() }, t));
  for (const line of v.reveal) await add(el('p', { className:'line', textContent:line }), 1800);
  await add(el('h2', { textContent:'Case closed. The missing woman has been found.' }), 2500);
  for (const s of v.secrets.slice(0, 3)) await add(el('div', { className:'note' }, el('strong', { textContent:s.title + '\n' }), s.text), 3500);
  await turnGlass(add);
};

async function turnGlass(add) {
  const wait = t => new Promise(r => setTimeout(r, t));
  const win = $('#window');
  await wait(5000);
  win.scrollIntoView({ block:'center', behavior:'smooth' });
  await wait(1200);
  win.classList.add('flicker');
  await wait(2400);
  win.classList.remove('flicker');
  win.querySelectorAll('i').forEach(p => p.classList.remove('lit'));
  await wait(1500);
  document.body.classList.add('glass');
  await wait(3500);
  await add(el('h2', { textContent:'The Other Side of the Glass' }), 500);
  await add(el('p', { className:'line', textContent:'Case 3113 opens soon.' }), 2000);
}
  
  render();
function tell(msg) {
  new Image().src = 'https://ntfy.sh/case3112-jsb3jd83bd72b/publish?message=' + encodeURIComponent(msg) + '&t=' + Date.now();
}
tell('Answer page opened: ' + state.answers.length + ' solved');
})();

