"""Isi CACHE dan ASET di sw.js dengan sidik jari berkas yang sekarang. Jalankan sebelum setiap penerbitan; `--cek` hanya memeriksa."""
import hashlib, pathlib, re, sys
akar = pathlib.Path(__file__).parent
BERKAS = ['index.html', 'app_stations.json', 'app_trains.json', 'app_tambahan.json', 'app_whoosh.json', 'app_rail.json', 'app_sarana.json', 'app_cross.json',
          'app_tarif.json', 'manifest.webmanifest', 'icon.svg', 'tema/tema.css', 'tema/ikon.js', 'tema/barlow-400.woff2', 'tema/barlow-500.woff2',
          'tema/barlow-600.woff2', 'tema/barlow-700.woff2', 'tema/barlow-sc-600.woff2', 'tema/barlow-sc-700.woff2',
          'ppka/index.html', 'ppka/emplasemen.json']
sidik = {b: hashlib.sha256((akar / b).read_bytes()).hexdigest()[:16] for b in BERKAS}
isi = 'const ASET = {\n' + ''.join(f"  './{b}': '{s}',\n" for b, s in sidik.items()) + '};'
lama = (akar / 'sw.js').read_text(encoding='utf8')
baru, n = re.subn(r'const ASET = \{.*?\};', lambda m: isi, lama, flags=re.S)
versi = hashlib.sha256(re.sub(r"const CACHE = '[^']*'", '', baru).encode()).hexdigest()[:12]
baru, m = re.subn(r"const CACHE = '[^']*'", f"const CACHE = 'ka-jawa-{versi}'", baru)
assert n == m == 1, 'CACHE atau ASET tidak ditemukan di sw.js'
if '--cek' in sys.argv: sys.exit('sw.js belum diperbarui' if baru != lama else 0)
(akar / 'sw.js').write_text(baru, encoding='utf8'); print('ka-jawa-' + versi)
