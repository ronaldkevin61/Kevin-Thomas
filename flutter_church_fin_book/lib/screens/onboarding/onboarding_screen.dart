import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/app_settings_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/settings_provider.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _churchNameController = TextEditingController(text: 'Grace Community Church');
  final _adminNameController = TextEditingController();
  CurrencyOption _selectedCurrency = CurrencyOption.supportedCurrencies[0]; // INR default
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    final auth = context.read<AuthProvider>();
    _adminNameController.text = auth.userProfile?.name ?? auth.user?.displayName ?? 'Treasurer';
  }

  @override
  void dispose() {
    _churchNameController.dispose();
    _adminNameController.dispose();
    super.dispose();
  }

  Future<void> _completeOnboarding() async {
    if (!_formKey.currentState!.validate()) return;

    final auth = context.read<AuthProvider>();
    final settings = context.read<SettingsProvider>();
    final uid = auth.user?.uid;
    if (uid == null) return;

    setState(() => _isLoading = true);

    final newSettings = AppSettingsModel(
      churchName: _churchNameController.text.trim(),
      currency: _selectedCurrency.code,
      currencySymbol: _selectedCurrency.symbol,
      darkMode: false,
      administratorName: _adminNameController.text.trim(),
      email: auth.user?.email ?? '',
    );

    await settings.updateSettings(uid, newSettings);
    auth.completeOnboarding();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: const Icon(Icons.church_rounded, color: Colors.white, size: 34),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Welcome to Church Fin Book',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                      color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Set up your church profile to start managing your accounts.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13,
                      color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
                    ),
                  ),
                  const SizedBox(height: 28),

                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: isDark ? AppColors.borderDark : AppColors.borderLight,
                      ),
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextFormField(
                            controller: _churchNameController,
                            decoration: const InputDecoration(
                              labelText: 'Church Name',
                              prefixIcon: Icon(Icons.account_balance_outlined),
                            ),
                            validator: (val) => val == null || val.trim().isEmpty
                                ? 'Please enter your church name'
                                : null,
                          ),
                          const SizedBox(height: 18),

                          DropdownButtonFormField<CurrencyOption>(
                            value: _selectedCurrency,
                            decoration: const InputDecoration(
                              labelText: 'Accounting Currency',
                              prefixIcon: Icon(Icons.monetization_on_outlined),
                            ),
                            items: CurrencyOption.supportedCurrencies.map((c) {
                              return DropdownMenuItem(
                                value: c,
                                child: Text('${c.name} (${c.symbol} ${c.code})'),
                              );
                            }).toList(),
                            onChanged: (val) {
                              if (val != null) {
                                setState(() => _selectedCurrency = val);
                              }
                            },
                          ),
                          const SizedBox(height: 18),

                          TextFormField(
                            controller: _adminNameController,
                            decoration: const InputDecoration(
                              labelText: 'Administrator / Treasurer Name',
                              prefixIcon: Icon(Icons.badge_outlined),
                            ),
                            validator: (val) => val == null || val.trim().isEmpty
                                ? 'Please enter administrator name'
                                : null,
                          ),
                          const SizedBox(height: 28),

                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                            onPressed: _isLoading ? null : _completeOnboarding,
                            child: _isLoading
                                ? const SizedBox(
                                    height: 20,
                                    width: 20,
                                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                  )
                                : const Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Text('Launch Church Book', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                      SizedBox(width: 8),
                                      Icon(Icons.arrow_forward_rounded, size: 18),
                                    ],
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
