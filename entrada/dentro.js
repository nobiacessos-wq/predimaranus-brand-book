document.addEventListener('click', async e => {
  const a = e.target.closest('a[download]');
  if (!a || a.href.startsWith('blob:')) return;
  e.preventDefault();
  const r = await fetch(a.href).catch(() => null);
  if (!r || !r.ok) { alert('Não foi possível descarregar. Recarregue a página e tente outra vez.'); return; }
  const l = document.createElement('a');
  l.href = URL.createObjectURL(await r.blob());
  l.download = a.getAttribute('download') || decodeURIComponent(new URL(a.href).pathname.split('/').pop());
  document.body.append(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(l.href), 60000);
});
const rodape = document.querySelector('footer');
if (rodape) rodape.insertAdjacentHTML('beforeend', '<p><a href="./?sair">Sair</a></p>');
