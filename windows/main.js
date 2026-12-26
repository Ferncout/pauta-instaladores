// Janela do Pauta no Windows (Electron). O app inteiro está em index.html e funciona sem internet.
const { app, BrowserWindow, session, shell, Menu, ipcMain, net } = require('electron');
const path = require('path');
const atualizador = require('./atualizador');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const unico = app.requestSingleInstanceLock();
if (!unico) app.quit();
// o navegador devolve o login por um endereço pauta://
app.setAsDefaultProtocolClient('pauta');
const enter = args => { const u = args.find(a => a.startsWith('pauta://')); if (u && win) win.webContents.executeJavaScript(`window.pautaEntrar&&window.pautaEntrar(${JSON.stringify(u)})`); };

let win, U, vigia;
// abre a página baixada, se houver; se em 25 segundos ela não avisar que está pronta, volta à anterior
function carrega() {
  clearTimeout(vigia);
  const f = U.escolhe();
  win.loadFile(f || path.join(__dirname, 'index.html'));
  if (f) vigia = setTimeout(() => { if (!U.confirmada()) { U.recusa(); carrega(); } }, 25000);
}
function open() {
  // Permissões: teclado MIDI, copiar o código de progresso e microfone (só áudio) para cantar e gravar o diário.
  const allowed = new Set(['midi', 'midiSysex', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((wc, permission, done, d) => done(allowed.has(permission) || (permission === 'media' && (d.mediaTypes || []).every(t => t === 'audio'))));
  session.defaultSession.setPermissionCheckHandler((wc, permission, origin, d) => allowed.has(permission) || (permission === 'media' && d.mediaType !== 'video'));
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1180, height: 820, minWidth: 380, minHeight: 560,
    title: 'Pauta', backgroundColor: '#1a2f45', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  U = atualizador(path.join(app.getPath('userData'), 'atualizacao'), app.getVersion(), (u, o) => net.fetch(u, o));
  ipcMain.on('pauta-info', e => { e.returnValue = U.info(); });
  ipcMain.on('pauta-pronto', () => { clearTimeout(vigia); U.pronto(); });
  ipcMain.on('pauta-recarrega', carrega);
  ipcMain.handle('pauta-procura', () => U.procura());
  carrega();
  win.webContents.once('did-finish-load', () => setTimeout(() => enter(process.argv), 1500));
}
app.on('second-instance', (e, args) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); enter(args); } });
app.whenReady().then(() => { if (unico) open(); });
app.on('window-all-closed', () => app.quit());
