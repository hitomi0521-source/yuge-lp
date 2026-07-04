// 1. フェードアップ
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.1 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

// 2. FAQアコーディオン
document.querySelectorAll('.faq-q').forEach(q => {
  q.addEventListener('click', () => {
    const item = q.parentElement;
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
    if (!isOpen) item.classList.add('open');
  });
});

// 3. クーポンコピーボタン
document.getElementById('copyBtn').addEventListener('click', function() {
  navigator.clipboard.writeText('YUGE10').then(() => {
    this.textContent = 'コピーしました ✓';
    setTimeout(() => this.textContent = 'コードをコピー', 2000);
  }).catch(() => {
    this.textContent = 'YUGE10';
  });
});
