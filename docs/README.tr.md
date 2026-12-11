<p align="center"><img src="../store/icon-512.png" alt="Bucket Rush" width="96"></p>

<h1 align="center">Basketball: Bucket Rush · Geliştirici notları</h1>

<p align="center">
  Mağaza adı <b>Basketball: Bucket Rush</b>, telefon ana ekranındaki adı <b>Bucket Rush</b>, paket <code>com.bucketrush.game</code>.<br>
  <a href="../README.md">English README</a> ·
  <a href="https://bucketrushgames.github.io/privacy.html">Gizlilik politikası</a> ·
  <a href="mailto:bucketrushgames@gmail.com">bucketrushgames@gmail.com</a>
</p>

## Şu anki durum (11 Aralık 2026)

| | Durum |
|---|---|
| Google Play | Kapalı test (Alpha) yayında, sürüm **1.0.1 (2)**. Test listesi 9/12 kişi. |
| Sıradaki sürüm | **1.0.2 (3)** derlendi, telefonda denendikten sonra yüklenecek: `Documents\BucketRush-imza\BucketRush-v1.0.2-3.aab` |
| Herkese açık yayın | 12 test kullanıcısı 14 gün testte kaldıktan sonra Play Console'dan üretim erişimi istenir |
| Firebase | Ücretsiz Spark planı, Anonymous giriş, Firestore `eur3`, kurallar yayında, SHA-1'ler ekli |
| AdMob | Hesap onaylı, gerçek reklam birimi kodda, GDPR (Avrupa) izin mesajı yayında |
| Site | `bucketrushgames.github.io`: ana sayfa, gizlilik politikası, `app-ads.txt` |

## Proje yapısı

| Yol | Ne var |
|---|---|
| `src/engine.js` | Oyun motoru: kamera, fizik, pota, file, seyirci, LED şut saati, modlar |
| `src/content.js` | **Tüm içerik ve ekonomi**: sahalar, toplar, potalar, efektler, 30 kariyer bölümü, görevler, başarımlar, giriş ödülleri, lig eşikleri |
| `src/store.js` | Oyuncu profili: coin, XP, mağaza, günlük giriş, görevler, başarımlar, kariyer yıldızları, haftalık lig |
| `src/main.js` | Arayüz: menüler, sekmeler, sonuç ekranı, reklam ödülleri, ilk açılış ekranı |
| `src/backend/` | Sıralamalar: Firebase (mağaza sürümü) → claude.ai demo → çevrimdışı |
| `src/ads.js` | Ödüllü reklam (AdMob) ve Google UMP izin formu. Tarayıcıda 3 sn'lik demo reklam |
| `src/notify.js` | Günlük hatırlatma bildirimleri |
| `src/i18n.js` | Türkçe ve İngilizce metinler |
| `firebase/` | Firestore kuralları ve canlı kural testi |
| `design/` | Uygulama ikonu ve mağaza görsellerini üreten betikler |
| `store/` | Mağaza metinleri, ekran görüntüleri, gizlilik politikasının kopyası |
| `android/` | Android projesi (git'e dahil değil: imza ayarları ve `google-services.json` burada) |

## Geliştirme

```bash
npm install
npm run dev        # http://localhost:5173 (aynı Wi-Fi'deki telefondan IP adresiyle açılır)
npm run build      # dist/ klasörüne üretim çıktısı
npm run android    # build + sync + Android Studio
```

Tarayıcı sürümü demo reklam ve yerel sıralamayla tam çalışır; denemek için Firebase gerekmez.

## Yeni sürüm çıkarma

1. `android/app/build.gradle` içinde `versionCode`'u 1 artır, `versionName`'i güncelle.
2. `npm run build && npx cap sync android`
3. `android/` içinde imzalı paketleri derle (JAVA_HOME = Android Studio `jbr`; bir eklenti JDK 21 ister):
   ```bash
   gradlew bundleRelease assembleRelease -Porg.gradle.java.installations.paths="C:/Program Files/Eclipse Adoptium/jdk-21.0.13.10002-hotspot"
   ```
4. **Yüklemeden önce APK'yı gerçek telefonda dene** (`adb install`, sonra `adb logcat -d -b crash`). İlk sürüm açılışta çökmüştü; sebebi R8'in Room sınıfını silmesiydi, kuralı `proguard-rules.pro` içinde.
5. `.aab` dosyasını `Documents\BucketRush-imza` klasörüne `BucketRush-v<sürüm>-<kod>.aab` adıyla kopyala ve Play Console'da kapalı teste yükle.

İmza anahtarı ve şifresi `Documents\BucketRush-imza` içinde, `android/keystore.properties` oraya işaret eder. **Bu klasörü yedekle**: anahtar kaybolursa güncelleme yüklenemez.

## Firebase

- Oyun skorları doğrudan Firestore'a yazar; kontrolü `firebase/firestore.rules` yapar: oyuncu yalnızca kendi skorunu yazar, skor düşmez, her modun üst sınırı var, ad, avatar ve ülke denetlenir.
- Kuralları değiştirince Firebase konsolunda yayınla, sonra `node firebase/rules-test.mjs` ile canlı projede test et (açtığı test hesaplarını kendisi siler).
- `firebase/functions/` yüklenmiyor: Cloud Functions ücretli Blaze planı ister. Karar: kart eklenmeyecek, Spark'ta kalınacak.

## Reklamlar

- Sadece ödüllü reklam var (2 kat coin, devam hakkı); zorunlu reklam yok.
- **Kendi reklamına asla tıklama.** Kendi telefonunda Profil'deki istatistiklere 7 kez hızlı dokun: "Test reklamı AÇIK" olur ve o telefon yalnızca Google'ın deneme reklamını gösterir. Bu modda Avrupa izin formu da her açılışta test için tekrar çıkar (cihaz kimliği `src/ads.js` → `TEST_DEVICES` içine eklenince).
- AdMob'daki "Bucket Rush GDPR" mesajı Avrupa, Birleşik Krallık ve İsviçre'deki oyunculara izin formu gösterir; "Kabul etme" butonu açık.

## Dil, ses ve bildirimler

- Telefon dili Türkçeyse oyun Türkçe, değilse İngilizce açılır; Profil → Dil'den değiştirilebilir.
- Spiker İngilizce ve erkek sesi. Kayıtlar `public/voice/*.mp3` içinde (Google AI Studio, "Daro" sesi); dosya yoksa cihazın metin okuma sesi kullanılır. Metinler `src/audio.js` → `LINES`.
- Hatırlatmalar önümüzdeki günler için akşam planlanır; o gün oynandıysa gitmez. Dokununca ilgili ekran açılır (`extra.go`).

## Play Games ve Game Center

Kodda hazır ama kapalı (`src/firebase-config.js` → `playGames: false`). Açmak için:
1. Play Console → Play Games Services'te oyunu oluştur, Android ve Web OAuth istemcilerini bağla.
2. Web istemcisinin kimliğini ve şifresini Firebase → Authentication → Play Games sağlayıcısına gir.
3. `strings.xml` → `game_services_project_id` (Play Games proje numarası), sonra `playGames: true`.
4. iOS için Xcode'da Game Center yeteneğini ekle ve `GoogleService-Info.plist`'i koy.

Kapalıyken oyuncular anonim hesapla oynar, bir şey kaybetmezler.

## Ekonomi ayarı

Hepsi `src/content.js` içinde: eşya fiyatları, görev ödülleri, giriş takvimi (`LOGIN_REWARDS`), lig eşikleri (`LEAGUES`), reklam limiti (`AD_LIMITS`). Oyun sonu coin çarpanları `src/store.js` → `MULT`. Fiyatlar bilerek yüksek: iyi eşyalar haftalar sürmeli. Yeni oyuncu 0 coinle başlar, `TEST_MODE` kapalı kalmalı.
