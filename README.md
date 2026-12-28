# CryptoLab

Şifreleri kırarak öğreten, tamamen tarayıcıda çalışan laboratuvar. Sezar, Vigenère, Enigma, AES ve RSA labları aynı beş adımı izler: Dene, Kır, Güçlendir, Matematik, Görev.

```bash
npm install
npm run dev      # geliştirme sunucusu
npm test         # kripto çekirdeğinin testleri
npm run build    # dist/ klasörüne statik site
```

## Yapı

- `src/crypto/` arayüzden bağımsız algoritmalar, saldırılar ve testleri
- `src/labs/` her lab için bir dosya
- `src/math/` matematik anlatımları (`content.ts`), hesaplayıcılar ve metindeki sayıları denetleyen testler
- `src/ui/` ortak parçalar: alfabe şeridi, grafik, görev formu
- `src/catalog.ts` labların listesi. Yeni lab eklemek için bileşeni yazıp buraya bir kayıt, `src/math/` içine de anlatımını ekle.

Buradaki AES ve RSA kodu öğretmek içindir. Gerçek veriyi korumak için WebCrypto gibi denetlenmiş kütüphaneleri kullan.
