import 'dart:async';
import 'package:flutter/foundation.dart';
import '../models/budget_model.dart';
import '../models/transaction_model.dart';
import '../services/firebase_service.dart';

class BudgetProvider with ChangeNotifier {
  final FirebaseService _firebaseService = FirebaseService();

  List<BudgetModel> _budgets = [];
  bool _isLoading = true;
  String? _error;
  StreamSubscription? _budgetsSubscription;

  List<BudgetModel> get budgets => _budgets;
  bool get isLoading => _isLoading;
  String? get error => _error;

  void listenToBudgets(String uid) {
    _isLoading = true;
    notifyListeners();
    _budgetsSubscription?.cancel();
    _budgetsSubscription = _firebaseService.budgetsStream(uid).listen((data) {
      _budgets = data;
      _isLoading = false;
      _error = null;
      notifyListeners();
    }, onError: (err) {
      _error = err.toString();
      _isLoading = false;
      notifyListeners();
    });
  }

  void stopListening() {
    _budgetsSubscription?.cancel();
    _budgets = [];
    _isLoading = true;
  }

  double calculateSpent(BudgetModel budget, List<TransactionModel> transactions) {
    return transactions.where((tx) {
      if (tx.type != TransactionType.expense) return false;
      if (budget.categories.isEmpty) return true;
      return budget.categories.contains(tx.category);
    }).fold(0.0, (sum, tx) => sum + tx.amount);
  }

  double calculateProgress(BudgetModel budget, List<TransactionModel> transactions) {
    if (budget.amount <= 0) return 0.0;
    final spent = calculateSpent(budget, transactions);
    return (spent / budget.amount).clamp(0.0, 1.0);
  }

  Future<void> addBudget(String uid, BudgetModel budget) async {
    await _firebaseService.addBudget(uid, budget);
  }

  Future<void> updateBudget(String uid, BudgetModel budget) async {
    await _firebaseService.updateBudget(uid, budget);
  }

  Future<void> deleteBudget(String uid, String budgetId) async {
    await _firebaseService.deleteBudget(uid, budgetId);
  }

  @override
  void dispose() {
    _budgetsSubscription?.cancel();
    super.dispose();
  }
}
