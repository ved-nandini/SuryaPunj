# सूर्यपुंज (SuryaPunj) — जयतु सूर्य पुंज जन-कल्याण बहुआयामी संस्था, शाहपुर

**Mobile-First Web App (PWA + Capacitor Android-Ready) + Firebase + GitHub Actions**

## Phase 1 Features (Implemented)
- **Home Screen:** Primary Sanstha emblem & values (*सेवा, संकल्प, सहयोग, समर्पण*), featured wide **कर्मा (Karma)** card at top, and sister organization boxes below (`SEA`, `SfS`, `Riddhima Farms`, `Abhyuday Developers`, `Mother's Lap`, `Shreemad Vasudev Gaushala`, `Ved Nandini`, `RCC Group`, `Avdhoot Nandini Eco Care LLP`, `Vasundhara Bulk Carrier`, `Surya Services Easy Pay`).
- **One-Time Google Login Gate:** Prompts Google Sign-In upon entering Karma and persists across back-navigation. Includes built-in **Preview Mode** before Firebase keys are connected.
- **Karma Module (5-Tab Mobile Shell):**
  1. **होम फीड:** Conference countdown, Google Maps venue link, helpline call buttons, and Admin social feed.
  2. **वीडियोज़:** Official & community videos with optional conference branding frame (Admin approval required for user uploads).
  3. **पंजीयन / फॉर्म:** Matrimonial Biodata (Self / Father / Mother / Relative), Meritorious Student Award (10th/12th 75%+), Samaj Gaurav Nomination, and General Enquiry.
  4. **डायरेक्टरी:** Locked behind UPI QR payment + UTR/Screenshot proof; unlocks immediately upon Admin verification with searchable & filterable profiles.
  5. **प्रोफाइल (Global):** Shared across all segments with submission status tracking, language switcher (`हिंदी / English`), and role-based Admin/Master Admin shortcut.
- **3-Tier RBAC (`User`, `Segment Admin`, `Master Admin`):** Moderation queues for QR payments, forms/awards, user videos, feed post publishing, UPI QR/fee configuration, and segment admin role assignments.

---

## Local Development

```bash
npm install
npm run dev
```

## Connecting Your New Firebase Project (After Phase 1 Review)

1. Copy `.env.example` to `.env` and fill in your Firebase Web App config (`VITE_FIREBASE_*`) and `VITE_MASTER_ADMIN_EMAIL`.
2. In Firebase Console → Firestore Database, seed your first Master Admin doc at `roleAssignments/<your-lowercase-email>` with `{ email: "<your-lowercase-email>", role: "master_admin", assignedSegments: ["all"], updatedAt: "<ISO-date>" }` so Firestore security rules recognize your Master Admin account on first Google Sign-In.
3. Deploy Firestore Rules, Storage Rules, and Indexes:
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest use <YOUR_FIREBASE_PROJECT_ID>
   npx -y firebase-tools@latest deploy --only firestore,storage,auth
   ```
3. Push to GitHub (`https://github.com/ved-nandini/SuryaPunj`):
   ```bash
   git add .
   git commit -m "Phase 1: SuryaPunj & Karma portal"
   git push -u origin main
   ```
   Add your `VITE_FIREBASE_*` keys and `FIREBASE_SERVICE_ACCOUNT` in **GitHub Repository → Settings → Secrets and variables → Actions** for automatic live deployment via `.github/workflows/firebase-deploy.yml`.

## Converting to Android App (Capacitor)

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
