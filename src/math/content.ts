/**
 * Labların matematik anlatımı. Biçim: boş satır paragraf ayırır, $...$ satır içi ve $$...$$ ayrı satırda formül,
 * "1. " algoritma adımı, "- " madde, "> " ispat. Buradaki sayılar math.test.ts içinde hesaplanarak denetlenir.
 */
export interface Section {
  title: string
  body: string
}
const r = String.raw

export const MATH: Record<string, Section[]> = {
  sezar: [
    {
      title: 'Harfler sayı, alfabe çember',
      body: r`
Alfabedeki her harfe sırasını veririz: $A=0,\ B=1,\ \dots,\ Z=28$. Türk alfabesinde 29 harf olduğu için hesaplar **mod 29** yapılır. Sona gelince başa dönülür; tıpkı saatte 12'den sonra 1'in gelmesi gibi.

İki tam sayı 29'a bölündüğünde aynı kalanı veriyorsa birbirine denktir:

$$a \equiv b \pmod{29} \iff 29 \mid (a-b)$$

Kalanların kümesini $\mathbb{Z}_{29}=\{0,1,\dots,28\}$ ile gösteririz.`,
    },
    {
      title: 'Şifreleme ve çözme fonksiyonları',
      body: r`
Anahtar $k\in\mathbb{Z}_{29}$, açık harf $x$, şifreli harf $y$ olsun:

$$E_k(x) = (x + k) \bmod 29 \qquad D_k(y) = (y - k) \bmod 29$$

Çözmenin her zaman doğru harfi geri verdiğini göstermek gerekir.

> $D_k(E_k(x)) \equiv (x+k)-k \equiv x \pmod{29}$. Hem $x$ hem sonuç 0 ile 28 arasında olduğundan denklik eşitliğe dönüşür.`,
    },
    {
      title: 'Algoritma',
      body: r`
1. Metni büyük harfe çevir, anahtar $k$ değerini seç.
2. Sıradaki karakter alfabede değilse (boşluk, noktalama) olduğu gibi yaz.
3. Alfabedeyse sırasını bul: $x$.
4. $y = (x+k) \bmod 29$ hesapla, $y$ numaralı harfi yaz.
5. Metin bitene kadar 2. adıma dön. Çözmek için aynı algoritmayı $-k$ ile çalıştır.

Her harf için bir toplama yapılır. Metin $n$ harfliyse süre $O(n)$ olur.`,
    },
    {
      title: 'İki kez şifrelemek neden işe yaramaz',
      body: r`
Mesajı önce $a$, sonra $b$ ile kaydırdığını düşün:

$$E_b(E_a(x)) = (x+a+b) \bmod 29 = E_{a+b}(x)$$

Sonuç yine tek bir Sezar şifresidir. Matematikçiler buna kapalılık der: kaydırmalar toplama işlemi altında bir **grup** oluşturur, bu yüzden üst üste bindirmek yeni bir şey üretmez. Saldırganın denemesi gereken anahtar sayısı da artmaz.`,
    },
    {
      title: 'Kaba kuvvet',
      body: r`
$k=0$ metni değiştirmez, geriye 28 anahtar kalır. Güvenliği bit cinsinden yazmak için ikinin kaçıncı kuvveti olduğuna bakarız:

$$\log_2 28 \approx 4{,}81 \text{ bit}$$

Karşılaştırmak için: AES-128'in anahtar uzayı $2^{128}$'dir. Her ek bit, denenecek anahtar sayısını ikiye katlar.`,
    },
    {
      title: 'Doğru anahtarı bilgisayar nasıl tanır',
      body: r`
28 sonuçtan hangisinin Türkçe olduğunu gözle görürsün. Bilgisayar ise bunu olasılıkla ölçer. Türkçede $i$ numaralı harfin görülme oranı $p_i$, şifreli metinde $j$ numaralı harfin sayısı $c_j$ olsun. Anahtar $k$ ise açık metindeki $i$, şifreli metinde $i+k$ olarak görünür. Harfleri bağımsız sayarsak metnin olasılığı şudur:

$$P(\text{metin} \mid k) = \prod_{i=0}^{28} p_i^{\,c_{i+k}}$$

Çok küçük sayıları çarpmamak için logaritma alırız. Logaritma artan bir fonksiyon olduğundan en büyük değerin yeri değişmez:

$$S(k) = \sum_{i=0}^{28} c_{i+k}\,\ln p_i \qquad \hat{k} = \arg\max_k S(k)$$

"Kır" adımındaki çubuklar bu $S(k)$ puanını gösterir.`,
    },
    {
      title: 'Neden doğru anahtar en yüksek puanı alır',
      body: r`
Uzun bir metinde harf oranları $p_i$ değerlerine yaklaşır. Yanlış anahtar, puanı kaymış bir dağılım $q_i$ ile hesaplamak demektir. Gibbs eşitsizliği, kaymış olanın kazanamayacağını söyler:

$$\sum_i p_i \ln q_i \;\le\; \sum_i p_i \ln p_i$$

> Her $t>0$ için $\ln t \le t-1$ olduğunu kullan. $t = q_i/p_i$ yazarsak
> $$\sum_i p_i \ln\frac{q_i}{p_i} \le \sum_i p_i\left(\frac{q_i}{p_i}-1\right) = \sum_i q_i - \sum_i p_i = 1-1 = 0.$$
> Eşitlik yalnızca her $i$ için $q_i=p_i$ iken olur.

Türkçenin harf dağılımı kaydırılınca kendisiyle çakışmaz, bu yüzden uzun metinde tek kazanan doğru anahtardır. Çok kısa metinlerde oranlar oturmadığı için yöntem yanılabilir.`,
    },
    {
      title: 'Alfabeyi karıştırmak yeter mi',
      body: r`
Kaydırmak yerine alfabeyi tümüyle karıştırırsak anahtar sayısı

$$29! \approx 8{,}84\times10^{30} \approx 2^{102{,}8}$$

olur ve kaba kuvvet imkânsızlaşır. Ama şifre yine kırılır. Karıştırma birebir bir eşlemedir: her harfin sayısı aynı kalır, yalnızca adı değişir. Türkçede en sık harf A ise, şifreli metindeki en sık harf büyük olasılıkla A'nın karşılığıdır. **Büyük anahtar uzayı gereklidir, ama yeterli değildir.**`,
    },
  ],

  vigenere: [
    {
      title: 'Tanım',
      body: r`
Anahtar artık tek sayı değil, $m$ harfli bir kelimedir: $K=(k_0,k_1,\dots,k_{m-1})$. Mesajın $i$ numaralı harfi, anahtarın $i \bmod m$ numaralı harfi kadar kayar:

$$y_i = (x_i + k_{i \bmod m}) \bmod 29 \qquad x_i = (y_i - k_{i \bmod m}) \bmod 29$$

Aynı açık harf farklı konumlarda farklı harflere dönüştüğü için basit harf sayımı işlemez. Anahtar uzayı $29^m$ olur; 5 harfli bir kelimede $29^5 = 20.511.149 \approx 2^{24{,}3}$.`,
    },
    {
      title: 'Algoritma',
      body: r`
1. Anahtar kelimeyi sayılara çevir, sayacı $i=0$ yap.
2. Sıradaki karakter harf değilse aynen yaz, sayacı değiştirme.
3. Harfse $y = (x + k_{i \bmod m}) \bmod 29$ hesapla ve yaz.
4. $i$ değerini bir artır, metin bitene kadar 2. adıma dön.

Süre yine $O(n)$ olur. Çözmek için toplama yerine çıkarma yapılır.`,
    },
    {
      title: 'Zayıf nokta: sütunlar',
      body: r`
Şifreli metni $m$ sütuna böl. Aynı sütundaki harflerin konumları $m$ modunda denktir, yani hepsi **aynı** $k_j$ kadar kaymıştır. Her sütun tek başına bir Sezar şifresidir.

Bu yüzden $m$ bilinirse anahtarı bütün olarak denemek gerekmez. Sütunlar ayrı ayrı çözülür:

$$\underbrace{29 \cdot 29 \cdots 29}_{m \text{ kez}} = 29^m \quad\longrightarrow\quad 29 + 29 + \dots + 29 = 29\,m$$

5 harfli anahtar için 20,5 milyon deneme 145 denemeye iner. Geriye tek soru kalır: $m$ kaç?`,
    },
    {
      title: 'Çakışma indeksi',
      body: r`
William Friedman'ın 1920'lerde bulduğu ölçü şunu sorar: metinden rastgele iki harf çekersem aynı olma olasılıkları nedir? $n$ harfli metinde $i$ numaralı harften $c_i$ tane varsa, aynı harfli çiftlerin bütün çiftlere oranı:

$$\mathrm{IC} = \frac{\sum_i \binom{c_i}{2}}{\binom{n}{2}} = \frac{\sum_{i} c_i(c_i-1)}{n(n-1)}$$

Uzun metinde bu değer $\sum_i p_i^2$ toplamına yaklaşır. Labdaki harf tablosuyla Türkçe için yaklaşık $0{,}060$ çıkar. Bütün harfler eşit olasılıklı olsaydı $1/29 \approx 0{,}034$ olurdu.

**Kaydırmak IC'yi değiştirmez.**

> Kaydırılmış dağılım $q_i = p_{i-k}$ olur. $\sum_i p_{i-k}^2$, $\sum_i p_i^2$ ile aynı terimlerin farklı sırada toplanmasıdır.`,
    },
    {
      title: 'Yanlış uzunluk neden düşük çıkar',
      body: r`
Uzunluğu yanlış tahmin edersen aynı sütuna farklı kaydırmalı harfler karışır. Aralarındaki kaydırma farkı $d$ ise iki harfin eşit olma olasılığı $\sum_i p_i\,p_{i+d}$ olur. Cauchy-Schwarz eşitsizliği bunun daha büyük olamayacağını garanti eder:

$$\sum_i p_i\,p_{i+d} \;\le\; \sqrt{\sum_i p_i^2}\,\sqrt{\sum_i p_{i+d}^2} \;=\; \sum_i p_i^2$$

Doğru $m$ değerinde sütunlar saf Sezar olur ve IC $0{,}060$ dolayına sıçrar. $2m, 3m, \dots$ uzunluklarında da sıçrar, çünkü o sütunlar da saftır. Bu yüzden yüksek çıkanların en küçüğü seçilir.`,
    },
    {
      title: 'Saldırı algoritması',
      body: r`
1. Şifreli metnin yalnızca harflerini al.
2. Her $L = 1, 2, \dots, L_{\max}$ için metni $L$ sütuna böl ve sütunların IC ortalamasını hesapla.
3. En yüksek ortalamanın en az %85'ine ulaşan en küçük $L$ değerini anahtar uzunluğu say.
4. Her sütun için Sezar labındaki $S(k)$ puanını 29 kaydırmada hesapla, en yükseğini seç.
5. Seçilen kaydırmaları yan yana koy: anahtar kelime ortaya çıkar.

2. adım $O(L_{\max}\cdot n)$, 4. adım sütun başına $29\times29$ işlemdir. %85 eşiği kuramsal bir sabit değil, bu uygulamada denenerek seçilmiş bir ayardır.`,
    },
    {
      title: "Kasiski'nin yolu",
      body: r`
1863'te Friedrich Kasiski aynı sonuca sayım yapmadan, tekrarlara bakarak ulaştı. Metinde aynı kelime iki yerde geçiyorsa ve aradaki uzaklık $m$ ile bölünüyorsa, şifreli hali de aynı olur.

> Konumlar $i$ ve $j$, $x_i = x_j$ ve $m \mid (j-i)$ olsun. O zaman $i \bmod m = j \bmod m$, dolayısıyla $y_i = x_i + k_{i \bmod m} = x_j + k_{j \bmod m} = y_j$.

Şifreli metinde tekrar eden parçaların arasındaki uzaklıklar bu yüzden çoğunlukla $m$'nin katıdır. Uzaklıklar 15, 25 ve 40 ise ortak bölen $\gcd(15,25,40)=5$ güçlü bir adaydır. Tesadüfi tekrarlar olabileceğinden birkaç uzaklığa birlikte bakılır.`,
    },
    {
      title: 'Kırılamaz sınır: tek kullanımlık şerit',
      body: r`
Anahtar mesaj kadar uzun, tümüyle rastgele ve yalnızca bir kez kullanılmış olsun. Claude Shannon bunun **kusursuz gizlilik** sağladığını ispatladı: şifreli metni görmek, mesaj hakkında hiçbir bilgi vermez.

$$P(X=x \mid Y=y) = P(X=x)$$

> Her $x$ ve $y$ için $y$'yi üreten tek bir anahtar vardır: $k=y-x$. Anahtar düzgün dağıldığından $P(Y=y\mid X=x) = 29^{-n}$, yani $x$'e bağlı değildir. Bütün $x$'ler üzerinden ortalama alınca $P(Y=y)=29^{-n}$ çıkar. Bayes kuralıyla
> $$P(X=x\mid Y=y) = \frac{P(Y=y\mid X=x)\,P(X=x)}{P(Y=y)} = P(X=x).$$

Şerit iki kez kullanılırsa ispat çöker. İki şifreli metnin farkında anahtar kaybolur: $y_i - y'_i \equiv x_i - x'_i \pmod{29}$.`,
    },
  ],

  enigma: [
    {
      title: 'Makine bir permütasyondur',
      body: r`
Her tuşa basışta makine 26 harfi 26 harfe birebir eşler. Böyle eşlemelere **permütasyon** denir. Makinenin her parçası ayrı bir permütasyondur ve akımın sırayla geçmesi, bunların bileşkesini almak demektir.

- $S$: kablo panosu. Kabloyla bağlı harfleri takas eder.
- $R$: bir rotorun iç kablolaması.
- $U$: yansıtıcı. 26 harfi 13 çifte ayırır ve her çifti takas eder.`,
    },
    {
      title: 'Dönen rotor',
      body: r`
$C(x) = (x+1) \bmod 26$ bir adımlık kaydırma olsun. Rotor $p$ adım dönünce akım önce $p$ ilerideki kabloya girer, çıkışta da $p$ geri kayar:

$$R^{(p)} = C^{-p}\, R\, C^{p} \qquad R^{(p)}(x) = \big(R(x+p) - p\big) \bmod 26$$

Bu yapıya **eşlenik** denir. Rotorun kabloları değişmez, ama her konumda başka bir permütasyon elde edilir.`,
    },
    {
      title: 'Tam denklem',
      body: r`
Akım panodan, sağ, orta ve sol rotordan geçer, yansıtıcıdan döner ve aynı yolu tersten izler. Gidiş yolunun tamamına $A = R_{\text{sol}}\,R_{\text{orta}}\,R_{\text{sag}}\,S$ dersek (sağdaki önce uygulanır):

$$E = A^{-1}\, U\, A$$

Makinenin hem kullanışlılığı hem de çöküşü bu kısa denklemde saklıdır.`,
    },
    {
      title: 'Şifreleme ve çözme neden aynı işlem',
      body: r`
Aynı ayardaki ikinci makineye şifreli metni yazmak, mesajı geri verir: $E(E(x)) = x$.

> Yansıtıcı çiftleri takas ettiğinden iki kez uygulanınca hiçbir şey değişmez: $U^2 = 1$. O halde
> $$E^2 = A^{-1}U\,(A\,A^{-1})\,U A = A^{-1}U^2A = A^{-1}A = 1.$$`,
    },
    {
      title: 'Ölümcül kusur: harf kendisine dönüşemez',
      body: r`
Hiçbir ayarda $E(x)=x$ olamaz.

> Tersini varsay: $A^{-1}UA(x) = x$. İki tarafa $A$ uygula: $U(A(x)) = A(x)$. Demek ki yansıtıcı $A(x)$ harfini kendisine götürüyor. Oysa $U$ her harfi **başka** bir harfle takas eder. Çelişki.

Yansıtıcı operatörün işini kolaylaştırmak için kondu. Aynı parça, saldırgana hesap yapmadan yanlış tahminleri eleme gücü verdi.`,
    },
    {
      title: 'Adım algoritması',
      body: r`
Harf şifrelenmeden **önce** rotorlar döner:

1. Orta rotor çentiğindeyse sol ve orta rotoru bir adım döndür.
2. Değilse ve sağ rotor çentiğindeyse orta rotoru bir adım döndür.
3. Sağ rotoru her durumda bir adım döndür.
4. Harfi $E = A^{-1}UA$ ile dönüştür, lambayı yak.

1. adımda orta rotorun da dönmesine **çift adım** denir. Bu yüzden dizi $26^3 = 17.576$ değil, $26 \cdot 25 \cdot 26 = 16.900$ harfte bir tekrar eder.`,
    },
    {
      title: 'Anahtar sayısı',
      body: r`
Beş rotordan üçü sırayla seçilir: $5\cdot4\cdot3 = 60$. Başlangıç konumu: $26^3 = 17.576$. Panoya $n$ kablo takmanın yol sayısı:

$$\frac{26!}{(26-2n)!\;n!\;2^n}$$

> Kabloların uçlarına sırayla harf seçmek $26!/(26-2n)!$ yoldan olur. Kabloların sırası önemsizdir, $n!$'e böleriz. Her kablonun iki ucu yer değiştirebilir, $2^n$'e böleriz.

$n=10$ için $150.738.274.937.250$ çıkar. Hepsinin çarpımı:

$$60 \cdot 17.576 \cdot 150.738.274.937.250 \approx 1{,}59\times10^{20} \approx 2^{67}$$

Bu sayının neredeyse tamamı panodan gelir. Birazdan görüleceği gibi pano, matematiksel olarak en zayıf halkadır.`,
    },
    {
      title: 'Tahmini kelimeyle saldırı',
      body: r`
Mesajda geçtiğini düşündüğün $L$ harfli bir kelime olsun. Yanlış bir konumda harflerden hiçbirinin çakışmama olasılığı, şifreli harfler rastgele sayılırsa:

$$\left(\frac{25}{26}\right)^{L} \qquad L=11 \Rightarrow \approx 0{,}65$$

Yani konumların yaklaşık üçte biri hesap yapmadan elenir. "Kır" adımında 85 konumdan 57'si kalıyor: $57/85 \approx 0{,}67$. Kalanlar için:

1. 60 rotor sırasından birini seç.
2. Bu sıranın 17.576 konumunun her biri için 26 harfin karşılığını tabloya yaz.
3. Her başlangıçta, kalan her konum için kelimeyi harf harf karşılaştır. İlk uyuşmazlıkta bırak.
4. Bütün harfler tutarsa ayar bulundu. Tutmazsa sıradaki rotor sırasına geç.

Yanlış bir ayarın 11 harfi tesadüfen tutturma olasılığı yaklaşık $26^{-11}$'dir. Beklenen yanlış alarm sayısı yok denecek kadar azdır:

$$\frac{60\cdot17.576\cdot57}{26^{11}} \approx 1{,}6\times10^{-8}$$

Bu labdaki arama pano boşken çalışır.`,
    },
    {
      title: 'Pano nasıl aşıldı',
      body: r`
Polonyalı matematikçi Marian Rejewski 1932'de panonun ardını görmenin yolunu buldu. Aynı günün mesajlarından, iki farklı konumdaki permütasyonun çarpımını ($E_1E_4$ gibi) elde edebiliyordu. Panosuz makineyi $E'$ ile gösterirsek $E = S^{-1}E'S$ olur ve çarpımda aradaki panolar yok olur:

$$E_1E_4 = S^{-1}E'_1\,(S\,S^{-1})\,E'_4\,S = S^{-1}\,(E'_1E'_4)\,S$$

Eşlenik almak bir permütasyonun **döngü uzunluklarını değiştirmez**.

> $T$ permütasyonunda $a \to b$ ise $S^{-1}TS$ permütasyonunda $S^{-1}(a) \to S^{-1}(b)$ olur. Döngüdeki harflerin adı değişir, döngünün uzunluğu aynı kalır.

Döngü uzunlukları yalnızca rotorlara bağlıdır. 150 trilyonluk pano çarpanı denklemden düşer; o günkü üç rotorla geriye $6 \cdot 17.576 = 105.456$ durum kalır. Bu kadarı elle kataloglanabildi. Turing ve Welchman'ın Bombe makinesi de tahmini kelimeyle kurulan döngülerden benzer biçimde yararlandı.`,
    },
  ],

  aes: [
    {
      title: 'Bayt bir polinomdur',
      body: r`
AES baytlarla sıradan sayılar gibi hesap yapmaz. Her baytı, katsayıları 0 ya da 1 olan bir polinom sayar:

$$\mathtt{57}_{16} = 01010111_2 \;\longleftrightarrow\; x^6+x^4+x^2+x+1$$

Toplama, katsayıları mod 2 toplamaktır; bu da **XOR** demektir. Her elemanın toplama göre tersi kendisidir: $a \oplus a = 0$.

Çarpmada derece 7'yi aşabilir. Bu yüzden sonuç, çarpanlarına ayrılamayan sabit bir polinoma bölünür ve kalan alınır:

$$m(x) = x^8+x^4+x^3+x+1$$

Ortaya çıkan 256 elemanlı yapıya $\mathrm{GF}(2^8)$ denir. $m(x)$ indirgenemez olduğu için burası bir **cisimdir**: sıfır dışındaki her elemanın çarpmaya göre tersi vardır. Asal modüllü sayılarda olan özelliğin polinomlardaki karşılığıdır.`,
    },
    {
      title: 'Çarpma algoritması',
      body: r`
$x$ ile çarpmak biti sola kaydırmaktır. En üst bit taşarsa $m(x)$ çıkarılır, yani $\mathtt{1b}$ ile XOR yapılır. Her çarpma buna indirgenir:

1. Sonucu $r=0$ yap.
2. $b$'nin en alt biti 1 ise $r = r \oplus a$.
3. $a$'yı bir bit sola kaydır. Taşan bit 1 ise $a = a \oplus \mathtt{1b}$.
4. $b$'yi bir bit sağa kaydır. $b$ sıfır olana kadar 2. adıma dön.

Standarttaki örnek: $\mathtt{57} \cdot \mathtt{83} = \mathtt{c1}$. Yukarıdaki hesaplayıcıda adımlarını izleyebilirsin.

Ters eleman için sıfır dışındaki 255 elemanın bir grup oluşturduğunu kullanırız. Lagrange teoremine göre $a^{255}=1$, dolayısıyla:

$$a^{-1} = a^{254}$$`,
    },
    {
      title: 'SubBytes: doğrusallığı kırmak',
      body: r`
Her bayt önce $\mathrm{GF}(2^8)$'deki tersiyle değiştirilir (0 yerinde kalır), sonra bitleri karıştırılır:

$$b'_i = b_i \oplus b_{i+4} \oplus b_{i+5} \oplus b_{i+6} \oplus b_{i+7} \oplus c_i \qquad c = \mathtt{63}$$

İndisler mod 8 alınır. Örnek: $\mathtt{53}^{-1} = \mathtt{ca}$ ve $S(\mathtt{53}) = \mathtt{ed}$.

Bu adım AES'in tek doğrusal olmayan parçasıdır ve onsuz şifre çöker. Bütün adımlar doğrusal olsaydı, sabit bir anahtar için $E(P) = M P \oplus v$ yazılabilirdi. Saldırgan bilinen birkaç mesajdan $M$ ve $v$'yi doğrusal denklem çözerek bulur, anahtara gerek duymazdı.

Ters alma işlemi özellikle seçildi. Girişteki belirli bir fark, belirli bir çıkış farkına en çok $4/256 = 2^{-6}$ olasılıkla dönüşür.`,
    },
    {
      title: 'ShiftRows ve MixColumns: yaymak',
      body: r`
16 bayt $4\times4$ bir tabloya sütun sütun yazılır. ShiftRows $i$ numaralı satırı $i$ adım sola kaydırır, böylece bir sütunun baytları dört ayrı sütuna dağılır. MixColumns ise her sütunu sabit bir matrisle çarpar:

$$\begin{pmatrix} s'_0\\ s'_1\\ s'_2\\ s'_3 \end{pmatrix} = \begin{pmatrix} 2&3&1&1\\ 1&2&3&1\\ 1&1&2&3\\ 3&1&1&2 \end{pmatrix} \begin{pmatrix} s_0\\ s_1\\ s_2\\ s_3 \end{pmatrix}$$

Çarpmalar $\mathrm{GF}(2^8)$'de, toplamalar XOR'dur. Örnek: $(\mathtt{db},\mathtt{13},\mathtt{53},\mathtt{45}) \to (\mathtt{8e},\mathtt{4d},\mathtt{a1},\mathtt{bc})$.

Matris özenle seçildi: girişte tek bayt değişirse çıkışta dördü de değişir. Genel olarak değişen giriş ve çıkış baytlarının toplamı en az 5'tir. ShiftRows ile birleşince bir baytlık fark iki turda 16 baytın hepsine ulaşır. Dört turda en az 25 S-kutusu etkilenir ve tek bir fark izinin olasılığı en fazla $(2^{-6})^{25} = 2^{-150}$ olur.`,
    },
    {
      title: 'Anahtar genişletme',
      body: r`
16 baytlık anahtardan 11 tur anahtarı üretilir. Dörder baytlık kelimelerle, ilk dördü anahtarın kendisi olmak üzere $i=4,\dots,43$ için:

$$w_i = w_{i-4} \oplus \begin{cases} \mathrm{SubWord}(\mathrm{RotWord}(w_{i-1})) \oplus \mathrm{Rcon}_{i/4} & 4 \mid i \\ w_{i-1} & 4 \nmid i \end{cases}$$

RotWord kelimeyi bir bayt döndürür, SubWord her bayta S-kutusunu uygular. $\mathrm{Rcon}_j$ sabitinin ilk baytı $x^{j-1}$, kalanı sıfırdır; turların birbirine benzemesini önler.`,
    },
    {
      title: 'Bütün algoritma',
      body: r`
1. Bloğu $4\times4$ tabloya yaz ve ilk tur anahtarıyla XOR'la.
2. Dokuz tur boyunca sırayla uygula: SubBytes, ShiftRows, MixColumns, tur anahtarıyla XOR.
3. Son turda SubBytes, ShiftRows ve XOR uygula. MixColumns yapılmaz.
4. Tabloyu sütun sütun oku: şifreli blok hazır.

Toplam $1 + 9\cdot4 + 3 = 40$ işlem eder; "Dene" adımındaki sürgü bunları tek tek gösterir. Her adımın tersi vardır: S-kutusu birebirdir, MixColumns matrisinin tersi bulunur, XOR kendi kendini geri alır. Çözme, tersleri sondan başa uygulamaktır.

İyi karışmış bir şifrede girişin tek biti değişince her çıkış biti yarı yarıya olasılıkla değişir. 128 bitte ortalama 64 değişim ve $\sqrt{128 \cdot \tfrac14} \approx 5{,}7$ bitlik standart sapma beklenir.`,
    },
    {
      title: 'Kipler: ECB neden sızdırır',
      body: r`
AES tek bir 16 baytlık bloğu şifreler. Uzun veride blokların nasıl bağlandığı kipi belirler:

$$\begin{aligned} \text{ECB:}\quad & C_i = E_K(P_i) \\ \text{CBC:}\quad & C_i = E_K(P_i \oplus C_{i-1}), \quad C_0 = IV \\ \text{CTR:}\quad & C_i = P_i \oplus E_K(\text{nonce} \,\|\, i) \end{aligned}$$

ECB'de $C_i = C_j \iff P_i = P_j$ olur.

> Sabit bir $K$ için $E_K$ geri çevrilebilir, yani birebirdir. Eşit girdiler eşit çıktı verir, farklı girdiler aynı çıktıyı veremez.

Şifreli resimdeki desen tam olarak bu denkliktir. Şifre sağlamdır, ama blokların eşitliği açıkta kalır.

CTR'de aynı nonce iki mesajda kullanılırsa tek kullanımlık şeritteki hata tekrarlanır: $C_i \oplus C'_i = P_i \oplus P'_i$. Anahtar akışı yok olur, iki mesajın farkı ortada kalır.`,
    },
    {
      title: 'Ne kadar güvenli',
      body: r`
Kaba kuvvet ortalama $2^{127}$ deneme ister. Saniyede bir trilyon anahtar deneyen bir bilgisayarla:

$$\frac{2^{127}}{10^{12}\ \text{s}^{-1}} \approx 1{,}7\times10^{26}\ \text{s} \approx 5{,}4\times10^{18}\ \text{yıl}$$

Evrenin yaşı yaklaşık $1{,}4\times10^{10}$ yıldır. AES-128'e karşı bilinen en iyi genel saldırı bunu yalnızca birkaç kat hızlandırır.

Kuantum bilgisayarda Grover algoritması aramayı karekökü kadar adıma, kuramsal olarak $2^{64}$'e indirir. Uzun ömürlü veride bu yüzden AES-256 önerilir. Bütün bunların bir ispat olmadığını da bilmek gerekir: AES'in güvenliği, onlarca yıllık saldırı denemelerine dayanmış olmasından gelir.`,
    },
  ],

  rsa: [
    {
      title: 'Modüler ters',
      body: r`
RSA'nın kapısı tek bir sorudur: mod $n$ dünyasında bir çarpmayı nasıl geri alırız? $a$'nın tersi, $a\,x \equiv 1 \pmod n$ eşitliğini sağlayan $x$'tir. Bu ters ancak ve ancak $\gcd(a,n)=1$ ise vardır.

> Ortak bölen 1 ise Bézout özdeşliği $a x + n y = 1$ olacak tam sayılar verir. Mod $n$'de $ny$ sıfırlanır ve $ax \equiv 1$ kalır. Tersine, $ax \equiv 1$ ise $ax - 1 = nt$ olur. $a$ ile $n$'nin her ortak böleni 1'i de böler, demek ki ortak bölen 1'dir.

$x$'i **genişletilmiş Öklid algoritması** bulur:

1. $(r_0, r_1) = (n, a)$ ve $(x_0, x_1) = (0, 1)$ ile başla.
2. $q = \lfloor r_0 / r_1 \rfloor$ hesapla.
3. $(r_0, r_1) \leftarrow (r_1,\ r_0 - q r_1)$ ve $(x_0, x_1) \leftarrow (x_1,\ x_0 - q x_1)$.
4. $r_1 = 0$ olana kadar 2. adıma dön. $r_0 = 1$ ise ters $x_0 \bmod n$'dir.

Her satırda $a\,x_i \equiv r_i \pmod n$ korunur; algoritmanın doğruluğu buradan gelir. Adım sayısı $n$'nin basamak sayısıyla orantılıdır.`,
    },
    {
      title: 'Euler fonksiyonu',
      body: r`
$\varphi(n)$, 1 ile $n$ arasında $n$ ile ortak böleni olmayan sayıların adedidir. $p$ ve $q$ farklı asallar, $n=pq$ ise:

$$\varphi(n) = (p-1)(q-1)$$

> 1'den $pq$'ya kadar $q$ tane $p$ katı, $p$ tane $q$ katı vardır. $pq$ iki kez sayılır. Kalan: $pq - q - p + 1 = (p-1)(q-1)$.

**Fermat'nın küçük teoremi:** $p$ asal ve $p \nmid a$ ise $a^{p-1} \equiv 1 \pmod p$.

> $a, 2a, \dots, (p-1)a$ sayılarını mod $p$ al. Hiçbiri 0 değildir ve hepsi farklıdır, çünkü $ia \equiv ja$ ise $a$'nın tersiyle çarpınca $i \equiv j$ çıkar. Demek ki bunlar $1,\dots,p-1$ sayılarının başka bir sırasıdır. Çarpımları eşitle: $a^{p-1}(p-1)! \equiv (p-1)!$. $(p-1)!$ sadeleşir ve $a^{p-1} \equiv 1$ kalır.`,
    },
    {
      title: 'Anahtar üretme algoritması',
      body: r`
1. İki büyük, rastgele ve birbirinden uzak asal seç: $p, q$.
2. $n = pq$ ve $\varphi(n) = (p-1)(q-1)$ hesapla.
3. $\gcd(e, \varphi(n)) = 1$ olan bir $e$ seç. Uygulamada genellikle $e = 65537$ kullanılır.
4. Genişletilmiş Öklid ile $d \equiv e^{-1} \pmod{\varphi(n)}$ bul.
5. $(n, e)$ ikilisini yayımla. $d$, $p$, $q$ ve $\varphi(n)$ gizli kalır.

Mesaj $0 \le m < n$ olan bir sayıdır:

$$c = m^e \bmod n \qquad m = c^d \bmod n$$

Ders kitaplarının örneği: $p=61$, $q=53$ için $n=3233$ ve $\varphi=3120$. $e=17$ seçilirse $d=2753$ olur. $m=65$ mesajı $c=2790$ olarak gider ve $2790^{2753} \bmod 3233 = 65$ ile geri gelir.`,
    },
    {
      title: 'Neden çalışır: ispat',
      body: r`
Göstermemiz gereken, her $m$ için $(m^e)^d \equiv m \pmod n$ olduğudur.

> $ed \equiv 1 \pmod{\varphi(n)}$ olduğundan bir $t \ge 0$ için $ed = 1 + t(p-1)(q-1)$ yazılır.
>
> **Mod $p$'ye bak.** $p \nmid m$ ise Fermat teoremiyle
> $$m^{ed} = m \cdot \left(m^{p-1}\right)^{t(q-1)} \equiv m \cdot 1 = m \pmod p.$$
> $p \mid m$ ise iki taraf da 0'dır, eşitlik yine doğrudur.
>
> **Mod $q$'da** aynı akıl yürütme $m^{ed} \equiv m \pmod q$ verir.
>
> Demek ki $m^{ed} - m$ hem $p$'ye hem $q$'ya bölünür. $p$ ve $q$ farklı asallar olduğundan çarpımları $n$'ye de bölünür.

$m$'nin $n$ ile ortak böleni olması bile ispatı bozmaz; durum ayrımı bunu kapsıyor.`,
    },
    {
      title: 'Hızlı üs alma',
      body: r`
2048 bitlik bir üs için $m$'yi kendisiyle $d$ kez çarpmak imkânsızdır. Üssü ikilik tabanda okuruz: $13 = 1101_2$ olduğundan $m^{13} = m^{8} \cdot m^{4} \cdot m$.

1. $s = 1$ ile başla.
2. Üssün en alt biti 1 ise $s = s \cdot m \bmod n$.
3. $m = m^2 \bmod n$ hesapla, üssü bir bit sağa kaydır.
4. Üs sıfır olana kadar 2. adıma dön.

$d$ kaç bitse o kadar tur döner: en fazla $2\log_2 d$ çarpma. 2048 bitte yaklaşık 4000 çarpma eder, $2^{2048}$ değil.`,
    },
    {
      title: 'Büyük asal bulmak',
      body: r`
Asal sayı teoremine göre $N$ dolayında rastgele bir sayının asal olma olasılığı yaklaşık $1/\ln N$'dir. 1024 bit için $\ln 2^{1024} \approx 710$. Yalnızca tek sayılar denenirse ortalama 355 deneme yeter.

Her aday **Miller-Rabin** testinden geçer. Test, asal $p$ için $x^2 \equiv 1 \pmod p$ denkleminin yalnızca $x \equiv \pm1$ çözümü olmasına dayanır.

> $p \mid (x-1)(x+1)$ ise asal $p$ çarpanlardan birini bölmek zorundadır.

1. $N-1 = 2^s u$ yaz, $u$ tek olsun.
2. Rastgele bir $a$ için $x = a^u \bmod N$ hesapla. $x = \pm 1$ ise bu tur geçildi.
3. $x$'i en fazla $s-1$ kez karele. $-1$ görürsen tur geçildi.
4. Hiç görmediysen $N$ kesinlikle asal değildir.

Bileşik bir sayının rastgele bir turu geçme olasılığı en fazla $1/4$'tür. 20 bağımsız turda yanılma sınırı $4^{-20} < 10^{-12}$ olur.`,
    },
    {
      title: 'Güvenlik neye dayanıyor',
      body: r`
Saldırgan $n$ ve $e$'yi bilir, $d$ için $\varphi(n)$'ye ihtiyaç duyar. $\varphi(n)$'yi bilmek, $n$'yi çarpanlarına ayırmakla aynı şeydir.

> $\varphi(n) = n - (p+q) + 1$ olduğundan $p+q = n - \varphi(n) + 1$ bulunur. $pq = n$ de bilindiğine göre $p$ ve $q$ şu denklemin kökleridir:
> $$z^2 - \big(n-\varphi(n)+1\big)z + n = 0.$$

$p \cdot q$ çarpımı mikrosaniyeler sürer, tersi için bilinen hızlı bir klasik yöntem yoktur. En iyi genel algoritma olan sayı cismi eleğinin süresi kabaca

$$\exp\!\Big(\big(\tfrac{64}{9}\big)^{1/3} (\ln n)^{1/3} (\ln\ln n)^{2/3}\Big)$$

ile büyür. Bu, üstelden yavaş ama polinomdan hızlı bir artıştır. RSA anahtarlarının AES'ten çok daha uzun olmasının nedeni budur: 2048 bitlik $n$ yaklaşık 112 bitlik güvenlik verir. Çarpanlara ayırmanın gerçekten zor olduğu ise ispatlanmış değildir.`,
    },
    {
      title: 'Saldırı 1: deneme bölmesi',
      body: r`
Bileşik her $n$'nin $\sqrt n$'den büyük olmayan bir çarpanı vardır.

> $n = pq$ ve ikisi de $\sqrt n$'den büyük olsaydı çarpımları $n$'yi aşardı.

1. $n$ çiftse 2 çarpandır.
2. $f = 3, 5, 7, \dots$ için $n \bmod f$ hesapla. Sıfırsa çarpan bulundu.
3. $f^2 > n$ olunca dur: $n$ asaldır.

En fazla $\sqrt n / 2$ adım sürer. 40 bitlik $n$ için yaklaşık yarım milyon; 512 bitlik $n$ için $2^{255}$ adım.`,
    },
    {
      title: "Saldırı 2: Fermat'nın yöntemi",
      body: r`
Tek bir $n = pq$ her zaman iki karenin farkıdır:

$$n = a^2 - b^2 = (a-b)(a+b) \qquad a = \frac{p+q}{2},\quad b = \frac{|p-q|}{2}$$

1. $a = \lceil \sqrt n\, \rceil$ ile başla.
2. $b^2 = a^2 - n$ hesapla. Tam kareyse $p = a-b$ ve $q = a+b$ bulundu.
3. Değilse $a$'yı bir artır ve 2. adıma dön.

Gereken adım sayısı $a$'nın $\sqrt n$'ye uzaklığıdır:

$$\frac{p+q}{2} - \sqrt{pq} = \frac{(\sqrt p - \sqrt q)^2}{2} \approx \frac{(p-q)^2}{8\sqrt n}$$

Asallar birbirine yakınsa pay küçülür ve anahtar kaç bit olursa olsun birkaç adımda düşer. "Kır" adımındaki 512 bitlik iki hedefin farkı budur.`,
    },
    {
      title: 'Ders kitabı RSA neden yetmez',
      body: r`
- **Hep aynı sonuç.** Aynı mesaj aynı $c$'yi verir. Saldırgan "EVET" ve "HAYIR" mesajlarını açık anahtarla kendisi şifreleyip karşılaştırır.
- **Çarpım yapısı.** $E(m_1)\,E(m_2) \equiv (m_1m_2)^e \equiv E(m_1m_2) \pmod n$. Saldırgan anahtarı bilmeden şifreli metni anlamlı biçimde değiştirebilir.
- **Küçük üs.** $e=3$ ve $m^3 < n$ ise mod hiç devreye girmez, sıradan küpkök mesajı verir.

Gerçek sistemler bu yüzden mesaja rastgelelik katan OAEP dolgusunu kullanır ve RSA ile veriyi değil, kısa bir AES anahtarını taşır.

Yeterince büyük bir kuantum bilgisayarda Shor algoritması $a^x \bmod n$ fonksiyonunun periyodunu bulup $n$'yi polinom zamanda çarpanlarına ayırır. ML-KEM gibi yeni standartlar bu yüzden başka bir matematiğe, kafes problemlerine dayanır.`,
    },
  ],
}
