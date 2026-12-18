import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/transaction_model.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/settings_provider.dart';

enum FileViewMode { list, smallGrid, mediumGrid }

class FileManagerScreen extends StatefulWidget {
  const FileManagerScreen({super.key});

  @override
  State<FileManagerScreen> createState() => _FileManagerScreenState();
}

class _FileManagerScreenState extends State<FileManagerScreen> {
  String _selectedYear = 'ALL';
  String _selectedMonth = 'ALL';
  String _selectedType = 'ALL';
  FileViewMode _viewMode = FileViewMode.mediumGrid;

  static const List<Map<String, String>> _months = [
    {'val': '1', 'label': 'January'},
    {'val': '2', 'label': 'February'},
    {'val': '3', 'label': 'March'},
    {'val': '4', 'label': 'April'},
    {'val': '5', 'label': 'May'},
    {'val': '6', 'label': 'June'},
    {'val': '7', 'label': 'July'},
    {'val': '8', 'label': 'August'},
    {'val': '9', 'label': 'September'},
    {'val': '10', 'label': 'October'},
    {'val': '11', 'label': 'November'},
    {'val': '12', 'label': 'December'},
  ];

  List<String> get _years {
    final currentYear = DateTime.now().year;
    final list = <String>['ALL'];
    for (int y = currentYear + 2; y >= 2020; y--) {
      list.add(y.toString());
    }
    return list;
  }

  List<TransactionModel> _getFilteredAttachmentTransactions(
    List<TransactionModel> allTransactions,
  ) {
    return allTransactions.where((tx) {
      if (tx.attachmentUrl == null || tx.attachmentUrl!.isEmpty) {
        return false;
      }
      final parsedDate = DateTime.tryParse(tx.date);
      if (_selectedYear != 'ALL' && parsedDate != null) {
        if (parsedDate.year.toString() != _selectedYear) return false;
      }
      if (_selectedMonth != 'ALL' && parsedDate != null) {
        if (parsedDate.month.toString() != _selectedMonth) return false;
      }
      if (_selectedType != 'ALL') {
        if (_selectedType == 'INCOME' && tx.type != TransactionType.income) {
          return false;
        }
        if (_selectedType == 'EXPENSE' && tx.type != TransactionType.expense) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  void _openFullReceiptModal(BuildContext context, TransactionModel tx) {
    final settings = context.read<SettingsProvider>();
    showDialog(
      context: context,
      builder: (ctx) {
        return Dialog(
          backgroundColor: Colors.black87,
          insetPadding: const EdgeInsets.all(16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          child: Stack(
            children: [
              Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Expanded(
                    child: InteractiveViewer(
                      minScale: 0.8,
                      maxScale: 4.0,
                      child: Center(
                        child: _buildAttachmentPreview(tx.attachmentUrl!, fit: BoxFit.contain),
                      ),
                    ),
                  ),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: const BoxDecoration(
                      color: AppColors.surfaceDark,
                      borderRadius: BorderRadius.vertical(bottom: Radius.circular(20)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          tx.description.isNotEmpty ? tx.description : tx.category,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${tx.date} · ${tx.category} · ${settings.formatAmount(tx.amount)}',
                          style: const TextStyle(
                            color: Colors.white70,
                            fontSize: 13,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              Positioned(
                top: 12,
                right: 12,
                child: IconButton.filled(
                  style: IconButton.styleFrom(backgroundColor: Colors.black54),
                  icon: const Icon(Icons.close, color: Colors.white),
                  onPressed: () => Navigator.pop(ctx),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildAttachmentPreview(String url, {BoxFit fit = BoxFit.cover}) {
    if (url.startsWith('data:image')) {
      try {
        final base64Str = url.split(',').last;
        final bytes = base64Decode(base64Str);
        return Image.memory(bytes, fit: fit);
      } catch (_) {
        return const Icon(Icons.receipt_long, size: 40, color: AppColors.accent);
      }
    } else if (url.startsWith('http')) {
      return Image.network(
        url,
        fit: fit,
        errorBuilder: (_, __, ___) =>
            const Icon(Icons.description_outlined, size: 40, color: AppColors.accent),
      );
    }
    return const Icon(Icons.description_outlined, size: 40, color: AppColors.accent);
  }

  @override
  Widget build(BuildContext context) {
    final txProvider = context.watch<TransactionProvider>();
    final settings = context.watch<SettingsProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final files = _getFilteredAttachmentTransactions(txProvider.allTransactions);

    return Scaffold(
      appBar: AppBar(
        title: const Text('File Manager & Receipts', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            tooltip: 'List View',
            icon: Icon(
              Icons.view_list_rounded,
              color: _viewMode == FileViewMode.list ? AppColors.primary : Colors.grey,
            ),
            onPressed: () => setState(() => _viewMode = FileViewMode.list),
          ),
          IconButton(
            tooltip: 'Compact Grid',
            icon: Icon(
              Icons.grid_on_rounded,
              color: _viewMode == FileViewMode.smallGrid ? AppColors.primary : Colors.grey,
            ),
            onPressed: () => setState(() => _viewMode = FileViewMode.smallGrid),
          ),
          IconButton(
            tooltip: 'Medium Cards',
            icon: Icon(
              Icons.grid_view_rounded,
              color: _viewMode == FileViewMode.mediumGrid ? AppColors.primary : Colors.grey,
            ),
            onPressed: () => setState(() => _viewMode = FileViewMode.mediumGrid),
          ),
        ],
      ),
      body: Column(
        children: [
          // Filter Bar
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  const Icon(Icons.filter_list, size: 18, color: Colors.grey),
                  const SizedBox(width: 8),
                  DropdownButton<String>(
                    value: _selectedYear,
                    underline: const SizedBox(),
                    items: _years.map((y) {
                      return DropdownMenuItem(
                        value: y,
                        child: Text(y == 'ALL' ? 'All Years' : y, style: const TextStyle(fontSize: 13)),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedYear = val);
                    },
                  ),
                  const SizedBox(width: 14),
                  DropdownButton<String>(
                    value: _selectedMonth,
                    underline: const SizedBox(),
                    items: [
                      const DropdownMenuItem(
                        value: 'ALL',
                        child: Text('All Months', style: TextStyle(fontSize: 13)),
                      ),
                      ..._months.map((m) {
                        return DropdownMenuItem(
                          value: m['val']!,
                          child: Text(m['label']!, style: const TextStyle(fontSize: 13)),
                        );
                      }),
                    ],
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedMonth = val);
                    },
                  ),
                  const SizedBox(width: 14),
                  DropdownButton<String>(
                    value: _selectedType,
                    underline: const SizedBox(),
                    items: const [
                      DropdownMenuItem(value: 'ALL', child: Text('All Types', style: TextStyle(fontSize: 13))),
                      DropdownMenuItem(value: 'INCOME', child: Text('Income', style: TextStyle(fontSize: 13))),
                      DropdownMenuItem(value: 'EXPENSE', child: Text('Expense', style: TextStyle(fontSize: 13))),
                    ],
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedType = val);
                    },
                  ),
                ],
              ),
            ),
          ),
          const Divider(height: 1),

          // Content Area
          Expanded(
            child: files.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.folder_open_rounded, size: 64, color: Colors.grey[400]),
                        const SizedBox(height: 16),
                        Text(
                          'No receipt attachments found',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: isDark ? Colors.white70 : Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Attach receipts or bills when recording transactions.',
                          style: TextStyle(fontSize: 13, color: Colors.grey),
                        ),
                      ],
                    ),
                  )
                : _viewMode == FileViewMode.list
                    ? ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: files.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (context, index) {
                          final file = files[index];
                          return ListTile(
                            onTap: () => _openFullReceiptModal(context, file),
                            leading: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: SizedBox(
                                width: 44,
                                height: 44,
                                child: _buildAttachmentPreview(file.attachmentUrl!),
                              ),
                            ),
                            title: Text(
                              file.description.isNotEmpty ? file.description : file.category,
                              style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                            ),
                            subtitle: Text('${file.date} · ${file.category}', style: const TextStyle(fontSize: 12)),
                            trailing: Text(
                              settings.formatAmount(file.amount),
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontFeatures: [FontFeature.tabularFigures()],
                              ),
                            ),
                          );
                        },
                      )
                    : GridView.builder(
                        padding: const EdgeInsets.all(16),
                        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: _viewMode == FileViewMode.smallGrid ? 3 : 2,
                          crossAxisSpacing: 12,
                          mainAxisSpacing: 12,
                          childAspectRatio: _viewMode == FileViewMode.smallGrid ? 0.85 : 0.8,
                        ),
                        itemCount: files.length,
                        itemBuilder: (context, index) {
                          final file = files[index];
                          return GestureDetector(
                            onTap: () => _openFullReceiptModal(context, file),
                            child: Container(
                              decoration: BoxDecoration(
                                color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(
                                  color: isDark ? AppColors.borderDark : AppColors.borderLight,
                                ),
                              ),
                              clipBehavior: Clip.antiAlias,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  Expanded(
                                    child: Container(
                                      color: isDark ? Colors.black26 : AppColors.backgroundLight,
                                      child: _buildAttachmentPreview(file.attachmentUrl!),
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(10),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          file.description.isNotEmpty ? file.description : file.category,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          '${file.date} · ${settings.formatAmount(file.amount)}',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 11,
                                            color: Colors.grey,
                                            fontFeatures: [FontFeature.tabularFigures()],
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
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
