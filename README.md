# Basketball: Bucket Rush — mobil basketbol oyunu

Mağaza adı **Basketball: Bucket Rush**, telefon ana ekranındaki kısa ad **Bucket Rush**.

Dikey ekranda oynanan, yarım sahalı, tribünlü arcade basketbol oyunu. Vite + vanilla JS + Canvas, mobil paket Capacitor.

## Proje yapısı

| Yol | Ne var |
|---|---|
| `src/engine.js` | Oyun motoru: kamera, fizik, pota, seyirciler, modlar (klasik, kariyer, ani ölüm, para topu, haftalık) |
| `src/content.js` | **Tüm içerik ve ekonomi ayarları**: sahalar, toplar, efektler, 30 kariyer bölümü, görevler, başarımlar, giriş ödülleri, lig eşikleri |
| `src/store.js` | Oyuncu profili: coin, XP, mağaza, günlük giriş, görevler, başarımlar, kariyer yıldızları, haftalık lig |
| `src/main.js` | Arayüz: menüler, sekmeler, sonuç ekranı, reklam ödülleri |
| `src/backend/` | Dünya listesi: Firebase (mağaza sürümü) → claude.ai demo → çevrimdışı |
| `src/ads.js` | Ödüllü reklam (AdMob). Tarayıcıda 3 sn'lik demo reklam |
| `src/notify.js` | Günlük hatırlatma bildirimi (19:00) |
| `firebase/` | Firestore kuralları (skor kontrolü) + canlı kural testi |
| `android/` | Android projesi (dikey ekrana kilitli) |

## Geliştirme

```bash
npm install
npm run dev        # tarayıcıda: http://localhost:5173 (telefondan aynı Wi-Fi ile IP adresiyle açılır)
npm run build      # dist/ klasörüne üretim çıktısı
```

## Mağazaya çıkış adımları

### 1. Firebase (dünya listesi) — ücretsiz Spark planı, kart yok
Kurulu (2026-12-09): proje `bucket-rush`, Anonymous giriş açık, Firestore `eur3` (Avrupa), kurallar yayında, `scores.uid` koleksiyon grubu indeksi hazır, web config `src/firebase-config.js` içinde.
- Skorları oyun doğrudan Firestore'a yazar; kontrolü `firebase/firestore.rules` yapar (oyuncu sadece kendi skorunu yazar, skor düşmez, mod başına üst sınır, alan/isim/avatar kontrolü).
- Kuralları değiştirince: Firebase konsolu → Firestore → Rules'a yapıştır → Publish (ya da `firebase deploy --only firestore:rules`). Sonra test: `node firebase/rules-test.mjs` (canlı projede 16 kontrol, kendi açtığı test hesaplarını siler).
- `firebase/functions/` YÜKLENMİYOR: Cloud Functions ücretli Blaze planı ister. Oyun büyür de hile artarsa Blaze'e geçip oradan açılır.
### 2. AdMob (ödüllü reklam)
1. https://admob.google.com → uygulama ekle (Android + iOS) → "Ödüllü" reklam birimi oluştur.
2. `src/ads.js` içindeki `AD_UNITS` test kimliklerini kendi kimliklerinle değiştir.
3. `capacitor.config.json` → `initializeForTesting: false`.
4. Android: `android/app/src/main/AndroidManifest.xml` içine `<application>` altına
   `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-XXXX~YYYY"/>` ekle.
5. iOS: `Info.plist` → `GADApplicationIdentifier` ve `NSUserTrackingUsageDescription`.

### 3. Android (Google Play)
```bash
npm run android    # build + sync + Android Studio'yu açar
```
Android Studio → Build → Generate Signed Bundle (.aab) → Play Console'a yükle. Ekran dikeye kilitli (`screenOrientation="portrait"`).

### 4. iOS (App Store) — Mac + Xcode gerekir
```bash
npx cap add ios
npm run ios
```
Xcode → Target → General → Deployment Info → **sadece Portrait** işaretli olsun. Sonra Archive → App Store Connect.

### 5. Mağaza kontrol listesi
- **`src/content.js` → `TEST_MODE = false`** yap (deneme modu 200.000 coin verir ve kariyer ödüllerini açar).
- Gizlilik politikası sayfası (oyuncu adı + anonim kimlik + reklam kimliği toplandığını yaz).
- Uygulama içinden veri silme: Profil → "Tüm verilerimi sil" sunucudaki skorları ve hesabı da siler.
- Yaş derecelendirmesi: reklam içerdiği için anketi buna göre doldur.
- Apple Developer: yıllık 99$, Google Play: tek seferlik 25$.

## Spiker sesi
Spiker İngilizce konuşur; varsayılan olarak cihazın İngilizce metin okuma sesini kullanır. Profesyonel ses için kayıtları `public/voice/` klasörüne koy; dosya varsa otomatik onu çalar:
`start, three, swish, streak3, streak5, streak8, money, cold, ten, end, record, last` (.mp3). Metinler `src/audio.js` → `LINES`.

## Ekonomi ayarı
Hepsi `src/content.js`'de: eşya fiyatları, görev ödülleri, giriş takvimi (`LOGIN_REWARDS`), lig eşikleri (`LEAGUES`), reklam limiti (`AD_LIMITS`). Oyun sonu coin çarpanları `src/store.js` → `MULT`.

## Dil (Türkçe / İngilizce)
Telefon dili Türkçeyse oyun Türkçe, başka bir dilse İngilizce açılır (`src/i18n.js`). Oyuncu Profil → Dil'den elle değiştirebilir. Tüm metinler `src/i18n.js` ve `src/content.js` (`{tr, en}` çiftleri) içinde.

## Mağazaya göre giriş (Play Games / Game Center)
Android'de oyuncu **Google Play Games** hesabıyla, iPhone'da **Game Center** hesabıyla girer (`src/backend/firebase.js`, eklenti `@capacitor-firebase/authentication`). Ayarlanmamışsa veya oyuncu reddederse misafir (anonim) hesapla devam eder.
1. Firebase → Authentication → Sign-in method: **Play Games** ve **Game Center**'ı aç (Anonymous açık kalsın).
2. Android: Play Console → Play Games Services → oyunu oluştur, OAuth istemcilerini (Android + Web) bağla. Web istemcisinin client id/secret'ını Firebase'deki Play Games sağlayıcısına gir. `google-services.json`'ı `android/app/` içine koy. `AndroidManifest.xml` `<application>` içine:
   `<meta-data android:name="com.google.android.gms.games.APP_ID" android:value="@string/game_services_project_id"/>` ve `strings.xml`'e `game_services_project_id` (Play Games proje numarası).
   (`android/variables.gradle` içinde `rgcfaIncludeGoogle = true` zaten açık.)
3. iOS: Xcode → Signing & Capabilities → **Game Center** ekle, App Store Connect'te Game Center'ı aç, `GoogleService-Info.plist`'i ekle.

## All Star 3'lük
90 saniye, 5 raf × 5 top, günde 1 hak; gece 00:00'da (telefonun saati) yenilenir. Oynandıktan sonra kart gri ve pasif olur.

## Ses dosyaları (isteğe bağlı)
Gerçek bir çember sesi için `public/sfx/rim.mp3` koy; varsa sentez yerine o çalar. Spiker her zaman erkek İngilizce ses seçer; profesyonel kayıtlar için `public/voice/`.

## Play Store yayın kontrol listesi (2026-12-08 itibarıyla)
Hazır olanlar:
- Capacitor 9, Android API 37 hedefli (`android/variables.gradle`). Dikey ekrana kilitli.
- Uygulama ikonu + açılış ekranı: `design/make-icons.mjs` → `assets/` → `npx capacitor-assets generate --android`.
- Mağaza görselleri `store/`: `icon-512.png`, `feature-graphic.png` (1024×500), 6'şar TR/EN telefon ekran görüntüsü (1080×1920). Yeniden üretmek: `npm run build`, `npx vite preview --port 4173`, `node design/shots.mjs`.
- Yazı tipleri uygulamanın içinde (internet gerekmez).
- Gizlilik politikası: `store/privacy-policy.html` (en alttaki iletişim e-postasını doldur ve herkese açık bir adreste yayınla).
- "Tüm verilerimi sil" sunucudaki skorları ve hesabı da siler (`src/backend/firebase.js` → `wipe`) — Google'ın hesap silme kuralı için.
- Test modu kapalı, yeni oyuncu 0 coinle başlar.

Yüklemeden önce senin dolduracakların:
1. `android/app/google-services.json` (Firebase → Android uygulaması ekle, paket: com.bucketrush.game).
2. `src/firebase-config.js` → web config dolu; Play Games hazırsa `playGames: true`.
3. `android/app/src/main/res/values/strings.xml` → `admob_app_id` (kendi AdMob uygulama kimliğin) ve `game_services_project_id`.
4. AdMob gerçek kimlikleri girildi (`src/ads.js`, `strings.xml`). Kendi telefonunda test ederken Profil → istatistiklere 7 kez hızlı dokun: "Test reklamı AÇIK" olur, o telefon sadece Google deneme reklamı gösterir (kendi reklamına tıklamak hesabı kapattırır). Aynı hareket kapatır.
5. Firestore kuralları/indeksi zaten yüklü; değişirse `node firebase/rules-test.mjs` ile kontrol et.
6. Android Studio → `npx cap open android` → Build → Generate Signed App Bundle (.aab). İmza dosyasını (keystore) ve şifresini güvenli sakla; kaybedersen güncelleme yükleyemezsin.
7. Her yeni sürümde `android/app/build.gradle` içindeki `versionCode`'u 1 artır.
8. Play Console: kapalı test (12 testçi, 14 gün), veri güvenliği formu (ad, kullanıcı kimliği, reklam kimliği, oyun içi skor toplanıyor; şifreli aktarım; silme isteği var), içerik derecelendirmesi, "reklam içerir" = evet, gizlilik politikası linki.

## Bildirimler (2026-12-08)
- `src/notify.js`: önümüzdeki 7 akşam (19:00) için hatırlatma planlar; oyun açılınca, arka plana geçince ve her maç sonunda yeniden kurar. O gün oynandıysa o akşam gitmez. Metinler `src/i18n.js` içinde `nRewardT`…`nAwayB` (TR/EN).
- Dokununca: `extra.go` = play | missions | league ekranı açılır.
- Bildirim çubuğu simgesi: `android/app/src/main/res/drawable/ic_stat_ball.xml`, renk `capacitor.config.json` → LocalNotifications.
- Uygulama adı: `strings.xml` → `app_name` = "Basketball: Bucket Rush" (bildirim, ayarlar), `title_activity_main` = "Bucket Rush" (ana ekran ikonu).
- Profil → Duyurular (`P.settings.news`): Firebase Cloud Messaging bağlanınca `news_tr` / `news_en` konusuna abone olma buna bakacak.
- Mağaza metinleri: `store/listing.md`.
