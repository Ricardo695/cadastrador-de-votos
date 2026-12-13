// Armazenamento local (IndexedDB): guarda os dados para funcionar sem internet.
(function () {
  const NOME = 'cadastrador-votos', VERSAO = 1;
  let conexao = null;

  function abrir() {
    if (conexao) return Promise.resolve(conexao);
    return new Promise((ok, erro) => {
      const req = indexedDB.open(NOME, VERSAO);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => { conexao = req.result; ok(conexao); };
      req.onerror = () => erro(req.error);
    });
  }

  async function ler(chave, padrao) {
    const db = await abrir();
    return new Promise((ok, erro) => {
      const req = db.transaction('kv').objectStore('kv').get(chave);
      req.onsuccess = () => ok(req.result === undefined ? padrao : req.result);
      req.onerror = () => erro(req.error);
    });
  }

  async function gravar(chave, valor) {
    const db = await abrir();
    return new Promise((ok, erro) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(valor, chave);
      tx.oncomplete = () => ok();
      tx.onerror = () => erro(tx.error);
    });
  }

  async function limpar() {
    const db = await abrir();
    return new Promise((ok, erro) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').clear();
      tx.oncomplete = () => ok();
      tx.onerror = () => erro(tx.error);
    });
  }

  window.Local = { ler, gravar, limpar };
})();
