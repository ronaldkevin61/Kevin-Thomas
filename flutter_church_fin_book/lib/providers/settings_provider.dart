import 'dart:async';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/app_settings_model.dart';
import '../services/firebase_service.dart';

class SettingsProvider with ChangeNotifier {
  final FirebaseService _firebaseService = FirebaseService();

  AppSettingsModel _settings = AppSettingsModel.defaultSettings();
  bool _isSaving = false;
  StreamSubscription? _settingsSubscription;

  AppSettingsModel get settings => _settings;
  bool get isSaving => _isSaving;
  bool get isDarkMode => _settings.darkMode;
  String get currencySymbol => _settings.currencySymbol;
  String get churchName => _settings.churchName;

  void listenToSettings(String uid) {
    _settingsSubscription?.cancel();
    _settingsSubscription = _firebaseService.userDocStream(uid).listen((doc) {
      if (doc.exists && doc.data() != null && doc.data()!.containsKey('appSettings')) {
        final data = doc.data()!['appSettings'] as Map<String, dynamic>;
        _settings = AppSettingsModel.fromMap(data);
        notifyListeners();
      }
    });
  }

  void stopListening() {
    _settingsSubscription?.cancel();
  }

  String formatAmount(num amount) {
    final formatter = NumberFormat('#,##0.00');
    return '${_settings.currencySymbol}${formatter.format(amount)}';
  }

  Future<void> toggleDarkMode(String uid) async {
    _settings = _settings.copyWith(darkMode: !_settings.darkMode);
    notifyListeners();
    await _firebaseService.saveAppSettings(uid, _settings);
  }

  Future<void> updateSettings(String uid, AppSettingsModel newSettings) async {
    _isSaving = true;
    _settings = newSettings;
    notifyListeners();
    try {
      await _firebaseService.saveAppSettings(uid, newSettings);
    } finally {
      _isSaving = false;
      notifyListeners();
    }
  }

  @override
  void dispose() {
    _settingsSubscription?.cancel();
    super.dispose();
  }
}
