# सूर्यपुंज (SuryaPunj) — Android App (Kotlin + Jetpack Compose)

**जयतु सूर्य पुंज जन-कल्याण बहुआयामी संस्था, शाहपुर**

Native Android application built with Kotlin, Jetpack Compose, Material Design 3, and Gradle (Kotlin DSL).

## Features
- **Home Screen:** Primary Sanstha emblem, 4 core values (*सेवा, संकल्प, सहयोग, समर्पण*), featured **कर्मा (Karma)** portal banner, 11 sister organizations grid, and bilingual Hindi/English toggle.
- **One-Time Login Gate:** Email-based sign-in modal with persistent session and role resolution (`User`, `Segment Admin`, `Master Admin`).
- **Karma 5-Tab Portal:**
  1. **होम फीड (Home Feed):** Live countdown to 13 December 2026, Google Maps venue intent, helpline call dialer, and pinned social updates.
  2. **वीडियोज़ (Videos):** Official and community videos with optional Sammelan branding frame, YouTube link or Android Photo Picker video upload, and Admin moderation queue.
  3. **पंजीयन / फॉर्म (Forms):** Matrimonial Parichay, Meritorious Student Award (10th/12th 75%+), Samaj Gaurav Award, and General Enquiry forms with reference ID generation and Photo Picker uploads.
  4. **डायरेक्टरी (Directory):** Locked behind UPI QR payment + UTR/screenshot verification; unlocks searchable & filterable matrimonial profiles with biodata detail view.
  5. **प्रोफाइल (Profile):** Global member profile, directory access status, submitted applications tracker, and Admin/Master Admin dashboard entry.
- **3-Tier Admin Dashboard:** Moderation queues for QR payments, forms/awards, videos, feed post publishing, UPI QR & fee configuration, and role assignments.
