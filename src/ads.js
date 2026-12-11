// Rewarded ads only (opt-in). Native: AdMob via @capacitor-community/admob. Web demo: a labelled placeholder.
import { Capacitor } from '@capacitor/core';

// Real AdMob ids (Android). iOS still uses Google's sample id until an iOS app exists in AdMob.
const AD_UNITS = {
  android: 'ca-app-pub-3502301891248302/5277932627', // AdMob: Basketball: Bucket Rush > Rewarded - 2x coins / revive
  ios: 'ca-app-pub-3940256099942544/1712485313',
};
// Google's sample ids: always serve test ads, safe to tap. Used on the developer's own phones
// (hidden switch: tap the Profile stats 7 times) so nobody clicks real ads on their own app.
const TEST_UNITS = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
// UMP hashed device ids (MD5 of ANDROID_ID, uppercase); logcat prints it as "addTestDeviceHashedId"
const TEST_DEVICES = [];
const TEST_KEY ='bucketrush.testAds';
export const testAds = () => localStorage.getItem(TEST_KEY) === '1';
export function toggleTestAds() { const on = !testAds(); localStorage.setItem(TEST_KEY, on ? '1' : '0'); return on }
const native = Capacitor.isNativePlatform();
let AdMob = null, ready = false, Events = null, privacyNeeded = false;
// players who were asked for consent must be able to change it later (settings button)
export const adPrivacyNeeded = () => privacyNeeded;
export async function showPrivacyOptions() { try { await AdMob.showPrivacyOptionsForm() } catch (e) { console.warn(e) } }

export async function initAds() {
  if (!native) return;
  try {
    const mod = await import('@capacitor-community/admob');
    AdMob = mod.AdMob; Events = mod.RewardAdPluginEvents;
    await AdMob.initialize({ initializeForTesting: testAds() });
    // Google UMP consent: EEA/UK/CH players must answer the AdMob consent message before ads load
    try {
      // test switch on: pretend to be in the EEA and ask again on every launch (works only on TEST_DEVICES)
      if (testAds()) await AdMob.resetConsentInfo();
      const ci = await AdMob.requestConsentInfo(testAds() ? { debugGeography: 1 /* EEA */, testDeviceIdentifiers: TEST_DEVICES } : {});
      if (ci.status === 'REQUIRED' && ci.isConsentFormAvailable) await AdMob.showConsentForm();
      privacyNeeded = ci.privacyOptionsRequirementStatus === 'REQUIRED';
    } catch (e) { console.warn('consent', e) }
    // iOS 14+: ask for tracking permission so ads can be personalised (optional for rewarded ads)
    try { await AdMob.requestTrackingAuthorization() } catch (e) { /* android */ }
    ready = true;
  } catch (e) { console.warn('AdMob unavailable', e) }
}

// Resolves true only if the player watched the ad to the end.
export async function showRewarded() {
  if (native && ready) {
    try {
      let rewarded = false;
      const h = await AdMob.addListener(Events.Rewarded, () => { rewarded = true });
      const units = testAds() ? TEST_UNITS : AD_UNITS;
      await AdMob.prepareRewardVideoAd({ adId: units[Capacitor.getPlatform()] || units.android });
      await AdMob.showRewardVideoAd();
      h.remove(); return rewarded;
    } catch (e) { console.warn(e); return false }
  }
  return demoAd();
}

// Web demo: a 3-second placeholder so the reward flow can be tried in the browser.
function demoAd() {
  return new Promise(res => {
    const el = document.getElementById('adDemo'), n = el.querySelector('b'); let s = 3;
    el.classList.add('on'); n.textContent = s;
    const t = setInterval(() => { s--; n.textContent = s; if (s <= 0) { clearInterval(t); el.classList.remove('on'); res(true) } }, 1000);
  });
}
