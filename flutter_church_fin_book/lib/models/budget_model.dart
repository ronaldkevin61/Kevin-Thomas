class BudgetModel {
  final String id;
  final String name;
  final double amount; // Limit / fund target
  final int? year;
  final List<String> categories;
  final String? attachmentUrl;

  BudgetModel({
    required this.id,
    required this.name,
    required this.amount,
    this.year,
    required this.categories,
    this.attachmentUrl,
  });

  factory BudgetModel.fromMap(String id, Map<String, dynamic> data) {
    return BudgetModel(
      id: id,
      name: data['name'] as String? ?? 'Untitled Budget',
      amount: (data['amount'] as num?)?.toDouble() ?? 0.0,
      year: (data['year'] as num?)?.toInt(),
      categories: (data['categories'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
      attachmentUrl: data['attachmentUrl'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'name': name,
      'amount': amount,
      if (year != null) 'year': year,
      'categories': categories,
      if (attachmentUrl != null && attachmentUrl!.isNotEmpty)
        'attachmentUrl': attachmentUrl,
    };
  }

  BudgetModel copyWith({
    String? id,
    String? name,
    double? amount,
    int? year,
    List<String>? categories,
    String? attachmentUrl,
  }) {
    return BudgetModel(
      id: id ?? this.id,
      name: name ?? this.name,
      amount: amount ?? this.amount,
      year: year ?? this.year,
      categories: categories ?? this.categories,
      attachmentUrl: attachmentUrl ?? this.attachmentUrl,
    );
  }
}
