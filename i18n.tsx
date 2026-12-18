import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import { AppLanguageCode } from './types';

export const APP_LANGUAGE_STORAGE_KEY = 'cfb_app_language_v1';

export interface AppLanguageOption {
  code: AppLanguageCode;
  label: string;
  nativeLabel: string;
  regionHint: string;
}

export const APP_LANGUAGES: AppLanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    regionHint: 'Default UI',
  },
  {
    code: 'ta',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    regionHint: 'Tamil Nadu / Puducherry',
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    regionHint: 'India (Devanagari)',
  },
  {
    code: 'ml',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    regionHint: 'Kerala',
  },
  {
    code: 'te',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    regionHint: 'Andhra / Telangana',
  },
  {
    code: 'kn',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    regionHint: 'Karnataka',
  },
  {
    code: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    regionHint: 'Global / Latin America',
  },
];

type TranslationTuple = [
  ta: string,
  hi: string,
  ml: string,
  te: string,
  kn: string,
  es: string
];

/**
 * Exact UI phrase catalog mapped across [ta, hi, ml, te, kn, es].
 * Keys are exact English UI strings so any component can translate directly via `tr(...)`
 * and the safe UI observer automatically localizes interface labels cleanly.
 */
const PHRASE_MAP: Record<string, TranslationTuple> = {
  // Primary Navigation & Sidebar Sections
  Dashboard: ['டாஷ்போர்டு', 'डैशबोर्ड', 'ഡാഷ്ബോർഡ്', 'డ్యాష్‌బోర్డ్', 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', 'Panel'],
  People: ['மக்கள்', 'लोग', 'ആളുകൾ', 'సభ్యులు', 'ಜನರು', 'Personas'],
  Members: ['உறுப்பினர்கள்', 'सदस्य', 'അംഗങ്ങൾ', 'సభ్యులు', 'ಸದಸ್ಯರು', 'Miembros'],
  'Member Directory': ['உறுப்பினர் பட்டியல்', 'सदस्य निर्देशिका', 'അംഗ ഡയറക്ടറി', 'సభ్యుల జాబితా', 'ಸದಸ್ಯರ ಪಟ್ಟಿ', 'Directorio de Miembros'],
  Individuals: ['தனிநபர்கள்', 'व्यक्तिगत', 'വ്യക്തികൾ', 'వ్యక్తులు', 'ವ್ಯಕ್ತಿಗಳು', 'Individuales'],
  Families: ['குடும்பங்கள்', 'परिवार', 'കുടുംബങ്ങൾ', 'కుటుంబాలు', 'ಕುಟುಂಬಗಳು', 'Familias'],
  Groups: ['குழுக்கள்', 'समूह', 'ഗ്രൂപ്പുകൾ', 'బృందాలు', 'ಗುಂಪುಗಳು', 'Grupos'],
  Teams: ['அணிகள்', 'टीमें', 'ടീമുകൾ', 'జట్లు', 'ತಂಡಗಳು', 'Equipos'],
  'Follow-Ups': ['பின்தொடர்தல்கள்', 'फॉलो-अप', 'ഫോളോ-അപ്പുകൾ', 'ఫాలో-అప్‌లు', 'ಫಾಲೋ-ಅಪ್‌ಗಳು', 'Seguimientos'],
  Newcomers: ['புதியவர்கள்', 'नवागंतुक', 'പുതിയവർ', 'కొత్తవారు', 'ಹೊಸಬರು', 'Recién llegados'],
  'Member Follow-Ups': ['உறுப்பினர் பின்தொடர்தல்', 'सदस्य फॉलो-अप', 'അംഗ ഫോളോ-അപ്പ്', 'సభ్యుల ఫాలో-అప్', 'ಸದಸ್ಯ ಫಾಲೋ-ಅಪ್', 'Seguimiento de Miembros'],
  'Connection Card': ['தொடர்பு அட்டை', 'कनेक्शन कार्ड', 'കണക്ഷൻ കാർഡ്', 'కనెక్షన్ కార్డ్', 'ಕನೆಕ್ಷನ್ ಕಾರ್ಡ್', 'Tarjeta de Conexión'],
  'Prayer Requests': ['ஜெப வேண்டுதல்கள்', 'प्रार्थना अनुरोध', 'പ്രാർത്ഥന അപേക്ഷകൾ', 'ప్రార్థన విజ్ఞప్తులు', 'ಪ್ರಾರ್ಥನಾ ವಿನಂತಿಗಳು', 'Peticiones de Oración'],
  Communication: ['தொடர்பு மையம்', 'संचार', 'ആശയവിനിമയം', 'కమ్యూనికేషన్', 'ಸಂವಹನ', 'Comunicación'],
  Coms: ['தொடர்பு', 'संपर्क', 'സമ്പർക്കം', 'కమ్యూనికేషన్', 'ಸಂಪರ್ಕ', 'Coms'],
  'Email Designer': ['மின்னஞ்சல் வடிவமைப்பாளர்', 'ईमेल डिज़ाइनर', 'ഇമെയിൽ ഡിസൈനർ', 'ఈమెయిల్ డిజైనర్', 'ಇಮೇಲ್ ಡಿಸೈನರ್', 'Diseñador de Correo'],
  'Custom Fields': ['தனிப்பயன் புலங்கள்', 'कस्टम फ़ील्ड', 'കസ്റ്റം ഫീൽഡുകൾ', 'కస్టమ్ ఫీల్డ్స్', 'ಕಸ್ಟಮ್ ಕ್ಷೇತ್ರಗಳು', 'Campos Personalizados'],
  Appointments: ['சந்திப்புகள்', 'अपॉइंटमेंट', 'അപ്പോയിന്റ്മെന്റുകൾ', 'అపాయింట్‌మెంట్లు', 'ನೇಮಕಾತಿಗಳು', 'Citas'],
  Events: ['நிகழ்வுகள்', 'कार्यक्रम', 'പരിപാടികൾ', 'కార్యక్రమాలు', 'ಕಾರ್ಯಕ್ರಮಗಳು', 'Eventos'],
  Calendar: ['நாட்காட்டி', 'कैलेंडर', 'കലണ്ടർ', 'క్యాలెండర్', 'ಕ್ಯಾಲೆಂಡರ್', 'Calendario'],
  'Events & Celebrations': ['நிகழ்வுகள் & கொண்டாட்டங்கள்', 'कार्यक्रम और उत्सव', 'പരിപാടികളും ആഘോഷങ്ങളും', 'ఈవెంట్లు & వేడుకలు', 'ಕಾರ್ಯಕ್ರಮಗಳು ಮತ್ತು ಆಚರಣೆಗಳು', 'Eventos y Celebraciones'],
  Service: ['ஆராதனை', 'सेवा', 'ശുശ്രൂഷ', 'ఆరాధన', 'ಸೇವೆ', 'Servicio'],
  'Service Setlist': ['ஆராதனை ஒழுங்கு', 'सेवा क्रम', 'ശുശ്രൂഷ ക്രമം', 'ఆరాధన క్రమం', 'ಸೇವಾ ಪಟ್ಟಿ', 'Orden del Servicio'],
  'Sunday School': ['ஞாயிறு பள்ளி', 'संडे स्कूल', 'സൺഡേ സ്കൂൾ', 'సండే స్కూల్', 'ಸಂಡೇ ಸ್ಕೂಲ್', 'Escuela Dominical'],
  'Check-In': ['வருகை பதிவு', 'चेक-इन', 'ചെക്ക്-ഇൻ', 'చెక్-ఇన్', 'ಚೆಕ್-ಇನ್', 'Registro'],
  'Check-In Kiosk': ['வருகை கியோஸ்க்', 'चेक-इन कियोस्क', 'ചെക്ക്-ഇൻ കിയോസ്ക്', 'చెక్-ఇన్ కియోస్క్', 'ಚೆಕ್-ಇನ್ ಕಿಯೋಸ್ಕ್', 'Kiosco de Registro'],
  'Rooms & Resources': ['அறைகள் & வளங்கள்', 'कक्ष और संसाधन', 'മുറികളും വിഭവങ്ങളും', 'గదులు & వనరులు', 'ಕೊಠಡಿಗಳು ಮತ್ತು ಸಂಪನ್ಮೂಲಗಳು', 'Salas y Recursos'],
  Pastoral: ['மேய்ப்பு பணி', 'पास्टोरल', 'പാസ്റ്ററൽ', 'పాస్టోరల్', 'ಪಾಸ್ಟೋರಲ್', 'Pastoral'],
  'Pastoral Care': ['மேய்ப்புப் பராமரிப்பு', 'पास्टोरल केयर', 'പാസ്റ്ററൽ കെയർ', 'పాస్టోరల్ కేర్', 'ಪಾಸ್ಟೋರಲ್ ಕೇರ್', 'Cuidado Pastoral'],
  'Marriage Registry': ['திருமணப் பதிவேடு', 'विवाह रजिस्ट्री', 'വിവാഹ രജിസ്ട്രി', 'వివాహ రిజిస్ట్రీ', 'ವಿವಾಹ ನೋಂದಣಿ', 'Registro Matrimonial'],
  Tasks: ['பணிகள்', 'कार्य', 'ചുമതലകൾ', 'పనులు', 'ಕಾರ್ಯಗಳು', 'Tareas'],
  Forms: ['படிவங்கள்', 'फ़ॉर्म', 'ഫോമുകൾ', 'ఫారమ్‌లు', 'ಫಾರ್ಮ್‌ಗಳು', 'Formularios'],
  Certificates: ['சான்றிதழ்கள்', 'प्रमाणपत्र', 'സർട്ടിഫിക്കറ്റുകൾ', 'సర్టిఫికెట్లు', 'ಪ್ರಮಾಣಪತ್ರಗಳು', 'Certificados'],
  Inventory: ['சொத்து பட்டியல்', 'इन्वेंटरी', 'ഇൻവെന്ററി', 'ఇన్వెంటరీ', 'ದಾಸ್ತಾನು', 'Inventario'],
  Finance: ['நிதி', 'वित्त', 'ധനകാര്യം', 'ఆర్థికం', 'ಹಣಕಾಸು', 'Finanzas'],
  Funds: ['நிதிகள்', 'कोष', 'ഫണ്ടുകൾ', 'నిధులు', 'ನಿಧಿಗಳು', 'Fondos'],
  'All Funds': ['அனைத்து நிதிகள்', 'सभी कोष', 'എല്ലാ ഫണ്ടുകളും', 'అన్ని నిధులు', 'ಎಲ್ಲಾ ನಿಧಿಗಳು', 'Todos los Fondos'],
  'Tax-Deductible': ['வரி விலக்கு', 'कर-कटौती योग्य', 'നികുതി ഇളവ്', 'పన్ను మినహాయింపు', 'ತೆರಿಗೆ ಕಡಿತ', 'Deducible'],
  'Non-Deductible': ['வரி விலக்கற்றது', 'गैर-कटौती योग्य', 'നികുതി ഇളവില്ലാത്തത്', 'పన్ను మినహాయింపు లేనిది', 'ತೆರಿಗೆ ಕಡಿತವಿಲ್ಲದ', 'No Deducible'],
  Transactions: ['பரிவர்த்தனைகள்', 'लेनदेन', 'ഇടപാടുകൾ', 'లావాదేవీలు', 'ವಹಿವಾಟುಗಳು', 'Transacciones'],
  'Add Transaction': ['பரிவர்த்தனை சேர்', 'लेनदेन जोड़ें', 'ഇടപാട് ചേർക്കുക', 'లావాదేవీ జోడించు', 'ವಹಿವಾಟು ಸೇರಿಸಿ', 'Añadir Transacción'],
  Batches: ['தொகுப்புகள்', 'बैच', 'ബാച്ചുകൾ', 'బ్యాచ్‌లు', 'ಬ್ಯಾಚ್‌ಗಳು', 'Lotes'],
  'Bank Accounts': ['வங்கி கணக்குகள்', 'बैंक खाते', 'ബാങ്ക് അക്കൗണ്ടുകൾ', 'బ్యాంక్ ఖాతాలు', 'ಬ್ಯಾಂಕ್ ಖಾತೆಗಳು', 'Cuentas Bancarias'],
  'Bank Reconciliation': ['வங்கி சமரசம்', 'बैंक मिलान', 'ബാങ്ക് ഒത്തുനോക്കൽ', 'బ్యాంక్ సరిపోలిక', 'ಬ್ಯಾಂಕ್ ಹೊಂದಾಣಿಕೆ', 'Conciliación Bancaria'],
  Budgets: ['பட்ஜெட்', 'बजट', 'ബജറ്റ്', 'బడ్జెట్‌లు', 'ಬಜೆಟ್‌ಗಳು', 'Presupuestos'],
  Categories: ['வகைகள்', 'श्रेणियाँ', 'വിഭാഗങ്ങൾ', 'వర్గాలు', 'ವರ್ಗಗಳು', 'Categorías'],
  'All Categories': ['அனைத்து வகைகள்', 'सभी श्रेणियाँ', 'എല്ലാ വിഭാഗങ്ങളും', 'అన్ని వర్గాలు', 'ಎಲ್ಲಾ ವರ್ಗಗಳು', 'Todas las Categorías'],
  Statements: ['அறிக்கைகள்', 'विवरण', 'പ്രസ്താവനകൾ', 'స్టేట్‌మెంట్లు', 'ಹೇಳಿಕೆಗಳು', 'Estados de Cuenta'],
  Reports: ['அறிக்கைகள்', 'रिपोर्ट', 'റിപ്പോർട്ടുകൾ', 'నివేదికలు', 'ವರದಿಗಳು', 'Informes'],
  Workflow: ['செயல்முறை', 'वर्कफ़्लो', 'വർക്ക്ഫ്ലോ', 'వర్క్‌ఫ్లో', 'ಕಾರ್ಯಪ್ರವಾಹ', 'Flujo'],
  Settings: ['அமைப்புகள்', 'सेटिंग्स', 'ക്രമീകരണങ്ങൾ', 'సెట్టింగ్‌లు', 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'Configuración'],
  'App & Appearance': ['ஆப் & தோற்றம்', 'ऐप और स्वरूप', 'ആപ്പ് & രൂപം', 'యాప్ & రూపం', 'ಆ್ಯಪ್ ಮತ್ತು ನೋಟ', 'App y Apariencia'],
  'App & Appearance Settings': ['ஆப் & தோற்ற அமைப்புகள்', 'ऐप और स्वरूप सेटिंग्स', 'ആപ്പ് & രൂപ ക്രമീകരണങ്ങൾ', 'యాప్ & రూప సెట్టింగ్‌లు', 'ಆ್ಯಪ್ ಮತ್ತು ನೋಟದ ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'Configuración de App y Apariencia'],
  'App Language': ['பயன்பாட்டு மொழி', 'ऐप भाषा', 'ആപ്പ് ഭാഷ', 'యాప్ భాష', 'ಆ್ಯಪ್ ಭಾಷೆ', 'Idioma de la App'],
  'Appearance & Dark Mode': ['தோற்றம் & இருண்ட பயன்முறை', 'स्वरूप और डार्क मोड', 'രൂപവും ഡാർക്ക് മോഡും', 'రూపం & డార్క్ మోడ్', 'ನೋಟ ಮತ್ತು ಡಾರ್ಕ್ ಮೋಡ್', 'Apariencia y Modo Oscuro'],
  'Dark Mode': ['இருண்ட பயன்முறை', 'डार्क मोड', 'ഡാർക്ക് മോഡ്', 'డార్క్ మోడ్', 'ಡಾರ್ಕ್ ಮೋಡ್', 'Modo Oscuro'],
  Notifications: ['அறிவிப்புகள்', 'सूचनाएं', 'അറിയിപ്പുകൾ', 'నోటిఫికేషన్‌లు', 'ಅಧಿಸೂಚನೆಗಳು', 'Notificaciones'],
  Profile: ['சுயவிவரம்', 'प्रोफ़ाइल', 'പ്രൊഫൈൽ', 'ప్రొఫైల్', 'ಪ್ರೊಫೈಲ್', 'Perfil'],
  'Audit Log': ['தணிக்கை பதிவு', 'ऑडिट लॉग', 'ഓഡിറ്റ് ലോഗ്', 'ఆడిట్ లాగ్', 'ಆಡಿಟ್ ಲಾಗ್', 'Registro de Auditoría'],
  Menu: ['பட்டியல்', 'मेनू', 'മെനു', 'మెను', 'ಮೆನು', 'Menú'],

  // Common Header / Page Options / Interactive Controls
  'Page Options': ['பக்க விருப்பங்கள்', 'पृष्ठ विकल्प', 'പേജ് ഓപ്ഷനുകൾ', 'పేజీ ఎంపికలు', 'ಪುಟದ ಆಯ್ಕೆಗಳು', 'Opciones de Página'],
  'Page Actions & Filters': ['பக்க செயல்கள் & வடிகட்டிகள்', 'पृष्ठ क्रियाएँ और फ़िल्टर', 'പേജ് പ്രവർത്തനങ്ങളും ഫിൽട്ടറുകളും', 'పేజీ చర్యలు & ఫిల్టర్లు', 'ಪುಟದ ಕ್ರಿಯೆಗಳು ಮತ್ತು ಫಿಲ್ಟರ್‌ಗಳು', 'Acciones y Filtros'],
  'Columns & Order': ['நெடுவரிசைகள் & வரிசை', 'कॉलम और क्रम', 'കോളങ്ങളും ക്രമവും', 'నిలువు వరుసలు & క్రమం', 'ಕಾಲಮ್‌ಗಳು ಮತ್ತು ಕ್ರಮ', 'Columnas y Orden'],
  'Hidden Columns': ['மறைக்கப்பட்ட நெடுவரிசைகள்', 'छिपे हुए कॉलम', 'മറച്ച കോളങ്ങൾ', 'దాచిన నిలువు వరుసలు', 'ಮರೆಮಾಡಿದ ಕಾಲಮ್‌ಗಳು', 'Columnas Ocultas'],
  'Display View': ['காட்சி முறை', 'प्रदर्शन दृश्य', 'ഡിസ്പ്ലേ കാഴ്ച', 'ప్రదర్శన వీక్షణ', 'ಪ್ರದರ್ಶನ ನೋಟ', 'Vista'],
  'Interactive Guide': ['ஊடாடும் வழிகாட்டி', 'इंटरैक्टिव गाइड', 'ഇന്ററാക്ടീവ് ഗൈഡ്', 'ఇంటరాక్టివ్ గైడ్', 'ಸಂವಾದಾತ್ಮಕ ಮಾರ್ಗದರ್ಶಿ', 'Guía Interactiva'],
  'Exit Interactive Guide': ['வழிகாட்டியை மூடு', 'गाइड बंद करें', 'ഗൈഡ് അടയ്ക്കുക', 'గైడ్ మూసివేయండి', 'ಮಾರ್ಗದರ್ಶಿ ಮುಚ್ಚಿ', 'Salir de la Guía'],
  'Page Guide': ['பக்க வழிகாட்டி', 'पृष्ठ गाइड', 'പേജ് ഗൈഡ്', 'పేజీ గൈడ్', 'ಪುಟ ಮಾರ್ಗದರ್ಶಿ', 'Guía de Página'],
  'Guide Mode: Hover or Tap any button': ['வழிகாட்டி: எந்த பொத்தானையும் தட்டவும்', 'गाइड मोड: किसी भी बटन पर टैप करें', 'ഗൈഡ് മോഡ്: ഏതെങ്കിലും ബട്ടണിൽ ടാപ്പ് ചെയ്യുക', 'గైడ్ మోడ్: ఏదైనా బటన్‌పై ట్యాప్ చేయండి', 'ಮಾರ್ಗದರ್ಶಿ: ಯಾವುದೇ ಬಟನ್ ಒತ್ತಿರಿ', 'Modo Guía: Toca o pasa sobre cualquier botón'],
  'Open Full Searchable Guide': ['முழு தேடல் வழிகாட்டியைத் திற', 'पूर्ण खोजने योग्य गाइड खोलें', 'പൂർണ്ണ ഗൈഡ് തുറക്കുക', 'పూర్తి గైడ్ తెరవండి', 'ಪೂರ್ಣ ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ', 'Abrir Guía Completa'],

  // Actions & Buttons
  Search: ['தேடு', 'खोजें', 'തിരയുക', 'వెతకండి', 'ಹುಡುಕಿ', 'Buscar'],
  Filter: ['வடிகட்டு', 'फ़िल्टर', 'ഫിൽട്ടർ', 'ఫిల్టర్', 'ಫಿಲ್ಟರ್', 'Filtrar'],
  Save: ['சேமி', 'सहेजें', 'സേവ് ചെയ്യുക', 'సేవ్ చేయండి', 'ಉಳಿಸಿ', 'Guardar'],
  Cancel: ['ரத்து செய்', 'रद्द करें', 'റദ്ദാക്കുക', 'రద్దు చేయండి', 'ರದ್ದುಮಾಡಿ', 'Cancelar'],
  Close: ['மூடு', 'बंद करें', 'അടയ്ക്കുക', 'మూసివేయండి', 'ಮುಚ್ಚಿ', 'Cerrar'],
  Edit: ['திருத்து', 'संपादित करें', 'തിരുത്തുക', 'సవరించండి', 'ತಿದ್ದುಪಡಿ', 'Editar'],
  Delete: ['நீக்கு', 'हटाएं', 'നീക്കം ചെയ്യുക', 'తొలగించండి', 'ಅಳಿಸಿ', 'Eliminar'],
  Back: ['பின்செல்', 'वापस', 'തിരികെ', 'వెనుకకు', 'ಹಿಂದಕ್ಕೆ', 'Volver'],
  Reset: ['மீட்டமை', 'रीसेट करें', 'റീസെറ്റ്', 'రీసెట్', 'ಮರುಹೊಂದಿಸಿ', 'Restablecer'],
  Exit: ['வெளியேறு', 'बाहर निकलें', 'പുറത്തുകടക്കുക', 'నిష్క్రమించు', 'ನಿರ್ಗಮಿಸಿ', 'Salir'],
  Print: ['அச்சிடு', 'प्रिंट करें', 'പ്രിന്റ്', 'ప్రింట్', 'ಮುದ್ರಿಸಿ', 'Imprimir'],
  Download: ['பதிவிறக்கு', 'डाउनलोड', 'ഡൗൺലോഡ്', 'డౌన్‌లోడ్', 'ಡೌನ್‌ಲೋಡ್', 'Descargar'],
  Archive: ['காப்பகம்', 'संग्रह', 'ആർക്കൈവ്', 'ఆర్కైవ్', 'ಆರ್ಕೈವ್', 'Archivo'],
  'Archived Records': ['காப்பகப் பதிவுகள்', 'संग्रहीत रिकॉर्ड', 'ആർക്കൈവ് ചെയ്തവ', 'ఆర్కైవ్ చేసినవి', 'ಆರ್ಕೈವ್ ದಾಖಲೆಗಳು', 'Registros Archivados'],
  'View Archived Records': ['காப்பகத்தைப் பார்', 'संग्रहीत रिकॉर्ड देखें', 'ആർക്കൈവ് കാണുക', 'ఆర్కైవ్ చూడండి', 'ಆರ್ಕೈವ್ ನೋಡಿ', 'Ver Archivados'],
  'Back to Active Records': ['செயலில் உள்ளவைக்குத் திரும்பு', 'सक्रिय रिकॉर्ड पर वापस', 'സജീവ രേഖകളിലേക്ക്', 'క్రియాశీల జాబితాకు', 'ಸಕ್ರಿಯ ದಾಖಲೆಗಳಿಗೆ', 'Volver a Activos'],
  'Back to Members': ['உறுப்பினர்களுக்குத் திரும்பு', 'सदस्यों पर वापस', 'അംഗങ്ങളിലേക്ക് മടങ്ങുക', 'సభ్యులకు తిరిగి వెళ్ళు', 'ಸದಸ್ಯರಿಗೆ ಹಿಂತಿರುಗಿ', 'Volver a Miembros'],
  'Back to Transactions': ['பரிவர்த்தனைகளுக்குத் திரும்பு', 'लेनदेन पर वापस', 'ഇടപാടുകളിലേക്ക്', 'లావాదేవీలకు', 'ವಹಿವಾಟುಗಳಿಗೆ', 'Volver a Transacciones'],
  'Edit Group': ['குழுவைத் திருத்து', 'समूह संपादित करें', 'ഗ്രൂപ്പ് തിരുത്തുക', 'బృందాన్ని సవరించు', 'ಗುಂಪು ಸಂಪಾದಿಸಿ', 'Editar Grupo'],
  'Delete Group': ['குழுவை நீக்கு', 'समूह हटाएं', 'ഗ്രൂപ്പ് നീക്കുക', 'బృందాన్ని తొలగించు', 'ಗುಂಪು ಅಳಿಸಿ', 'Eliminar Grupo'],
  'Edit Team': ['அணியைத் திருத்து', 'टीम संपादित करें', 'ടീം തിരുത്തുക', 'జట్టును సవరించు', 'ತಂಡ ಸಂಪಾದಿಸಿ', 'Editar Equipo'],
  'Delete Team': ['அணியை நீக்கு', 'टीम हटाएं', 'ടീം നീക്കുക', 'జట్టును తొలగించు', 'ತಂಡ ಅಳಿಸಿ', 'Eliminar Equipo'],
  'Create Team': ['அணி உருவாக்கு', 'टीम बनाएं', 'ടീം സൃഷ്ടിക്കുക', 'జట్టును సృష్టించు', 'ತಂಡ ರಚಿಸಿ', 'Crear Equipo'],
  'Create Group': ['குழு உருவாக்கு', 'समूह बनाएं', 'ഗ്രൂപ്പ് സൃഷ്ടിക്കുക', 'బృందాన్ని సృష్టించు', 'ಗುಂಪು ರಚಿಸಿ', 'Crear Grupo'],
  'Add Member': ['உறுப்பினர் சேர்', 'सदस्य जोड़ें', 'അംഗത്തെ ചേർക്കുക', 'సభ్యుడిని చేర్చు', 'ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ', 'Añadir Miembro'],
  'Add Event': ['நிகழ்வு சேர்', 'कार्यक्रम जोड़ें', 'പരിപാടി ചേർക്കുക', 'ఈవెంట్ జోడించు', 'ಕಾರ್ಯಕ್ರಮ ಸೇರಿಸಿ', 'Añadir Evento'],
  'Create Event': ['நிகழ்வு உருவாக்கு', 'कार्यक्रम बनाएं', 'പരിപാടി സൃഷ്ടിക്കുക', 'ఈవెంట్ సృష్టించు', 'ಕಾರ್ಯಕ್ರಮ ರಚಿಸಿ', 'Crear Evento'],
  'Edit Event': ['நிகழ்வு திருத்து', 'कार्यक्रम संपादित करें', 'പരിപാടി തിരുത്തുക', 'ఈవెంట్ సవరించు', 'ಕಾರ್ಯಕ್ರಮ ಸಂಪಾದಿಸಿ', 'Editar Evento'],
  Details: ['விவரங்கள்', 'विवरण', 'വിവരങ്ങൾ', 'వివరాలు', 'ವಿವರಗಳು', 'Detalles'],
  Registration: ['பதிவு', 'पंजीकरण', 'രജിസ്ട്രേഷൻ', 'నమోదు', 'ನೋಂದಣಿ', 'Registro'],
  'Add Prayer Request': ['ஜெப வேண்டுதல் சேர்', 'प्रार्थना जोड़ें', 'പ്രാർത്ഥന ചേർക്കുക', 'ప్రార్థన జోడించు', 'ಪ್ರಾರ್ಥನೆ ಸೇರಿಸಿ', 'Añadir Oración'],
  'Prayer Categories': ['ஜெப வகைகள்', 'प्रार्थना श्रेणियाँ', 'പ്രാർത്ഥന വിഭാഗങ്ങൾ', 'ప్రార్థన వర్గాలు', 'ಪ್ರಾರ್ಥನೆ ವರ್ಗಗಳು', 'Categorías de Oración'],
  'Add Task': ['பணி சேர்', 'कार्य जोड़ें', 'ചുമതല ചേർക്കുക', 'పని జోడించు', 'ಕಾರ್ಯ ಸೇರಿಸಿ', 'Añadir Tarea'],
  'List View': ['பட்டியல் காட்சி', 'सूची दृश्य', 'ലിസ്റ്റ് കാഴ്ച', 'జాబితా వీక్షణ', 'ಪಟ್ಟಿ ನೋಟ', 'Vista de Lista'],
  'Board View': ['பலகை காட்சி', 'बोर्ड दृश्य', 'ബോർഡ് കാഴ്ച', 'బోర్డ్ వీక్షణ', 'ಬೋರ್ಡ್ ನೋಟ', 'Vista de Tablero'],
  Open: ['திறந்தது', 'खुला', 'തുറന്നത്', 'తెరిచి ఉంది', 'ತೆರೆದಿದೆ', 'Abierto'],
  'In Progress': ['நடைபெறுகிறது', 'प्रगति में', 'പുരോഗതിയിൽ', 'ప్రగతిలో', 'ಪ್ರಗತಿಯಲ್ಲಿದೆ', 'En Progreso'],
  Completed: ['முடிந்தது', 'पूर्ण', 'പൂർത്തിയായി', 'పూర్తయింది', 'ಪೂರ್ಣಗೊಂಡಿದೆ', 'Completado'],
  'New Fund': ['புதிய நிதி', 'नया कोष', 'പുതിയ ഫണ്ട്', 'కొత్త నిధి', 'ಹೊಸ ನಿಧಿ', 'Nuevo Fondo'],
  Transfer: ['பரிமாற்றம்', 'स्थानांतरण', 'കൈമാറ്റം', 'బదిలీ', 'ವರ್ಗಾವಣೆ', 'Transferir'],
  Editor: ['எடிட்டர்', 'एडिटर', 'എഡിറ്റർ', 'ఎడిటర్', 'ಎಡಿಟರ್', 'Editor'],
  'Open Editor': ['எடிட்டரைத் திற', 'एडिटर खोलें', 'എഡിറ്റർ തുറക്കുക', 'ఎడిటర్ తెరవండి', 'ಎಡಿಟರ್ ತೆರೆಯಿರಿ', 'Abrir Editor'],
  'Exit Editor': ['எடிட்டரை மூடு', 'एडिटर बंद करें', 'എഡിറ്റർ അടയ്ക്കുക', 'ఎడిటర్ మూసివేయండి', 'ಎಡಿಟರ್ ಮುಚ್ಚಿ', 'Salir del Editor'],
  'Remove Background': ['பின்னணியை நீக்கு', 'पृष्ठभूमि हटाएं', 'പശ്ചാത്തലം നീക്കുക', 'నేపథ్యాన్ని తొలగించు', 'ಹಿನ್ನೆಲೆ ತೆಗೆದುಹಾಕಿ', 'Quitar Fondo'],
  'Reset Layout': ['வடிவமைப்பை மீட்டமை', 'लेआउट रीसेट करें', 'ലേഔട്ട് റീസെറ്റ്', 'లేఅవుట్ రీసెట్', 'ವಿನ್ಯಾಸ ಮರುಹೊಂದಿಸಿ', 'Restablecer Diseño'],
  'Select Design from Canva Link': ['Canva இணைப்பிலிருந்து தேர்ந்தெடுக்கவும்', 'Canva लिंक से डिज़ाइन चुनें', 'Canva ലിങ്കിൽ നിന്ന് തിരഞ്ഞെടുക്കുക', 'Canva లింక్ నుండి ఎంచుకోండి', 'Canva ಲಿಂಕ್‌ನಿಂದ ಆಯ್ಕೆಮಾಡಿ', 'Elegir Diseño de Canva'],
  'Add Room / Hall': ['அறை / மண்டபம் சேர்', 'कक्ष / हॉल जोड़ें', 'മുറി / ഹാൾ ചേർക്കുക', 'గది / హాల్ జోడించు', 'ಕೊಠಡಿ / ಹಾಲ್ ಸೇರಿಸಿ', 'Añadir Sala'],
  'Add Resource & Equipment': ['உபகரணம் சேர்', 'संसाधन जोड़ें', 'ഉപകരണം ചേർക്കുക', 'పరికరం జోడించు', 'ಸಂಪನ್ಮೂಲ ಸೇರಿಸಿ', 'Añadir Recurso'],
  'Assign Room Equipment & Resources': ['அறை உபகரணங்களை ஒதுக்கு', 'कक्ष उपकरण आवंटित करें', 'മുറി ഉപകരണങ്ങൾ നൽകുക', 'గది పరికరాలు కేటాయించు', 'ಕೊಠಡಿ ಉಪಕರಣಗಳನ್ನು ನಿಯೋಜಿಸಿ', 'Asignar Equipos a la Sala'],
  'Add Church Member to Care & Follow-Up Pipeline': ['பராமரிப்பு வரிசையில் உறுப்பினரைச் சேர்', 'देखभाल पाइपलाइन में सदस्य जोड़ें', 'കെയർ പൈപ്പ്‌ലൈനിൽ അംഗത്തെ ചേർക്കുക', 'కేర్ పైప్‌లైన్‌లో సభ్యుడిని చేర్చు', 'ಆರೈಕೆ ಪೈಪ್‌ಲೈನ್‌ಗೆ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ', 'Añadir Miembro al Seguimiento'],
  'Add Newcomer to Follow-Up Pipeline': ['புதியவரைப் பின்தொடர்தலில் சேர்', 'नवागंतुक को फॉलो-अप में जोड़ें', 'പുതിയ ആളെ ഫോളോ-അപ്പിൽ ചേർക്കുക', 'కొత్తవారిని ఫాలో-అప్‌లో చేర్చు', 'ಹೊಸಬರನ್ನು ಫಾಲೋ-ಅಪ್‌ಗೆ ಸೇರಿಸಿ', 'Añadir Nuevo al Seguimiento'],
  'Show Only Events in Month': ['மாத நிகழ்வுகள் மட்டும்', 'केवल माह के कार्यक्रम', 'ഈ മാസത്തെ പരിപാടികൾ മാത്രം', 'నెల ఈవెంట్లు మాత్రమే', 'ತಿಂಗಳ ಕಾರ್ಯಕ್ರಮಗಳು ಮಾತ್ರ', 'Solo Eventos del Mes'],
  Month: ['மாதம்', 'माह', 'മാസം', 'నెల', 'ತಿಂಗಳು', 'Mes'],
  Week: ['வாரம்', 'सप्ताह', 'ആഴ്ച', 'వారం', 'ವಾರ', 'Semana'],
  Day: ['நாள்', 'दिन', 'ദിവസം', 'రోజు', 'ದಿನ', 'Día'],
  Birthdays: ['பிறந்தநாள்கள்', 'जन्मदिन', 'ജന്മദിനങ്ങൾ', 'పుట్టినరోజులు', 'ಹುಟ್ಟುಹಬ್ಬಗಳು', 'Cumpleaños'],
  Anniversaries: ['நினைவு நாட்கள்', 'वर्षगांठ', 'വാർഷികങ്ങൾ', 'వార్షికోత్సవాలు', 'ವಾರ್ಷಿಕೋತ್ಸವಗಳು', 'Aniversarios'],
  'Rename Category': ['வகையின் பெயர் மாற்று', 'श्रेणी का नाम बदलें', 'വിഭാഗത്തിന്റെ പേര് മാറ്റുക', 'వర్గం పేరు మార్చు', 'ವರ್ಗದ ಹೆಸರು ಬದಲಿಸಿ', 'Renombrar Categoría'],
  'Change Pill Color': ['நிறத்தை மாற்று', 'रंग बदलें', 'നിറം മാറ്റുക', 'రంగు మార్చు', 'ಬಣ್ಣ ಬದಲಿಸಿ', 'Cambiar Color'],
  'Delete Category': ['வகையை நீக்கு', 'श्रेणी हटाएं', 'വിഭാഗം നീക്കുക', 'వర్గం తొలగించు', 'ವರ್ಗ ಅಳಿಸಿ', 'Eliminar Categoría'],
  Today: ['இன்று', 'आज', 'ഇന്ന്', 'ఈరోజు', 'ಇಂದು', 'Hoy'],
  'All Events': ['அனைத்து நிகழ்வுகள்', 'सभी कार्यक्रम', 'എല്ലാ പരിപാടികളും', 'అన్ని ఈవెంట్లు', 'ಎಲ್ಲಾ ಕಾರ್ಯಕ್ರಮಗಳು', 'Todos los Eventos'],
  'One-Time Events': ['ஒருமுறை நிகழ்வுகள்', 'एक बार के कार्यक्रम', 'ഒറ്റത്തവണ പരിപാടികൾ', 'ఒకసారి ఈవెంట్లు', 'ಒಂದು ಬಾರಿಯ ಕಾರ್ಯಕ್ರಮಗಳು', 'Eventos Únicos'],
  'Recurring Events': ['தொடர் நிகழ்வுகள்', 'आवर्ती कार्यक्रम', 'ആവർത്തിച്ചുള്ള പരിപാടികൾ', 'పునరావృత ఈవెంట్లు', 'ಪುನರಾವರ್ತಿತ ಕಾರ್ಯಕ್ರಮಗಳು', 'Eventos Recurrentes'],
  'View Mode': ['காட்சி முறை', 'दृश्य मोड', 'വ്യൂ മോഡ്', 'వీక్షణ మోడ్', 'ವೀಕ್ಷಣೆ ಮೋಡ್', 'Modo de Vista'],
};

const LANG_INDEX: Record<Exclude<AppLanguageCode, 'en'>, number> = {
  ta: 0,
  hi: 1,
  ml: 2,
  te: 3,
  kn: 4,
  es: 5,
};

const NORMALIZED_MAP: Map<string, TranslationTuple> = new Map(
  Object.entries(PHRASE_MAP).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export function translatePhrase(
  text: string,
  lang: AppLanguageCode
): string {
  if (!text || lang === 'en') return text;
  const trimmed = text.trim();
  if (!trimmed) return text;
  const idx = LANG_INDEX[lang];
  const exact = PHRASE_MAP[trimmed] || NORMALIZED_MAP.get(trimmed.toLowerCase());
  if (exact && exact[idx]) {
    const leading = text.match(/^\s*/)?.[0] || '';
    const trailing = text.match(/\s*$/)?.[0] || '';
    return `${leading}${exact[idx]}${trailing}`;
  }

  // Handle "Phrase (12)" count suffixes cleanly
  const countMatch = trimmed.match(/^(.+?)\s*\((\d+)\)$/);
  if (countMatch) {
    const base = countMatch[1].trim();
    const num = countMatch[2];
    const baseTrans =
      PHRASE_MAP[base] || NORMALIZED_MAP.get(base.toLowerCase());
    if (baseTrans && baseTrans[idx]) {
      return `${baseTrans[idx]} (${num})`;
    }
  }

  // Handle "Back to X"
  const backMatch = trimmed.match(/^Back to\s+(.+)$/i);
  if (backMatch) {
    const target = backMatch[1].trim();
    const targetTrans =
      PHRASE_MAP[target] || NORMALIZED_MAP.get(target.toLowerCase());
    const backWord = PHRASE_MAP.Back[idx];
    return `${backWord}: ${targetTrans ? targetTrans[idx] : target}`;
  }

  return text;
}

interface LanguageContextValue {
  language: AppLanguageCode;
  setLanguage: (lang: AppLanguageCode) => void;
  t: (englishText: string, override?: Partial<Record<AppLanguageCode, string>>) => string;
  tr: (englishText: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: (text: string) => text,
  tr: (text: string) => text,
});

export const useTranslation = () => useContext(LanguageContext);

const ORIGINAL_TEXT_MAP = new WeakMap<Text, string>();

const shouldSkipTextNode = (node: Text): boolean => {
  const parent = node.parentElement;
  if (!parent) return true;
  if (
    parent.closest(
      'input, textarea, select, option, code, pre, script, style, svg, [contenteditable="true"], [data-no-translate="true"], [data-certificate-canvas="true"], .font-mono'
    )
  ) {
    return true;
  }
  const val = node.nodeValue || '';
  if (!val.trim()) return true;
  // Skip pure numbers, currency, times, dates, URLs, emails
  if (/^[\d\s₹$€£₵₦+\-.,:/()%•·—–]+$/.test(val.trim())) return true;
  if (/^(https?:\/\/|mailto:|@)/i.test(val.trim())) return true;
  return false;
};

export const LanguageProvider: React.FC<{
  language?: AppLanguageCode;
  onChangeLanguage?: (lang: AppLanguageCode) => void;
  children: React.ReactNode;
}> = ({ language: propLang, onChangeLanguage, children }) => {
  const [internalLang, setInternalLang] = useState<AppLanguageCode>(() => {
    if (propLang) return propLang;
    try {
      const saved = localStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
      if (
        saved &&
        ['en', 'ta', 'hi', 'ml', 'te', 'kn', 'es'].includes(saved)
      ) {
        return saved as AppLanguageCode;
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  useEffect(() => {
    if (propLang && propLang !== internalLang) {
      setInternalLang(propLang);
    }
  }, [propLang, internalLang]);

  const setLanguage = useCallback(
    (next: AppLanguageCode) => {
      setInternalLang(next);
      try {
        localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      onChangeLanguage?.(next);
    },
    [onChangeLanguage]
  );

  // Sync <html lang="..." data-app-lang="..."> for Indic font pairing & spacing
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = internalLang;
    document.documentElement.setAttribute('data-app-lang', internalLang);
  }, [internalLang]);

  // Apply safe phrase localization pass for labels rendered by child portals/views
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const processNode = (node: Text) => {
      if (shouldSkipTextNode(node)) return;
      const currentVal = node.nodeValue || '';
      const storedOriginal = ORIGINAL_TEXT_MAP.get(node);

      if (internalLang === 'en') {
        if (storedOriginal !== undefined && currentVal !== storedOriginal) {
          node.nodeValue = storedOriginal;
        }
        return;
      }

      // Detect if React updated underlying English text
      const sourceText =
        storedOriginal !== undefined &&
        translatePhrase(storedOriginal, internalLang) === currentVal
          ? storedOriginal
          : currentVal;

      if (storedOriginal === undefined || translatePhrase(storedOriginal, internalLang) !== currentVal) {
        if (sourceText === currentVal && !ORIGINAL_TEXT_MAP.has(node)) {
          ORIGINAL_TEXT_MAP.set(node, sourceText);
        }
      }

      const orig = ORIGINAL_TEXT_MAP.get(node) ?? currentVal;
      const translated = translatePhrase(orig, internalLang);
      if (translated !== orig && currentVal !== translated) {
        node.nodeValue = translated;
      }
    };

    const walk = (root: Node) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let cur = walker.nextNode();
      while (cur) {
        processNode(cur as Text);
        cur = walker.nextNode();
      }
    };

    walk(document.body);

    let rafId: number | null = null;
    const observer = new MutationObserver(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        walk(document.body);
        rafId = null;
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [internalLang]);

  const tr = useCallback(
    (englishText: string) => translatePhrase(englishText, internalLang),
    [internalLang]
  );

  const t = useCallback(
    (
      englishText: string,
      override?: Partial<Record<AppLanguageCode, string>>
    ) => {
      if (internalLang === 'en') return englishText;
      if (override && override[internalLang]) return override[internalLang]!;
      return translatePhrase(englishText, internalLang);
    },
    [internalLang]
  );

  const value = useMemo(
    () => ({
      language: internalLang,
      setLanguage,
      t,
      tr,
    }),
    [internalLang, setLanguage, t, tr]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
