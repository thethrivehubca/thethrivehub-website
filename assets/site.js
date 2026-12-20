{
  const b = document.getElementById('burger'), m = document.getElementById('menu');
  if (b && m) {
    b.addEventListener('click', () => { const o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }));
  }
  // Ô điện thoại: chỉ cho nhập số, khoảng trắng và dấu + ở đầu.
  document.querySelectorAll('input[type="tel"]').forEach(t => {
    t.addEventListener('input', () => {
      const v = t.value.replace(/[^0-9+ ]/g, '').replace(/(?!^)\+/g, '').replace(/ {2,}/g, ' ');
      if (v !== t.value) t.value = v;
    });
  });
  // Khi chưa chạy trên Netlify (bản xem trước), form chỉ hiện thông báo, không gửi đi.
  const live = /netlify\.app$|thethrivehub/.test(location.hostname);
  document.querySelectorAll('form.f').forEach(f => {
    if (live) return;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ok = f.querySelector('.ok'); if (ok) ok.style.display = 'block';
      f.reset();
    });
  });
}
