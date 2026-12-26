// Troca o ícone e o nome do executável do Electron. Uso: node seticon.cjs entrada.exe saida.exe icone.ico versao
const fs = require('fs');
const { NtExecutable, NtExecutableResource } = require('pe-library');
const { Data, Resource } = require('resedit');
const [, , input, output, ico, ver] = process.argv;
const exe = NtExecutable.from(fs.readFileSync(input), { ignoreCert: true });
const res = NtExecutableResource.from(exe);
const icons = Data.IconFile.from(fs.readFileSync(ico)).icons.map(i => i.data);
for (const g of Resource.IconGroupEntry.fromEntries(res.entries)) Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icons);
const vi = Resource.VersionInfo.fromEntries(res.entries)[0];
const [a, b, c] = ver.split('.').map(Number);
vi.setFileVersion(a, b, c, 0);
vi.setProductVersion(a, b, c, 0);
for (const l of vi.getAllLanguagesForStringValues()) vi.setStringValues(l, { FileDescription: 'Pauta', ProductName: 'Pauta', InternalName: 'Pauta', OriginalFilename: 'Pauta.exe', CompanyName: '', LegalCopyright: '' });
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(output, Buffer.from(exe.generate()));
