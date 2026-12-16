{
  const b = document.getElementById('burger'), m = document.getElementById('menu');
  if (b && m) {
    b.addEventListener('click', () => { const o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }));
  }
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
