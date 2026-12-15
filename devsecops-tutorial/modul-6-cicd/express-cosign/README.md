# express-cosign: app Express ringkas untuk latihan cosign

App Node.js (Express 5) yang paling ringkas, untuk berlatih membina imej, menolak ke Harbor dan menandatanganinya dengan cosign tanpa bergantung pada app lab (Modul 6, Makmal 6.2 Langkah 7). Langkah penuh ada dalam README Modul 6.

| Fail | Guna |
|---|---|
| `server.js` | `GET /` (mesej JSON) dan `GET /health` pada port 3000 |
| `healthcheck.js` | Dipanggil oleh `HEALTHCHECK` (imej alpine tiada curl) |
| `package.json`, `package-lock.json` | Kebergantungan (express sahaja), `npm start` |
| `Dockerfile` | `node:22-alpine`, `npm ci --omit=dev`, pengguna `node` (bukan root), `EXPOSE 3000` |
| `.dockerignore`, `.gitignore` | Kecualikan `node_modules` dan `cosign.key` |

Ringkasan (dari akar repo lab anda, tempat `cosign.key` dan `cosign.pub` berada):

```bash
cp -r ~/um-devsecops/devsecops-tutorial/modul-6-cicd/express-cosign .
P=peserta03   # nombor anda
IMG=harbor.lab.test/$P/express-cosign:1.0
docker buildx build --provenance=false --sbom=false --load -t $IMG express-cosign
docker push $IMG
D=$(docker buildx imagetools inspect --format '{{.Manifest.Digest}}' $IMG)
REF=${IMG%:*}@$D
cosign sign --key cosign.key --yes --new-bundle-format=false --use-signing-config=false "$REF"
cosign verify --key cosign.pub "$REF" | head -c 300; echo
```
