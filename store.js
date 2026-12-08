/* ============================================================
   store.js — Modul penyimpanan terpusat (localStorage wrapper)
   ------------------------------------------------------------
   Semua halaman HANYA boleh mengakses localStorage lewat modul ini.
   Jangan panggil localStorage langsung dari tempat lain.

   Tanggung jawab modul:
   - Namespace berversi (kedaiKode.v1.*) agar mudah migrasi jika skema berubah.
   - Seed data awal saat localStorage kosong, agar landing tidak pernah blank.
   - Bungkus semua akses dengan try-catch (QuotaExceededError / disabled storage).
   - Sediakan escapeHtml() & helper format untuk dipakai halaman lain.
   ============================================================ */

(function (global) {
  'use strict';

  // Namespace berversi — ubah versi jika struktur data berubah di masa depan.
  var KEYS = {
    products: 'kedaiKode.v1.products',
    posts: 'kedaiKode.v1.posts'
  };

  /* ---------- Data seed awal ----------
     Dipakai hanya saat localStorage masih kosong (pertama kali dibuka).
     Gambar diambil dari picsum.photos dengan seed tetap agar stabil. */
  var SEED_PRODUCTS = [
    {
      id: 'p-001',
      name: 'Template Landing Page "Kopi Senja"',
      description: 'HTML/CSS template responsif untuk cafe & kedai kopi, siap deploy tanpa build.',
      price: 89000,
      image: 'https://picsum.photos/seed/kopisenja/400/300'
    },
    {
      id: 'p-002',
      name: 'E-book: 12 Pola CSS Praktis',
      description: 'Kumpulan pola layout & komponen CSS yang sering dipakai di workshop.',
      price: 45000,
      image: 'https://picsum.photos/seed/csspola/400/300'
    },
    {
      id: 'p-003',
      name: 'Preset VS Code "Ngoding Tenang"',
      description: 'Theme & snippet ringan untuk fokus ngode tanpa ribet konfigurasi.',
      price: 25000,
      image: 'https://picsum.photos/seed/vscpreset/400/300'
    },
    {
      id: 'p-004',
      name: 'Kelas Rekaman: Dasar JavaScript',
      description: '6 sesi video pendek membahas variabel, fungsi, DOM, dan event.',
      price: 120000,
      image: 'https://picsum.photos/seed/jsdasar/400/300'
    },
    {
      id: 'p-005',
      name: 'Paket Ikon Kopi & Code (SVG)',
      description: '30 ikon SVG cocok untuk web demo bertema kopi & programming.',
      price: 35000,
      image: 'https://picsum.photos/seed/iconpak/400/300'
    },
    {
      id: 'p-006',
      name: 'Boilerplate Statis "Awal Cepat"',
      description: 'Struktur folder HTML/CSS/JS siap pakai tanpa build step apa pun.',
      price: 19000,
      image: 'https://picsum.photos/seed/boiler/400/300'
    }
  ];

  var SEED_POSTS = [
    {
      id: 'post-001',
      title: 'Hari Pertama Pakai localStorage',
      date: '2026-11-20',
      body: 'Akhirnya nyobain simpan data di browser tanpa backend. Konsepnya sederhana: pasangkan key dan value, semua jadi string.\n\nYang agak nyeleneh adalah batas kuota sekitar 5MB dan semua data jadi teks. Jadi kalau mau simpan angka, harus di-parse balik saat baca.\n\nUntuk demo workshop, ini lebih dari cukup. Asal ingat: bukan tempat menyimpan rahasia.'
    },
    {
      id: 'post-002',
      title: 'Kenapa Escape HTML Itu Penting',
      date: '2026-11-25',
      body: 'Tadi ada yang iseng input "<img src=x onerror=alert(1)>" di form demo. Untungnya kita sudah punya escapeHtml().\n\nPelajarannya: jangan percaya teks apa pun yang diketik user. Selalu loloskan sebelum dirender, atau pakai textContent.\n\nIni XSS klasik tapi masih sering kejadian. Kebiasaan kecil ini menyelamatkan banyak malam.'
    },
    {
      id: 'post-003',
      title: 'Deploy Statis ke GitHub Pages',
      date: '2026-11-30',
      body: 'Push folder berisi index.html dan aset ke repo, lalu aktifkan Pages dari branch main.\n\nYang sering bikin fall: path aset pakai awalan "/" padahal ini project site. Wajib pakai path relatif seperti css/style.css.\n\nCoba juga Netlify dan Vercel — drag-and-drop folder langsung jadi. Cara demo paling cepat.'
    },
    {
      id: 'post-004',
      title: 'Mengenal Content-Security-Policy',
      date: '2026-12-04',
      body: 'CSP itu semacam "aturan lalu lintas" untuk browser: sumber mana boleh memuat script, gambar, dan style.\n\nKita pasang meta CSP yang hanya mengizinkan script dari diri sendiri dan gambar dari picsum.photos. Efek sampingnya: inline script & style berbahaya otomatis diblok.\n\nCek dengan console — pesan pelanggaran CSP akan muncul jelas saat ada yang mencoba memuat sumber lain.'
    }
  ];

  /* ---------- Helper internal ---------- */

  // Parse JSON aman; jika corrupt, fallback ke data seed agar halaman tetap jalan.
  function safeParse(raw, fallback) {
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  // Baca localStorage aman; bisa null jika diblokir (private mode / disabled).
  function readRaw(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  // Tulis localStorage aman; kembalikan {ok, error} agar pemanggil bisa memberi pesan ramah.
  function writeRaw(key, value) {
    try {
      localStorage.setItem(key, value);
      return { ok: true };
    } catch (e) {
      // Biasanya QuotaExceededError: penyimpanan penuh atau private mode memblokir tulis.
      return {
        ok: false,
        error: 'Penyimpanan browser penuh atau diblokir. Hapus data lama atau periksa pengaturan penyimpanan situs.'
      };
    }
  }

  /* ---------- API publik ---------- */

  function getProducts() {
    var raw = readRaw(KEYS.products);
    if (raw === null) {
      // Pertama kali: tulis seed agar konsisten antar reload.
      writeRaw(KEYS.products, JSON.stringify(SEED_PRODUCTS));
      return SEED_PRODUCTS.slice();
    }
    return safeParse(raw, SEED_PRODUCTS.slice());
  }

  function getPosts() {
    var raw = readRaw(KEYS.posts);
    if (raw === null) {
      writeRaw(KEYS.posts, JSON.stringify(SEED_POSTS));
      return SEED_POSTS.slice();
    }
    return safeParse(raw, SEED_POSTS.slice());
  }

  function saveProducts(items) {
    return writeRaw(KEYS.products, JSON.stringify(items));
  }

  function savePosts(items) {
    return writeRaw(KEYS.posts, JSON.stringify(items));
  }

  /**
   * Escape HTML untuk mencegah XSS saat teks dari user dirender via innerHTML.
   * PENTING: string mentah dari user DILARANG dipasang langsung ke innerHTML.
   * Gunakan escapeHtml() ini, atau lebih baik lagi pakai textContent / value.
   */
  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Buat id unik sederhana berbasis waktu + random. Cukup untuk demo client-side.
  function generateId(prefix) {
    return (prefix || 'id') + '-' +
      Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 7);
  }

  // Format angka -> "Rp 89.000" (locale Indonesia).
  function formatRupiah(num) {
    var n = Number(num) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  // Format tanggal ISO (YYYY-MM-DD) -> "20 Nov 2026".
  function formatDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Ekspor API ke window.KedaiStore (tidak ada global lain yang bocor).
  global.KedaiStore = {
    KEYS: KEYS,
    getProducts: getProducts,
    getPosts: getPosts,
    saveProducts: saveProducts,
    savePosts: savePosts,
    escapeHtml: escapeHtml,
    generateId: generateId,
    formatRupiah: formatRupiah,
    formatDate: formatDate
  };

})(window);
