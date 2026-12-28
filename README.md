<div align="center">

<img src="docs/logo.png" width="96" alt="CryptoLab logosu">

# CryptoLab

**Şifreleri kırarak öğreten etkileşimli laboratuvar**

Sezar'dan RSA'ya beş şifre: önce kullan, sonra kır, ardından onu ayakta tutan matematiği gör.

[**Siteyi aç →**](https://sifre-atolyesi.vercel.app)

![React 19](https://img.shields.io/badge/React-19-00a355?logo=react&logoColor=white) ![TypeScript 7](https://img.shields.io/badge/TypeScript-7-00a355?logo=typescript&logoColor=white) ![Vite 8](https://img.shields.io/badge/Vite-8-00a355?logo=vite&logoColor=white) ![Vitest](https://img.shields.io/badge/test-Vitest-00a355?logo=vitest&logoColor=white)

</div>

![CryptoLab açılış ekranı: Sezar şifresi doğru anahtarla çözülmüş](docs/ana-sayfa.png)

## Neden CryptoLab?

Şifreleme çoğu zaman yalnızca formüllerle anlatılır ve bir şifrenin **neden** kırıldığı havada kalır. CryptoLab sırayı tersine çevirir: şifreye önce sen saldırırsın, zayıflığını kendi elinle bulursun, matematiği ondan sonra gelir.

Kurulum, hesap ya da sunucu gerekmez. Bütün hesaplar tarayıcında yapılır.

## Beş lab

| Lab | Yıl | Fikir | Zayıf nokta |
| --- | --- | --- | --- |
| [**Sezar**](https://sifre-atolyesi.vercel.app/#/sezar/dene) | MÖ 50 | Her harfi aynı miktarda kaydır | Yalnızca 28 anahtar var, hepsi denenir |
| [**Vigenère**](https://sifre-atolyesi.vercel.app/#/vigenere/dene) | 1553 | Kaydırmayı bir anahtar kelimeyle değiştir | Anahtar tekrar eder ve iz bırakır |
| [**Enigma**](https://sifre-atolyesi.vercel.app/#/enigma/dene) | 1923 | Her tuşta dönen rotorlar kullan | Hiçbir harf kendisine dönüşemez |
| [**AES**](https://sifre-atolyesi.vercel.app/#/aes/dene) | 2001 | 16 baytlık blokları on tur karıştır | Algoritma sağlam, yanlış kip (ECB) deseni sızdırır |
| [**RSA**](https://sifre-atolyesi.vercel.app/#/rsa/dene) | 1977 | Kilidi dağıt, anahtarı sakla | Küçük ya da birbirine yakın asallar bulunur |

RSA, AES'ten eski olduğu halde sonda. Çözdüğü sorunu, yani anahtarı karşı tarafa ulaştırmayı, önce yaşaman gerekiyor.

## Her labda aynı beş adım

1. **Dene:** Kendi mesajını şifrele, nasıl değiştiğini izle.
2. **Kır:** Anahtarı bilmeden şifreye saldır.
3. **Güçlendir:** Açığı kapat ve neyin işe yaradığını gör.
4. **Matematik:** Formülleri, algoritmaları ve ispatları oku, kendi sayılarınla hesapla.
5. **Görev:** Öğrendiklerinle gizli bir mesajı ya da sonucu ortaya çıkar.

## Ekranlar

| | |
| --- | --- |
| ![Vigenère harf tekrarı grafiği](docs/vigenere.png) | ![Enigma rotorlarında akımın yolu](docs/enigma.png) |
| **Vigenère:** yükselen çubuk anahtarın uzunluğunu ele verir | **Enigma:** akımın rotorlardan geçişi tuş tuş izlenir |
| ![ECB kipinde sızan resim](docs/aes.png) | ![RSA hesaplayıcısı](docs/rsa.png) |
| **AES:** ECB kipinde resim, anahtar olmadan seçilir | **RSA:** kendi asallarınla adım adım anahtar üretimi |

## Uygulanan saldırılar

- **Kaba kuvvet:** Sezar'ın bütün anahtarlarını dener, Türkçeye en çok benzeyeni seçer.
- **Çakışma indeksi ve harf sıklığı:** Vigenère anahtarının önce uzunluğunu, sonra harflerini bulur.
- **Tahmini kelime (crib):** Enigma'da 60 rotor sırası × 17.576 başlangıç = 1.054.560 ayarı tarar.
- **Blok tekrarı:** ECB ile şifrelenmiş bir resmin desenini anahtarsız çıkarır.
- **Deneme bölmesi ve Fermat yöntemi:** RSA modülünü çarpanlarına ayırır.

RSA labının özeti:

```math
n = p \cdot q \qquad e \cdot d \equiv 1 \pmod{\varphi(n)} \qquad c = m^e \bmod n \qquad m = c^d \bmod n
```

## Kurulum

Node.js 20.19+ ya da 22.12+ gerekir.

```bash
git clone https://github.com/eneskavakk/cryptolab.git
cd cryptolab
npm install
npm run dev
```

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm test` | Testleri çalıştırır |
| `npm run build` | Tip denetimi yapar, statik siteyi `dist/` klasörüne derler |
| `npm run preview` | Derlenen siteyi yerelde açar |

## Proje yapısı

```text
src/
├── crypto/      Algoritmalar, saldırılar ve testleri (arayüzden bağımsız)
├── labs/        Her lab için bir dosya
├── math/        Matematik anlatımları, hesaplayıcılar ve testleri
├── ui/          Ortak parçalar: alfabe şeridi, grafik, görev formu
└── catalog.ts   Labların listesi
```

**Yeni lab eklemek için:** bileşeni `src/labs/` içine yaz, `src/catalog.ts` dosyasına kaydını ekle, anlatımını `src/math/content.ts` dosyasına koy.

## Doğruluk

Testler yalnızca kodun çalıştığını değil, sonuçların doğru olduğunu da denetler:

- AES, FIPS-197 standardındaki örnekle ve Node.js `crypto` modülüyle karşılaştırılır.
- Enigma, bilinen bir örnekle ve rotorların çift adımıyla sınanır.
- Saldırıların örnek şifreleri gerçekten kırdığı kontrol edilir.
- Matematik anlatımındaki formüller ve sayılar yeniden hesaplanır.

> [!WARNING]
> Buradaki AES ve RSA kodu öğretmek içindir. Gerçek veriyi korumak için WebCrypto gibi denetlenmiş kütüphaneleri kullan.

## Ekip

- **Mehmet Enes Kavak:** [GitHub](https://github.com/eneskavakk) · [LinkedIn](https://www.linkedin.com/in/eneskavakk/)
- **Doğukan Keser:** [LinkedIn](https://www.linkedin.com/in/do%C4%9Fukan-keser-1920b1259/)

Manisa Celal Bayar Üniversitesi, Manisa Teknik Bilimler MYO'da *Bilgisayar Bilimleri için Ayrık Matematik* dersi kapsamında hazırlandı.
