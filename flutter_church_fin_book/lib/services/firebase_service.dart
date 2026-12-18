import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/transaction_model.dart';
import '../models/member_model.dart';
import '../models/budget_model.dart';
import '../models/app_settings_model.dart';
import '../models/user_profile_model.dart';

class FirebaseService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  // Stream User Profile & Settings
  Stream<DocumentSnapshot<Map<String, dynamic>>> userDocStream(String uid) {
    return _firestore.collection('users').doc(uid).snapshots();
  }

  // Stream Transactions
  Stream<List<TransactionModel>> transactionsStream(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .collection('transactions')
        .orderBy('date', descending: true)
        .snapshots()
        .map((snapshot) {
      return snapshot.docs
          .map((doc) => TransactionModel.fromMap(doc.id, doc.data()))
          .toList();
    });
  }

  // Stream Members
  Stream<List<MemberModel>> membersStream(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .collection('members')
        .orderBy('name', descending: false)
        .snapshots()
        .map((snapshot) {
      return snapshot.docs
          .map((doc) => MemberModel.fromMap(doc.id, doc.data()))
          .toList();
    });
  }

  // Stream Budgets
  Stream<List<BudgetModel>> budgetsStream(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .collection('budgets')
        .snapshots()
        .map((snapshot) {
      return snapshot.docs
          .map((doc) => BudgetModel.fromMap(doc.id, doc.data()))
          .toList();
    });
  }

  // Transactions CRUD
  Future<String> addTransaction(String uid, TransactionModel tx) async {
    final docRef = await _firestore
        .collection('users')
        .doc(uid)
        .collection('transactions')
        .add(tx.toMap());
    return docRef.id;
  }

  Future<void> updateTransaction(String uid, TransactionModel tx) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('transactions')
        .doc(tx.id)
        .update(tx.toMap());
  }

  Future<void> deleteTransaction(String uid, String txId) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('transactions')
        .doc(txId)
        .delete();
  }

  // Members CRUD
  Future<String> addMember(String uid, MemberModel member) async {
    final docRef = await _firestore
        .collection('users')
        .doc(uid)
        .collection('members')
        .add(member.toMap());
    return docRef.id;
  }

  Future<void> updateMember(String uid, MemberModel member) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('members')
        .doc(member.id)
        .update(member.toMap());
  }

  Future<void> deleteMember(String uid, String memberId) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('members')
        .doc(memberId)
        .delete();
  }

  // Budgets CRUD
  Future<String> addBudget(String uid, BudgetModel budget) async {
    final docRef = await _firestore
        .collection('users')
        .doc(uid)
        .collection('budgets')
        .add(budget.toMap());
    return docRef.id;
  }

  Future<void> updateBudget(String uid, BudgetModel budget) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('budgets')
        .doc(budget.id)
        .update(budget.toMap());
  }

  Future<void> deleteBudget(String uid, String budgetId) async {
    await _firestore
        .collection('users')
        .doc(uid)
        .collection('budgets')
        .doc(budgetId)
        .delete();
  }

  // Settings & Profile
  Future<void> saveAppSettings(String uid, AppSettingsModel settings) async {
    await _firestore.collection('users').doc(uid).set({
      'appSettings': settings.toMap(),
    }, SetOptions(merge: true));
  }

  Future<void> saveUserProfile(String uid, UserProfileModel profile) async {
    await _firestore.collection('users').doc(uid).set(
          profile.toMap(),
          SetOptions(merge: true),
        );
  }
}
