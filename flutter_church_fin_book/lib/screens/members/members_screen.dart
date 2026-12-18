import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../constants/app_colors.dart';
import '../../models/member_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/member_provider.dart';
import '../../providers/transaction_provider.dart';
import '../../providers/settings_provider.dart';

class MembersScreen extends StatelessWidget {
  const MembersScreen({super.key});

  void _showAddMemberDialog(BuildContext context, [MemberModel? editMember]) {
    final formKey = GlobalKey<FormState>();
    final nameController = TextEditingController(text: editMember?.name ?? '');
    final mobileController = TextEditingController(text: editMember?.mobile ?? '');
    final emailController = TextEditingController(text: editMember?.email ?? '');
    final notesController = TextEditingController(text: editMember?.notes ?? '');

    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          title: Text(editMember != null ? 'Edit Member' : 'Register Church Member'),
          content: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: nameController,
                    decoration: const InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    validator: (val) => val == null || val.trim().isEmpty
                        ? 'Please enter member name'
                        : null,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: mobileController,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'Mobile Number',
                      prefixIcon: Icon(Icons.phone_outlined),
                    ),
                    validator: (val) => val == null || val.trim().isEmpty
                        ? 'Please enter mobile number'
                        : null,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: emailController,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Email Address (Optional)',
                      prefixIcon: Icon(Icons.email_outlined),
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: notesController,
                    decoration: const InputDecoration(
                      labelText: 'Notes / Family details',
                      prefixIcon: Icon(Icons.notes_outlined),
                    ),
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

                final member = MemberModel(
                  id: editMember?.id ?? '',
                  name: nameController.text.trim(),
                  mobile: mobileController.text.trim(),
                  email: emailController.text.trim().isEmpty ? null : emailController.text.trim(),
                  notes: notesController.text.trim().isEmpty ? null : notesController.text.trim(),
                );

                final provider = context.read<MemberProvider>();
                if (editMember != null) {
                  await provider.updateMember(uid, member);
                } else {
                  await provider.addMember(uid, member);
                }

                if (context.mounted) Navigator.pop(ctx);
              },
              child: const Text('Save Member'),
            ),
          ],
        );
      },
    );
  }

  void _showMemberTitheHistory(BuildContext context, MemberModel member) {
    final txProvider = context.read<TransactionProvider>();
    final settings = context.read<SettingsProvider>();
    final memberTxs = txProvider.allTransactions
        .where((t) => t.memberId == member.id)
        .toList();
    final total = memberProviderTotal(txProvider, member.id);

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return DraggableScrollableSheet(
          initialChildSize: 0.6,
          maxChildSize: 0.9,
          builder: (_, scrollController) {
            return Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Colors.grey[400],
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    member.name,
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                  ),
                  Text(
                    member.mobile,
                    style: TextStyle(color: isDark ? Colors.white60 : Colors.black54),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.incomeLight,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Total Contributions Recorded',
                          style: TextStyle(color: AppColors.income, fontWeight: FontWeight.w600),
                        ),
                        Text(
                          settings.formatAmount(total),
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: AppColors.income,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text('Contribution History', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Expanded(
                    child: memberTxs.isEmpty
                        ? const Center(child: Text('No tithes or offerings associated yet.'))
                        : ListView.separated(
                            controller: scrollController,
                            itemCount: memberTxs.length,
                            separatorBuilder: (_, __) => const Divider(height: 1),
                            itemBuilder: (_, i) {
                              final tx = memberTxs[i];
                              return ListTile(
                                dense: true,
                                title: Text(tx.category, style: const TextStyle(fontWeight: FontWeight.w600)),
                                subtitle: Text(tx.date),
                                trailing: Text(
                                  settings.formatAmount(tx.amount),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.income,
                                    fontFeatures: [FontFeature.tabularFigures()],
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  double memberProviderTotal(TransactionProvider txProvider, String memberId) {
    return txProvider.allTransactions
        .where((t) => t.memberId == memberId)
        .fold(0.0, (sum, t) => sum + t.amount);
  }

  @override
  Widget build(BuildContext context) {
    final memberProvider = context.watch<MemberProvider>();
    final txProvider = context.watch<TransactionProvider>();
    final settings = context.watch<SettingsProvider>();
    final uid = context.watch<AuthProvider>().user?.uid;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final members = memberProvider.filteredMembers;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Parish Members', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.person_add_outlined),
            tooltip: 'Register Member',
            onPressed: () => _showAddMemberDialog(context),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: TextField(
              onChanged: memberProvider.setSearchQuery,
              decoration: const InputDecoration(
                hintText: 'Search members by name or phone...',
                prefixIcon: Icon(Icons.search),
                isDense: true,
              ),
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: memberProvider.isLoading
                ? const Center(child: CircularProgressIndicator())
                : members.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.people_outline, size: 64, color: Colors.grey[400]),
                            const SizedBox(height: 16),
                            const Text(
                              'No members registered yet',
                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'Add church members to link tithes and offerings.',
                              style: TextStyle(fontSize: 13, color: Colors.grey),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                        itemCount: members.length,
                        itemBuilder: (context, index) {
                          final member = members[index];
                          final totalContributions =
                              memberProvider.calculateMemberContributions(member.id, txProvider.allTransactions);

                          return Container(
                            margin: const EdgeInsets.only(bottom: 8),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.surfaceDark : AppColors.surfaceLight,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isDark ? AppColors.borderDark : AppColors.borderLight,
                              ),
                            ),
                            child: ListTile(
                              onTap: () => _showMemberTitheHistory(context, member),
                              leading: CircleAvatar(
                                backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                                foregroundColor: AppColors.primary,
                                child: Text(
                                  member.name.isNotEmpty ? member.name[0].toUpperCase() : 'M',
                                  style: const TextStyle(fontWeight: FontWeight.bold),
                                ),
                              ),
                              title: Text(
                                member.name,
                                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                              ),
                              subtitle: Text(
                                member.mobile,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
                                ),
                              ),
                              trailing: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    crossAxisAlignment: CrossAxisAlignment.end,
                                    children: [
                                      Text(
                                        settings.formatAmount(totalContributions),
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 13,
                                          color: AppColors.income,
                                          fontFeatures: [FontFeature.tabularFigures()],
                                        ),
                                      ),
                                      const Text(
                                        'Contributions',
                                        style: TextStyle(fontSize: 10, color: Colors.grey),
                                      ),
                                    ],
                                  ),
                                  PopupMenuButton<String>(
                                    icon: const Icon(Icons.more_vert, size: 18),
                                    onSelected: (val) {
                                      if (val == 'edit') {
                                        _showAddMemberDialog(context, member);
                                      } else if (val == 'delete' && uid != null) {
                                        memberProvider.deleteMember(uid, member.id);
                                      }
                                    },
                                    itemBuilder: (_) => [
                                      const PopupMenuItem(value: 'edit', child: Text('Edit')),
                                      const PopupMenuItem(
                                        value: 'delete',
                                        child: Text('Delete', style: TextStyle(color: Colors.red)),
                                      ),
                                    ],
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
