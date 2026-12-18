import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/member_provider.dart';
import '../../providers/settings_provider.dart';
import '../../services/gemini_service.dart';

class AiAdvisorScreen extends StatefulWidget {
  const AiAdvisorScreen({super.key});

  @override
  State<AiAdvisorScreen> createState() => _AiAdvisorScreenState();
}

class _AiAdvisorScreenState extends State<AiAdvisorScreen> {
  final _queryController = TextEditingController();
  final List<String> _suggestedQueries = [
    'Draft a thank you note for tithers',
    'Analyze our spending habits',
    'How can we reduce ministry expenses?',
    'Summarize this month\'s finances for the council',
  ];

  String? _response;
  bool _isLoading = false;

  @override
  void dispose() {
    _queryController.dispose();
    super.dispose();
  }

  Future<void> _askAi(String query) async {
    if (query.trim().isEmpty) return;

    final txProvider = context.read<TransactionProvider>();
    final memberProvider = context.read<MemberProvider>();
    final settings = context.read<SettingsProvider>();

    setState(() {
      _isLoading = true;
      _response = null;
    });

    try {
      const apiKey = String.fromEnvironment('GEMINI_API_KEY', defaultValue: '');
      final gemini = GeminiService(apiKey: apiKey);

      final reply = await gemini.generateFinancialAdvice(
        transactions: txProvider.allTransactions,
        members: memberProvider.members,
        query: query,
        currencySymbol: settings.currencySymbol,
      );

      if (mounted) {
        setState(() {
          _response = reply;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _response = 'Could not reach Gemini AI: ${e.toString()}';
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            Icon(Icons.auto_awesome, color: AppColors.accent, size: 20),
            SizedBox(width: 8),
            Text('Smart Stewardship Advisor', style: TextStyle(fontWeight: FontWeight.bold)),
          ],
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Intro Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: isDark ? AppColors.borderDark : AppColors.borderLight,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'AI Financial Stewardship Assistant',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Powered by Gemini 3.8 Flash. Ask questions about your church accounts, draft pastoral acknowledgements, or request budget stewardship advice.',
                    style: TextStyle(
                      fontSize: 13,
                      height: 1.4,
                      color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Prompt input
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _queryController,
                          minLines: 1,
                          maxLines: 4,
                          decoration: InputDecoration(
                            hintText: 'Ask anything about your finances...',
                            hintStyle: const TextStyle(fontSize: 13),
                            filled: true,
                            fillColor: isDark ? Colors.black26 : Colors.grey[100],
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: BorderSide.none,
                            ),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                          ),
                          onSubmitted: _askAi,
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        style: IconButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          padding: const EdgeInsets.all(12),
                        ),
                        onPressed: _isLoading
                            ? null
                            : () => _askAi(_queryController.text),
                        icon: _isLoading
                            ? const SizedBox(
                                height: 18,
                                width: 18,
                                child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                              )
                            : const Icon(Icons.send_rounded, color: Colors.white, size: 20),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Suggested Queries
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _suggestedQueries.map((q) {
                return ActionChip(
                  label: Text(q, style: const TextStyle(fontSize: 12)),
                  backgroundColor: isDark ? AppColors.surfaceDark : Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                    side: BorderSide(
                      color: isDark ? AppColors.borderDark : AppColors.borderLight,
                    ),
                  ),
                  onPressed: () {
                    _queryController.text = q;
                    _askAi(q);
                  },
                );
              }).toList(),
            ),
            const SizedBox(height: 24),

            // AI Response Display
            if (_isLoading) ...[
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32),
                  child: Column(
                    children: [
                      CircularProgressIndicator(color: AppColors.primary),
                      SizedBox(height: 16),
                      Text('Consulting Gemini AI on church ledger...'),
                    ],
                  ),
                ),
              ),
            ] else if (_response != null) ...[
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: AppColors.accent.withValues(alpha: 0.4),
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.auto_awesome, color: AppColors.accent, size: 18),
                            SizedBox(width: 8),
                            Text(
                              'Stewardship Recommendation',
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                            ),
                          ],
                        ),
                        IconButton(
                          icon: const Icon(Icons.copy_rounded, size: 18),
                          tooltip: 'Copy advice',
                          onPressed: () {
                            Clipboard.setData(ClipboardData(text: _response!));
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Copied to clipboard!')),
                            );
                          },
                        ),
                      ],
                    ),
                    const Divider(height: 18),
                    SelectableText(
                      _response!,
                      style: TextStyle(
                        fontSize: 14,
                        height: 1.6,
                        color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
