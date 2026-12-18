import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:fl_chart/fl_chart.dart';
import '../../constants/app_colors.dart';
import '../../models/transaction_model.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/settings_provider.dart';

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});

  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> {
  int _selectedYear = DateTime.now().year;

  Map<int, Map<String, double>> _calculateMonthlyTotals(List<TransactionModel> transactions) {
    // Month 1..12 -> { 'income': double, 'expense': double }
    final Map<int, Map<String, double>> result = {};
    for (int i = 1; i <= 12; i++) {
      result[i] = {'income': 0.0, 'expense': 0.0};
    }

    for (var tx in transactions) {
      final date = DateTime.tryParse(tx.date);
      if (date != null && date.year == _selectedYear) {
        final month = date.month;
        if (tx.type == TransactionType.income) {
          result[month]!['income'] = (result[month]!['income'] ?? 0) + tx.amount;
        } else {
          result[month]!['expense'] = (result[month]!['expense'] ?? 0) + tx.amount;
        }
      }
    }
    return result;
  }

  Map<String, double> _calculateCategoryBreakdown(
    List<TransactionModel> transactions,
    TransactionType type,
  ) {
    final Map<String, double> categories = {};
    for (var tx in transactions) {
      if (tx.type == type) {
        categories[tx.category] = (categories[tx.category] ?? 0.0) + tx.amount;
      }
    }
    return categories;
  }

  @override
  Widget build(BuildContext context) {
    final txProvider = context.watch<TransactionProvider>();
    final settings = context.watch<SettingsProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final monthlyData = _calculateMonthlyTotals(txProvider.allTransactions);
    final incomeCategories = _calculateCategoryBreakdown(
      txProvider.allTransactions,
      TransactionType.income,
    );
    final expenseCategories = _calculateCategoryBreakdown(
      txProvider.allTransactions,
      TransactionType.expense,
    );

    return Scaffold(
      appBar: AppBar(
        title: const Text('Financial Reports', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          DropdownButton<int>(
            value: _selectedYear,
            underline: const SizedBox(),
            items: [DateTime.now().year - 1, DateTime.now().year, DateTime.now().year + 1]
                .map((y) => DropdownMenuItem(value: y, child: Text('$y')))
                .toList(),
            onChanged: (val) {
              if (val != null) setState(() => _selectedYear = val);
            },
          ),
          const SizedBox(width: 16),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Net Stewardship Summary Banner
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
                  const Text(
                    'Yearly Financial Summary',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      Column(
                        children: [
                          const Text('Total Received', style: TextStyle(fontSize: 11, color: Colors.grey)),
                          const SizedBox(height: 4),
                          Text(
                            settings.formatAmount(txProvider.totalIncome),
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: AppColors.income,
                              fontFeatures: [FontFeature.tabularFigures()],
                            ),
                          ),
                        ],
                      ),
                      Container(width: 1, height: 32, color: Colors.grey[300]),
                      Column(
                        children: [
                          const Text('Total Spent', style: TextStyle(fontSize: 11, color: Colors.grey)),
                          const SizedBox(height: 4),
                          Text(
                            settings.formatAmount(txProvider.totalExpense),
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: AppColors.expense,
                              fontFeatures: [FontFeature.tabularFigures()],
                            ),
                          ),
                        ],
                      ),
                      Container(width: 1, height: 32, color: Colors.grey[300]),
                      Column(
                        children: [
                          const Text('Net Balance', style: TextStyle(fontSize: 11, color: Colors.grey)),
                          const SizedBox(height: 4),
                          Text(
                            settings.formatAmount(txProvider.netBalance),
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: txProvider.netBalance >= 0 ? AppColors.primary : Colors.red,
                              fontFeatures: const [FontFeature.tabularFigures()],
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Bar Chart Section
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
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Monthly Inflow vs Outflow',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                      ),
                      Row(
                        children: [
                          Container(width: 10, height: 10, color: AppColors.income),
                          const SizedBox(width: 4),
                          const Text('Income', style: TextStyle(fontSize: 11)),
                          const SizedBox(width: 12),
                          Container(width: 10, height: 10, color: AppColors.expense),
                          const SizedBox(width: 4),
                          const Text('Expense', style: TextStyle(fontSize: 11)),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  SizedBox(
                    height: 220,
                    child: BarChart(
                      BarChartData(
                        alignment: BarChartAlignment.spaceAround,
                        maxY: _calculateMaxY(monthlyData),
                        barTouchData: BarTouchData(enabled: true),
                        titlesData: FlTitlesData(
                          show: true,
                          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                          bottomTitles: AxisTitles(
                            sideTitles: SideTitles(
                              showTitles: true,
                              getTitlesWidget: (val, meta) {
                                const months = [
                                  'J', 'F', 'M', 'A', 'M', 'J',
                                  'J', 'A', 'S', 'O', 'N', 'D'
                                ];
                                final index = val.toInt() - 1;
                                if (index >= 0 && index < months.length) {
                                  return Padding(
                                    padding: const EdgeInsets.only(top: 6),
                                    child: Text(
                                      months[index],
                                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                                    ),
                                  );
                                }
                                return const SizedBox();
                              },
                            ),
                          ),
                        ),
                        gridData: const FlGridData(show: false),
                        borderData: FlBorderData(show: false),
                        barGroups: List.generate(12, (index) {
                          final m = index + 1;
                          final inc = monthlyData[m]?['income'] ?? 0.0;
                          final exp = monthlyData[m]?['expense'] ?? 0.0;
                          return BarChartGroupData(
                            x: m,
                            barRods: [
                              BarChartRodData(
                                toY: inc,
                                color: AppColors.income,
                                width: 6,
                                borderRadius: BorderRadius.circular(3),
                              ),
                              BarChartRodData(
                                toY: exp,
                                color: AppColors.expense,
                                width: 6,
                                borderRadius: BorderRadius.circular(3),
                              ),
                            ],
                          );
                        }),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Category Breakdown Section
            Text(
              'Income Sources Breakdown',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 15,
                color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
              ),
            ),
            const SizedBox(height: 10),
            _buildCategoryList(context, incomeCategories, txProvider.totalIncome, AppColors.income),

            const SizedBox(height: 20),
            Text(
              'Expense Categories Breakdown',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 15,
                color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
              ),
            ),
            const SizedBox(height: 10),
            _buildCategoryList(context, expenseCategories, txProvider.totalExpense, AppColors.expense),
          ],
        ),
      ),
    );
  }

  double _calculateMaxY(Map<int, Map<String, double>> data) {
    double maxVal = 1000.0;
    for (var m in data.values) {
      if ((m['income'] ?? 0) > maxVal) maxVal = m['income']!;
      if ((m['expense'] ?? 0) > maxVal) maxVal = m['expense']!;
    }
    return maxVal * 1.15;
  }

  Widget _buildCategoryList(
    BuildContext context,
    Map<String, double> categories,
    double total,
    Color color,
  ) {
    final settings = context.watch<SettingsProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (categories.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(14),
        ),
        child: const Text('No records found for this category set.', style: TextStyle(color: Colors.grey)),
      );
    }

    final sorted = categories.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? AppColors.borderDark : AppColors.borderLight,
        ),
      ),
      child: Column(
        children: sorted.map((entry) {
          final pct = total > 0 ? (entry.value / total) : 0.0;
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(entry.key, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                    Text(
                      settings.formatAmount(entry.value),
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: color,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                LinearProgressIndicator(
                  value: pct,
                  minHeight: 4,
                  backgroundColor: isDark ? Colors.grey[800] : Colors.grey[200],
                  color: color,
                ),
              ],
            ),
          );
        }).toList(),
      ),
    );
  }
}
