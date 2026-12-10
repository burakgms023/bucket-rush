// Paste your Firebase web app config here (Firebase console > Project settings > Your apps).
// Leave apiKey empty to run without Firebase (web demo / offline).
export const firebaseConfig = {
  apiKey: 'AIzaSyDAGoCwXSqOAQRLzoAECIlh6OhxrW8kaZs', // public by design: access is guarded by firebase/firestore.rules
  authDomain: 'bucket-rush.firebaseapp.com',
  projectId: 'bucket-rush',
  appId: '1:728845270530:web:0f78f6d5143ee65f85311b',
  // Turn on once Play Games Services is set up (Play Console + strings.xml game_services_project_id)
  // and Game Center is enabled in App Store Connect. Off = everyone gets a guest account.
  playGames: false,
  gameCenter: false,
};
