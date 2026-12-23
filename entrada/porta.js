(async () => {
  const $ = id => document.getElementById(id);
  const campo = $('password'), entrar = $('entrar'), recado = $('recado'), ver = $('ver');
  const raiz = new URL('./', location.href);
  const abrirSite = async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    location.replace(raiz.href + (location.hash || ''));
    if (location.hash) location.reload();
  };
  ver.onclick = () => {
    const mostra = campo.type === 'password';
    campo.type = mostra ? 'text' : 'password';
    ver.textContent = mostra ? 'Esconder' : 'Mostrar';
    campo.focus();
  };
  let ocupado = false;
  $('porta').onsubmit = async e => {
    e.preventDefault();
    if (ocupado) return;
    if (!('serviceWorker' in navigator) || !window.crypto?.subtle) {
      recado.textContent = 'Este modo do browser não abre o brand book. Tente numa janela normal.';
      return;
    }
    ocupado = true;
    entrar.disabled = true;
    entrar.textContent = 'A abrir';
    recado.textContent = '';
    try {
      const r = await fetch('cofre.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('rede');
      const ch = await Cofre.derivar(campo.value.trim(), await r.json());
      if (!await Cofre.abrir(ch, 'index.html', raiz)) {
        recado.textContent = 'A password não está certa. Tente outra vez.';
        campo.select();
        return;
      }
      await Cofre.guardar(ch);
      sessionStorage.removeItem('tentou');
      await abrirSite();
    } catch {
      recado.textContent = 'Não foi possível abrir. Confirme a ligação à internet e tente outra vez.';
    } finally {
      ocupado = false;
      entrar.disabled = false;
      entrar.textContent = 'Entrar';
    }
  };
  if ('serviceWorker' in navigator && !sessionStorage.getItem('tentou')) {
    const ch = await Cofre.ler().catch(() => null);
    if (ch) {
      sessionStorage.setItem('tentou', '1');
      await abrirSite().catch(() => {});
    }
  }
})();
