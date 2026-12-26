// Baixa a página nova do site do Pauta e a usa na próxima abertura. Só aceita arquivos com a assinatura certa;
// se a página nova não abrir direito três vezes, volta à última que funcionou.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const CASCA = 1; // sobe quando a página passa a depender de algo novo nesta parte nativa
const SITE = 'https://pauta-musica-7k2q.firebaseapp.com/app/';
const CHAVE = crypto.createPublicKey({ key: Buffer.from('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEB9u3P1cES8REQlA1MNCcp81xpnIovvpx2aVWUiDIkpwQHh7Q/Eo2LOPX1kLfR4IeCOLBrjmTfXg0ta6toSfNHg==', 'base64'), format: 'der', type: 'spki' });
const maior = (a, b) => { if (!a) return false; if (!b) return true; const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

module.exports = (pasta, fabrica, busca) => {
  const E = path.join(pasta, 'estado.json'), arq = v => path.join(pasta, `pauta-${v}.html`);
  let st = {}, aberta = '', ocupado = null;
  try { fs.mkdirSync(pasta, { recursive: true }); st = JSON.parse(fs.readFileSync(E, 'utf8')) || {}; } catch (e) { st = {}; }
  const grava = o => { Object.assign(st, o); try { fs.writeFileSync(E + '.tmp', JSON.stringify(st)); fs.renameSync(E + '.tmp', E); } catch (e) { /* disco cheio: segue com o que já abriu */ } };
  const inteira = v => { try { return sha(fs.readFileSync(arq(v))) === st.sha; } catch (e) { return false; } };
  const recusa = v => { const tem = st.antes && st.antes !== v; grava({ ruim: v, v: tem ? st.antes : '', sha: tem ? st.shaAntes : '', antes: '', falhas: 0 }); };
  const agora = () => aberta || fabrica;
  const U = {
    // devolve o arquivo a abrir, ou null para usar o que veio no instalador
    escolhe() {
      for (let i = 0; i < 2; i++) {
        if (!maior(st.v, fabrica)) break;
        if ((st.falhas || 0) < 3 && inteira(st.v)) { grava({ falhas: (st.falhas || 0) + 1 }); aberta = st.v; return arq(aberta); }
        recusa(st.v);
      }
      aberta = ''; return null;
    },
    pronto() { if (aberta && aberta === st.v) grava({ falhas: 0, boa: aberta }); },
    confirmada: () => !aberta || aberta === st.boa,
    recusa: () => { if (aberta) recusa(aberta); },
    info: () => ({ instalador: fabrica, nova: st.v !== aberta && maior(st.v, agora()) ? st.v : '', instalar: maior(st.instalar, agora()) ? st.instalar : '' }),
    async procura() {
      let erro = ''; if (!ocupado) ocupado = baixa().finally(() => { ocupado = null; });
      try { await ocupado; } catch (e) { erro = 'sem resposta'; }
      return { ...U.info(), erro };
    },
  };
  const pega = async u => { const r = await busca(u, { cache: 'no-store', redirect: 'error' }); if (r.status !== 200) throw Error('resposta ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2e7) throw Error('grande demais'); return b; };
  async function baixa() {
    const o = JSON.parse(await pega(SITE + 'versao.json')), v = String(o.v);
    if (!/^\d+\.\d+\.\d+$/.test(v) || !crypto.verify('sha256', Buffer.from(`pauta\n${v}\n${o.casca}\n${o.tam}\n${o.sha}`), CHAVE, Buffer.from(String(o.ass), 'base64'))) throw Error('assinatura');
    if (!maior(v, fabrica) || (st.v && !maior(v, st.v)) || v === st.ruim) return;
    if (o.casca > CASCA) { grava({ instalar: v }); return; }
    const b = await pega(SITE + 'pauta.html?v=' + v);
    if (b.length !== o.tam || sha(b) !== o.sha) throw Error('arquivo incompleto');
    fs.writeFileSync(arq(v) + '.tmp', b); fs.renameSync(arq(v) + '.tmp', arq(v));
    const boa = st.v && st.v === st.boa; // só guarda como reserva a versão que já abriu bem
    grava({ antes: boa ? st.v : st.antes || '', shaAntes: boa ? st.sha : st.shaAntes || '', v, sha: o.sha, falhas: 0 });
    for (const n of fs.readdirSync(pasta)) if (/^pauta-.*\.html$/.test(n) && ![v, st.antes, aberta].some(x => n === `pauta-${x}.html`)) try { fs.unlinkSync(path.join(pasta, n)); } catch (e) { /* em uso */ }
  }
  return U;
};
