import 'dart:async';
import 'package:flutter/foundation.dart';
import '../models/member_model.dart';
import '../models/transaction_model.dart';
import '../services/firebase_service.dart';

class MemberProvider with ChangeNotifier {
  final FirebaseService _firebaseService = FirebaseService();

  List<MemberModel> _members = [];
  bool _isLoading = true;
  String? _error;
  String _searchQuery = '';
  StreamSubscription? _membersSubscription;

  List<MemberModel> get members => _members;
  bool get isLoading => _isLoading;
  String? get error => _error;
  String get searchQuery => _searchQuery;

  List<MemberModel> get filteredMembers {
    if (_searchQuery.isEmpty) return _members;
    final q = _searchQuery.toLowerCase();
    return _members.where((m) {
      return m.name.toLowerCase().contains(q) ||
          m.mobile.toLowerCase().contains(q) ||
          (m.email != null && m.email!.toLowerCase().contains(q));
    }).toList();
  }

  void listenToMembers(String uid) {
    _isLoading = true;
    notifyListeners();
    _membersSubscription?.cancel();
    _membersSubscription = _firebaseService.membersStream(uid).listen((data) {
      _members = data;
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
    _membersSubscription?.cancel();
    _members = [];
    _isLoading = true;
  }

  void setSearchQuery(String q) {
    _searchQuery = q;
    notifyListeners();
  }

  MemberModel? getMemberById(String? id) {
    if (id == null) return null;
    try {
      return _members.firstWhere((m) => m.id == id);
    } catch (_) {
      return null;
    }
  }

  double calculateMemberContributions(String memberId, List<TransactionModel> transactions) {
    return transactions
        .where((t) => t.memberId == memberId && t.type == TransactionType.income)
        .fold(0.0, (sum, t) => sum + t.amount);
  }

  Future<void> addMember(String uid, MemberModel member) async {
    await _firebaseService.addMember(uid, member);
  }

  Future<void> updateMember(String uid, MemberModel member) async {
    await _firebaseService.updateMember(uid, member);
  }

  Future<void> deleteMember(String uid, String memberId) async {
    await _firebaseService.deleteMember(uid, memberId);
  }

  @override
  void dispose() {
    _membersSubscription?.cancel();
    super.dispose();
  }
}
