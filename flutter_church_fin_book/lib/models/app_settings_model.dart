class AppSettingsModel {
  final String churchName;
  final String currency;
  final String currencySymbol;
  final bool darkMode;
  final String administratorName;
  final String email;
  final String? logoUrl;

  AppSettingsModel({
    required this.churchName,
    required this.currency,
    required this.currencySymbol,
    required this.darkMode,
    required this.administratorName,
    required this.email,
    this.logoUrl,
  });

  factory AppSettingsModel.defaultSettings() {
    return AppSettingsModel(
      churchName: 'Church of Grace',
      currency: 'INR',
      currencySymbol: '₹',
      darkMode: false,
      administratorName: 'Administrator',
      email: '',
    );
  }

  factory AppSettingsModel.fromMap(Map<String, dynamic> data) {
    return AppSettingsModel(
      churchName: data['churchName'] as String? ?? 'Church',
      currency: data['currency'] as String? ?? 'INR',
      currencySymbol: data['currencySymbol'] as String? ?? '₹',
      darkMode: data['darkMode'] as bool? ?? false,
      administratorName: data['administratorName'] as String? ?? 'Administrator',
      email: data['email'] as String? ?? '',
      logoUrl: data['logoUrl'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'churchName': churchName,
      'currency': currency,
      'currencySymbol': currencySymbol,
      'darkMode': darkMode,
      'administratorName': administratorName,
      'email': email,
      if (logoUrl != null && logoUrl!.isNotEmpty) 'logoUrl': logoUrl,
    };
  }

  AppSettingsModel copyWith({
    String? churchName,
    String? currency,
    String? currencySymbol,
    bool? darkMode,
    String? administratorName,
    String? email,
    String? logoUrl,
  }) {
    return AppSettingsModel(
      churchName: churchName ?? this.churchName,
      currency: currency ?? this.currency,
      currencySymbol: currencySymbol ?? this.currencySymbol,
      darkMode: darkMode ?? this.darkMode,
      administratorName: administratorName ?? this.administratorName,
      email: email ?? this.email,
      logoUrl: logoUrl ?? this.logoUrl,
    );
  }
}

class CurrencyOption {
  final String code;
  final String symbol;
  final String name;

  const CurrencyOption({
    required this.code,
    required this.symbol,
    required this.name,
  });

  static const List<CurrencyOption> supportedCurrencies = [
    CurrencyOption(code: 'INR', symbol: '₹', name: 'Indian Rupee'),
    CurrencyOption(code: 'USD', symbol: '\$', name: 'US Dollar'),
    CurrencyOption(code: 'EUR', symbol: '€', name: 'Euro'),
    CurrencyOption(code: 'GBP', symbol: '£', name: 'British Pound'),
    CurrencyOption(code: 'CAD', symbol: 'C\$', name: 'Canadian Dollar'),
    CurrencyOption(code: 'AUD', symbol: 'A\$', name: 'Australian Dollar'),
    CurrencyOption(code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling'),
    CurrencyOption(code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi'),
    CurrencyOption(code: 'NGN', symbol: '₦', name: 'Nigerian Naira'),
  ];
}
