import 'dart:convert';
import 'dart:typed_data';
import 'package:google_generative_ai/google_generative_ai.dart';
import '../models/transaction_model.dart';
import '../models/member_model.dart';

class GeminiService {
  final String apiKey;
  late final GenerativeModel _model;

  GeminiService({required this.apiKey}) {
    _model = GenerativeModel(
      model: 'gemini-3.8-flash',
      apiKey: apiKey,
      systemInstruction: Content.system(
        'You are an expert financial assistant and stewardship advisor for church administration. '
        'Provide helpful, concise, practical, and encouraging stewardship advice tailored to church finance management.',
      ),
    );
  }

  // Helper to extract JSON from AI output
  String _cleanJsonResponse(String? text) {
    if (text == null) return '{}';
    String cleaned = text.replaceAll(RegExp(r'```json\s*|```\s*'), '').trim();
    return cleaned;
  }

  Future<String> generateFinancialAdvice({
    required List<TransactionModel> transactions,
    required List<MemberModel> members,
    required String query,
    required String currencySymbol,
  }) async {
    try {
      final income = transactions
          .where((t) => t.type == TransactionType.income)
          .fold(0.0, (sum, t) => sum + t.amount);

      final expense = transactions
          .where((t) => t.type == TransactionType.expense)
          .fold(0.0, (sum, t) => sum + t.amount);

      final balance = income - expense;

      final recentTxList = transactions.take(15).map((t) {
        return '${t.date}: ${t.type.name.toUpperCase()} - ${t.category} ($currencySymbol${t.amount.toStringAsFixed(2)}) - ${t.description}';
      }).join('\n');

      final contextPrompt = '''
Financial Stewardship Context:
- Currency: $currencySymbol
- Total Income: $currencySymbol${income.toStringAsFixed(2)}
- Total Expenses: $currencySymbol${expense.toStringAsFixed(2)}
- Net Current Balance: $currencySymbol${balance.toStringAsFixed(2)}
- Total Registered Church Members: ${members.length}

Recent Transactions:
$recentTxList

Church Treasurer / Pastor Question:
"$query"

Please provide clear, professional, and actionable stewardship guidance or summaries based on the real figures above.
''';

      final response = await _model.generateContent([
        Content.text(contextPrompt),
      ]);

      return response.text ??
          'I apologize, but I could not formulate financial advice at this moment.';
    } catch (e) {
      return 'AI Stewardship Assistant Error: ${e.toString()}';
    }
  }

  Future<Map<String, dynamic>?> scanReceipt({
    required Uint8List imageBytes,
    String mimeType = 'image/jpeg',
  }) async {
    try {
      final prompt = '''
Analyze this church receipt or invoice image.
Extract the following information into a single pure JSON object with the exact keys:
1. "amount": number (total amount paid or received, without currency signs)
2. "date": string (in YYYY-MM-DD format, or today if not found)
3. "description": string (short description of the items or donor purpose)
4. "category": string (choose best fit from:
   Income: ${TransactionCategories.incomeCategories.join(', ')}
   Expense: ${TransactionCategories.expenseCategories.join(', ')})

Return ONLY the valid raw JSON object. Do not include markdown code block quotes.
''';

      final response = await _model.generateContent([
        Content.multi([
          DataPart(mimeType, imageBytes),
          TextPart(prompt),
        ])
      ]);

      final cleaned = _cleanJsonResponse(response.text);
      final dynamic decoded = jsonDecode(cleaned);
      if (decoded is Map<String, dynamic>) {
        return decoded;
      }
      return null;
    } catch (e) {
      return null;
    }
  }
}
