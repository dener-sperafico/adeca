// Backend real: Firebase Auth (Google) + Firestore com cache persistente.
import { firebaseConfig } from './config.js?v=5';
import { COLECOES } from './schema.js?v=5';
import { isoDia, local } from './util.js?v=5';

const V = '13.4.0';
const BASE = `https://www.gstatic.com/firebasejs/${V}`;

let fb = null;        // módulos carregados
let app, auth, db;
let usuario = null;

async function carregar() {
  if (fb) return fb;
  const [appM, authM, fsM] = await Promise.all([
    import(`${BASE}/firebase-app.js`),
    import(`${BASE}/firebase-auth.js`),
    import(`${BASE}/firebase-firestore.js`),
  ]);
  fb = { ...appM, ...authM, ...fsM };
  app = fb.initializeApp(firebaseConfig);
  auth = fb.getAuth(app);
  try {
    db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  } catch {
    db = fb.getFirestore(app);
  }
  return fb;
}

// Converte Timestamp do Firestore em Date, em qualquer nível raso.
function reviver(dados) {
  const o = {};
  for (const [k, v] of Object.entries(dados)) o[k] = v && typeof v.toDate === 'function' ? v.toDate() : v;
  return o;
}

export const backend = {
  modo: 'firebase',

  async iniciar(aoMudar) {
    try {
      await carregar();
    } catch (e) {
      console.error('[Adeca] Falha ao carregar o Firebase', e);
      aoMudar({ estado: 'erro' });
      return;
    }
    fb.onAuthStateChanged(auth, async (u) => {
      if (!u) { usuario = null; aoMudar({ estado: 'deslogado' }); return; }
      const email = (u.email || '').toLowerCase();
      usuario = { uid: u.uid, email, nome: u.displayName || email.split('@')[0], foto: u.photoURL || null, admin: local.get(`adeca:admin:${u.uid}`) === true };
      // Maioridade: confirmada uma vez por conta (campo em usuarios/{uid}). Com cache, abre na hora.
      fb.getDoc(fb.doc(db, 'admins', email)).then((a) => { usuario.admin = a.exists(); local.set(`adeca:admin:${u.uid}`, usuario.admin); }).catch(() => {});
      const chave = `adeca:maioridade:${u.uid}`;
      const confirmouAgora = sessionStorage.getItem('adeca:confirmou-18') === '1';
      if (local.get(chave) === true) {
        aoMudar({ estado: 'ok', usuario });
        registrarAcesso().catch((e) => console.warn('[Adeca] engajamento', e));
        return;
      }
      try {
        const snap = await fb.getDoc(fb.doc(db, 'usuarios', u.uid));
        if (snap.exists() && snap.data().maioridade_confirmada_em) {
          local.set(chave, true);
        } else if (confirmouAgora) {
          await gravarMaioridade();
        } else {
          aoMudar({ estado: 'maioridade', usuario });
          return;
        }
        sessionStorage.removeItem('adeca:confirmou-18');
        aoMudar({ estado: 'ok', usuario });
        registrarAcesso().catch((e) => console.warn('[Adeca] engajamento', e));
      } catch (e) {
        console.warn('[Adeca] maioridade', e?.code);
        aoMudar(confirmouAgora ? { estado: 'ok', usuario } : { estado: 'maioridade', usuario });
      }
    });
  },

  async confirmarMaioridade() {
    await gravarMaioridade();
    location.reload();
  },

  async entrar() {
    await carregar();
    const p = new fb.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    await fb.signInWithPopup(auth, p);
  },

  async sair() {
    await carregar();
    await fb.signOut(auth);
  },

  usuario: () => usuario,

  // Assina as coleções da adega. cb(colecao, docs)
  ouvir(cb, aoErro) {
    const base = ['usuarios', usuario.uid];
    const subs = COLECOES.map((col) => fb.onSnapshot(
      fb.collection(db, ...base, col),
      { includeMetadataChanges: true },
      (snap) => cb(col, snap.docs.map((d) => ({ ...reviver(d.data()), id: d.id, _pendente: d.metadata.hasPendingWrites }))),
      (e) => aoErro?.(e),
    ));
    const subPrefs = fb.onSnapshot(fb.doc(db, ...base, 'config', 'preferencias'), (s) => cb('prefs', s.exists() ? s.data() : {}), () => {});
    // Catálogo de vinícolas mantido pelo Dener (só leitura para os demais).
    const subCat = fb.onSnapshot(fb.collection(db, 'catalogo_vinicolas'),
      (snap) => cb('catalogo', snap.docs.map((d) => ({ ...reviver(d.data()), id: d.id }))),
      (e) => { console.warn('[Adeca] catálogo', e?.code); cb('catalogo', []); });
    return () => { subs.forEach((u) => u()); subPrefs(); subCat(); };
  },

  // Grava no catálogo de vinícolas (as regras só permitem para quem está em admins/{email}).
  async gravarCatalogo(itens) {
    for (let i = 0; i < itens.length; i += 400) {
      const b = fb.writeBatch(db);
      for (const it of itens.slice(i, i + 400)) b.set(fb.doc(db, 'catalogo_vinicolas', it.id), it.dados, { merge: true });
      await b.commit();
    }
  },

  // ops: [{ tipo: 'set'|'update'|'delete', col, id, dados }]; contadores: { campo: incremento | Date }
  async commit(ops, contadores) {
    const b = fb.writeBatch(db);
    const base = ['usuarios', usuario.uid];
    for (const op of ops) {
      const ref = op.col === 'prefs' ? fb.doc(db, ...base, 'config', 'preferencias') : fb.doc(db, ...base, op.col, op.id);
      if (op.tipo === 'set') b.set(ref, op.dados, op.merge ? { merge: true } : undefined);
      else if (op.tipo === 'update') b.update(ref, op.dados);
      else if (op.tipo === 'delete') b.delete(ref);
    }
    if (contadores && Object.keys(contadores).length) {
      const d = {};
      for (const [k, v] of Object.entries(contadores)) d[k] = typeof v === 'number' ? fb.increment(v) : v;
      b.set(fb.doc(db, ...base), d, { merge: true });
    }
    // Com cache offline, a gravação entra na fila local na hora; não esperamos o servidor.
    b.commit().catch((e) => {
      console.error('[Adeca] gravação', e);
      window.dispatchEvent(new CustomEvent('adeca:erro-gravacao', { detail: e }));
    });
  },
};

// Grava a confirmação de maioridade na conta (uma vez).
async function gravarMaioridade() {
  await fb.setDoc(fb.doc(db, 'usuarios', usuario.uid), { maioridade_confirmada_em: fb.serverTimestamp() }, { merge: true });
  local.set(`adeca:maioridade:${usuario.uid}`, true);
  sessionStorage.removeItem('adeca:confirmou-18');
}

// Engajamento: quem usa e quanto. Uma vez por dia por pessoa.
async function registrarAcesso() {
  const ref = fb.doc(db, 'usuarios', usuario.uid);
  const hoje = isoDia(new Date());
  const chave = `adeca:ultimo-dia:${usuario.uid}`;
  if (local.get(chave) === hoje) return;
  const snap = await fb.getDoc(ref).catch(() => null);
  const dados = snap?.exists() ? snap.data() : {};
  const novo = { email: usuario.email, nome: usuario.nome, ultimo_acesso: fb.serverTimestamp() };
  if (!dados.primeiro_acesso) novo.primeiro_acesso = fb.serverTimestamp();
  if (dados.ultimo_dia !== hoje) { novo.dias_ativos = fb.increment(1); novo.ultimo_dia = hoje; }
  await fb.setDoc(ref, novo, { merge: true });
  local.set(chave, hoje);
}
