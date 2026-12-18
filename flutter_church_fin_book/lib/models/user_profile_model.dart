class UserProfileModel {
  final String uid;
  final String email;
  final String name;
  final String? photoURL;
  final String? createdAt;

  UserProfileModel({
    required this.uid,
    required this.email,
    required this.name,
    this.photoURL,
    this.createdAt,
  });

  factory UserProfileModel.fromMap(String uid, Map<String, dynamic> data) {
    return UserProfileModel(
      uid: uid,
      email: data['email'] as String? ?? '',
      name: data['name'] as String? ?? 'User',
      photoURL: data['photoURL'] as String?,
      createdAt: data['createdAt'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'email': email,
      'name': name,
      if (photoURL != null && photoURL!.isNotEmpty) 'photoURL': photoURL,
      if (createdAt != null) 'createdAt': createdAt,
    };
  }

  UserProfileModel copyWith({
    String? uid,
    String? email,
    String? name,
    String? photoURL,
    String? createdAt,
  }) {
    return UserProfileModel(
      uid: uid ?? this.uid,
      email: email ?? this.email,
      name: name ?? this.name,
      photoURL: photoURL ?? this.photoURL,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
