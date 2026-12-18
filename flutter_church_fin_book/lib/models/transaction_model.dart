enum TransactionType {
  income,
  expense;

  String toFirestore() => name.toUpperCase();

  static TransactionType fromFirestore(String? val) {
    if (val?.toUpperCase() == 'EXPENSE') return TransactionType.expense;
    return TransactionType.income;
  }
}

enum PaymentMethod {
  cash('Cash'),
  upi('UPI'),
  bankTransfer('Bank Transfer'),
  check('Check');

  final String label;
  const PaymentMethod(this.label);

  static PaymentMethod fromString(String? val) {
    for (var m in PaymentMethod.values) {
      if (m.label.toLowerCase() == val?.toLowerCase() ||
          m.name.toLowerCase() == val?.toLowerCase()) {
        return m;
      }
    }
    return PaymentMethod.cash;
  }
}

class TransactionCategories {
  static const List<String> incomeCategories = [
    'Tithe',
    'Offering',
    'Loose Offering',
    'Charity',
    'Donation',
    'Fundraising',
    'Other'
  ];

  static const List<String> expenseCategories = [
    'Salary',
    'Utilities',
    'Maintenance',
    'Charity/Mission',
    'Events',
    'Administration',
    'Other'
  ];
}

class TransactionModel {
  final String id;
  final String date; // YYYY-MM-DD
  final double amount;
  final TransactionType type;
  final String category;
  final String description;
  final String? memberId;
  final PaymentMethod paymentMethod;
  final String? attachmentUrl;
  final String? budgetId;

  TransactionModel({
    required this.id,
    required this.date,
    required this.amount,
    required this.type,
    required this.category,
    required this.description,
    this.memberId,
    required this.paymentMethod,
    this.attachmentUrl,
    this.budgetId,
  });

  factory TransactionModel.fromMap(String id, Map<String, dynamic> data) {
    return TransactionModel(
      id: id,
      date: data['date'] as String? ?? DateTime.now().toIso8601String().split('T')[0],
      amount: (data['amount'] as num?)?.toDouble() ?? 0.0,
      type: TransactionType.fromFirestore(data['type'] as String?),
      category: data['category'] as String? ?? 'Other',
      description: data['description'] as String? ?? '',
      memberId: data['memberId'] as String?,
      paymentMethod: PaymentMethod.fromString(data['paymentMethod'] as String?),
      attachmentUrl: data['attachmentUrl'] as String?,
      budgetId: data['budgetId'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'date': date,
      'amount': amount,
      'type': type.toFirestore(),
      'category': category,
      'description': description,
      if (memberId != null && memberId!.isNotEmpty) 'memberId': memberId,
      'paymentMethod': paymentMethod.label,
      if (attachmentUrl != null && attachmentUrl!.isNotEmpty) 'attachmentUrl': attachmentUrl,
      if (budgetId != null && budgetId!.isNotEmpty) 'budgetId': budgetId,
    };
  }

  TransactionModel copyWith({
    String? id,
    String? date,
    double? amount,
    TransactionType? type,
    String? category,
    String? description,
    String? memberId,
    PaymentMethod? paymentMethod,
    String? attachmentUrl,
    String? budgetId,
  }) {
    return TransactionModel(
      id: id ?? this.id,
      date: date ?? this.date,
      amount: amount ?? this.amount,
      type: type ?? this.type,
      category: category ?? this.category,
      description: description ?? this.description,
      memberId: memberId ?? this.memberId,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      attachmentUrl: attachmentUrl ?? this.attachmentUrl,
      budgetId: budgetId ?? this.budgetId,
    );
  }
}
