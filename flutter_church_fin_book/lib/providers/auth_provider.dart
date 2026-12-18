import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../models/user_profile_model.dart';
import '../services/firebase_service.dart';

class AuthProvider with ChangeNotifier {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseService _firebaseService = FirebaseService();

  User? _user;
  UserProfileModel? _userProfile;
  bool _isLoading = true;
  bool _needsOnboarding = false;
  String? _errorMessage;

  StreamSubscription<User?>? _authSubscription;
  StreamSubscription? _profileSubscription;

  User? get user => _user;
  UserProfileModel? get userProfile => _userProfile;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _user != null;
  bool get needsOnboarding => _needsOnboarding;
  String? get errorMessage => _errorMessage;

  AuthProvider() {
    _initAuthListener();
  }

  void _initAuthListener() {
    _authSubscription = _auth.authStateChanges().listen((User? currentUser) {
      _user = currentUser;
      if (currentUser != null) {
        _subscribeToUserProfile(currentUser.uid);
      } else {
        _userProfile = null;
        _profileSubscription?.cancel();
        _isLoading = false;
        notifyListeners();
      }
    });
  }

  void _subscribeToUserProfile(String uid) {
    _profileSubscription?.cancel();
    _profileSubscription = _firebaseService.userDocStream(uid).listen((doc) {
      if (doc.exists && doc.data() != null) {
        final data = doc.data()!;
        _userProfile = UserProfileModel.fromMap(uid, data);
        _needsOnboarding = !data.containsKey('appSettings');
      } else {
        _userProfile = UserProfileModel(
          uid: uid,
          email: _user?.email ?? '',
          name: _user?.displayName ?? 'Church Administrator',
          photoURL: _user?.photoURL,
        );
        _needsOnboarding = true;
      }
      _isLoading = false;
      notifyListeners();
    }, onError: (error) {
      _errorMessage = error.toString();
      _isLoading = false;
      notifyListeners();
    });
  }

  Future<bool> signInWithEmail(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await _auth.signInWithEmailAndPassword(email: email.trim(), password: password);
      return true;
    } on FirebaseAuthException catch (e) {
      _errorMessage = e.message ?? 'Authentication failed';
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> registerWithEmail(String email, String password, String name) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final credential = await _auth.createUserWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      if (credential.user != null) {
        await credential.user!.updateDisplayName(name);
        final profile = UserProfileModel(
          uid: credential.user!.uid,
          email: email.trim(),
          name: name,
        );
        await _firebaseService.saveUserProfile(credential.user!.uid, profile);
      }
      return true;
    } on FirebaseAuthException catch (e) {
      _errorMessage = e.message ?? 'Registration failed';
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  void completeOnboarding() {
    _needsOnboarding = false;
    notifyListeners();
  }

  Future<void> signOut() async {
    await _profileSubscription?.cancel();
    await _auth.signOut();
  }

  @override
  void dispose() {
    _authSubscription?.cancel();
    _profileSubscription?.cancel();
    super.dispose();
  }
}
