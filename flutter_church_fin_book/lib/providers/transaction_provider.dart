import 'dart:async';
import 'package:flutter/foundation.dart';
import '../models/transaction_model.dart';
import '../services/firebase_service.dart';

class TransactionProvider with ChangeNotifier {
  final FirebaseService _firebaseService = FirebaseService();

  List<TransactionModel> _transactions = [];
  bool _isLoading = true;
  String? _error;
  StreamSubscription? _txSubscription;

  // Filter state
  String _searchQuery = '';
  TransactionType? _typeFilter; // null = all
  String? _categoryFilter;

  List<TransactionModel> get allTransactions => _transactions;
  bool get isLoading => _isLoading;
  String? get error => _error;
  String get searchQuery => _searchQuery;
  TransactionType? get typeFilter => _typeFilter;
  String? get categoryFilter => _categoryFilter;

  // Filtered view
  List<TransactionModel> get filteredTransactions {
    return _transactions.where((tx) {
      if (_typeFilter != null && tx.type != _typeFilter) {
        return false;
      }
      if (_categoryFilter != null &&
          _categoryFilter!.isNotEmpty &&
          tx.category != _categoryFilter) {
        return false;
      }
      if (_searchQuery.isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        final descMatch = tx.description.toLowerCase().contains(q);
        final catMatch = tx.category.toLowerCase().contains(q);
        final amountMatch = tx.amount.toString().contains(q);
        if (!descMatch && !catMatch && !amountMatch) return false;
      }
      return true;
    }).toList();
  }

  // Financial Metrics
  double get totalIncome {
    return _transactions
        .where((t) => t.type == TransactionType.income)
        .fold(0.0, (sum, t) => sum + t.amount);
  }

  double get totalExpense {
    return _transactions
        .where((t) => t.type == TransactionType.expense)
        .fold(0.0, (sum, t) => sum + t.amount);
  }

  double get netBalance => totalIncome - totalExpense;

  void listenToTransactions(String uid) {
    _isLoading = true;
    notifyListeners();
    _txSubscription?.cancel();
    _txSubscription = _firebaseService.transactionsStream(uid).listen((data) {
      _transactions = data;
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
    _txSubscription?.cancel();
    _transactions = [];
    _isLoading = true;
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void setTypeFilter(TransactionType? type) {
    _typeFilter = type;
    notifyListeners();
  }

  void setCategoryFilter(String? category) {
    _categoryFilter = category;
    notifyListeners();
  }

  void clearFilters() {
    _searchQuery = '';
    _typeFilter = null;
    _categoryFilter = null;
    notifyListeners();
  }

  Future<void> addTransaction(String uid, TransactionModel tx) async {
    await _firebaseService.addTransaction(uid, tx);
  }

  Future<void> updateTransaction(String uid, TransactionModel tx) async {
    await _firebaseService.updateTransaction(uid, tx);
  }

  Future<void> deleteTransaction(String uid, String txId) async {
    await _firebaseService.deleteTransaction(uid, txId);
  }

  @override
  void dispose() {
    _txSubscription?.cancel();
    super.dispose();
  }
}
