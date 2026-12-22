from pathlib import Path
import hashlib
import json

root = Path(__file__).resolve().parents[1]
files = {'nagari': 'batas-nagari-kecamatan', 'jorong': 'batas-jorong-simpang-utara', 'lokasi': 'lokasi-penting', 'jaringan': 'jaringan-geografi'}
data = {k: json.loads((root / 'data' / (name + '.geojson')).read_bytes()) for k, name in files.items()}
by_code = {f['properties']['kode_wilayah']: f for f in data['nagari']['features']}
assert {k: f['properties']['penduduk'] for k, f in by_code.items()} == {'13.08.16.2001': 2363, '13.08.16.2002': 3961, '13.08.16.2003': 2151, '13.08.16.2004': 4362}, 'Angka penduduk lama belum diganti'
assert {k: f['properties']['status_batas'] for k, f in by_code.items()} == {'13.08.16.2001': 'Batas Definitif', '13.08.16.2002': 'Batas Definitif', '13.08.16.2003': 'Batas Indikatif', '13.08.16.2004': 'Batas Indikatif'}
for f in by_code.values():
    assert f['geometry']['type'] in ('Polygon', 'MultiPolygon')
    assert hashlib.sha256(json.dumps(f['geometry'], separators=(',', ':')).encode()).hexdigest() == f['properties']['sha256_geometri_big']
    assert f['properties']['periode_penduduk'] == 'Semester I 2026'
assert all(f['geometry'] is None for f in data['jorong']['features'])
assert {f['properties']['nama'] for f in data['jorong']['features']} == {'Jorong Mudiak Simpang', 'Jorong Bancah Laweh', 'Jorong Simpang Tigo Utara', 'Jorong Simpang Tigo'}
assert [f['properties']['tipe'] for f in data['jaringan']['features']] == ['khatulistiwa']
assert all(p[1] == 0 for p in data['jaringan']['features'][0]['geometry']['coordinates'])
pins = {f['properties']['id']: f for f in data['lokasi']['features']}
assert len(pins) == len(data['lokasi']['features']) == 26
assert sum(f['geometry'] is not None for f in pins.values()) == 10
for i in ('05', '20', '21', '23'):
    f = pins['poi-' + i]; assert f['geometry'] is f['properties']['lat'] is f['properties']['lon'] is None
for i, c in {'10': [100.1297984, .0010802], '13': [100.14822, .012727], '25': [100.174, -.0261]}.items():
    f = pins['poi-' + i]; assert f['geometry']['coordinates'] == c and 'kemendikdasmen.go.id' in f['properties']['sumber_koordinat']
for f in pins.values():
    p = f['properties']; assert 'IGD 24 Jam' not in str(p); assert p['jam_layanan'] is None
    if f['geometry']:
        assert f['geometry']['coordinates'] == [p['lon'], p['lat']] and p['sumber_koordinat'].startswith('https://')
assert pins['poi-18']['properties']['kode_resmi'] == '13080200004'
assert pins['poi-15']['properties']['jorong'] == 'Jorong Simpang Tigo'
assert pins['poi-26']['properties']['kontak'] is None
for f in data['jorong']['features'] + data['nagari']['features']:
    assert not ({'kk', 'lahan_produktif_pct', 'kepadatan', 'luas_km2'} & f['properties'].keys())
js = (root / 'data/spatial-data.js').read_text(encoding='utf-8')
assert json.loads(js.split(' = ', 1)[1].strip().removesuffix(';')) == data
print('4 poligon BIG, 4 jorong tanpa geometri, 1 garis 0°, 26 entri / 10 pin; bundel identik')

# Rencana survei 22 Desember: metadata saja, tanpa promosi koordinat.
order = ['05','14','11','15','06','08','02','04','16','09','12']
survey = [f for f in pins.values() if f['properties'].get('status_survei') == 'kandidat_belum_diverifikasi']
assert [f['properties']['id'] for f in sorted(survey, key=lambda f: f['properties']['prioritas_survei'])] == ['poi-' + i for i in order]
for f in survey:
    p = f['properties']
    assert f['geometry'] is p['lat'] is p['lon'] is None and p['fokus_utama']
    assert p['uji_survei'] and p['tanggal_pembaruan_rencana_survei'] == '2026-12-22'
    assert p['status_koordinat'] == ('konflik' if p['id'] in ('poi-05','poi-14') else 'belum_terverifikasi')
assert 'SURVEI-KKN.html' in (root / 'index.html').read_text()
assert 'SURVEI-KKN.html' in (root / 'sw.js').read_text()
assert (root / 'SURVEI-KKN.html').exists()
print('11 kandidat survei, tanpa koordinat dan checklist tersedia')
