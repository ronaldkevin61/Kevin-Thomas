import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/budget_model.dart';
import '../../models/transaction_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/budget_provider.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/settings_provider.dart';

class BudgetScreen extends StatelessWidget {
  const BudgetScreen({super.key});

  void _showAddBudgetDialog(BuildContext context, [BudgetModel? editBudget]) {
    final formKey = GlobalKey<FormState>();
    final nameController = TextEditingController(text: editBudget?.name ?? '');
    final amountController = TextEditingController(
      text: editBudget != null ? editBudget.amount.toString() : '',
    );
    final selectedCategories = List<String>.from(editBudget?.categories ?? []);

    showDialog(
      context: context,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setState) {
            return AlertDialog(
              title: Text(editBudget != null ? 'Edit Budget Fund' : 'New Budget Fund'),
              content: SingleChildScrollView(
                child: Form(
                  key: formKey,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextFormField(
                        controller: nameController,
                        decoration: const InputDecoration(labelText: 'Fund / Budget Name'),
                        validator: (val) => val == null || val.trim().isEmpty
                            ? 'Please enter a name'
                            : null,
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: amountController,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'Allocated Limit / Goal'),
                        validator: (val) {
                          if (val == null || val.trim().isEmpty) return 'Enter limit';
                          if (double.tryParse(val) == null) return 'Enter valid number';
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Include Expense Categories:',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: TransactionCategories.expenseCategories.map((cat) {
                          final isSelected = selectedCategories.contains(cat);
                          return FilterChip(
                            label: Text(cat, style: const TextStyle(fontSize: 11)),
                            selected: isSelected,
                            onSelected: (selected) {
                              setState(() {
                                if (selected) {
                                  selectedCategories.add(cat);
                                } else {
                                  selectedCategories.remove(cat);
                                }
                              });
                            },
                          );
                        }).toList(),
                      ),
                    ],
                  ),
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('Cancel'),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: () async {
                    if (!formKey.currentState!.validate()) return;
                    final uid = context.read<AuthProvider>().user?.uid;
                    if (uid == null) return;

                    final amount = double.tryParse(amountController.text) ?? 0.0;
                    final budget = BudgetModel(
                      id: editBudget?.id ?? '',
                      name: nameController.text.trim(),
                      amount: amount,
                      categories: selectedCategories,
                      year: DateTime.now().year,
                    );

                    final provider = context.read<BudgetProvider>();
                    if (editBudget != null) {
                      await provider.updateBudget(uid, budget);
                    } else {
                      await provider.addBudget(uid, budget);
                    }

                    if (context.mounted) Navigator.pop(ctx);
                  },
                  child: const Text('Save Fund'),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final budgetProvider = context.watch<BudgetProvider>();
    final txProvider = context.watch<TransactionProvider>();
    final settings = context.watch<SettingsProvider>();
    final uid = context.watch<AuthProvider>().user?.uid;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final budgets = budgetProvider.budgets;
    final transactions = txProvider.allTransactions;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Budgets & Funds', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_rounded),
            tooltip: 'Add Budget Fund',
            onPressed: () => _showAddBudgetDialog(context),
          ),
        ],
      ),
      body: budgetProvider.isLoading
          ? const Center(child: CircularProgressIndicator())
          : budgets.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.pie_chart_outline, size: 64, color: Colors.grey[400]),
                      const SizedBox(height: 16),
                      Text(
                        'No budget funds set up yet',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: isDark ? Colors.white70 : Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Create budget allocations to monitor ministry spending.',
                        style: TextStyle(fontSize: 13, color: Colors.grey),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () => _showAddBudgetDialog(context),
                        icon: const Icon(Icons.add),
                        label: const Text('Create First Budget'),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  itemCount: budgets.length,
                  itemBuilder: (context, index) {
                    final budget = budgets[index];
                    final spent = budgetProvider.calculateSpent(budget, transactions);
                    final progress = budgetProvider.calculateProgress(budget, transactions);
                    final isOverBudget = spent > budget.amount && budget.amount > 0;

                    return Container(
                      margin: const EdgeInsets.only(bottom: 12),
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
                              Expanded(
                                child: Text(
                                  budget.name,
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                    color: isDark
                                        ? AppColors.textPrimaryDark
                                        : AppColors.textPrimaryLight,
                                  ),
                                ),
                              ),
                              PopupMenuButton<String>(
                                icon: const Icon(Icons.more_vert, size: 20),
                                onSelected: (val) {
                                  if (val == 'edit') {
                                    _showAddBudgetDialog(context, budget);
                                  } else if (val == 'delete' && uid != null) {
                                    budgetProvider.deleteBudget(uid, budget.id);
                                  }
                                },
                                itemBuilder: (ctx) => [
                                  const PopupMenuItem(value: 'edit', child: Text('Edit')),
                                  const PopupMenuItem(
                                    value: 'delete',
                                    child: Text('Delete', style: TextStyle(color: Colors.red)),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Spent: ${settings.formatAmount(spent)}',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                  color: isOverBudget ? Colors.red : AppColors.primary,
                                  fontFeatures: const [FontFeature.tabularFigures()],
                                ),
                              ),
                              Text(
                                'Goal: ${settings.formatAmount(budget.amount)}',
                                style: TextStyle(
                                  fontSize: 13,
                                  color: isDark
                                      ? AppColors.textSecondaryDark
                                      : AppColors.textSecondaryLight,
                                  fontFeatures: const [FontFeature.tabularFigures()],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(6),
                            child: LinearProgressIndicator(
                              value: progress,
                              minHeight: 8,
                              backgroundColor: isDark ? Colors.grey[800] : Colors.grey[200],
                              color: isOverBudget ? Colors.red : AppColors.primary,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            isOverBudget
                                ? 'Exceeded by ${settings.formatAmount(spent - budget.amount)}'
                                : '${((1.0 - progress) * 100).toStringAsFixed(0)}% remaining',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: isOverBudget ? Colors.red : Colors.grey,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
    );
  }
}
