import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/app_settings_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/settings_provider.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _churchNameController;
  late TextEditingController _adminNameController;
  late CurrencyOption _selectedCurrency;

  @override
  void initState() {
    super.initState();
    final settings = context.read<SettingsProvider>().settings;
    _churchNameController = TextEditingController(text: settings.churchName);
    _adminNameController = TextEditingController(text: settings.administratorName);
    _selectedCurrency = CurrencyOption.supportedCurrencies.firstWhere(
      (c) => c.code == settings.currency,
      orElse: () => CurrencyOption.supportedCurrencies.first,
    );
  }

  @override
  void dispose() {
    _churchNameController.dispose();
    _adminNameController.dispose();
    super.dispose();
  }

  Future<void> _saveSettings() async {
    if (!_formKey.currentState!.validate()) return;
    final uid = context.read<AuthProvider>().user?.uid;
    if (uid == null) return;

    final settingsProvider = context.read<SettingsProvider>();
    final current = settingsProvider.settings;

    final updated = current.copyWith(
      churchName: _churchNameController.text.trim(),
      administratorName: _adminNameController.text.trim(),
      currency: _selectedCurrency.code,
      currencySymbol: _selectedCurrency.symbol,
    );

    await settingsProvider.updateSettings(uid, updated);

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Settings saved successfully')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final settingsProvider = context.watch<SettingsProvider>();
    final uid = auth.user?.uid;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // User Account Header Card
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? AppColors.borderDark : AppColors.borderLight,
                  ),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 28,
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      child: Text(
                        auth.user?.email != null && auth.user!.email!.isNotEmpty
                            ? auth.user!.email![0].toUpperCase()
                            : 'A',
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            auth.userProfile?.name ?? 'Administrator',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            auth.user?.email ?? '',
                            style: TextStyle(
                              fontSize: 12,
                              color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // Church Preferences Header
              Text(
                'Church Details',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                ),
              ),
              const SizedBox(height: 10),

              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? AppColors.borderDark : AppColors.borderLight,
                  ),
                ),
                child: Column(
                  children: [
                    TextFormField(
                      controller: _churchNameController,
                      decoration: const InputDecoration(
                        labelText: 'Church Name',
                        prefixIcon: Icon(Icons.church_outlined),
                      ),
                      validator: (val) => val == null || val.trim().isEmpty ? 'Enter church name' : null,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _adminNameController,
                      decoration: const InputDecoration(
                        labelText: 'Administrator Name',
                        prefixIcon: Icon(Icons.badge_outlined),
                      ),
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<CurrencyOption>(
                      value: _selectedCurrency,
                      decoration: const InputDecoration(
                        labelText: 'Currency',
                        prefixIcon: Icon(Icons.monetization_on_outlined),
                      ),
                      items: CurrencyOption.supportedCurrencies.map((c) {
                        return DropdownMenuItem(
                          value: c,
                          child: Text('${c.name} (${c.symbol})'),
                        );
                      }).toList(),
                      onChanged: (val) {
                        if (val != null) setState(() => _selectedCurrency = val);
                      },
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                      onPressed: settingsProvider.isSaving ? null : _saveSettings,
                      child: settingsProvider.isSaving
                          ? const SizedBox(
                              height: 18,
                              width: 18,
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                            )
                          : const Text('Save Details', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // Appearance
              Text(
                'Appearance & Theme',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                ),
              ),
              const SizedBox(height: 10),

              Container(
                decoration: BoxDecoration(
                  color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? AppColors.borderDark : AppColors.borderLight,
                  ),
                ),
                child: SwitchListTile(
                  title: const Text('Dark Theme Mode', style: TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: const Text('Switch between light cream and dark obsidian', style: TextStyle(fontSize: 12)),
                  value: settingsProvider.isDarkMode,
                  activeColor: AppColors.primary,
                  onChanged: (val) {
                    if (uid != null) {
                      settingsProvider.toggleDarkMode(uid);
                    }
                  },
                ),
              ),
              const SizedBox(height: 28),

              // Account Log Out
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: Colors.red,
                  side: const BorderSide(color: Colors.red),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                icon: const Icon(Icons.logout_rounded),
                label: const Text('Sign Out of Church Fin Book', style: TextStyle(fontWeight: FontWeight.bold)),
                onPressed: () async {
                  await auth.signOut();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
