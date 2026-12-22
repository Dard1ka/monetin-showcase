// Monetin Showcase: semua isi dirender dari data/showcase.json.
// Menambah karya cukup di file itu, tampilan tidak perlu disentuh.

const $ = (s, el = document) => el.querySelector(s);
const aman = (t = '') => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const param = new URLSearchParams(location.search);
const halaman = document.body.dataset.halaman;

const data = await fetch('data/showcase.json').then((r) => {
  if (!r.ok) throw new Error('Data showcase tidak bisa dimuat');
  return r.json();
}).catch((e) => {
  const wadah = $('[data-isi]') ?? $('[data-hasil]');
  if (wadah) { wadah.hidden = false; wadah.innerHTML = '<div class="kosong"><h2>Karya belum bisa dimuat</h2><p>Periksa koneksimu, lalu muat ulang halaman.</p></div>'; }
  throw e;
});

const { karya, kreator, kategori, pengaturan } = data;
const petaKreator = new Map(kreator.map((k) => [k.id, k]));
const petaKategori = new Map(kategori.map((k) => [k.id, k]));
const terbaru = [...karya].sort((a, b) => b.rilis.localeCompare(a.rilis));
const batasBaru = Date.parse(terbaru[0].rilis) - pengaturan.hariDianggapBaru * 864e5;

const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID');
const harga = ({ jenis, nominal }) => (jenis === 'gratis' ? 'Gratis' : (jenis === 'mulai' ? 'Mulai dari ' : '') + rupiah(nominal));
const durasi = (d) => `0:${String(d).padStart(2, '0')}`;
const kecil = (src) => src.replace(/\.webp$/, '-kecil.webp');
const tautKarya = (k) => `karya.html?id=${encodeURIComponent(k.id)}`;
const tautKreator = (k) => `kreator.html?id=${encodeURIComponent(k.id)}`;
const tautKategori = (id) => (id ? `kategori.html?k=${encodeURIComponent(id)}` : 'index.html');

const gambar = (src, alt, malas = true, ukuran = '(min-width: 1000px) 390px, (min-width: 620px) 46vw, 92vw') =>
  `<img src="${aman(kecil(src))}" srcset="${aman(kecil(src))} 640w, ${aman(src)} 1200w" sizes="${ukuran}" width="1200" height="750" alt="${aman(alt)}"${malas ? ' loading="lazy" decoding="async"' : ''}>`;

const kartuKarya = (k, i = 9) => {
  const pembuat = petaKreator.get(k.kreator);
  const baru = Date.parse(k.rilis) >= batasBaru;
  return `<article class="kartu">
  <div class="kartu-gambar">${gambar(k.gambar[0], '', i > 2)}${baru ? '<span class="lencana">BARU</span>' : ''}</div>
  <div class="kartu-isi">
    <p class="kartu-kategori">${aman(petaKategori.get(k.kategori).nama)}</p>
    <h3><a href="${tautKarya(k)}">${aman(k.nama)}</a></h3>
    <p class="kartu-ringkas" title="${aman(k.ringkas)}">${aman(k.ringkas)}</p>
    <p class="kartu-kaki"><span class="harga">${harga(k.harga)}</span><span class="oleh"><img src="${aman(pembuat.avatar)}" alt="" width="24" height="24" loading="lazy">${aman(pembuat.nama)}</span></p>
  </div>
</article>`;
};

const kartuVideo = (k) => `<article class="kartu-video">
  <div class="layar">
    <button type="button" data-putar="${aman(k.video.berkas)}" data-poster="${aman(k.gambar[0])}" aria-label="Putar video ${aman(k.video.judul)}, ${k.video.detik} detik">
      ${gambar(k.gambar[0], '')}<span class="putar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span><span class="durasi" aria-hidden="true">${durasi(k.video.detik)}</span>
    </button>
  </div>
  <h3><a href="${tautKarya(k)}">${aman(k.video.judul)}</a></h3>
  <p>oleh <a href="${tautKreator(petaKreator.get(k.kreator))}">${aman(petaKreator.get(k.kreator).nama)}</a></p>
</article>`;

const jumlahKarya = (id) => karya.filter((k) => k.kreator === id).length;
const kartuKreator = (k) => `<article class="kartu-kreator">
  <img src="${aman(k.avatar)}" alt="" width="96" height="96" loading="lazy">
  <h3><a href="${tautKreator(k)}">${aman(k.nama)}</a></h3>
  <p>${aman(k.keahlian)}</p>
  <p class="jumlah">${jumlahKarya(k.id)} karya</p>
</article>`;

// ---------- Kapsul kategori ----------
const isiKapsul = (aktif) => {
  const ul = $('[data-kapsul]');
  if (!ul) return;
  ul.innerHTML = [{ id: '', nama: 'Unggulan' }, ...kategori].map((k) =>
    `<li><a href="${tautKategori(k.id)}"${k.id === aktif ? ' aria-current="page"' : ''}>${aman(k.nama)}</a></li>`).join('');
  const kini = $('[aria-current]', ul);
  if (kini) ul.scrollLeft = kini.offsetLeft - (ul.clientWidth - kini.offsetWidth) / 2;
};

// ---------- Pencarian ----------
const ratakan = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const indeks = karya.map((k) => ({
  k,
  nama: ratakan(k.nama),
  teks: ratakan([k.nama, k.ringkas, k.deskripsi, petaKategori.get(k.kategori).nama, petaKreator.get(k.kreator).nama, petaKreator.get(k.kreator).keahlian, ...k.kataKunci].join(' ')),
}));
const cariKarya = (q) => {
  const kata = ratakan(q).split(/\s+/).filter(Boolean);
  return indeks.filter(({ teks }) => kata.every((w) => teks.includes(w)))
    .sort((a, b) => kata.some((w) => b.nama.includes(w)) - kata.some((w) => a.nama.includes(w))).map(({ k }) => k);
};

const tampilHasil = (q) => {
  const wadah = $('[data-hasil]');
  const beranda = $('[data-beranda]');
  const teks = q.trim();
  wadah.hidden = !teks;
  beranda.hidden = !!teks;
  document.title = teks ? `${teks} | Monetin Showcase` : 'Monetin Showcase: karya siap pakai dari kreator Monetin';
  isiKapsul(teks ? null : '');
  if (!teks) { wadah.innerHTML = ''; return; }
  const hasil = cariKarya(teks);
  wadah.innerHTML = `<section class="bagian">
    <div class="judul-hasil"><h2>${hasil.length ? `${hasil.length} karya untuk “${aman(teks)}”` : `Belum ada karya untuk “${aman(teks)}”`}</h2><button type="button" class="tautan" data-hapus>Hapus pencarian</button></div>
    ${hasil.length ? `<div class="grid">${hasil.map(kartuKarya).join('')}</div>`
      : `<p class="petunjuk">Coba kata yang lebih umum, misalnya ${['foto', 'keuangan', 'video'].map((s) => `<button type="button" class="tautan" data-saran="${s}">${s}</button>`).join(', ')}.</p>`}
  </section>`;
};

const pasangPencarian = () => {
  const input = $('#cari-utama');
  const jalankan = (q, catat = true) => {
    input.value = q;
    tampilHasil(q);
    if (catat) history.replaceState(null, '', q.trim() ? `?q=${encodeURIComponent(q.trim())}` : location.pathname);
  };
  let jeda;
  input.addEventListener('input', () => { clearTimeout(jeda); jeda = setTimeout(() => jalankan(input.value), 120); });
  input.form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(jeda);
    jalankan(input.value);
    if (input.value.trim()) $('.kapsul-bungkus').scrollIntoView({ block: 'start' });
  });
  $('[data-hasil]').addEventListener('click', (e) => {
    const saran = e.target.closest('[data-saran]');
    if (saran) jalankan(saran.dataset.saran);
    if (e.target.closest('[data-hapus]')) { jalankan(''); input.focus(); }
  });
  jalankan(param.get('q') ?? '', false);
};

// ---------- Hero ----------
const isiHero = () => {
  const wadah = $('[data-hero]');
  const pilihan = karya.filter((k) => k.unggulan);
  if (wadah.dataset.hero === 'sisipan') {
    document.querySelectorAll('[data-sisip]').forEach((s) => {
      s.innerHTML = s.dataset.sisip === '0' ? `<img src="${aman(kecil(pilihan[1].gambar[0]))}" alt="">` : kreator.slice(0, 3).map((k) => `<img src="${aman(k.avatar)}" alt="">`).join('');
    });
    wadah.innerHTML = pilihan.slice(0, 5).map((k) => `<a href="${tautKarya(k)}">${gambar(k.gambar[0], k.nama, false, '260px')}</a>`).join('');
    return;
  }
  const n = wadah.dataset.hero === 'rak' ? 4 : 5;
  wadah.innerHTML = pilihan.slice(0, n).map((k) =>
    `<a href="${tautKarya(k)}">${gambar(k.gambar[0], '', false, '320px')}<span>${aman(k.nama)}</span></a>`).join('');
};

// ---------- Halaman ----------
const tidakAda = (apa) => `<div class="kosong"><h1>${apa} tidak ditemukan</h1><p>Mungkin link-nya sudah berubah.</p><a class="tombol tombol-utama" href="index.html">Ke halaman utama</a></div>`;
const daftar = (isi) => `<ul>${isi.map((x) => `<li>${aman(x)}</li>`).join('')}</ul>`;

const halamanUtama = () => {
  isiHero();
  const isi = {
    unggulan: karya.filter((k) => k.unggulan).map(kartuKarya),
    baru: terbaru.slice(0, pengaturan.jumlahBaruDirilis).map((k) => kartuKarya(k)),
    video: karya.filter((k) => k.video).map(kartuVideo),
    kreator: kreator.map(kartuKreator),
  };
  for (const [nama, kartu] of Object.entries(isi)) $(`[data-daftar="${nama}"]`).innerHTML = kartu.join('');
  pasangPencarian();
};

const halamanKategori = () => {
  const k = petaKategori.get(param.get('k'));
  isiKapsul(k?.id ?? null);
  const wadah = $('[data-isi]');
  if (!k) { wadah.innerHTML = tidakAda('Kategori'); return; }
  document.title = `${k.nama} | Monetin Showcase`;
  const isi = terbaru.filter((x) => x.kategori === k.id);
  wadah.innerHTML = `<header class="kepala-kategori"><h1>${aman(k.nama)}</h1><p class="sub">${aman(k.ringkas)}</p><p class="jumlah">${isi.length} karya</p></header>
  <h2 class="sr">Daftar karya</h2>
  <div class="grid">${isi.map(kartuKarya).join('')}</div>`;
};

const halamanKarya = () => {
  const k = karya.find((x) => x.id === param.get('id'));
  const wadah = $('[data-isi]');
  if (!k) { wadah.innerHTML = tidakAda('Karya'); return; }
  const p = petaKreator.get(k.kreator);
  const kat = petaKategori.get(k.kategori);
  const lain = karya.filter((x) => x.kreator === k.kreator && x.id !== k.id);
  document.title = `${k.nama} oleh ${p.nama} | Monetin Showcase`;
  $('meta[name="description"]').content = k.ringkas;
  const media = [...(k.video ? [{ jenis: 'video', src: k.video.berkas, poster: k.gambar[0] }] : []), ...k.gambar.map((src) => ({ jenis: 'gambar', src }))];
  wadah.innerHTML = `
  <nav class="remah" aria-label="Jejak halaman"><a href="index.html">Halaman utama</a><a href="${tautKategori(kat.id)}">${aman(kat.nama)}</a></nav>
  <div class="detail">
    <div class="galeri">
      <div class="galeri-utama" data-utama></div>
      <div class="galeri-kecil" role="group" aria-label="Galeri demo">${media.map((m, i) => `<button type="button" data-media="${i}" aria-label="${m.jenis === 'video' ? 'Video demo' : `Gambar ${i + (k.video ? 0 : 1)}`}">${gambar(m.poster ?? m.src, '', false, '160px')}${m.jenis === 'video' ? '<span class="putar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>' : ''}</button>`).join('')}</div>
    </div>
    <aside class="panel">
      <p class="kartu-kategori">${aman(kat.nama)}</p>
      <h1>${aman(k.nama)}</h1>
      <p class="sub">${aman(k.ringkas)}</p>
      <p class="harga harga-besar">${harga(k.harga)}</p>
      <a class="tombol tombol-utama tombol-lebar" href="${aman(k.aksi.url)}">${aman(k.aksi.label)}</a>
      <a class="pembuat" href="${tautKreator(p)}"><img src="${aman(p.avatar)}" alt="" width="52" height="52"><span><b>${aman(p.nama)}</b>${aman(p.keahlian)}</span></a>
    </aside>
    <div class="uraian prosa">
      <p class="pembuka">${aman(k.deskripsi)}</p>
      <h2>Masalah yang diselesaikan</h2><p>${aman(k.masalah)}</p>
      <h2>Untuk siapa</h2>${daftar(k.untukSiapa)}
      <h2>Yang kamu dapat</h2><div class="dapat">${daftar(k.yangDidapat)}</div>
    </div>
  </div>
  ${lain.length ? `<section class="bagian"><h2>Karya lain dari ${aman(p.nama)}</h2><div class="grid">${lain.map((x) => kartuKarya(x)).join('')}</div></section>` : ''}
  <div class="bilah-aksi"><span class="harga">${harga(k.harga)}</span><a class="tombol tombol-utama" href="${aman(k.aksi.url)}">${aman(k.aksi.label)}</a></div>`;
  const pilih = (i) => {
    const m = media[i];
    $('[data-utama]').innerHTML = m.jenis === 'video'
      ? `<video src="${aman(m.src)}" poster="${aman(m.poster)}" controls playsinline muted preload="metadata" width="1200" height="750" aria-label="Video demo ${aman(k.nama)}"></video>`
      : gambar(m.src, `Tampilan ${k.nama}`, false, '(min-width: 1000px) 780px, 92vw');
    wadah.querySelectorAll('[data-media]').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  };
  wadah.querySelectorAll('[data-media]').forEach((b, i) => b.addEventListener('click', () => { pilih(i); $('video', wadah)?.play().catch(() => {}); }));
  pilih(0);
};

const halamanKreator = () => {
  const k = petaKreator.get(param.get('id'));
  const wadah = $('[data-isi]');
  if (!k) { wadah.innerHTML = tidakAda('Kreator'); return; }
  document.title = `${k.nama} | Monetin Showcase`;
  wadah.innerHTML = `<nav class="remah" aria-label="Jejak halaman"><a href="index.html">Halaman utama</a></nav>
  <header class="profil">
    <img src="${aman(k.avatar)}" alt="" width="200" height="200">
    <div><h1>${aman(k.nama)}</h1><p class="sub">${aman(k.keahlian)}, ${aman(k.kota)}</p><p class="bio">${aman(k.bio)}</p></div>
    <div class="profil-info">
      <h2>Keahlian</h2><ul class="tag">${k.keahlianLengkap.map((x) => `<li>${aman(x)}</li>`).join('')}</ul>
      <h2>Kontak</h2><dl>${k.kontak.map((x) => `<div><dt>${aman(x.jenis)}</dt><dd><a href="${aman(x.url)}">${aman(x.label)}</a></dd></div>`).join('')}</dl>
    </div>
  </header>
  <section class="bagian"><h2>${jumlahKarya(k.id)} karya dari ${aman(k.nama)}</h2><div class="grid">${karya.filter((x) => x.kreator === k.id).map(kartuKarya).join('')}</div></section>`;
};

const halamanTautan = () => {
  const k = karya.find((x) => x.id === param.get('karya'));
  const p = petaKreator.get(k?.kreator ?? param.get('kreator'));
  const asal = k ? tautKarya(k) : p ? tautKreator(p) : 'index.html';
  $('[data-isi]').innerHTML = `<div class="kosong">${p ? `<img src="${aman(p.avatar)}" alt="" width="96" height="96">` : ''}
    <h1>Di sini link <em>milik kreator</em> terbuka</h1>
    <p>${k ? `Tombol “${aman(k.aksi.label)}” untuk ${aman(k.nama)}` : 'Tombol kontak ini'} akan mengarah ke toko, demo, atau chat ${p ? `milik ${aman(p.nama)}` : 'milik kreator'}. Alamatnya diisi di file data.</p>
    <a class="tombol tombol-utama" href="${asal}">Kembali ke ${k ? aman(k.nama) : p ? aman(p.nama) : 'halaman utama'}</a></div>`;
};

// Satu video berputar dalam satu waktu, langsung di kartunya.
document.addEventListener('click', (e) => {
  const tombol = e.target.closest('[data-putar]');
  if (!tombol) return;
  document.querySelectorAll('.layar video').forEach((v) => v.pause());
  const video = Object.assign(document.createElement('video'), { src: tombol.dataset.putar, poster: tombol.dataset.poster, controls: true, playsInline: true, muted: true, width: 1200, height: 750 });
  video.setAttribute('aria-label', tombol.getAttribute('aria-label').replace('Putar video ', 'Video '));
  tombol.replaceWith(video);
  video.play().catch(() => {});
  video.focus();
});

({ utama: halamanUtama, kategori: halamanKategori, karya: halamanKarya, kreator: halamanKreator, tautan: halamanTautan })[halaman]?.();
document.documentElement.classList.add('siap');
