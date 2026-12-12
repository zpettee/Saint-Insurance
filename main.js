document.documentElement.classList.add('js');
(function () {
  var els = document.querySelectorAll('.rise');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  var status = form.querySelector('.form__status');
  var btn = form.querySelector('button[type="submit"]');
  var done = document.querySelector('[data-form-done]');
  function showDone() {
    form.hidden = true; done.hidden = false; done.focus();
    done.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    status.removeAttribute('data-state');
    status.textContent = 'Sending…';
    btn.disabled = true;
    var data = {};
    new FormData(form).forEach(function (v, k) {
      if (k === 'interest') { data.interest = data.interest ? data.interest + ', ' + v : v; } else { data[k] = v; }
    });
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) { status.textContent = ''; form.reset(); showDone(); }
        else { status.dataset.state = 'error'; status.textContent = res.j.message || 'Something went wrong. Please call 770.843.5000.'; }
      })
      .catch(function () { status.dataset.state = 'error'; status.textContent = 'Could not send. Please call 770.843.5000.'; })
      .then(function () { btn.disabled = false; });
  });
})();
