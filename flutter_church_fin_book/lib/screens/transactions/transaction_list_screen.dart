import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/transaction_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/member_provider.dart';
import '../../providers/settings_provider.dart';
import '../../widgets/transaction_tile.dart';
import 'transaction_form_screen.dart';

class TransactionListScreen extends StatelessWidget {
  const TransactionListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final txProvider = context.watch<TransactionProvider>();
    final memberProvider = context.watch<MemberProvider>();
    final settings = context.watch<SettingsProvider>();
    final uid = context.watch<AuthProvider>().user?.uid;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final transactions = txProvider.filteredTransactions;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Transactions', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_rounded),
            tooltip: 'Add Transaction',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const TransactionFormScreen()),
              );
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // Search & Filter header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
            child: Column(
              children: [
                TextField(
                  onChanged: txProvider.setSearchQuery,
                  decoration: InputDecoration(
                    hintText: 'Search description, category, amount...',
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: txProvider.searchQuery.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear),
                            onPressed: () => txProvider.setSearchQuery(''),
                          )
                        : null,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                ),
                const SizedBox(height: 10),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      FilterChip(
                        selected: txProvider.typeFilter == null,
                        label: const Text('All'),
                        onSelected: (_) => txProvider.setTypeFilter(null),
                      ),
                      const SizedBox(width: 8),
                      FilterChip(
                        selected: txProvider.typeFilter == TransactionType.income,
                        label: const Text('Income Only'),
                        selectedColor: AppColors.incomeLight,
                        checkmarkColor: AppColors.income,
                        onSelected: (_) => txProvider.setTypeFilter(TransactionType.income),
                      ),
                      const SizedBox(width: 8),
                      FilterChip(
                        selected: txProvider.typeFilter == TransactionType.expense,
                        label: const Text('Expenses Only'),
                        selectedColor: AppColors.expenseLight,
                        checkmarkColor: AppColors.expense,
                        onSelected: (_) => txProvider.setTypeFilter(TransactionType.expense),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),

          // Transaction Feed
          Expanded(
            child: txProvider.isLoading
                ? const Center(child: CircularProgressIndicator())
                : transactions.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.receipt_long_outlined, size: 64, color: Colors.grey[400]),
                            const SizedBox(height: 16),
                            Text(
                              'No transactions recorded yet',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: isDark ? Colors.white70 : Colors.black87,
                              ),
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'Tap the + button to record offerings or church expenses.',
                              style: TextStyle(fontSize: 13, color: Colors.grey),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        itemCount: transactions.length,
                        itemBuilder: (context, index) {
                          final tx = transactions[index];
                          final member = memberProvider.getMemberById(tx.memberId);

                          return Dismissible(
                            key: Key(tx.id),
                            direction: DismissDirection.endToStart,
                            background: Container(
                              alignment: Alignment.centerRight,
                              padding: const EdgeInsets.only(right: 24),
                              color: Colors.red,
                              child: const Icon(Icons.delete_outline, color: Colors.white),
                            ),
                            confirmDismiss: (_) async {
                              return await showDialog<bool>(
                                context: context,
                                builder: (ctx) => AlertDialog(
                                  title: const Text('Delete Transaction?'),
                                  content: Text('Are you sure you want to delete ${tx.category} record?'),
                                  actions: [
                                    TextButton(
                                      onPressed: () => Navigator.pop(ctx, false),
                                      child: const Text('Cancel'),
                                    ),
                                    TextButton(
                                      onPressed: () => Navigator.pop(ctx, true),
                                      child: const Text('Delete', style: TextStyle(color: Colors.red)),
                                    ),
                                  ],
                                ),
                              );
                            },
                            onDismissed: (_) {
                              if (uid != null) {
                                txProvider.deleteTransaction(uid, tx.id);
                              }
                            },
                            child: TransactionTile(
                              transaction: tx,
                              member: member,
                              formattedAmount: settings.formatAmount(tx.amount),
                              onTap: () {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => TransactionFormScreen(editTransaction: tx),
                                  ),
                                );
                              },
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
