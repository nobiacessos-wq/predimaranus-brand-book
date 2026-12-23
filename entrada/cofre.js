const Cofre = (() => {
  const DIAS = 30;
  const bd = (modo, f) => new Promise((ok, erro) => {
    const p = indexedDB.open('predimaranus-brand-book', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('chaves');
    p.onerror = () => erro(p.error);
    p.onsuccess = () => {
      const t = p.result.transaction('chaves', modo);
      const r = f(t.objectStore('chaves'));
      t.oncomplete = () => { p.result.close(); ok(r.result); };
      t.onerror = () => { p.result.close(); erro(t.error); };
    };
  });
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  return {
    guardar: ch => bd('readwrite', s => s.put({ ...ch, ate: Date.now() + DIAS * 864e5 }, 'atual')),
    apagar: () => bd('readwrite', s => s.delete('atual')),
    ler: async () => {
      const ch = await bd('readonly', s => s.get('atual'));
      return ch && ch.ate > Date.now() ? ch : null;
    },
    derivar: async (password, cfg) => {
      const sal = Uint8Array.from(atob(cfg.sal), c => c.charCodeAt(0));
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
      const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: cfg.voltas }, base, 512);
      return {
        aes: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['decrypt']),
        mac: await crypto.subtle.importKey('raw', b.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      };
    },
    abrir: async (ch, caminho, raiz) => {
      const m = await crypto.subtle.sign('HMAC', ch.mac, new TextEncoder().encode('nome:' + caminho));
      const r = await fetch(new URL('c/' + hex(m).slice(0, 40), raiz));
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('rede');
      const d = await r.arrayBuffer();
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: new TextEncoder().encode(caminho) }, ch.aes, d.slice(12));
    }
  };
})();
