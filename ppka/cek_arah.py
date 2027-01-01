"""Periksa jalan kanan di denah dan koordinat satelit setiap jalur ganda."""
import json
from pathlib import Path


def cek(kode, denah):
    jumlah = 0
    portal = denah["portals"]
    for nama, (x, y, peran, sisi, tetangga) in portal.items():
        if peran == "both":  # jalur tunggal atau fasilitas langsir
            continue
        awalan = nama.split("_")[0]
        if nama != awalan + "_" + peran.upper():
            raise ValueError(f"{kode} {nama} peran tidak sesuai")
        if peran != "in":
            continue
        keluar = awalan + "_OUT"
        _, yo, *data = portal[keluar]
        if data != ["out", sisi, tetangga]:
            raise ValueError(f"{kode} {nama} pasangan berbeda petak")
        if (y - yo) * (1 if sisi == "w" else -1) <= 0:
            raise ValueError(f"{kode} {nama} lajur denah terbalik")

        # Rel keluar harus berada di kiri jika dilihat ke arah masuk.
        stub = denah["stub"]
        (lon, lat), (asal_x, asal_y) = stub[nama]["g"][:2]
        ox, oy = stub[keluar]["g"][0]
        if (lon - asal_x) * (oy - lat) <= (lat - asal_y) * (ox - lon):
            raise ValueError(f"{kode} {nama} lajur geografis terbalik")
        jumlah += 1
    if jumlah * 2 != sum(p[2] != "both" for p in portal.values()):
        raise ValueError(f"{kode} ada portal tanpa pasangan")
    return jumlah


if __name__ == "__main__":
    meja = json.loads(Path(__file__).with_name("emplasemen.json").read_text("utf-8"))
    total = sum(cek(k, v) for k, v in meja.items())
    print(f"Lulus untuk {len(meja)} meja dan {total} pasangan jalur ganda")
