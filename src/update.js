// Forced update: when Play has a newer version, Play's full-screen update flow runs before the game.
// Backing out of it leaves a blocking screen whose button opens the store page.
// Sideloaded (USB) installs get no answer from Play, so the check fails quietly and the game runs.
import { Capacitor } from '@capacitor/core';
import { AppUpdate, AppUpdateAvailability } from '@capawesome/capacitor-app-update';
import { t } from './i18n.js';

export async function forceUpdate() {
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    const info = await AppUpdate.getAppUpdateInfo();
    if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return;
    if (info.immediateUpdateAllowed) await AppUpdate.performImmediateUpdate(); // only returns if the player backed out
  } catch (e) { return }
  const el = document.createElement('div');
  el.id = 'mustUpdate';
  el.innerHTML = `<h2></h2><p></p><button class="play"></button>`;
  el.querySelector('h2').textContent = t('updTitle'); el.querySelector('p').textContent = t('updText'); el.querySelector('button').textContent = t('updBtn');
  el.querySelector('button').onclick = () => AppUpdate.openAppStore();
  document.body.append(el);
}
