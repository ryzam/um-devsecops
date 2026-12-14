# Modul 5: DAST

**Hari 3, 2:00 hingga 5:00 petang**

Dalam modul ini anda akan:

1. Faham beza DAST dan SAST, dan beza antara imbasan **pasif** dan **aktif**.
2. Menjalankan **ZAP** (Zed Attack Proxy, dahulu dikenali sebagai OWASP ZAP) dalam tiga mod (baseline, imbasan aktif ringan, dan API) terhadap app anda yang sedang berjalan.
3. Membandingkan hasil DAST dengan SAST dan threat model, termasuk apa yang DAST **terlepas**.
4. Membaiki XSS, path traversal, open redirect, header keselamatan (dan CSRF pada Laravel), kemudian mengesahkan dengan imbasan semula.
5. Menetapkan **quality gate** DAST melalui exit code dan fail konfigurasi.

> Prasyarat: [Modul 4](../modul-4-container-iac/README.md) siap; `alat.sh` terkini (fungsi `zap` membawa had memori dan volume `zap-home`) dan add-on ZAP disediakan ([Persediaan 3](../00-persediaan/README.md#sediakan-add-on-zap-sekali-5-minit)). Imej `aspnet-app:latest` atau `laravel-app:latest` daripada Modul 0 masih ada (ia mengandungi kod asal yang vulnerable). Jika anda terlupa langkah sebelum ini atau persekitaran sudah hilang, mulakan dengan [Mula dari awal (pilihan)](#mula-dari-awal-pilihan).

> **Amaran.** Jangan sekali-kali menjalankan imbasan aktif terhadap sistem yang bukan milik anda tanpa kebenaran bertulis. Imbasan aktif menghantar muatan serangan sebenar dan boleh mengubah data, menyebabkan ralat atau menjatuhkan app. Lakukan hanya terhadap app ujian.

## Mula dari awal (pilihan)

**Untuk siapa.** Modul 5 boleh berlaku beberapa minggu selepas Modul 4. Dalam tempoh itu anda mungkin terlupa langkah sebelum ini, atau persekitaran sudah hilang: Docker Desktop dimulakan semula atau dipasang semula, imej dipadam (`docker system prune -a`), atau `alat.sh` dan fail modul sudah lama. Bahagian ini mengumpul **semua** yang Modul 5 perlukan daripada Persediaan dan Modul 0 hingga 4, supaya anda boleh bermula di sini.

**Jika persekitaran anda masih utuh**, jalankan **Semakan pantas** sahaja. Jika semua baris `OK`, langkau ke [Teori ringkas](#teori-ringkas). Jika ada baris `TIADA`, lakukan hanya langkah yang disebut pada baris itu, mengikut turutan nombor.

> Lakukan bahagian ini **sebelum** sesi bermula jika boleh: Langkah 3 dan 4 memuat turun imej besar dan membina app, dan jadual di bawah mengandaikan persekitaran sudah sedia.

### Semakan pantas

Buka terminal **Ubuntu (WSL2)** sebagai pengguna biasa anda (bukan `wsl -u root`), dan jalankan blok untuk trek anda:

<div class="trk trk-a" markdown="1">

```bash
cd ~/devsecops-lab 2>/dev/null || echo "TIADA: folder ~/devsecops-lab (Langkah 2: beritahu instruktur)"
docker version --format 'OK: Docker {{.Server.Version}}' 2>/dev/null || echo "TIADA: Docker tidak menjawab (Langkah 1)"
test -d ~/um-devsecops && echo "OK: bahan tutorial ~/um-devsecops" || echo "TIADA: ~/um-devsecops (Langkah 2)"
test -f ~/devsecops-lab/alat.sh && echo "OK: alat.sh" || echo "TIADA: alat.sh (Langkah 3)"
docker image inspect ghcr.io/zaproxy/zaproxy:2.17.0 >/dev/null 2>&1 && echo "OK: imej ZAP" || echo "TIADA: imej ZAP (Langkah 3)"
docker run --rm -v zap-home:/home/zap/.ZAP --entrypoint ls ghcr.io/zaproxy/zaproxy:2.17.0 /home/zap/.ZAP/plugin 2>/dev/null | grep -q pscanrulesBeta && echo "OK: add-on ZAP" || echo "TIADA: add-on ZAP dalam volume zap-home (Langkah 3)"
docker image inspect aspnet-app:latest >/dev/null 2>&1 && echo "OK: imej aspnet-app:latest" || echo "TIADA: imej aspnet-app:latest (Langkah 4)"
grep -qs pelan.html ~/devsecops-lab/zap-plan.yaml && test -f ~/devsecops-lab/ringkas-zap.py && test -f ~/devsecops-lab/aspnet-dast.patch && test -f ~/devsecops-lab/laravel-dast.patch && echo "OK: fail ZAP dan tampalan DAST dalam repo lab" || echo "TIADA: fail ZAP/tampalan DAST terkini (Langkah 3: git pull)"
git apply --check -R ~/um-devsecops/devsecops-tutorial/modul-2-sast/aspnet-sast.patch 2>/dev/null && echo "OK: tampalan SAST Modul 2" || echo "TIADA: tampalan SAST Modul 2 (Langkah 5)"
```

</div>

<div class="trk trk-b" markdown="1">

```bash
cd ~/devsecops-lab 2>/dev/null || echo "TIADA: folder ~/devsecops-lab (Langkah 2: beritahu instruktur)"
docker version --format 'OK: Docker {{.Server.Version}}' 2>/dev/null || echo "TIADA: Docker tidak menjawab (Langkah 1)"
test -d ~/um-devsecops && echo "OK: bahan tutorial ~/um-devsecops" || echo "TIADA: ~/um-devsecops (Langkah 2)"
test -f ~/devsecops-lab/alat.sh && echo "OK: alat.sh" || echo "TIADA: alat.sh (Langkah 3)"
docker image inspect ghcr.io/zaproxy/zaproxy:2.17.0 >/dev/null 2>&1 && echo "OK: imej ZAP" || echo "TIADA: imej ZAP (Langkah 3)"
docker run --rm -v zap-home:/home/zap/.ZAP --entrypoint ls ghcr.io/zaproxy/zaproxy:2.17.0 /home/zap/.ZAP/plugin 2>/dev/null | grep -q pscanrulesBeta && echo "OK: add-on ZAP" || echo "TIADA: add-on ZAP dalam volume zap-home (Langkah 3)"
docker image inspect laravel-app:latest >/dev/null 2>&1 && echo "OK: imej laravel-app:latest" || echo "TIADA: imej laravel-app:latest (Langkah 4)"
grep -qs pelan.html ~/devsecops-lab/zap-plan.yaml && test -f ~/devsecops-lab/ringkas-zap.py && test -f ~/devsecops-lab/aspnet-dast.patch && test -f ~/devsecops-lab/laravel-dast.patch && echo "OK: fail ZAP dan tampalan DAST dalam repo lab" || echo "TIADA: fail ZAP/tampalan DAST terkini (Langkah 3: git pull)"
git apply --check -R ~/um-devsecops/devsecops-tutorial/modul-2-sast/laravel-sast.patch 2>/dev/null && echo "OK: tampalan SAST Modul 2" || echo "TIADA: tampalan SAST Modul 2 (Langkah 5)"
```

</div>

Baris terakhir menyemak sama ada pembaikan SAST Makmal 2.5 (fail ganti atau tampalan, hasilnya sama) sudah ada dalam kod anda (`-R` bermaksud "bolehkah tampalan ini diundur"). Jika `~/um-devsecops` tiada, baris itu juga memberi `TIADA`: lakukan Langkah 2 dahulu, kemudian semak semula.

| Modul 5 perlukan | Asal | Langkah di bawah |
|---|---|---|
| Terminal Ubuntu dan Docker berjalan | [Persediaan 1](../00-persediaan/README.md#1-wsl2-dan-docker-desktop) | 1 |
| Bahan tutorial `~/um-devsecops` terkini, dan repo lab `~/devsecops-lab` (kerja anda, mesti masih ada) | [Persediaan 2](../00-persediaan/README.md#2-repo-lab-dan-bahan-tutorial) | 2 |
| `alat.sh` terkini, imej ZAP dan add-on ZAP, `python3`, `zap-plan.yaml` dan `ringkas-zap.py` (daripada repo lab) | [Persediaan 3](../00-persediaan/README.md#3-alat-imbasan-melalui-docker) | 3 |
| Imej `aspnet-app:latest` atau `laravel-app:latest` dengan kod asal yang vulnerable (Makmal 5.1 hingga 5.5) | [Makmal 0.2](../modul-0-pengenalan/README.md#makmal-0-2-jalankan-app-lab) | 4 |
| Pembaikan SAST dalam kod (tampalan DAST Makmal 5.6 dibina di atasnya) | [Makmal 2.5](../modul-2-sast/README.md#makmal-2-5-baiki-dan-sahkan) | 5 |

### Langkah 1: terminal Ubuntu dan Docker

Mulakan **Docker Desktop** di Windows dan tunggu sehingga enjinnya berjalan. Masuk ke Ubuntu (aplikasi **Ubuntu** dari menu Start, atau `wsl -d Ubuntu` dalam PowerShell), kemudian:

```bash
cd ~
whoami
docker run --rm hello-world
```

`whoami` mesti nama pengguna Linux anda (bukan `root`), dan `hello-world` mesti mencetak `Hello from Docker!`. Jika `docker` memberi `command not found` atau `Cannot connect to the Docker daemon`, hidupkan semula integrasi WSL dalam Docker Desktop (**Settings → Resources → WSL integration → Ubuntu**), seperti dalam [Persediaan 1](../00-persediaan/README.md#1-wsl2-dan-docker-desktop).

### Langkah 2: bahan tutorial dan repo lab

**Bahan tutorial.** Jika `~/um-devsecops` sudah ada, tarik versi terkini; jika tiada, klon semula:

```bash
cd ~/um-devsecops && git pull
```

```bash
cd ~
git clone https://github.com/ryzam/um-devsecops.git
```

**Repo lab.** **Jangan** klon semula `~/devsecops-lab` dan jangan jalankan `git pull` sesuka hati di dalamnya (Langkah 3 menarik fail modul dengan arahan khusus): folder itu ialah kerja anda daripada Modul 1 hingga 4, dan semua langkah di bawah bergantung padanya. Sahkan ia masih ada:

```bash
cd ~/devsecops-lab
git log --oneline | head -3
git status --short
```

`git log` mesti menunjukkan sejarah repo (sekurang-kurangnya tiga commit), dan `git status` menunjukkan fail yang anda ubah tetapi belum di-commit (contohnya tampalan Modul 2). Jika folder itu sudah tiada atau `git log` memberi `not a git repository`, **berhenti dan beritahu instruktur** sebelum meneruskan.

### Langkah 3: alat.sh, imej ZAP, add-on ZAP dan fail modul

Salin `alat.sh` terkini (Modul 5 memerlukan fungsi `zap` yang mengehadkan memori dan menyimpan add-on dalam volume `zap-home`), muatkannya, tarik imej ZAP, dan sediakan add-on ZAP sekali (≈ 5 minit). Ini satu-satunya imej alat yang Modul 5 gunakan; imej `curlimages/curl` dalam makmal ditarik secara automatik.

```bash
cp ~/um-devsecops/devsecops-tutorial/00-persediaan/alat.sh ~/devsecops-lab/
cd ~/devsecops-lab
source alat.sh
docker pull ghcr.io/zaproxy/zaproxy:2.17.0
zap zap.sh -cmd -addonupdate -addoninstall pscanrulesBeta
python3 --version
```

`source alat.sh` mesti mencetak baris `alat.sh dimuatkan: ...`, dan `python3 --version` mesti mencetak nombor versi (diperlukan oleh `ringkas-zap.py`). Arahan `zap zap.sh ...` memuat turun add-on ZAP ke dalam volume `zap-home` supaya imbasan baseline dan API tidak perlu memuat turunnya semula setiap kali (lihat [Persediaan 3](../00-persediaan/README.md#sediakan-add-on-zap-sekali-5-minit)). Ingat: `source alat.sh` perlu diulang dalam **setiap** terminal baharu, dari folder `~/devsecops-lab`.

Tarik fail modul ini (`zap-plan.yaml`, `ringkas-zap.py`, `aspnet-dast.patch` dan `laravel-dast.patch`) daripada repo lab instruktur. Penerangan dan cara menangani ralat ada dalam [Makmal 5.1](#makmal-5-1-jalankan-app-pada-rangkaian-imbasan):

```bash
cd ~/devsecops-lab
git pull --no-rebase --no-edit github main
ls zap-plan.yaml ringkas-zap.py aspnet-dast.patch laravel-dast.patch
```

Gantikan `github` dengan nama remote yang menunjuk ke `github.com/ryzam/um-devsecops-lab` jika `git remote -v` menunjukkan nama lain (contohnya `upstream` atau `origin`).

### Langkah 4: imej app dengan kod asal

Makmal 5.1 hingga 5.5 mengimbas imej `:latest` daripada Makmal 0.2, yang mengandungi kod **asal yang vulnerable**. Jika imej itu hilang, bina semula. Kita bina daripada `git archive HEAD`, iaitu kod yang **sudah di-commit** sahaja: pembaikan SAST Makmal 2.5 tidak pernah di-commit, jadi imej ini tetap vulnerable walaupun folder kerja anda sudah dibaiki.

<div class="trk trk-a" markdown="1">

```bash
cd ~/devsecops-lab
rm -rf /tmp/kod-asal && mkdir -p /tmp/kod-asal
git archive HEAD aspnet-app | tar -x -C /tmp/kod-asal
docker buildx build --provenance=false --sbom=false --load -t aspnet-app:latest /tmp/kod-asal/aspnet-app
```

Binaan pertama ≈ 1 minit.

</div>

<div class="trk trk-b" markdown="1">

```bash
cd ~/devsecops-lab
rm -rf /tmp/kod-asal && mkdir -p /tmp/kod-asal
git archive HEAD laravel-app | tar -x -C /tmp/kod-asal
docker buildx build --provenance=false --sbom=false --load -t laravel-app:latest /tmp/kod-asal/laravel-app
```

Binaan pertama ≈ 2 minit kerana Composer memuat turun dependency.

</div>

> Jika anda pernah commit pembaikan SAST, `HEAD` sudah dibaiki dan imej ini tidak lagi vulnerable. Gantikan `HEAD` dengan `github/main` (remote instruktur yang dinamakan semula dalam Persediaan 4d; semak dengan `git remote -v` dan guna nama remote yang menunjuk ke `github.com/ryzam/um-devsecops-lab`), yang menunjuk ke kod asal.

### Langkah 5: pembaikan SAST Modul 2

Tampalan DAST dalam Makmal 5.6 **mengandaikan pembaikan SAST Makmal 2.5 sudah diterapkan**. Pada Trek A, tanpanya `git apply --check aspnet-dast.patch` gagal dengan `patch does not apply`. Pada Trek B tampalan DAST masih boleh diterapkan, tetapi jawapan jangkaan Makmal 5.6 mengandaikan SQL injection dan command injection sudah dibaiki. Lakukan langkah ini hanya jika Semakan pantas memberi `TIADA` untuk tampalan SAST. Sama seperti Makmal 2.5, gantikan fail dengan fail ganti:

<div class="trk trk-a" markdown="1">

```bash
cd ~/devsecops-lab
cp ~/um-devsecops/devsecops-tutorial/modul-2-sast/aspnet-Program-baiki.cs aspnet-app/Program.cs
git diff --stat
```

</div>

<div class="trk trk-b" markdown="1">

```bash
cd ~/devsecops-lab
cp ~/um-devsecops/devsecops-tutorial/modul-2-sast/laravel-web-baiki.php laravel-app/routes/web.php
git diff --stat
```

</div>

Fail ganti **menggantikan seluruh fail**. Jika anda pernah mengubah fail itu dengan pembaikan sendiri, simpan kerja anda dalam cawangan lain dahulu seperti dalam Makmal 2.5 (`git switch -c kerja-sendiri && git commit -am "kerja sendiri" && git switch -`). Selepas itu, jalankan semula baris terakhir Semakan pantas: ia mesti memberi `OK`.

**Yang Modul 5 tidak perlukan.** Pembuangan secret (Makmal 1.6), kenaikan versi pakej (Makmal 3.3), Dockerfile selamat (Makmal 4.3), Harbor, fail `hosts`, CA lab dan robot account tidak digunakan dalam modul ini. Kami menyemak bahawa pembaikan SAST dan tampalan DAST boleh diterapkan sama ada perubahan Modul 1, 3 dan 4 itu ada atau tidak.

### Semakan akhir

Jalankan semula **Semakan pantas** untuk trek anda. Semua baris mesti `OK`. Kemudian teruskan ke [Teori ringkas](#teori-ringkas) dan Makmal 5.1.

> Jika anda sudah menerapkan tampalan DAST (contohnya anda pernah memulakan Makmal 5.6), baris tampalan SAST boleh memberi `TIADA` pada Trek A kerana kedua-dua tampalan mengubah baris yang berdekatan. Semak `git diff --stat`: jika `Program.cs` sudah berubah, jangan terapkan tampalan SAST sekali lagi.

### Sebelum Modul 6

Modul 6 memerlukan lebih banyak daripada Modul 5. Jika anda bermula semula di sini, semak perkara ini sebelum Modul 6:

- CA lab dipercayai dan `docker login harbor.lab.test` berjaya: [Persediaan 4b dan 4c](../00-persediaan/README.md#4b-percayai-ca-lab).
- Imej `:selamat` anda ada di Harbor: [Makmal 4.3](../modul-4-container-iac/README.md#makmal-4-3-binaan-yang-lebih-selamat) dan [Makmal 4.4](../modul-4-container-iac/README.md#makmal-4-4-harbor).
- Robot account `ci` dan rahsianya: [Makmal 4.6](../modul-4-container-iac/README.md#makmal-4-6-robot-account-untuk-ci).
- Untuk GitLab CI: identiti Git, remote `origin` ke GitLab anda sendiri dan `github` ke repo instruktur: [Persediaan 4d](../00-persediaan/README.md#4d-hantar-repo-lab-ke-gitlab-anda).

---

## Jadual

| Masa | Aktiviti |
|---|---|
| 2:00 – 2:30 | Teori: DAST, mod ZAP, had |
| 2:30 – 3:15 | Makmal 5.1 dan 5.2: jalankan app, imbasan baseline |
| 3:15 – 3:30 | Rehat |
| 3:30 – 4:00 | Makmal 5.3 dan 5.4: imbasan aktif dan API |
| 4:00 – 4:45 | Makmal 5.5 dan 5.6: bandingkan, baiki, imbas semula |
| 4:45 – 5:00 | Makmal 5.7: quality gate dan semakan |

[Makmal 5.8](#makmal-5-8-pilihan-imbasan-lanjutan) (imbasan berautentikasi, tetapan imbasan, positif palsu dalam pelan) ialah makmal **pilihan** di luar jadual ini, kira-kira 30 minit.

---

## Teori ringkas

### DAST dan SAST

**DAST** (Dynamic Application Security Testing) menyerang app yang **sedang berjalan** dari luar seperti penyerang, tanpa melihat kod. Ia menemui masalah yang SAST tidak nampak: konfigurasi runtime (header, CORS), vulnerability yang bergantung pada cara pelayan sebenarnya menjawab, dan bukti bahawa sesuatu **boleh dieksploit**.

| | SAST | DAST |
|---|---|---|
| Melihat | Kod sumber | App yang berjalan |
| Bila | Awal, setiap commit | Lewat, perlu app berjalan |
| Menunjuk | Baris kod | URL dan parameter |
| Kekuatan | Pantas, tepat pada kod | Bukti eksploit, konfigurasi runtime |
| Kelemahan | Tidak nampak runtime | Hanya nampak apa yang ia **jumpa** (liputan) |

### IAST: di antara SAST dan DAST

**IAST** (Interactive Application Security Testing) memasang **ejen** di dalam app yang sedang berjalan, biasanya dalam persekitaran ujian atau QA. Ejen itu memerhati kod dari dalam semasa app digunakan: oleh ujian fungsi automatik, oleh penguji QA, atau oleh imbasan DAST. Apabila input daripada permintaan HTTP sampai ke tempat berbahaya (query SQL, arahan shell, laluan fail) tanpa dibersihkan, ejen melaporkannya bersama **URL permintaan dan baris kod** yang terlibat.

| | SAST | IAST | DAST |
|---|---|---|---|
| Melihat | Kod sumber | Kod yang sedang berjalan, dari dalam | App yang berjalan, dari luar |
| Perlu | Kod sumber | Ejen dalam app + trafik ujian | App yang boleh dicapai |
| Bila | Setiap commit | Semasa ujian fungsi atau QA | Selepas deploy ke persekitaran ujian |
| Menunjuk | Baris kod | URL **dan** baris kod | URL dan parameter |
| Positif palsu | Banyak (tiada konteks runtime) | Sedikit (aliran data sebenar diperhati) | Sederhana |
| Liputan | Semua kod | Hanya kod yang **dilalui** oleh ujian | Hanya halaman yang **dijumpai** |

Dalam pipeline, IAST duduk **di antara** SAST dan DAST: selepas kod dibina dan dijalankan dalam persekitaran ujian, serentak dengan ujian fungsi. Ia menggabungkan kekuatan kedua-duanya (bukti dari runtime, lokasi tepat dalam kod), tetapi mewarisi kelemahan liputan: laluan yang tidak diuji tidak diperiksa.

Jangan keliru dengan dua istilah yang hampir sama:

- **IaC** (*Infrastructure as Code*, Modul 4) ialah fail infrastruktur seperti Dockerfile dan Terraform, bukan jenis ujian.
- **RASP** (*Runtime Application Self-Protection*) menggunakan ejen yang serupa, tetapi di **produksi**, untuk **menyekat** serangan semasa ia berlaku. IAST hanya **melaporkan**, dalam persekitaran ujian.

**Kenapa bengkel ini tidak mempraktikkan IAST.** Ejen IAST dibina khusus untuk setiap bahasa dan runtime, dan kebanyakannya produk komersial yang memerlukan lesen dan pelayan pengurusan. Dua trek bengkel ini (ASP.NET Core dan Laravel) memerlukan dua ejen berbeza, dan liputannya bergantung pada suite ujian fungsi yang app lab tidak ada. Konsepnya penting supaya anda boleh menilai alat seperti ini di tempat kerja: tanya bahasa apa yang disokong, bagaimana ia disambung kepada ujian sedia ada, dan berapa banyak kod yang benar-benar dilalui oleh ujian anda.

### Pasif dan aktif

- **Pasif**: ZAP hanya **memerhati** permintaan dan jawapan biasa, dan menegur apa yang kelihatan (header tiada, cookie tanpa bendera). Selamat dan pantas, tetapi tidak menemui vulnerability yang perlu diserang untuk dilihat.
- **Aktif**: ZAP **menghantar muatan serangan** (cuba suntikan SQL, skrip, laluan `../`) dan memerhati reaksi. Ia menemui vulnerability sebenar tetapi lebih perlahan, boleh mengubah data, dan perlu dijalankan pada persekitaran ujian.

### Mod ZAP yang kita guna

| Mod | Arahan | Fungsi |
|---|---|---|
| Baseline | `zap-baseline.py` | Spider ringkas + imbasan pasif. Selamat untuk CI |
| Pelan aktif | `zap.sh -cmd -autorun pelan.yaml` | Spider + imbasan aktif, dikawal melalui fail YAML |
| API | `zap-api-scan.py -f openapi` | Menyerang titik akhir yang disenaraikan dalam dokumen OpenAPI |

ZAP juga ada `zap-full-scan.py` (imbasan aktif penuh). Dalam ujian kami ia memakai **hingga 4.4 GB RAM** kerana peraturan DOM XSS menggunakan pelayar tanpa kepala, dan ia mengambil masa lebih lama. Itu terlalu berat untuk laptop 8 GB, jadi kita guna **pelan aktif** yang mematikan peraturan DOM XSS (lihat `zap-plan.yaml` dalam **Fail modul**). Fungsi `zap` dalam `alat.sh` juga menghadkan kontena kepada 2 GB.

### Liputan: apa yang tidak dijumpai tidak diuji

DAST hanya menyerang halaman yang ia **jumpa**. Spider mengikut pautan; halaman yang tiada pautan, titik akhir API tanpa dokumentasi, dan halaman di sebalik log masuk mungkin tidak disentuh. Satu temuan "bersih" tidak bermakna app bersih; ia bermakna **apa yang ZAP capai** bersih.

---

## Makmal 5.1: Jalankan app pada rangkaian imbasan

**Tujuan.** ZAP berjalan dalam kontena dan mencapai app melalui nama. Kedua-duanya mesti berada dalam satu rangkaian Docker.

**Dapatkan fail modul daripada repo lab.** `zap-plan.yaml` (pelan imbasan aktif), `ringkas-zap.py` (meringkaskan laporan ZAP), dan tampalan DAST `aspnet-dast.patch` (Trek A) dan `laravel-dast.patch` (Trek B) untuk Makmal 5.6 kini ada dalam repo lab instruktur. Tarik ke dalam `~/devsecops-lab` anda; tiada lagi salinan dari `~/um-devsecops`:

```bash
cd ~/devsecops-lab
git remote -v
git pull --no-rebase --no-edit github main
ls zap-plan.yaml ringkas-zap.py aspnet-dast.patch laravel-dast.patch
```

- `github` ialah repo instruktur selepas Persediaan 4d. Jika `git remote -v` menunjukkan `github.com/ryzam/um-devsecops-lab` dengan nama lain (`upstream` daripada versi lama tutorial, atau `origin` jika anda tidak melakukan 4d), guna nama itu sebagai ganti `github`.
- Tarikan ini **hanya menambah fail baharu** (empat fail di atas); kod app tidak berubah. Perubahan anda yang belum di-commit (contohnya pembaikan SAST Modul 2) kekal, dan commit anda sendiri (contohnya Modul 1) digabung dengan commit instruktur melalui satu *merge commit* automatik.
- **`untracked working tree files would be overwritten by merge`**: anda pernah menyalin salah satu fail ini sendiri ke dalam folder ini (ralat menyenaraikan namanya). Alihkan salinan lama itu, kemudian ulang `git pull`: `mkdir -p ~/zap-lama && mv zap-plan.yaml ringkas-zap.py aspnet-dast.patch laravel-dast.patch ~/zap-lama/ 2>/dev/null`
- **`Author identity unknown`**: tetapkan identiti Git dahulu (Persediaan 4d, Langkah 1), kemudian ulang `git pull`.
- Jangan jalankan `git pull` pada repo lab untuk tujuan lain melainkan tutorial memintanya.

**Jalankan app pada rangkaian `dast`.**

<div class="trk trk-a" markdown="1">

```bash
source alat.sh
docker network create dast 2>/dev/null
docker rm -f kedai 2>/dev/null
docker run -d --name kedai --network dast -p 127.0.0.1:8080:8080 aspnet-app:latest
sleep 6
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "%{http_code}\n" http://kedai:8080/
```

</div>

<div class="trk trk-b" markdown="1">

```bash
source alat.sh
docker network create dast 2>/dev/null
docker rm -f kedai 2>/dev/null
docker run -d --name kedai --network dast -p 127.0.0.1:8080:8080 laravel-app:latest
sleep 10
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "%{http_code}\n" http://kedai:8080/
```

</div>

Jawapan `200` bermakna app boleh dicapai oleh kontena lain dalam rangkaian `dast`, melalui nama `kedai`. ZAP sentiasa menggunakan alamat ini (`http://kedai:8080`).

`-p 127.0.0.1:8080:8080` pula menerbitkan app ke laptop anda sahaja (bukan ke rangkaian luar), supaya anda boleh membukanya di pelayar Windows: <http://localhost:8080>. Kedua-dua trek menggunakan port hos **8080** dalam modul ini (Trek B menggunakan 8081 dalam Modul 0), supaya pautan dalam laporan ZAP sepadan (lihat Makmal 5.3). Jika `docker run` memberi `port is already allocated`, kontena lain sedang memakai port 8080: semak `docker ps` dan hentikannya dengan `docker rm -f <nama>`.

---

## Makmal 5.2: Imbasan baseline (pasif)

**Tujuan.** Lihat apa yang pasif sahaja temui.

```bash
zap zap-baseline.py -t http://kedai:8080 -J baseline.json -r baseline.html -I -m 1 -z -silent
python3 ringkas-zap.py zap-hasil/baseline.json
```

`-m 1` mengehadkan spider kepada 1 minit, `-I` bermaksud jangan gagalkan pada amaran, `-J` dan `-r` menulis laporan JSON dan HTML ke `zap-hasil/`. `-z -silent` menghalang ZAP memuat turun add-on setiap kali ia bermula; ia menggunakan add-on yang sudah disediakan dalam volume `zap-home`. Tanpanya, baseline mengambil kira-kira 5 minit, bukan setengah minit. Buka `zap-hasil/baseline.html` dalam pelayar untuk laporan penuh.

Soalan: adakah baseline menemui SQL injection atau XSS?

<details>
<summary>Jawapan jangkaan</summary>

<div class="trk trk-a" markdown="1">

**≈ 14 jenis isyarat**: 1 Tinggi (**Off-site Redirect**), 3 Sederhana (CSP tiada, anti-clickjacking tiada, anti-CSRF tiada) dan selebihnya Rendah/Maklumat. Tiada SQL injection, XSS atau command injection: kerana baseline tidak menyerang.
</div>

<div class="trk trk-b" markdown="1">

**15 jenis isyarat**, 0 Tinggi dan 3 Sederhana (CSP, anti-clickjacking, anti-CSRF). Tiada SQL injection, XSS atau command injection.
</div>

Baseline mengambil **kira-kira 35 saat**. Ia sesuai untuk CI kerana pantas dan selamat, tetapi ia **tidak menggantikan** imbasan aktif.
</details>

---

## Makmal 5.3: Imbasan aktif (pelan)

**Tujuan.** Serang app dengan sebenar-benarnya, dengan penggunaan memori yang terkawal.

`zap-plan.yaml` sudah ada dalam `~/devsecops-lab` (Makmal 5.1). Salin ke `zap-hasil/`, iaitu folder yang dibaca oleh kontena ZAP, dan jalankan:

```bash
cp zap-plan.yaml zap-hasil/
zap zap.sh -cmd -autorun /zap/wrk/zap-plan.yaml
python3 ringkas-zap.py zap-hasil/pelan.json
```

Pelan menulis dua laporan ke `zap-hasil/`: `pelan.json` (untuk `ringkas-zap.py`) dan `pelan.html` (laporan penuh, sama seperti `baseline.html` dalam Makmal 5.2). Buka laporan HTML dalam pelayar Windows anda dari terminal Ubuntu:

```bash
explorer.exe "$(wslpath -w zap-hasil/pelan.html)"
```

Laporan itu menyenaraikan setiap isyarat mengikut risiko, dengan URL, parameter, muatan serangan (*Attack*) dan bukti (*Evidence*) yang ZAP gunakan. `explorer.exe` mungkin memulangkan exit code `1` walaupun fail berjaya dibuka; abaikan. Pada Linux atau macOS, guna `xdg-open` atau `open`. Cara yang sama boleh membuka `zap-hasil/baseline.html`.

**Membuka pautan dalam laporan.** URL dalam laporan menggunakan `http://kedai:8080/...`, iaitu nama kontena dalam rangkaian Docker. Pelayar Windows tidak mengenali nama `kedai`, jadi mengklik pautan itu memberi ralat *site can't be reached*. Dua cara:

1. **Tukar `kedai` kepada `localhost`** dalam bar alamat. Contohnya `http://kedai:8080/search?q=...` menjadi `http://localhost:8080/search?q=...`. Ini berfungsi kerana app diterbitkan pada `127.0.0.1:8080` (Makmal 5.1).
2. **Petakan nama `kedai` dalam fail hosts Windows** (sekali, perlu PowerShell sebagai **Administrator**), supaya pautan boleh diklik terus:

```powershell
Add-Content -Path C:\Windows\System32\drivers\etc\hosts -Value "127.0.0.1 kedai"
```

Tutup dan buka semula pelayar selepas menukar fail hosts. Buang baris itu selepas bengkel jika tidak diperlukan lagi. ZAP tidak terkesan: ia berjalan dalam rangkaian Docker dan tetap mencapai `kedai:8080` melalui nama kontena.

> Pautan dengan muatan serangan (contohnya `<script>` dalam parameter) **akan** dijalankan oleh pelayar apabila dibuka. Itu cara yang baik untuk melihat XSS dengan mata sendiri, tetapi lakukan hanya terhadap app lab pada laptop anda.

> Jika `pelan.html` tiada, `zap-plan.yaml` dalam `zap-hasil/` mungkin salinan lama tanpa langkah laporan HTML. Pastikan anda sudah menarik fail terkini (`git pull` dalam Makmal 5.1; `grep -c pelan.html zap-plan.yaml` mesti memberi `1`), kemudian salin semula dengan `cp zap-plan.yaml zap-hasil/` dan jalankan pelan sekali lagi.

Buka `zap-plan.yaml` dan baca: satu **spider** (1 minit), imbasan pasif, satu **imbasan aktif** (had 4 minit) dengan peraturan DOM XSS dimatikan, dan dua laporan (JSON dan HTML). Perhatikan komen yang menerangkan **kenapa** peraturan dimatikan.

Sementara menunggu, buka terminal kedua dan lihat penggunaan memori: `docker stats --no-stream`.

<details>
<summary>Jawapan jangkaan</summary>

<div class="trk trk-a" markdown="1">

**≈ 24 jenis isyarat** dalam **≈ 90 saat**, memori puncak **≈ 0.8 GB**. Tinggi: XSS (pantulan dan tersimpan), SQL injection (`/login` dan `/search`), command injection (`/ping`, juga varian time-based), path traversal (`/download`), dan open redirect (`/redirect`). Sederhana: anti-CSRF tiada, CSP tiada, anti-clickjacking tiada, dan `Format String Error` pada `/redirect` (kemungkinan positif palsu; lihat Makmal 5.8C).
</div>

<div class="trk trk-b" markdown="1">

**≈ 23 jenis isyarat** dalam **≈ 100 saat**, memori puncak **≈ 0.8 GB**. Tinggi: XSS (pantulan dan tersimpan), SQL injection (`/login`, dan `/search` yang dilabel secara salah sebagai "Oracle" walaupun pangkalan datanya SQLite), command injection dan path traversal. Open redirect **tidak** dijumpai: tiada pautan ke `/redirect` dalam halaman dan tiada dokumen OpenAPI, jadi spider tidak tahu ia wujud.
</div>

Selebihnya Rendah/Maklumat. Add-on pemeriksaan pasif beta yang anda pasang dalam Persediaan 3 menambah beberapa jenis isyarat Rendah/Maklumat (contohnya header `Cross-Origin-*`); tanpa add-on itu, jumlahnya sekitar 18 (Trek A) dan 17 (Trek B).

Perhatikan juga isyarat **Time Based** command injection yang dilaporkan pada URL selain `/ping`. Itu kemungkinan besar positif palsu: muatan `sleep` memperlahankan app, dan ZAP tersalah anggap respons yang perlahan sebagai bukti. Sahkan sebelum percaya.
</details>

---

## Makmal 5.4: Imbasan API dan liputan

<div class="trk trk-a" markdown="1">

**Tujuan.** App anda menerbitkan dokumen OpenAPI. ZAP boleh menggunakannya untuk menyerang setiap titik akhir yang disenaraikan, termasuk yang tidak ada pautan.

```bash
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "dokumen OpenAPI: %{http_code}\n" http://kedai:8080/openapi/v1.json
zap zap-api-scan.py -t http://kedai:8080/openapi/v1.json -f openapi -O http://kedai:8080 -J api.json -I -T 3 -z -silent
python3 ringkas-zap.py zap-hasil/api.json
```

Bandingkan dengan Makmal 5.3: isyarat apa yang muncul di sini tetapi tidak di sana, dan sebaliknya?

<details>
<summary>Jawapan</summary>

Imbasan API selesai dalam **≈ 40 saat** dan menemui **20 jenis isyarat** (4 Tinggi): redirect (`/redirect`), command injection (`/ping`) dan SQL injection (`/search`). Ia **tidak** menemui XSS, SQL injection `/login` atau path traversal yang pelan aktif temui. Setiap mod menemui subset yang berbeza: gabungkan, jangan pilih satu.

Imbasan API juga menyebabkan `POST /guestbook` dan `POST /login` memberi ralat HTTP 500 (permintaan tanpa badan borang): satu lagi tanda bahawa app tidak mengendalikan input tidak sah dengan baik.
</details>

</div>

<div class="trk trk-b" markdown="1">

**Tujuan.** Memahami bahawa DAST hanya menyerang apa yang ia jumpa.

App Laravel anda tidak menerbitkan dokumen OpenAPI, jadi tiada imbasan API. Sebaliknya, bandingkan apa yang spider jumpa dengan apa yang sebenarnya wujud:

```bash
grep -oE "Route::(get|post)\('[^']+'" laravel-app/routes/web.php | sort -u
python3 - <<'EOF'
import json
d = json.load(open("zap-hasil/pelan.json"))
urls = sorted({i["uri"].split("?")[0].replace("http://kedai:8080", "") or "/" for s in d["site"] for a in s["alerts"] for i in a["instances"]})
print("URL dalam laporan ZAP:", urls)
EOF
```

<details>
<summary>Jawapan</summary>

Laluan seperti `/redirect`, `/admin`, `/api/users/{id}`, `/api/profile/{id}` dan `/api/import` wujud dalam kod tetapi **tiada dalam laporan** (atau tidak disentuh dengan teliti), kerana tiada pautan kepadanya dalam halaman. Pembaikan: sediakan senarai URL untuk spider, atau terbitkan dokumen OpenAPI, atau tambah pautan ke halaman ujian.
</details>

</div>

---

## Makmal 5.5: Bandingkan dan padankan

**Tujuan.** Menggabungkan semua yang anda tahu.

Isi jadual ini bagi **sekurang-kurangnya lapan** vulnerability daripada threat model Modul 0:

| Vulnerability | Semgrep (Modul 2) | ZAP (modul ini) | Hanya manual |
|---|---|---|---|
| SQL injection log masuk | | | |
| XSS tersimpan (guestbook) | | | |
| Command injection | | | |
| Path traversal | | | |
| Cookie sesi boleh dipalsukan | | | |
| IDOR `/api/users/{id}` | | | |

<details>
<summary>Jawapan</summary>

<div class="trk trk-a" markdown="1">

| Vulnerability | Semgrep | ZAP | Hanya manual |
|---|---|---|---|
| SQL injection log masuk | ✔ (`p/gitlab`) | ✔ (pelan, bukan API) | |
| XSS tersimpan | ✘ | ✔ | |
| Command injection | ✔ | ✔ | |
| Path traversal | ✘ | ✔ (pelan) | |
| Cookie sesi boleh dipalsukan | ✘ | ✘ | ✔ |
| IDOR | ✘ | ✘ | ✔ |
| Deserialization tidak selamat | ✔ | ✘ | |

</div>

<div class="trk trk-b" markdown="1">

| Vulnerability | Semgrep | ZAP | Hanya manual |
|---|---|---|---|
| SQL injection log masuk | ✘ | ✔ | |
| XSS tersimpan | ✘ | ✔ | |
| Command injection | ✔ | ✔ | |
| Path traversal | ✘ | ✔ | |
| Cookie sesi boleh dipalsukan | ✘ | ✘ | ✔ |
| IDOR, mass assignment | ✘ | ✘ | ✔ |
| Open redirect | ✘ | ✘ (tidak dijumpai) | ✔ |
| Deserialization tidak selamat | ✔ | ✘ | |

</div>

Corak jelas: **vulnerability logik** (kebenaran, IDOR, cookie) hanya ditemui oleh manusia. SAST dan DAST saling melengkapi, dan kedua-duanya meninggalkan jurang yang menuntut ujian manual dan semakan reka bentuk (threat model). Jadual penuh dengan alat interaktif ada di [Modul 7](../modul-7-hardening/README.md#rumusan-alat-mana-menangkap-apa).
</details>

---

## Makmal 5.6: Baiki dan imbas semula

**Tujuan.** Menutup vulnerability DAST dan mengesahkan dengan imbasan.

Tampalan DAST sudah ada dalam `~/devsecops-lab` (ditarik dalam Makmal 5.1: `aspnet-dast.patch` untuk Trek A, `laravel-dast.patch` untuk Trek B). Tampalan ini **mengandaikan tampalan SAST Modul 2 sudah diterapkan** (ia bina di atasnya). Jika anda menulis pembaikan sendiri, baca tampalan sebagai rujukan dan salin idea.

<div class="trk trk-a" markdown="1">

```bash
git apply --check aspnet-dast.patch && git apply aspnet-dast.patch
git diff --stat
```

Baca `git diff`. Pembaikan: **output encoding** (`WebUtility.HtmlEncode`) untuk XSS, **pengesahan laluan** (`GetFullPath` mesti bermula dengan folder `files`) untuk path traversal, **hanya redirect tempatan** untuk open redirect, **header keselamatan** (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`), CORS yang dihadkan, dan halaman pengecualian pembangunan hanya dalam mod Development.

</div>

<div class="trk trk-b" markdown="1">

```bash
git apply --check laravel-dast.patch && git apply laravel-dast.patch
git diff --stat
```

Baca `git diff`. Pembaikan: Blade **`{{ }}`** (dengan encoding) menggantikan `{!! !!}` untuk XSS, `basename()` untuk path traversal, **hanya redirect tempatan**, **token CSRF** dihidupkan semula (`@csrf` dalam borang, dan pengecualian hanya untuk `api/*`), middleware **header keselamatan**, dan bendera `HttpOnly` pada cookie sesi.

</div>

Bina semula, jalankan dan sahkan fungsi dahulu (ujian manual), kemudian imbas semula.

<div class="trk trk-a" markdown="1">

```bash
docker rm -f kedai 2>/dev/null
docker buildx build --provenance=false --sbom=false --load -t aspnet-app:dast aspnet-app
docker run -d --name kedai --network dast -p 127.0.0.1:8080:8080 aspnet-app:dast
sleep 6
docker run --rm --network dast curlimages/curl -s "http://kedai:8080/search?q=%3Cb%3E" | grep -o "&lt;b&gt;"
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "traversal: %{http_code}\n" "http://kedai:8080/download?file=../appsettings.json"
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "redirect luar: %{http_code}\n" "http://kedai:8080/redirect?url=https://example.org"
```

</div>

<div class="trk trk-b" markdown="1">

```bash
docker rm -f kedai 2>/dev/null
docker buildx build --provenance=false --sbom=false --load -t laravel-app:dast laravel-app
docker run -d --name kedai --network dast -p 127.0.0.1:8080:8080 laravel-app:dast
sleep 10
docker run --rm --network dast curlimages/curl -s "http://kedai:8080/search?q=%3Cb%3E" | grep -o "&lt;b&gt;"
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "traversal: %{http_code}\n" "http://kedai:8080/download?file=../.env"
docker run --rm --network dast curlimages/curl -s -o /dev/null -w "POST tanpa token CSRF: %{http_code}\n" -X POST http://kedai:8080/guestbook -d name=a -d message=b
```

</div>

Jangkaan: `&lt;b&gt;` (tag dienkod), `traversal: 404`, `redirect luar: 400` (Trek A), `POST tanpa token CSRF: 419` (Trek B). Kemudian imbas semula:

```bash
rm -f zap-hasil/pelan.json zap-hasil/pelan.html
zap zap.sh -cmd -autorun /zap/wrk/zap-plan.yaml
python3 ringkas-zap.py zap-hasil/pelan.json
```

<details>
<summary>Jawapan: apa yang kekal?</summary>

<div class="trk trk-a" markdown="1">

Isyarat jatuh daripada **≈ 24** kepada **≈ 12**, dan **tiada lagi isyarat Tinggi**. Yang kekal: **Absence of Anti-CSRF Tokens** (Sederhana; tampalan ini tidak menambah perlindungan CSRF, itu kerja tambahan anda), amaran CSP tentang arahan tanpa *fallback*, dan beberapa Maklumat/Rendah (termasuk header `Cross-Origin-*`).
</div>

<div class="trk trk-b" markdown="1">

Isyarat jatuh daripada **≈ 23** kepada **≈ 13**, dan **tiada lagi isyarat Tinggi atau anti-CSRF**. Yang kekal: amaran CSP tentang arahan tanpa *fallback*, cookie `Laravel` sendiri tanpa `HttpOnly`, `X-Powered-By` yang didedahkan oleh pelayan PHP terbina dalam, dan beberapa Maklumat/Rendah (termasuk header `Cross-Origin-*`).
</div>

Ingat: pelan aktif menyerang apa yang ia jumpa. Vulnerability logik (cookie palsu, IDOR) **masih ada** kerana ia tidak ditampal dan tidak pernah dikesan.
</details>

Hentikan: `docker rm -f kedai`.

---

## Makmal 5.7: Quality gate DAST

**Tujuan.** Menjadikan baseline sebagai pintu dalam CI.

ZAP memulangkan exit code: `0` lulus, `1` ada **FAIL**, `2` ada **WARN** tanpa FAIL, `3` ralat. Secara lalai kebanyakan isyarat ialah WARN. Tanpa `-I`, baseline memberi `2` bila ada amaran:

```bash
zap zap-baseline.py -t http://kedai:8080 -m 1 -z -silent > /dev/null; echo "exit=$?"
```

Untuk menggagalkan pipeline bagi peraturan tertentu, jadikan ia **FAIL** melalui fail konfigurasi (format: ID peraturan, tindakan, komen, dipisahkan tab). Letak dalam `zap-hasil/`:

```bash
printf "10020\tFAIL\t(Anti-clickjacking)\n10038\tFAIL\t(CSP tiada)\n" > zap-hasil/zap-baseline.conf
zap zap-baseline.py -t http://kedai:8080 -c zap-baseline.conf -m 1 -z -silent > /dev/null; echo "exit=$?"
```

Jawapan jangkaan: `exit=2` pada arahan pertama, `exit=1` pada yang kedua (apabila app belum ditampal). Selepas tampalan Makmal 5.6, peraturan-peraturan itu lulus kerana header sudah ada.

Pendekatan yang praktikal: mulakan dengan beberapa peraturan penting sebagai FAIL, kekalkan selebihnya sebagai WARN, dan **ketatkan** dari masa ke masa. Menetapkan semua sebagai FAIL pada hari pertama hanya menjadikan pasukan mengabaikan pipeline.

---

## Makmal 5.8 (pilihan): Imbasan lanjutan

**Di luar jadual teras.** Lakukan jika masa berbaki, atau selepas bengkel. Makmal ini menggunakan app asal yang vulnerable (`:latest`), sama seperti Makmal 5.3, dan tiga fail pelan baharu dalam repo lab.

**Tujuan.** Melangkaui pelan asas Makmal 5.3: (A) imbas sebagai pengguna yang log masuk, (B) laraskan kekuatan, ambang, kelajuan dan skop imbasan aktif, dan (C) simpan keputusan positif palsu dalam pelan supaya ia tidak muncul semula.

**Persediaan.** Tarik fail pelan baharu (`zap-plan-auth.yaml`, `zap-plan-tetapan.yaml`, `zap-plan-tapis.yaml` dan `ringkas-zap.py` yang dikemas kini) dan jalankan app asal pada rangkaian `dast`:

```bash
cd ~/devsecops-lab
source alat.sh
git pull --no-rebase --no-edit github main
ls zap-plan-auth.yaml zap-plan-tetapan.yaml zap-plan-tapis.yaml
```

Gantikan `github` dengan nama remote yang menunjuk ke `github.com/ryzam/um-devsecops-lab` jika `git remote -v` menunjukkan nama lain (contohnya `upstream` atau `origin`). Jika `git pull` memberi `untracked working tree files would be overwritten`, ikut nota yang sama dalam Makmal 5.1. Kemudian jalankan app asal seperti Makmal 5.1 (blok trek anda, dengan imej `:latest`). Simpan hasil Makmal 5.3 anda (`zap-hasil/pelan.json`) sebagai bandingan.

> Jalankan semula `docker rm -f kedai` dan `docker run ...` (Makmal 5.1) sebelum **setiap** imbasan dalam makmal ini. Imbasan aktif menulis ratusan entri ke buku pelawat, dan app yang sudah "kotor" menjadikan perbandingan tidak adil.

### Makmal 5.8A: imbasan berautentikasi

Kebanyakan app sebenar menyembunyikan fungsi di sebalik log masuk. Tanpa log masuk, ZAP hanya melihat halaman awam: `/admin` memberi `Akses ditolak`. Buka `zap-plan-auth.yaml` dan baca bahagian `authentication`, `sessionManagement` dan `users`:

| Bahagian | Nilai | Maksud |
|---|---|---|
| `method: form` | `loginRequestUrl`, `loginRequestBody` | ZAP menghantar borang `/login` dengan `{%username%}` dan `{%password%}` digantikan |
| `verification: poll` | `pollUrl: /admin`, `loggedInRegex: "Panel admin"` | ZAP meminta `/admin` secara berkala; teks `Panel admin` bermakna masih log masuk, `Akses ditolak` bermakna perlu log masuk semula |
| `sessionManagement: cookie` | | Sesi dibawa oleh cookie `session` yang app tetapkan selepas log masuk |
| `users` | `admin` / `admin123` | Akaun palsu app lab. Dalam projek sebenar, guna akaun ujian khas, bukan akaun admin produksi |
| `user: admin` pada `spider` dan `activeScan` | | Kedua-dua job berjalan sebagai pengguna itu |
| `tests` pada `spider` | `stats.auth.success >= 1` | **Bukti** bahawa log masuk berjaya |

```bash
cp zap-plan-auth.yaml zap-hasil/
zap zap.sh -cmd -autorun /zap/wrk/zap-plan-auth.yaml | grep -E "test of|time taken"
python3 ringkas-zap.py zap-hasil/auth.json
explorer.exe "$(wslpath -w zap-hasil/auth.html)"
```

Semak dahulu dua baris `test of type stats passed`. Jika baris itu `failed: log masuk berjaya [0 < 1]`, ZAP **tidak** log masuk, dan seluruh imbasan sebenarnya imbasan tanpa log masuk walaupun pelan menyebut `user: admin`. Inilah kesilapan paling lazim dengan imbasan berautentikasi: ia gagal secara senyap.

Soalan: berbanding `pelan.json` Makmal 5.3, apa yang berubah? Adakah imbasan berautentikasi menemui vulnerability baharu dalam app ini?

<details>
<summary>Jawapan (hasil ujian kami)</summary>

Dalam ujian kami (Docker pada Linux, 4 CPU), kedua-dua baris `test of type stats passed` muncul pada kedua-dua trek: `log masuk berjaya [1 >= 1]` dan `tiada log masuk gagal [0 == 0]`.

<div class="trk trk-a" markdown="1">

**26 jenis isyarat** berbanding 24 dalam `pelan.json`, imbasan aktif ≈ 40 saat. Bilangan Tinggi **sama** (9). Isyarat baharu cuma `Cookie No HttpOnly Flag` dan `Cookie without SameSite Attribute` pada `/login`, iaitu cookie sesi yang hanya dihantar selepas log masuk berjaya.
</div>

<div class="trk trk-b" markdown="1">

**23 jenis isyarat**, sama seperti `pelan.json`, imbasan aktif ≈ 55 saat. Bilangan Tinggi **sama** (7). Perubahan utama: lebih banyak contoh `Session Management Response Identified`, termasuk pada `/admin`.
</div>

Jadi, dalam app lab ini imbasan berautentikasi **tidak** menemui vulnerability baharu: halaman `/admin` hanya memaparkan teks, tanpa borang atau parameter untuk diserang. Pengajaran sebenar makmal ini ialah **ujian `stats.auth.success`**: tanpanya anda tidak dapat membezakan "tiada vulnerability di sebalik log masuk" daripada "ZAP tidak pernah log masuk". Dalam app sebenar, sebahagian besar fungsi berada di sebalik log masuk, dan perbezaannya jauh lebih besar.

Bilangan anda mungkin berbeza sedikit. Bandingkan dengan `pelan.json` anda sendiri, bukan dengan nombor di atas.

</details>

### Makmal 5.8B: tetapan imbasan

Buka `zap-plan-tetapan.yaml`. Nilai bertanda `UBAH` mengawal imbasan aktif:

| Tetapan | Pilihan | Kesan |
|---|---|---|
| `defaultStrength` | Low, Medium, High, Insane | Bilangan muatan serangan yang dicuba bagi setiap peraturan. Lebih tinggi: lebih teliti, lebih lama, lebih banyak permintaan |
| `defaultThreshold` | Low, Medium, High | Kepekaan melaporkan. Low: lebih banyak isyarat (termasuk positif palsu); High: hanya yang paling yakin |
| `threadPerHost` | nombor | Permintaan serentak ke app. Lebih tinggi: lebih pantas, tetapi membebankan app dan boleh menghasilkan positif palsu berasaskan masa |
| `maxScanDurationInMins` | minit | Had masa keseluruhan. Imbasan berhenti walaupun belum selesai |
| `excludePaths` | regex URL | URL yang tidak disentuh langsung, contohnya `/logout` (memutuskan sesi) atau `/delete` (memadam data) |

Jalankan tiga kali, dengan app baharu setiap kali (`docker rm -f kedai` dan `docker run` Makmal 5.1). Selepas setiap larian, simpan salinan laporan dan kira entri buku pelawat:

```bash
cp zap-plan-tetapan.yaml zap-hasil/
zap zap.sh -cmd -autorun /zap/wrk/zap-plan-tetapan.yaml | grep "time taken"
python3 ringkas-zap.py zap-hasil/tetapan.json | tail -2
docker run --rm --network dast curlimages/curl -s http://kedai:8080/guestbook | grep -o "<li" | wc -l
```

1. **Low**: jalankan fail seperti asal (`defaultStrength: Low`). Salin hasil: `cp zap-hasil/tetapan.json zap-hasil/tetapan-low.json`.
2. **High**: tukar `defaultStrength: High` dan `defaultThreshold: Low`, jalankan semula. Salin ke `tetapan-high.json`.
3. **Kecualikan buku pelawat**: kembalikan `defaultStrength: Medium` dan `defaultThreshold: Medium`, buang tanda `#` pada dua baris `excludePaths`, jalankan semula. Salin ke `tetapan-kecuali.json`.

Ingat: `zap-plan-tetapan.yaml` mesti disalin semula ke `zap-hasil/` selepas setiap perubahan.

Bandingkan masa (`activeScan finished, time taken`), bilangan isyarat Tinggi, dan entri buku pelawat. Isyarat Tinggi mana yang hilang pada Low? Apa yang anda korbankan dengan mengecualikan buku pelawat?

<details>
<summary>Jawapan (hasil ujian kami)</summary>

Dalam ujian kami (Docker pada Linux, 4 CPU, `threadPerHost: 2`):

| Larian | Trek A: masa, jenis, Tinggi, entri buku pelawat | Trek B: masa, jenis, Tinggi, entri buku pelawat |
|---|---|---|
| Makmal 5.3 (`pelan.json`, Medium) | 0:39, 24, 9, ≈ 430 | 0:51, 23, 7, ≈ 410 |
| 1. Low | 1:19, 23, **8**, ≈ 260 | 1:07, 23, 7, ≈ 250 |
| 2. High, ambang Low | 1:19, 24, 9, ≈ 580 | 1:13, 23, 7, ≈ 580 |
| 3. Medium, kecualikan buku pelawat | 1:09, 23, **8**, **1** | 1:03, 20, **6**, **1** |

Apa yang kami perhatikan:

- **Low** menghantar kira-kira separuh muatan (entri buku pelawat ≈ 260 berbanding ≈ 580 pada High). Trek A terlepas `SQL Injection - SQLite` pada `/search`: muatan yang diperlukan tidak dicuba pada kekuatan Low. Trek B tidak terlepas apa-apa isyarat Tinggi dalam ujian kami.
- **High** tidak menemui apa-apa yang baharu dalam app kecil ini, tetapi menulis dua kali ganda data sampah ke buku pelawat. Ambang Low juga tidak menambah isyarat.
- **Masa** hampir sama antara Low dan High di sini. Yang lebih mempengaruhi masa ialah `threadPerHost`: pelan Makmal 5.3 tidak menetapkannya, jadi ZAP menggunakan nilai lalai yang lebih tinggi dan selesai lebih cepat walaupun pada kekuatan Medium. Dalam app besar, kekuatan juga memberi kesan besar kepada masa.
- **Kecualikan buku pelawat** memastikan tiada data ditulis (hanya entri asal kekal), tetapi anda **kehilangan** `Cross Site Scripting (Persistent)`, vulnerability yang hanya wujud di `/guestbook`. Pada Trek B, isyarat CSRF dan `Big Redirect Detected` pada borang itu juga hilang. Mengecualikan URL bermakna URL itu **tidak diuji langsung**, jadi kecualikan hanya URL yang benar-benar merosakkan (padam data, log keluar, hantar e-mel), dan uji URL itu dengan cara lain.

Bilangan dan masa anda akan berbeza mengikut laptop. Yang penting ialah arah perubahan antara tiga larian.

</details>

### Makmal 5.8C: simpan keputusan positif palsu dalam pelan

Dalam Makmal 5.3 anda menemui isyarat yang kemungkinan besar positif palsu. Menandanya secara manual dalam UI ZAP setiap kali tidak praktikal, terutamanya dalam CI. Job `alertFilter` dalam Automation Framework menyimpan keputusan itu **dalam pelan**, bersama komen yang menerangkan kenapa, supaya ia boleh disemak dalam git seperti kod.

Buka `zap-plan-tapis.yaml` dan baca job `alertFilter` pada permulaan:

- `ruleId: 90037` (Remote OS Command Injection, Time Based) ditanda `False Positive` pada semua URL **kecuali** `/ping`. Regex `http://kedai:8080/(?!ping).*` menggunakan *negative lookahead*: ia sepadan dengan apa sahaja selepas `/` yang tidak bermula dengan `ping`. Isyarat sebenar pada `/ping` kekal.
- `ruleId: 30002` (Format String Error) ditanda `False Positive` pada `/redirect` sahaja.
- Setiap penapis ada `context: kedai`. Ini penting: penapis **tanpa** `context` ialah penapis global yang disimpan dalam volume `zap-home` dan akan diam-diam menapis **semua** imbasan seterusnya, termasuk Makmal 5.3. `deleteGlobalAlerts: true` membuang penapis global lama jika ada.

```bash
cp zap-plan-tapis.yaml zap-hasil/
zap zap.sh -cmd -autorun /zap/wrk/zap-plan-tapis.yaml | grep "time taken"
python3 ringkas-zap.py zap-hasil/tapis.json
```

`ringkas-zap.py` yang dikemas kini tidak mengira isyarat yang ditanda positif palsu, dan menyenaraikannya pada baris terakhir. Dalam `tapis.html`, isyarat itu masih kelihatan dengan keyakinan **False Positive**, jadi keputusan anda kekal boleh diaudit.

<details>
<summary>Jawapan (hasil ujian kami)</summary>

Dalam ujian kami:

<div class="trk trk-a" markdown="1">

`Format String Error` pada `/redirect` disenaraikan sebagai positif palsu dan tidak dikira: **23 jenis, Tinggi 9, Sederhana 3** (berbanding 24, 9, 4 dalam `pelan.json`). Isyarat Time Based dalam ujian kami hanya muncul pada `/ping`, jadi penapis `90037` tidak menanda apa-apa; ia kekal dalam pelan sebagai perlindungan jika isyarat palsu muncul pada larian lain.
</div>

<div class="trk trk-b" markdown="1">

Isyarat `Remote OS Command Injection (Time Based)` pada URL selain `/ping` ditanda positif palsu. Isyarat sebenar pada `/ping` **kekal** sebagai Tinggi: **23 jenis, Tinggi 7, Sederhana 3**.
</div>

Perhatikan juga: bilangan isyarat Time Based palsu **berubah antara larian** (dalam ujian kami, antara 0 dan 4 URL tambahan pada Trek B), kerana ia bergantung pada berapa perlahan app semasa diserang. Inilah sebabnya penapis dalam pelan lebih baik daripada menanda secara manual: ia menangkap isyarat palsu itu setiap kali, di mana pun ia muncul, tanpa menyembunyikan `/ping`.

</details>

> **Peraturan menanda positif palsu.** Sahkan dahulu secara manual (contohnya cuba muatan sendiri dengan `curl`), tulis **sebab** dalam komen, dan hadkan penapis sesempit mungkin (peraturan + URL). Penapis yang terlalu luas, seperti semua `90037` pada semua URL, akan menyembunyikan vulnerability sebenar pada `/ping`.

Hentikan: `docker rm -f kedai`.

## Senarai semak Modul 5

- [ ] Saya menjalankan baseline, imbasan aktif (pelan) dan (Trek A) imbasan API, dan tahu apa yang setiap satu temui
- [ ] Saya faham kenapa `zap-full-scan` tidak digunakan pada laptop 8 GB, dan apa yang dilakukan pelan
- [ ] Saya menyenaraikan vulnerability yang SAST temui, DAST temui, dan hanya ujian manual temui
- [ ] Saya menerapkan tampalan DAST, mengesahkan fungsi, dan imbasan semula tiada isyarat Tinggi
- [ ] Saya boleh menggagalkan pipeline melalui exit code dan fail konfigurasi ZAP
- [ ] Saya faham bahawa DAST hanya menguji apa yang ia jumpa
- [ ] Saya boleh menerangkan beza SAST, IAST dan DAST, dan di mana IAST duduk dalam pipeline
- [ ] (Pilihan, Makmal 5.8) Saya boleh mengesahkan imbasan berautentikasi benar-benar log masuk, melaraskan tetapan imbasan aktif, dan menanda positif palsu dalam pelan

## Rujukan

- ZAP (dahulu OWASP ZAP): <https://www.zaproxy.org/docs/>
- ZAP Automation Framework: <https://www.zaproxy.org/docs/automate/automation-framework/>
- OWASP Top 10: <https://owasp.org/Top10/>
