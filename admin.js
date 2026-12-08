/* ============================================================
   admin.js — CRUD produk & post untuk halaman admin (demo)
   ------------------------------------------------------------
   PENTING / KEAMANAN:
   Halaman admin ini TIDAK memiliki otentikasi. Lihat catatan di
   admin.html. Semua data tersimpan di localStorage browser ini
   saja. Untuk production, operasi serupa WAJIB divalidasi di sisi
   server dengan otentikasi yang benar.

   Validasi di sini hanya untuk UX client, bukan pengamanan.
   ============================================================ */

(function () {
  'use strict';

  // Tahun footer.
  var yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---------- STATE ----------
  // Menyimpan id yang sedang di-edit; null = mode tambah.
  var editingProductId = null;
  var editingPostId = null;

  // ---------- HELPER ERROR INLINE ----------

  // Tampilkan pesan error di bawah input (role="alert" agar dibaca screen reader).
  function setError(fieldId, message) {
    var el = document.getElementById('err-' + fieldId);
    if (el) el.textContent = message || '';
    var input = document.getElementById(fieldId);
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  // Bersihkan semua pesan error; bisa di-prefix (mis. "product" untuk field produk).
  function clearErrors(prefix) {
    var errs = document.querySelectorAll('.error');
    for (var i = 0; i < errs.length; i++) {
      if (!prefix || errs[i].id.indexOf('err-' + prefix) === 0) {
        errs[i].textContent = '';
      }
    }
    // Reset aria-invalid pada input terkait.
    var sel = prefix
      ? 'input[id^="' + prefix.toLowerCase() + '"], textarea[id^="' + prefix.toLowerCase() + '"]'
      : 'input, textarea';
    var inputs = document.querySelectorAll(sel);
    for (var j = 0; j < inputs.length; j++) {
      inputs[j].removeAttribute('aria-invalid');
    }
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Terapkan objek errors ke tampilan.
  function applyErrors(prefix, errors) {
    Object.keys(errors).forEach(function (key) {
      setError(prefix + capitalize(key), errors[key]);
    });
  }

  // ---------- RENDER TABEL ----------

  function renderProductTable() {
    var tbody = document.getElementById('productTableBody');
    if (!tbody) return;
    var items = KedaiStore.getProducts();

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty">Belum ada produk. Tambahkan lewat form di atas.</td></tr>';
      return;
    }

    // Semua teks di-escape sebelum masuk innerHTML.
    var rows = items.map(function (p) {
      return '' +
        '<tr>' +
          '<td><img src="' + KedaiStore.escapeHtml(p.image) + '" alt="' + KedaiStore.escapeHtml(p.name) + '" width="56" height="40" loading="lazy"></td>' +
          '<td>' + KedaiStore.escapeHtml(p.name) + '</td>' +
          '<td>' + KedaiStore.formatRupiah(p.price) + '</td>' +
          '<td class="row-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="edit-product" data-id="' + KedaiStore.escapeHtml(p.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-product" data-id="' + KedaiStore.escapeHtml(p.id) + '">Hapus</button>' +
          '</td>' +
        '</tr>';
    }).join('');
    tbody.innerHTML = rows;
  }

  function renderPostTable() {
    var tbody = document.getElementById('postTableBody');
    if (!tbody) return;
    var items = KedaiStore.getPosts();

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="3" class="empty">Belum ada post. Tambahkan lewat form di atas.</td></tr>';
      return;
    }

    var rows = items.map(function (p) {
      return '' +
        '<tr>' +
          '<td>' + KedaiStore.formatDate(p.date) + '</td>' +
          '<td>' + KedaiStore.escapeHtml(p.title) + '</td>' +
          '<td class="row-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="edit-post" data-id="' + KedaiStore.escapeHtml(p.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete-post" data-id="' + KedaiStore.escapeHtml(p.id) + '">Hapus</button>' +
          '</td>' +
        '</tr>';
    }).join('');
    tbody.innerHTML = rows;
  }

  // ---------- VALIDASI ----------
  // Validasi sisi klien untuk UX. Di production WAJIB divalidasi ulang di server.

  function validateProduct(data) {
    var errors = {};
    if (!data.name || !data.name.trim()) {
      errors.name = 'Nama produk wajib diisi.';
    } else if (data.name.length > 80) {
      errors.name = 'Nama maksimal 80 karakter.';
    }

    if (!data.description || !data.description.trim()) {
      errors.description = 'Deskripsi wajib diisi.';
    } else if (data.description.length > 300) {
      errors.description = 'Deskripsi maksimal 300 karakter.';
    }

    // Harga: wajib angka >= 0.
    var priceNum = Number(data.price);
    if (data.price === '' || data.price == null || isNaN(priceNum)) {
      errors.price = 'Harga harus berupa angka.';
    } else if (priceNum < 0) {
      errors.price = 'Harga tidak boleh negatif.';
    }

    if (!data.image || !data.image.trim()) {
      errors.image = 'URL gambar wajib diisi.';
    } else {
      try {
        new URL(data.image); // melempar jika bukan URL valid
      } catch (e) {
        errors.image = 'URL gambar tidak valid.';
      }
    }
    return errors;
  }

  function validatePost(data) {
    var errors = {};
    if (!data.title || !data.title.trim()) {
      errors.title = 'Judul wajib diisi.';
    } else if (data.title.length > 120) {
      errors.title = 'Judul maksimal 120 karakter.';
    }

    if (!data.date) {
      errors.date = 'Tanggal wajib diisi.';
    } else if (isNaN(new Date(data.date + 'T00:00:00').getTime())) {
      errors.date = 'Tanggal tidak valid.';
    }

    if (!data.body || !data.body.trim()) {
      errors.body = 'Isi post wajib diisi.';
    } else if (data.body.length > 2000) {
      errors.body = 'Isi post maksimal 2000 karakter.';
    }
    return errors;
  }

  // ---------- CRUD PRODUK ----------

  function resetProductForm() {
    var form = document.getElementById('productForm');
    if (form) form.reset();
    document.getElementById('productId').value = '';
    editingProductId = null;
    document.getElementById('formProdukJudul').textContent = 'Tambah Produk';
    document.getElementById('productSubmitBtn').textContent = 'Simpan Produk';
    document.getElementById('productResetBtn').style.display = 'none';
    clearErrors('product');
  }

  // Saat tombol Edit ditekan: isi form dengan data lama & ubah judul form.
  function fillProductForm(id) {
    var items = KedaiStore.getProducts();
    var p = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { p = items[i]; break; }
    }
    if (!p) return;

    document.getElementById('productId').value = p.id;
    document.getElementById('productName').value = p.name;
    document.getElementById('productDesc').value = p.description;
    document.getElementById('productPrice').value = p.price;
    document.getElementById('productImage').value = p.image;

    editingProductId = p.id;
    document.getElementById('formProdukJudul').textContent = 'Edit Produk';
    document.getElementById('productSubmitBtn').textContent = 'Update Produk';
    document.getElementById('productResetBtn').style.display = '';
    clearErrors('product');

    document.getElementById('form-produk').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('productName').focus();
  }

  function deleteProduct(id) {
    var items = KedaiStore.getProducts();
    var p = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { p = items[i]; break; }
    }
    if (!p) return;

    // Konfirmasi wajib sebelum hapus (tindakan destruktif & tidak bisa diundo).
    var ok = window.confirm('Hapus produk "' + p.name + '"?\nTindakan ini tidak bisa dibatalkan.');
    if (!ok) return;

    var next = items.filter(function (x) { return x.id !== id; });
    var res = KedaiStore.saveProducts(next);
    if (!res.ok) {
      // Pesan ramah dari store.js (bukan alert error teknis).
      window.alert(res.error);
      return;
    }
    if (editingProductId === id) resetProductForm();
    renderProductTable();
  }

  function onProductSubmit(e) {
    e.preventDefault();
    clearErrors('product');

    var data = {
      name: document.getElementById('productName').value,
      description: document.getElementById('productDesc').value,
      price: document.getElementById('productPrice').value,
      image: document.getElementById('productImage').value
    };

    var errors = validateProduct(data);
    if (Object.keys(errors).length) {
      applyErrors('product', errors);
      // Fokus ke field error pertama.
      var firstErr = Object.keys(errors)[0];
      var target = document.getElementById('product' + capitalize(firstErr));
      if (target) target.focus();
      return;
    }

    var items = KedaiStore.getProducts();
    var cleaned = {
      name: data.name.trim(),
      description: data.description.trim(),
      price: Number(data.price),
      image: data.image.trim()
    };

    if (editingProductId) {
      // MODE UPDATE.
      var idx = -1;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === editingProductId) { idx = i; break; }
      }
      if (idx === -1) {
        setError('productName', 'Produk tidak ditemukan. Mungkin sudah dihapus.');
        return;
      }
      cleaned.id = items[idx].id; // pertahankan id lama.
      items[idx] = cleaned;
    } else {
      // MODE CREATE.
      cleaned.id = KedaiStore.generateId('p');
      items.push(cleaned);
    }

    var res = KedaiStore.saveProducts(items);
    if (!res.ok) {
      setError('productName', res.error);
      return;
    }

    resetProductForm();
    renderProductTable();
  }

  // ---------- CRUD POST ----------

  function resetPostForm() {
    var form = document.getElementById('postForm');
    if (form) form.reset();
    document.getElementById('postId').value = '';
    editingPostId = null;
    document.getElementById('formPostJudul').textContent = 'Tambah Post';
    document.getElementById('postSubmitBtn').textContent = 'Simpan Post';
    document.getElementById('postResetBtn').style.display = 'none';
    clearErrors('post');
    // Isi tanggal default hari ini.
    setDefaultPostDate();
  }

  function fillPostForm(id) {
    var items = KedaiStore.getPosts();
    var p = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { p = items[i]; break; }
    }
    if (!p) return;

    document.getElementById('postId').value = p.id;
    document.getElementById('postTitle').value = p.title;
    document.getElementById('postDate').value = p.date;
    document.getElementById('postBody').value = p.body;

    editingPostId = p.id;
    document.getElementById('formPostJudul').textContent = 'Edit Post';
    document.getElementById('postSubmitBtn').textContent = 'Update Post';
    document.getElementById('postResetBtn').style.display = '';
    clearErrors('post');

    document.getElementById('form-post').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('postTitle').focus();
  }

  function deletePost(id) {
    var items = KedaiStore.getPosts();
    var p = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { p = items[i]; break; }
    }
    if (!p) return;

    var ok = window.confirm('Hapus post "' + p.title + '"?\nTindakan ini tidak bisa dibatalkan.');
    if (!ok) return;

    var next = items.filter(function (x) { return x.id !== id; });
    var res = KedaiStore.savePosts(next);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    if (editingPostId === id) resetPostForm();
    renderPostTable();
  }

  function onPostSubmit(e) {
    e.preventDefault();
    clearErrors('post');

    var data = {
      title: document.getElementById('postTitle').value,
      date: document.getElementById('postDate').value,
      body: document.getElementById('postBody').value
    };

    var errors = validatePost(data);
    if (Object.keys(errors).length) {
      applyErrors('post', errors);
      var firstErr = Object.keys(errors)[0];
      var target = document.getElementById('post' + capitalize(firstErr));
      if (target) target.focus();
      return;
    }

    var items = KedaiStore.getPosts();
    var cleaned = {
      title: data.title.trim(),
      date: data.date,
      body: data.body.trim()
    };

    if (editingPostId) {
      var idx = -1;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === editingPostId) { idx = i; break; }
      }
      if (idx === -1) {
        setError('postTitle', 'Post tidak ditemukan. Mungkin sudah dihapus.');
        return;
      }
      cleaned.id = items[idx].id;
      items[idx] = cleaned;
    } else {
      cleaned.id = KedaiStore.generateId('post');
      items.push(cleaned);
    }

    var res = KedaiStore.savePosts(items);
    if (!res.ok) {
      setError('postTitle', res.error);
      return;
    }

    resetPostForm();
    renderPostTable();
  }

  // Isi tanggal post default ke hari ini (Asia/Jakarta cukup dari tanggal sistem).
  function setDefaultPostDate() {
    var postDateEl = document.getElementById('postDate');
    if (postDateEl && !postDateEl.value) {
      var today = new Date();
      var iso = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');
      postDateEl.value = iso;
    }
  }

  // ---------- EVENT WIRING ----------

  // Event delegation: satu listener untuk semua tombol Edit/Hapus di kedua tabel.
  // Lebih efisien daripada pasang listener per tombol & tetap aman karena
  // data-id sudah di-escape saat dirender.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    var id = btn.getAttribute('data-id');

    if (action === 'edit-product') fillProductForm(id);
    else if (action === 'delete-product') deleteProduct(id);
    else if (action === 'edit-post') fillPostForm(id);
    else if (action === 'delete-post') deletePost(id);
  });

  var productForm = document.getElementById('productForm');
  if (productForm) productForm.addEventListener('submit', onProductSubmit);

  var postForm = document.getElementById('postForm');
  if (postForm) postForm.addEventListener('submit', onPostSubmit);

  var productResetBtn = document.getElementById('productResetBtn');
  if (productResetBtn) productResetBtn.addEventListener('click', resetProductForm);

  var postResetBtn = document.getElementById('postResetBtn');
  if (postResetBtn) postResetBtn.addEventListener('click', resetPostForm);

  // Init: tanggal default + render tabel.
  setDefaultPostDate();
  renderProductTable();
  renderPostTable();
})();
