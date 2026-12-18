# Church Fin Book - Flutter Cross-Platform Application

A comprehensive church accounting, stewardship, and parish financial management application built with **Flutter**, **Firebase Cloud Firestore/Auth**, and **Google Gemini 3.8 Flash**.

---

## 📱 Features

- **Net Balance & Real-Time Stewardship**: Live dashboard tracking total church inflow (tithes, offerings, donations) and outflow (ministry, utilities, salaries, missions) with automatic net surplus/deficit calculations.
- **Income & Offering Ledger**: Record Sunday collections, designated tithes, fundraising, and loose offerings with optional parishioner association.
- **Expenses & Outflow**: Categorize operational expenses, missions, utilities, and pastoral payroll with receipt attachments.
- **Smart AI Financial Advisor**: Integrated with Google Gemini 3.8 Flash to analyze expenditure habits, summarize monthly reports for parish councils, and draft pastoral thank-you notes.
- **AI Receipt OCR Scanner**: Camera and photo gallery scanner that automatically parses amounts, dates, vendor notes, and expense categories from receipts.
- **Ministry Budgets & Funds**: Track specific church fund targets (Building Fund, Youth Ministry, Choir, Missions) with visual progress bars.
- **Parish Member Directory**: Searchable directory linking historical tithing contributions directly to individual donors.
- **Financial Analytics & Charts**: Monthly side-by-side bar graphs and category breakdowns powered by `fl_chart`.
- **Velaza Design System**: Warm Cream & Forest Green aesthetic with responsive mobile touch ergonomics and Dark Mode support.

---

## 📁 Project Architecture

```
flutter_church_fin_book/
├── pubspec.yaml               # Dependencies (Provider, Firebase, Gemini AI, fl_chart, intl)
├── lib/
│   ├── main.dart              # MultiProvider root, theme definitions & AuthWrapper
│   ├── constants/
│   │   └── app_colors.dart    # Velaza palette (Forest Green, Sage, Cream, Obsidian)
│   ├── models/
│   │   ├── transaction_model.dart
│   │   ├── member_model.dart
│   │   ├── budget_model.dart
│   │   ├── app_settings_model.dart
│   │   └── user_profile_model.dart
│   ├── services/
│   │   ├── firebase_service.dart   # Real-time Firestore streaming & CRUD
│   │   └── gemini_service.dart     # Gemini 3.8 Flash AI stewardship & OCR
│   ├── providers/
│   │   ├── auth_provider.dart
│   │   ├── settings_provider.dart
│   │   ├── transaction_provider.dart
│   │   ├── member_provider.dart
│   │   └── budget_provider.dart
│   ├── widgets/
│   │   ├── metric_card.dart
│   │   ├── transaction_tile.dart
│   │   └── receipt_scanner_sheet.dart
│   └── screens/
│       ├── auth/login_screen.dart
│       ├── onboarding/onboarding_screen.dart
│       ├── shell/main_shell_screen.dart
│       ├── dashboard/dashboard_screen.dart
│       ├── transactions/transaction_list_screen.dart
│       ├── transactions/transaction_form_screen.dart
│       ├── budgets/budget_screen.dart
│       ├── members/members_screen.dart
│       ├── reports/reports_screen.dart
│       ├── ai_advisor/ai_advisor_screen.dart
│       └── settings/settings_screen.dart
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- [Flutter SDK](https://docs.flutter.dev/get-started/install) (v3.2.0 or newer)
- Android Studio / Xcode (for mobile emulators)
- A Firebase project with Firestore and Authentication enabled

### 2. Install Dependencies
```bash
cd flutter_church_fin_book
flutter pub get
```

### 3. Firebase Configuration
The easiest way to connect your Firebase project is using the FlutterFire CLI:
```bash
# Install FlutterFire CLI
dart pub global activate flutterfire_cli

# Configure platforms
flutterfire configure
```
Alternatively:
- Place `google-services.json` in `android/app/`
- Place `GoogleService-Info.plist` in `ios/Runner/`

### 4. Run the App
To pass your Gemini API key securely at build or launch time, use `--dart-define`:

```bash
# Run on connected Android / iOS device or Simulator
flutter run --dart-define=GEMINI_API_KEY="your-gemini-api-key"

# Run on Chrome / Web
flutter run -d chrome --dart-define=GEMINI_API_KEY="your-gemini-api-key"
```

### 5. Build Release Binaries
```bash
# Build Android APK
flutter build apk --release --dart-define=GEMINI_API_KEY="your-gemini-api-key"

# Build iOS App Bundle
flutter build ipa --release --dart-define=GEMINI_API_KEY="your-gemini-api-key"

# Build Web Single Page App
flutter build web --release --dart-define=GEMINI_API_KEY="your-gemini-api-key"
```
