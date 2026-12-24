// Telefon ve tablet: soldan yürüme çubuğu, sağdan bakış, düğmeler
const $ = i => document.getElementById(i), H = document.documentElement;
const C = { // 24x24 çizgi simgeler
  balta: 'M6 21 15.5 6.5M12.2 4.2l6 3.9c1.8-.6 3-2 3.3-3.9l-5.2-3.4c-1.8.4-3.3 1.6-4.1 3.4z', el: 'M7.5 12V6.2a1.4 1.4 0 0 1 2.8 0V11m0-.5V4.6a1.4 1.4 0 0 1 2.8 0V11m0-5a1.4 1.4 0 0 1 2.8 0v5.500m0-3a1.4 1.4 0 0 1 2.800 0V15c0 4-2.600 6.500-6 6.500-3 0-4.600-1.200-6-3.800L4 13.700c-.7-1.500 1.200-2.600 2.200-1.300l1.300 1.800',
  zipla: 'M12 20V5m-6 6 6-6 6 6', comel: 'M12 4v11m-6-6 6 6 6-6M5 20h14', fener: 'M4 9.500h8l3-2.500v10l-3-2.500H4zM18 8l3-1.500M18.500 12H22M18 16l3 1.500', tezgah: 'M3 9h18M5 9v11M19 9v11M8 9V5h5M8 14h8',
  yemek: 'M12 8c-4-3-8-.5-8 4.500S8 21.500 12 20c4 1.500 8-2.500 8-7.500S16 5 12 8zm0 0c0-2 1-4 3-5', sargi: 'M5 5h14v14H5zM12 8.500v7M8.500 12h7', mesale: 'M12 21v-9M9 12h6l-1-3h-4zM12 9c-3-2-1-4 0-6.500C13 5 15 7 12 9z',
  islik: 'M4 10h9l6-3v4a6 6 0 1 1-11.500 2.500H4zM13.500 14.500h.01', yaz: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5', ayar: 'M4 7h9m4 0h3M4 12h3m4 0h9M4 17h7m4 0h5M15 5v4M9 10v4M13 15v4', tam: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
};
const birincil = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
export const D = { ac: birincil, x: 0, y: 0, kos: false, titre(ms) { if (this.ac && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch { } } };

export function tamEkran() {
  if (!D.ac || document.fullscreenElement || !H.requestFullscreen) return;
  H.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { });
}
let kilitE; async function uyanik() { try { if (D.ac && !document.hidden) kilitE = await navigator.wakeLock?.request('screen'); } catch { } }

export function dokunKur({ tus, oynuyor, bak, eylem, bosluk }) {
  const kok = $('dokun'), tuval = $('tuval'), cubuk = $('yuru'), topuz = cubuk.firstElementChild, dugme = {};
  const yap = (ad, yazi, sinif, is) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'd-' + ad; b.className = sinif; b.setAttribute('aria-label', yazi); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${C[ad]}"/></svg><span></span>`; b.lastChild.textContent = yazi; dugme[ad] = b; is(b); return b; };
  // basılı tutulan düğme: parmak kayarsa bakış da döner
  const tut = kod => b => { let px, py, no = null; b.addEventListener('pointerdown', e => { e.preventDefault(); if (no !== null) return; no = e.pointerId; b.setPointerCapture?.(no); px = e.clientX; py = e.clientY; tus.add(kod); b.classList.add('bas'); }); b.addEventListener('pointermove', e => { if (e.pointerId !== no) return; bak(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; }); const bit = e => { if (e.pointerId !== no) return; no = null; tus.delete(kod); b.classList.remove('bas'); }; b.addEventListener('pointerup', bit); b.addEventListener('pointercancel', bit); b.addEventListener('lostpointercapture', bit); };
  const bas = f => b => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('bas'); D.titre(8); f(); }); for (const o of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(o, () => b.classList.remove('bas')); };
  const birak = f => b => b.addEventListener('click', f); // klavye ya da tam ekran açanlar gerçek dokunuş ister
  kok.append(yap('balta', 'Balta', 'd', tut('VUR')), yap('el', 'Basılı tut', 'd', tut('KeyE')), yap('zipla', 'Zıpla', 'd', bas(eylem.Space)), yap('comel', 'Çömel', 'd', bas(() => tus.has('KeyC') ? tus.delete('KeyC') : tus.add('KeyC'))), yap('fener', 'Fener', 'd', bas(eylem.KeyF)), yap('tezgah', 'Tezgâh', 'd', birak(eylem.KeyQ)));
  $('d-esya').append(yap('yemek', 'Ye', 'k', bas(eylem.Digit1)), yap('sargi', 'Sargı', 'k', bas(eylem.Digit2)), yap('mesale', 'Meşale', 'k', bas(eylem.Digit3)));
  $('d-ust').append(yap('islik', 'Islık', 'k', bas(eylem.KeyR)), yap('yaz', 'Yaz', 'k', birak(eylem.KeyT)), yap('ayar', 'Ayar', 'k', birak(eylem.ayar)), yap('tam', 'Tam ekran', 'k', birak(tamEkran)));

  // sol yarı: parmağın değdiği yerde doğan çubuk. sağ yarı: bakış
  let yuru = null, bakis = null; const cap = () => cubuk.offsetWidth / 2 || 55;
  const cubukBit = () => { yuru = null; D.x = D.y = 0; D.kos = false; cubuk.classList.remove('bas', 'kos'); cubuk.style.left = cubuk.style.top = ''; topuz.style.transform = ''; };
  const cubukGit = e => { const R = cap(); let dx = e.clientX - yuru.x, dy = e.clientY - yuru.y; const u = Math.hypot(dx, dy); if (u > R * 1.5) { yuru.x += dx * (1 - R * 1.5 / u); yuru.y += dy * (1 - R * 1.5 / u); dx = e.clientX - yuru.x; dy = e.clientY - yuru.y; cubuk.style.left = yuru.x + 'px'; cubuk.style.top = yuru.y + 'px'; } const n = u ? Math.min(1, u / (R * .85)) : 0, g = n < .16 ? 0 : (n - .16) / .84; D.x = u ? dx / u * g : 0; D.y = u ? dy / u * g : 0; D.kos = u > R * 1.12 && -dy > u * .6; cubuk.classList.toggle('kos', D.kos); const k = u > R ? R / u : 1; topuz.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
  tuval.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !D.ac) { D.ac = true; sinif(); } if (!D.ac) return; e.preventDefault(); if (!oynuyor()) return; if (bosluk()) return; tuval.setPointerCapture?.(e.pointerId);
    if (e.clientX < innerWidth * .45 && !yuru) { const R = cap(); yuru = { no: e.pointerId, x: Math.max(R + 6, e.clientX), y: Math.min(innerHeight - R - 6, e.clientY) }; cubuk.style.left = yuru.x + 'px'; cubuk.style.top = yuru.y + 'px'; cubuk.classList.add('bas'); cubukGit(e); } else if (!bakis) bakis = { no: e.pointerId, x: e.clientX, y: e.clientY };
  });
  tuval.addEventListener('pointermove', e => { if (yuru?.no === e.pointerId) cubukGit(e); else if (bakis?.no === e.pointerId) { bak(e.clientX - bakis.x, e.clientY - bakis.y); bakis.x = e.clientX; bakis.y = e.clientY; } });
  const kalk = e => { if (yuru?.no === e.pointerId) cubukBit(); if (bakis?.no === e.pointerId) bakis = null; }; for (const o of ['pointerup', 'pointercancel', 'lostpointercapture']) tuval.addEventListener(o, kalk);
  for (const o of ['touchstart', 'touchmove']) document.addEventListener(o, e => { if (D.ac && oynuyor() && (e.target === tuval || kok.contains(e.target) || e.target === document.body)) { if (o === 'touchmove' || e.target === tuval) e.preventDefault(); } }, { passive: false });
  addEventListener('blur', cubukBit); document.addEventListener('visibilitychange', uyanik); document.addEventListener('gesturestart', e => e.preventDefault());
  const sinif = () => document.body.classList.toggle('dokun', D.ac); sinif();
  const kos = (e, ad, v) => { if (e['_' + ad] !== v) { e['_' + ad] = v; return true; } }, goster = (b, v) => { if (kos(b, 'g', v)) b.classList.toggle('yok', !v); };
  return {
    basla: uyanik, birak: cubukBit,
    // her karede: hangi düğme görünür, hangisi açık
    kare({ durum, hedef, ilerleme, fener, esya, tezgah }) {
      if (!D.ac) return; const canli = durum === 0; for (const k of ['balta', 'zipla', 'comel', 'fener']) goster(dugme[k], canli); goster(dugme.el, canli && !!hedef); goster(dugme.tezgah, canli && tezgah); goster(cubuk, durum !== 1);
      if (kos(dugme.fener, 'a', fener)) dugme.fener.classList.toggle('acik', fener); const c = tus.has('KeyC'); if (kos(dugme.comel, 'a', c)) dugme.comel.classList.toggle('acik', c); const p = Math.round(ilerleme * 100); if (kos(dugme.el, 'p', p)) dugme.el.style.setProperty('--p', p + '%');
      ['yemek', 'sargi', 'mesale'].forEach((k, i) => { goster(dugme[k], canli && esya[i] > 0); if (kos(dugme[k], 'n', esya[i])) dugme[k].dataset.n = esya[i]; }); goster(dugme.tam, !!H.requestFullscreen && !document.fullscreenElement);
    },
  };
}
