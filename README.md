# FoodWise — AI-Based Food Waste Management System (Final Version)

FoodWise is a mobile-first **Progressive Web App (PWA)** built with **pure HTML, CSS, and Vanilla JavaScript** using browser `localStorage` (`foodwise_db`). It implements a login-gated, anti-scam, zero-waste surplus food rescue workflow (**Humans -> Pig Sheds / Animal Shelters -> Compost**) across **5 Indian languages** (`English`, `ಕನ್ನಡ`, `தமிழ்`, `తెలుగు`, `हिंदी`).

> **System Architecture Disclaimer — What is Simulated:**
> - **No real backend or database:** All data is persisted locally in `localStorage` (`foodwise_db`).
> - **No real authentication/SMS:** New registration uses Demo OTP `1234` and Old User Login auto-fills Name from saved `localStorage` records.
> - **AI Reference Simulation:** Camera freshness grading uses deterministic rules paired with metadata from **2,27,790 reference photos** (`Food-101`, `Food Freshness`, `Waste Segregation`). See [AI-MODEL.md](AI-MODEL.md) and [ml-model/train_model.py](ml-model/train_model.py).
> - **India Post Pincode API:** Live lookup via `https://api.postalpincode.in/pincode/{PINCODE}` with 20-pincode cache and offline district/taluk fallback.

---

## How to Run Locally

1. **VS Code Live Server (Recommended):** Open this folder in VS Code, right-click `index.html`, and select **Open with Live Server**.
2. **Direct Browser Open:** Double-click `index.html` in Chrome or Edge.

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Trusted Donor** | `donor@foodwise.demo` | `TRUSTED` (170 pts, 6 deliveries) |
| **New Donor (Scam Guard Demo)** | `karthik.events@foodwise.demo` | `NEW` (70 pts, max 5 Kg, New Users NGO tab) |
| **Village Volunteer / ASHA** | `asha@foodwise.demo` | Submits donations with `Added by Volunteer` badge |
| **Receiver (Orphanage)** | `receiver@foodwise.demo` | HopeHaven Children Home (`560001`) |
| **NGO Coordinator** | `ngo@foodwise.demo` | FeedForward Bengaluru NGO (`560001`) |
| **System Admin** | `admin@foodwise.demo` | View-Only access to all dashboards + Reports |

---

## Key Implemented Features

1. **Login-First Gate ([index.html](index.html)):** Website content is completely hidden until logged in. New Register enforces Words-Only Name, 10-digit Mobile (`6/7/8/9`) + Demo OTP `1234`, and strict Email regex. Old User Login auto-fills Name when Email ID matches saved records. Unauthenticated dashboard URLs redirect back to Login with a popup.
2. **No Negative Values & Words-Only Popups ([js/app.js](js/app.js)):** `showPopup()` with red border + shake animation rejects negative numbers (`-5`) and numeric Food/Orphanage/Person/City/Village names.
3. **1 Kg = 4 Servings Live Calculation ([donor/add-donation.html](donor/add-donation.html)):** Live calculation (`Rice/Biryani/Curry: KG*4`, `Roti/Idli/Fruits/Sweets: KG*5`, `Raw Rice: KG*8`) displayed as `"5 Kg Biryani = 20 Servings - Can feed 20 people"`.
4. **Camera Inside Donate Flow + 2,27,790 Reference Photos ([js/donor.js](js/donor.js), [AI-MODEL.md](AI-MODEL.md)):** No camera button on main page; camera opens inside Step 2 of `Add Donation` (and Donor Dashboard `Camera Check`), with positive result `"AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH"` and green/red sample gallery.
5. **All-India 19,586 Pincodes + 203 Orphanages + 103 Animal Shelters ([js/storage.js](js/storage.js), [js/pincode.js](js/pincode.js)):** Covers Yelahanka (`560064`, `560063`, `560065`), Halebidu (`562114`), all 31 Karnataka districts, small villages with 4-level `Pincode -> Taluk -> District -> State` fallback, and major Indian cities.
6. **New User XYZ Scam Guard & Trust Score ([js/ngo.js](js/ngo.js)):** Separates `Trusted/Regular` vs `New Users - Verify Carefully` queues, enforces max 5 Kg / 1 per day + Food & Location photos for New Users, requires NGO Call Verification (`Did donor pick up? Yes/No`), 4-digit Pickup OTP, Trust Score (`+20` / `-20` / `-50`, 2 fakes = Blocked), and `Report Fake Donor`.
7. **Illiterate People Support ([js/i18n.js](js/i18n.js), [ivr-demo.html](ivr-demo.html), [poster.html](poster.html)):** 5-language switcher, Web Speech voice mic & speaker, no-login `tel:9000000000` & WhatsApp Voice banner, IVR helpline demo, printable Kannada/English poster, and Village Volunteer role.
8. **References ([references.html](references.html), [REFERENCES.md](REFERENCES.md)):** Documents Food-101, Food Freshness, Waste Segregation, India Post API, NGO Darpan, and Unsplash/Pexels.
