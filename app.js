/* ============================================================
   app.js — Logika halaman landing (index.html)
   ------------------------------------------------------------
   Tugas: baca data dari store.js, render kartu produk & post.
   Tidak ada tulis ke localStorage dari sini (read-only render).
   ============================================================ */

(function () {
  'use strict';

  // Tahun copyright otomatis dari tanggal sistem.
  var yearEl = document.getElementById('footerYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ---------- Render produk ----------
  function renderProducts() {
    var grid = document.getElementById('productGrid');
    if (!grid) return;
    var items = KedaiStore.getProducts();

    if (!items.length) {
      grid.innerHTML = '<p class="empty">Belum ada produk.</p>';
      return;
    }

    // KEAMANAN: setiap teks dari data (yang asalnya dari input admin)
    // di-escape dengan escapeHtml() sebelum dipasang ke innerHTML.
    // URL gambar juga di-escape untuk mencegah breakout atribut.
    var html = items.map(function (p) {
      return '' +
        '<article class="product-card">' +
          '<img src="' + KedaiStore.escapeHtml(p.image) + '" ' +
               'alt="' + KedaiStore.escapeHtml(p.name) + '" ' +
               'loading="lazy" width="400" height="300">' +
          '<div class="pc-body">' +
            '<h3>' + KedaiStore.escapeHtml(p.name) + '</h3>' +
            '<p class="pc-desc">' + KedaiStore.escapeHtml(p.description) + '</p>' +
            '<p class="pc-price">' + KedaiStore.formatRupiah(p.price) + '</p>' +
          '</div>' +
        '</article>';
    }).join('');
    grid.innerHTML = html;
  }

  // ---------- Render microblog ----------
  function renderPosts() {
    var list = document.getElementById('postList');
    if (!list) return;
    var items = KedaiStore.getPosts();

    if (!items.length) {
      list.innerHTML = '<p class="empty">Belum ada catatan.</p>';
      return;
    }

    // Urut tanggal terbaru di atas.
    items.sort(function (a, b) {
      if (a.date < b.date) return 1;
      if (a.date > b.date) return -1;
      return 0;
    });

    var html = items.map(function (post) {
      // Pecah body berdasarkan baris kosong menjadi paragraf.
      var paragraphs = String(post.body || '').split(/\n{2,}/).filter(Boolean);
      var bodyHtml = paragraphs.map(function (para) {
        // Escape dulu, baru ganti newline tunggal di dalam paragraf dengan <br>.
        var safe = KedaiStore.escapeHtml(para);
        return '<p>' + safe.replace(/\n/g, '<br>') + '</p>';
      }).join('');

      return '' +
        '<article class="post">' +
          '<h3>' + KedaiStore.escapeHtml(post.title) + '</h3>' +
          '<p class="post-meta">' + KedaiStore.formatDate(post.date) + '</p>' +
          bodyHtml +
        '</article>';
    }).join('');
    list.innerHTML = html;
  }

  // Render pertama kali saat DOM siap.
  renderProducts();
  renderPosts();
})();
