import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/transaction_model.dart';
import '../../models/member_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/member_provider.dart';
import '../../providers/budget_provider.dart';
import '../../providers/settings_provider.dart';
import '../../widgets/receipt_scanner_sheet.dart';

class TransactionFormScreen extends StatefulWidget {
  final TransactionModel? editTransaction;
  final TransactionType initialType;

  const TransactionFormScreen({
    super.key,
    this.editTransaction,
    this.initialType = TransactionType.income,
  });

  @override
  State<TransactionFormScreen> createState() => _TransactionFormScreenState();
}

class _TransactionFormScreenState extends State<TransactionFormScreen> {
  static const List<int> _quickAmounts = [100, 500, 1000, 2000, 5000];

  final _formKey = GlobalKey<FormState>();
  final ImagePicker _imagePicker = ImagePicker();

  late TransactionType _type;
  late DateTime _selectedDate;
  final _amountController = TextEditingController();
  final _descriptionController = TextEditingController();
  String? _selectedCategory;
  String? _selectedMemberId;
  String? _selectedBudgetId;
  String? _attachmentBase64Url;
  PaymentMethod _paymentMethod = PaymentMethod.cash;
  bool _isAnonymous = false;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    if (widget.editTransaction != null) {
      final tx = widget.editTransaction!;
      _type = tx.type;
      _selectedDate = DateTime.tryParse(tx.date) ?? DateTime.now();
      _amountController.text = tx.amount.toString();
      _descriptionController.text = tx.description;
      _selectedCategory = tx.category;
      _selectedMemberId = tx.memberId;
      _isAnonymous = tx.type == TransactionType.income && (tx.memberId == null || tx.memberId!.isEmpty);
      _selectedBudgetId = tx.budgetId;
      _attachmentBase64Url = tx.attachmentUrl;
      _paymentMethod = tx.paymentMethod;
    } else {
      _type = widget.initialType;
      _selectedDate = DateTime.now();
      _selectedCategory = _type == TransactionType.income
          ? TransactionCategories.incomeCategories.first
          : TransactionCategories.expenseCategories.first;
      _isAnonymous = false;
    }
  }

  @override
  void dispose() {
    _amountController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  void _onScanResult(Map<String, dynamic> data) {
    setState(() {
      if (data.containsKey('amount') && data['amount'] != null) {
        _amountController.text = data['amount'].toString();
      }
      if (data.containsKey('date') && data['date'] != null) {
        final parsed = DateTime.tryParse(data['date'].toString());
        if (parsed != null) _selectedDate = parsed;
      }
      if (data.containsKey('description') && data['description'] != null) {
        _descriptionController.text = data['description'].toString();
      }
      if (data.containsKey('category') && data['category'] != null) {
        _selectedCategory = data['category'].toString();
      }
    });

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Receipt details filled automatically with Gemini AI!')),
    );
  }

  Future<void> _attachReceiptImage() async {
    final XFile? file = await _imagePicker.pickImage(
      source: ImageSource.gallery,
      maxWidth: 1200,
      imageQuality: 75,
    );
    if (file == null) return;
    final bytes = await file.readAsBytes();
    final base64Str = base64Encode(bytes);
    setState(() {
      _attachmentBase64Url = 'data:image/jpeg;base64,$base64Str';
    });
  }

  void _showQuickAddMemberDialog() {
    final nameCtrl = TextEditingController();
    final mobileCtrl = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Quick Add Parish Member'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Member Full Name',
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: mobileCtrl,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Mobile Number',
                prefixIcon: Icon(Icons.phone_outlined),
              ),
            ),
          ],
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
              if (nameCtrl.text.trim().isEmpty) return;
              final uid = context.read<AuthProvider>().user?.uid;
              if (uid == null) return;

              final newMember = MemberModel(
                id: '',
                name: nameCtrl.text.trim(),
                mobile: mobileCtrl.text.trim(),
              );
              await context.read<MemberProvider>().addMember(uid, newMember);
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Add Member'),
          ),
        ],
      ),
    );
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (picked != null) {
      setState(() => _selectedDate = picked);
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final uid = context.read<AuthProvider>().user?.uid;
    if (uid == null) return;

    final amount = double.tryParse(_amountController.text) ?? 0.0;
    if (amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter an amount greater than zero')),
      );
      return;
    }

    setState(() => _isSaving = true);
    final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);

    final tx = TransactionModel(
      id: widget.editTransaction?.id ?? '',
      date: dateStr,
      amount: amount,
      type: _type,
      category: _selectedCategory ?? (_type == TransactionType.income ? 'Tithe' : 'Other'),
      description: _descriptionController.text.trim(),
      memberId: (_type == TransactionType.income && !_isAnonymous) ? _selectedMemberId : null,
      budgetId: _selectedBudgetId,
      attachmentUrl: _attachmentBase64Url,
      paymentMethod: _paymentMethod,
    );

    final provider = context.read<TransactionProvider>();
    if (widget.editTransaction != null) {
      await provider.updateTransaction(uid, tx);
    } else {
      await provider.addTransaction(uid, tx);
    }

    if (mounted) {
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final members = context.watch<MemberProvider>().members;
    final budgets = context.watch<BudgetProvider>().budgets;
    final settings = context.watch<SettingsProvider>();

    final categories = _type == TransactionType.income
        ? TransactionCategories.incomeCategories
        : TransactionCategories.expenseCategories;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.editTransaction != null ? 'Edit Transaction' : 'Record Transaction',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            tooltip: 'Scan Receipt with AI',
            icon: const Icon(Icons.document_scanner_outlined),
            onPressed: () {
              ReceiptScannerSheet.show(
                context,
                geminiApiKey: const String.fromEnvironment('GEMINI_API_KEY', defaultValue: ''),
                onReceiptScanned: _onScanResult,
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Segmented Income / Expense Tabs
              Container(
                decoration: BoxDecoration(
                  color: isDark ? AppColors.surfaceDark : Colors.grey[200],
                  borderRadius: BorderRadius.circular(14),
                ),
                padding: const EdgeInsets.all(4),
                child: Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          setState(() {
                            _type = TransactionType.income;
                            if (!TransactionCategories.incomeCategories.contains(_selectedCategory)) {
                              _selectedCategory = TransactionCategories.incomeCategories.first;
                            }
                          });
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _type == TransactionType.income
                                ? AppColors.income
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.arrow_downward_rounded,
                                size: 18,
                                color: _type == TransactionType.income ? Colors.white : Colors.grey,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                'Received (Income)',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: _type == TransactionType.income ? Colors.white : Colors.grey,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          setState(() {
                            _type = TransactionType.expense;
                            if (!TransactionCategories.expenseCategories.contains(_selectedCategory)) {
                              _selectedCategory = TransactionCategories.expenseCategories.first;
                            }
                          });
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _type == TransactionType.expense
                                ? AppColors.expense
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.arrow_upward_rounded,
                                size: 18,
                                color: _type == TransactionType.expense ? Colors.white : Colors.grey,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                'Paid (Expense)',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: _type == TransactionType.expense ? Colors.white : Colors.grey,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Date Picker Field
              InkWell(
                onTap: _pickDate,
                borderRadius: BorderRadius.circular(12),
                child: InputDecorator(
                  decoration: const InputDecoration(
                    labelText: 'Transaction Date',
                    prefixIcon: Icon(Icons.calendar_today_outlined),
                    suffixIcon: Icon(Icons.arrow_drop_down),
                  ),
                  child: Text(
                    DateFormat('yyyy-MM-dd (EEEE)').format(_selectedDate),
                    style: const TextStyle(fontSize: 15),
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // Amount Field
              TextFormField(
                controller: _amountController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  fontFeatures: [FontFeature.tabularFigures()],
                ),
                decoration: InputDecoration(
                  labelText: 'Amount',
                  prefixText: '${settings.currencySymbol} ',
                  prefixIcon: const Icon(Icons.currency_exchange),
                ),
                validator: (val) {
                  if (val == null || val.trim().isEmpty) return 'Please enter amount';
                  if (double.tryParse(val) == null) return 'Enter a valid number';
                  return null;
                },
              ),
              const SizedBox(height: 10),

              // Quick Amount Chips
              Wrap(
                spacing: 8,
                children: _quickAmounts.map((preset) {
                  return ActionChip(
                    label: Text(
                      '+${settings.currencySymbol}$preset',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                    onPressed: () {
                      final current = double.tryParse(_amountController.text) ?? 0.0;
                      _amountController.text = (current + preset).toStringAsFixed(0);
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),

              // Category Field
              DropdownButtonFormField<String>(
                value: categories.contains(_selectedCategory) ? _selectedCategory : categories.first,
                decoration: const InputDecoration(
                  labelText: 'Category',
                  prefixIcon: Icon(Icons.category_outlined),
                ),
                items: categories.map((cat) {
                  return DropdownMenuItem(value: cat, child: Text(cat));
                }).toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _selectedCategory = val);
                },
              ),
              const SizedBox(height: 16),

              // Payment Method Field
              DropdownButtonFormField<PaymentMethod>(
                value: _paymentMethod,
                decoration: const InputDecoration(
                  labelText: 'Payment Method',
                  prefixIcon: Icon(Icons.payment_outlined),
                ),
                items: PaymentMethod.values.map((method) {
                  return DropdownMenuItem(value: method, child: Text(method.label));
                }).toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _paymentMethod = val);
                },
              ),
              const SizedBox(height: 16),

              // Anonymous Toggle + Member Association (If Income)
              if (_type == TransactionType.income) ...[
                SwitchListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  tileColor: isDark ? AppColors.surfaceDark : Colors.grey[100],
                  secondary: const Icon(Icons.person_off_outlined),
                  title: const Text(
                    'Anonymous Contribution',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  subtitle: const Text(
                    'Record without linking to a parish member',
                    style: TextStyle(fontSize: 12),
                  ),
                  value: _isAnonymous,
                  onChanged: (val) {
                    setState(() {
                      _isAnonymous = val;
                      if (val) _selectedMemberId = null;
                    });
                  },
                ),
                const SizedBox(height: 16),
                if (!_isAnonymous) ...[
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String?>(
                          value: _selectedMemberId,
                          decoration: const InputDecoration(
                            labelText: 'Associated Member',
                            prefixIcon: Icon(Icons.person_search_outlined),
                          ),
                          items: [
                            const DropdownMenuItem<String?>(
                              value: null,
                              child: Text('Select Member'),
                            ),
                            ...members.map((m) {
                              return DropdownMenuItem<String?>(
                                value: m.id,
                                child: Text('${m.name} (${m.mobile})'),
                              );
                            }),
                          ],
                          onChanged: (val) => setState(() => _selectedMemberId = val),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filledTonal(
                        tooltip: 'Quick Add Member',
                        onPressed: _showQuickAddMemberDialog,
                        icon: const Icon(Icons.person_add_alt_1_rounded),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                ],
              ],

              // Budget Linking (If Expense)
              if (_type == TransactionType.expense && budgets.isNotEmpty) ...[
                DropdownButtonFormField<String?>(
                  value: _selectedBudgetId,
                  decoration: const InputDecoration(
                    labelText: 'Link to Ministry Budget (Optional)',
                    prefixIcon: Icon(Icons.pie_chart_outline),
                  ),
                  items: [
                    const DropdownMenuItem<String?>(
                      value: null,
                      child: Text('General Church Expense (Unlinked)'),
                    ),
                    ...budgets.map((b) {
                      return DropdownMenuItem<String?>(
                        value: b.id,
                        child: Text(b.name),
                      );
                    }),
                  ],
                  onChanged: (val) => setState(() => _selectedBudgetId = val),
                ),
                const SizedBox(height: 16),
              ],

              // Description / Notes
              TextFormField(
                controller: _descriptionController,
                maxLines: 2,
                decoration: InputDecoration(
                  labelText: 'Description or Notes',
                  hintText: _type == TransactionType.income
                      ? 'e.g. Sunday Service Tithes, General Thanksgiving'
                      : 'e.g. Electric bill for church hall, communion supplies',
                  prefixIcon: const Icon(Icons.notes_outlined),
                ),
              ),
              const SizedBox(height: 16),

              // Receipt Attachment Row
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _attachReceiptImage,
                      icon: Icon(
                        _attachmentBase64Url != null
                            ? Icons.check_circle_rounded
                            : Icons.attach_file_rounded,
                        color: _attachmentBase64Url != null ? AppColors.income : null,
                      ),
                      label: Text(
                        _attachmentBase64Url != null
                            ? 'Receipt Image Attached'
                            : 'Attach Receipt Image',
                      ),
                    ),
                  ),
                  if (_attachmentBase64Url != null) ...[
                    const SizedBox(width: 8),
                    IconButton(
                      tooltip: 'Remove attachment',
                      icon: const Icon(Icons.delete_outline, color: Colors.red),
                      onPressed: () => setState(() => _attachmentBase64Url = null),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 28),

              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor:
                      _type == TransactionType.income ? AppColors.income : AppColors.expense,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: _isSaving ? null : _save,
                icon: _isSaving
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Icon(Icons.save_rounded),
                label: Text(
                  widget.editTransaction != null
                      ? 'Update Record'
                      : 'Record ${_type == TransactionType.income ? "Income" : "Expense"}',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
