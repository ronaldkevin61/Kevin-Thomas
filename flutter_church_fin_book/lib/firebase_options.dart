import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

/// Default [FirebaseOptions] for use with your Firebase apps.
/// Configured for project: church-fin-book (80333546761)
class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      case TargetPlatform.macOS:
        return macos;
      case TargetPlatform.windows:
        return web;
      case TargetPlatform.linux:
        return web;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: String.fromEnvironment(
      'FIREBASE_API_KEY',
      defaultValue: 'AIzaSyDMwnJ5opIrtRbOjiob5K5nKr8h4quevEc',
    ),
    appId: '1:80333546761:web:9be050ecb6ede673599fd8',
    messagingSenderId: '80333546761',
    projectId: 'church-fin-book',
    authDomain: 'church-fin-book.firebaseapp.com',
    storageBucket: 'church-fin-book.firebasestorage.app',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: String.fromEnvironment(
      'FIREBASE_API_KEY',
      defaultValue: 'AIzaSyDMwnJ5opIrtRbOjiob5K5nKr8h4quevEc',
    ),
    appId: '1:80333546761:android:9be050ecb6ede673599fd8',
    messagingSenderId: '80333546761',
    projectId: 'church-fin-book',
    storageBucket: 'church-fin-book.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: String.fromEnvironment(
      'FIREBASE_API_KEY',
      defaultValue: 'AIzaSyDMwnJ5opIrtRbOjiob5K5nKr8h4quevEc',
    ),
    appId: '1:80333546761:ios:9be050ecb6ede673599fd8',
    messagingSenderId: '80333546761',
    projectId: 'church-fin-book',
    storageBucket: 'church-fin-book.firebasestorage.app',
    iosBundleId: 'com.velaza.churchFinBook',
  );

  static const FirebaseOptions macos = FirebaseOptions(
    apiKey: String.fromEnvironment(
      'FIREBASE_API_KEY',
      defaultValue: 'AIzaSyDMwnJ5opIrtRbOjiob5K5nKr8h4quevEc',
    ),
    appId: '1:80333546761:ios:9be050ecb6ede673599fd8',
    messagingSenderId: '80333546761',
    projectId: 'church-fin-book',
    storageBucket: 'church-fin-book.firebasestorage.app',
    iosBundleId: 'com.velaza.churchFinBook',
  );
}
