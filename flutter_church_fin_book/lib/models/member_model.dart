class MemberModel {
  final String id;
  final String name;
  final String mobile;
  final String? email;
  final String? address;
  final String? notes;

  MemberModel({
    required this.id,
    required this.name,
    required this.mobile,
    this.email,
    this.address,
    this.notes,
  });

  factory MemberModel.fromMap(String id, Map<String, dynamic> data) {
    return MemberModel(
      id: id,
      name: data['name'] as String? ?? 'Unnamed Member',
      mobile: data['mobile'] as String? ?? '',
      email: data['email'] as String?,
      address: data['address'] as String?,
      notes: data['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'name': name,
      'mobile': mobile,
      if (email != null && email!.isNotEmpty) 'email': email,
      if (address != null && address!.isNotEmpty) 'address': address,
      if (notes != null && notes!.isNotEmpty) 'notes': notes,
    };
  }

  MemberModel copyWith({
    String? id,
    String? name,
    String? mobile,
    String? email,
    String? address,
    String? notes,
  }) {
    return MemberModel(
      id: id ?? this.id,
      name: name ?? this.name,
      mobile: mobile ?? this.mobile,
      email: email ?? this.email,
      address: address ?? this.address,
      notes: notes ?? this.notes,
    );
  }
}
