import React, { useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  BookMarked,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  Headphones,
  Heart,
  Home,
  Image as ImageIcon,
  Link2,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  Play,
  Radio,
  Rss,
  Send,
  Settings,
  Share2,
  User,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  ChurchEvent,
  ChurchFormItem,
  Fund,
  Member,
  PortalArticle,
  PortalBlogPost,
  PortalCustomAppPage,
  PortalMediaItem,
  PortalMemberProfileEditRequest,
  PortalSermon,
  PortalSiteConfig,
  PortalWebsiteSection,
  PortalWebsiteTemplateId,
  PrayerRequestItem,
} from '../types';
import { formatAppDate } from '../constants';
import {
  ALL_66_BIBLE_BOOKS,
  getBibleBookChapterCount,
  getBibleVerseText,
} from './CertificatesManager';
import { getOrderedAppTabKeys } from './PortalAppStudioControls';

export type MobileAppScreenKey =
  | 'home'
  | 'sermons'
  | 'bible'
  | 'events'
  | 'giving'
  | 'prayer'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'blogs'
  | 'articles'
  | 'media';

const DAILY_VOTD_BANK: Array<{ book: string; chapter: string; verse: string }> = [
  { book: 'Psalms', chapter: '23', verse: '1' },
  { book: 'Proverbs', chapter: '3', verse: '5' },
  { book: 'Isaiah', chapter: '41', verse: '10' },
  { book: 'Jeremiah', chapter: '29', verse: '11' },
  { book: 'Matthew', chapter: '5', verse: '14' },
  { book: 'John', chapter: '3', verse: '16' },
  { book: 'Romans', chapter: '8', verse: '28' },
  { book: 'Philippians', chapter: '4', verse: '13' },
  { book: '1 Corinthians', chapter: '13', verse: '13' },
  { book: 'Ephesians', chapter: '2', verse: '8' },
  { book: 'Colossians', chapter: '3', verse: '14' },
  { book: 'Hebrews', chapter: '11', verse: '1' },
  { book: 'Joshua', chapter: '1', verse: '9' },
  { book: 'Psalms', chapter: '121', verse: '2' },
];

export const APP_BIBLE_LANGUAGE_VERSIONS: Record<
  string,
  Array<{ code: string; label: string }>
> = {
  English: [
    { code: 'KJV', label: 'KJV (King James)' },
    { code: 'NIV', label: 'NIV (New International)' },
    { code: 'ESV', label: 'ESV (English Standard)' },
    { code: 'NKJV', label: 'NKJV (New King James)' },
    { code: 'NLT', label: 'NLT (New Living)' },
  ],
  Tamil: [
    { code: 'TA-OV', label: 'Tamil OV (பழைய மொழிபெயர்ப்பு)' },
    { code: 'TA-ERV', label: 'Tamil ERV' },
  ],
  Hindi: [
    { code: 'HI-OV', label: 'Hindi OV (पवित्र बाइबिल)' },
    { code: 'HI-ERV', label: 'Hindi ERV' },
  ],
  Malayalam: [{ code: 'ML-OV', label: 'Malayalam OV (സത്യവേദപുസ്തകം)' }],
  Telugu: [{ code: 'TE-OV', label: 'Telugu OV (పరిశుద్ధ గ్రంథము)' }],
  Spanish: [{ code: 'RVR1960', label: 'Reina-Valera 1960' }],
};

const MULTILINGUAL_VERSE_MAP: Record<string, Record<string, string>> = {
  'Psalms 23:1': {
    English_KJV: 'The LORD is my shepherd; I shall not want.',
    English_NIV: 'The LORD is my shepherd, I lack nothing.',
    English_ESV: 'The LORD is my shepherd; I shall not want.',
    English_NLT: 'The LORD is my shepherd; I have all that I need.',
    Tamil: 'கர்த்தர் என் மேய்ப்பராயிருக்கிறார்; நான் தாழ்ச்சியடையேன்.',
    Hindi: 'यहोवा मेरा चरवाहा है, मुझे कुछ घटी न होगी।',
    Malayalam: 'യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.',
    Telugu: 'యెహోవా నా కాపరి; నాకు లేమి కలుగదు.',
    Spanish: 'Jehová es mi pastor; nada me faltará.',
  },
  'Proverbs 3:5': {
    English_KJV: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.',
    English_NIV: 'Trust in the LORD with all your heart and lean not on your own understanding.',
    English_ESV: 'Trust in the LORD with all your heart, and do not lean on your own understanding.',
    English_NLT: 'Trust in the LORD with all your heart; do not depend on your own understanding.',
    Tamil: 'உன் சுயபுத்தியின்மேல் சாயாமல், உன் முழு இருதயத்தோடும் கர்த்தரில் நம்பிக்கையாயிரு.',
    Hindi: 'तू अपनी समझ का सहारा न लेना, वरन सम्पूर्ण मन से यहोवा पर भरोसा रखना।',
    Malayalam: 'പൂർണ്ണഹൃദയത്തോടെ യഹോവയിൽ ആശ്രയിക്ക; നിന്റെ സ്വന്ത വിവേകത്തിൽ ഊന്നരുത്.',
    Telugu: 'నీ స్వబుద్ధిని ఆధారము చేసికొనక నీ పూర్ణహృదయముతో యెహోవాయందు నమ్మకముంచుము.',
    Spanish: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia.',
  },
  'Isaiah 41:10': {
    English_KJV: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God.',
    English_NIV: 'So do not fear, for I am with you; do not be dismayed, for I am your God.',
    English_ESV: 'Fear not, for I am with you; be not dismayed, for I am your God.',
    English_NLT: 'Don’t be afraid, for I am with you. Don’t be discouraged, for I am your God.',
    Tamil: 'நீ பயப்படாதே, நான் உன்னுடனே இருக்கிறேன்; திகையாதே, நான் உன் தேவன்.',
    Hindi: 'मत डर, क्योंकि मैं तेरे संग हूं, इधर उधर मत ताक, क्योंकि मैं तेरा परमेश्वर हूं।',
    Malayalam: 'നീ ഭയപ്പെടേണ്ടാ, ഞാൻ നിന്നോടുകൂടെ ഉണ്ടു; ഭ്രമിച്ചുനോക്കേണ്ടാ, ഞാൻ നിന്റെ ദൈവം ആകുന്നു.',
    Telugu: 'నీకు తోడైయున్నాను భయపడకుము; నేను నీ దేవుడనై యున్నాను దిగులుపడకుము.',
    Spanish: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios.',
  },
  'Jeremiah 29:11': {
    English_KJV: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.',
    English_NIV: 'For I know the plans I have for you, declares the LORD, plans to prosper you and not to harm you, plans to give you hope and a future.',
    English_ESV: 'For I know the plans I have for you, declares the LORD, plans for welfare and not for evil, to give you a future and a hope.',
    English_NLT: 'For I know the plans I have for you, says the LORD. They are plans for good and not for disaster, to give you a future and a hope.',
    Tamil: 'நீங்கள் எதிர்பார்த்திருக்கும் முடிவை உங்களுக்குக் கொடுக்கும்படிக்கு நான் உங்கள்பேரில் நினைத்திருக்கிற நினைவுகளை அறிவேன் என்று கர்த்தர் சொல்லுகிறார்; அவைகள் தீமைக்கல்ல, சமாதானத்துக்கேதுவான நினைவுகளே.',
    Hindi: 'क्योंकि यहोवा की यह वाणी है कि जो कल्पनाएं मैं तुम्हारे विषय करता हूं उन्हें मैं जानता हूं, वे हानि की नहीं, वरन कुशल ही की हैं।',
    Malayalam: 'നിങ്ങൾക്കു ശുഭമായ ഭാവിയും പ്രത്യാശയും നൽകേണ്ടതിന്നു ഞാൻ നിങ്ങളെക്കുറിച്ചു നിരൂപിക്കുന്ന നിരൂപണങ്ങൾ ഇന്നവ എന്നു ഞാൻ അറിയുന്നു എന്നു യഹോവയുടെ അരുളപ്പാടു.',
    Telugu: 'నేను మిమ్మును గూర్చి ఉద్దేశించిన సంగతులను నేనెరుగుదును; రాబోవు కాలమందు మీకు నిరీక్షణ కలుగునట్లుగా అవి సమాధానకరమైన ఉద్దేశములే.',
    Spanish: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.',
  },
  'Matthew 5:14': {
    English_KJV: 'Ye are the light of the world. A city that is set on an hill cannot be hid.',
    English_NIV: 'You are the light of the world. A town built on a hill cannot be hidden.',
    Tamil: 'நீங்கள் உலகத்திற்கு வெளிச்சமாயிருக்கிறீர்கள்; மலையின்மேல் இருக்கிற பட்டணம் மறைந்திருக்கமாட்டாது.',
    Hindi: 'तुम जगत की ज्योति हो; जो नगर पहाड़ पर बसा हुआ है वह छिप नहीं सकता।',
    Malayalam: 'നിങ്ങൾ ലോകത്തിന്റെ വെളിച്ചമാകുന്നു; മലമേൽ ഇരിക്കുന്ന പട്ടണം മറഞ്ഞിരിപ്പാൻ പാടില്ല.',
    Telugu: 'మీరు లోకమునకు వెలుగైయున్నారు; కొండమీద నుండు పట్టణము మరుగైయుండ నేరదు.',
    Spanish: 'Vosotros sois la luz del mundo; una ciudad asentada sobre un monte no se puede esconder.',
  },
  'John 3:16': {
    English_KJV: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
    English_NIV: 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.',
    English_ESV: 'For God so loved the world, that he gave his only Son, that whoever believes in him should not perish but have eternal life.',
    English_NLT: 'For this is how God loved the world: He gave his one and only Son, so that everyone who believes in him will not perish but have eternal life.',
    Tamil: 'தேவன், தம்முடைய ஒரேபேறான குமாரனை விசுவாசிக்கிறவன் எவனோ அவன் கெட்டுப்போகாமல் நித்தியஜீவனை அடையும்படிக்கு, அவரைத் தந்தருளி, இவ்வளவாய் உலகத்தில் அன்புகூர்ந்தார்.',
    Hindi: 'क्योंकि परमेश्वर ने जगत से ऐसा प्रेम रखा कि उस ने अपना एकलौता पुत्र दे दिया, ताकि जो कोई उस पर विश्वास करे, वह नाश न हो, परन्तु अनन्त जीवन पाए।',
    Malayalam: 'തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന്നു ദൈവം അവനെ നൽകുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു.',
    Telugu: 'దేవుడు లోకమును ఎంతో ప్రేమించెను. కాగా ఆయన తన అద్వితీయకుమారునిగా పుట్టిన వానియందు విశ్వాసముంచు ప్రతివాడును నశింపక నిత్యజీవము పొందునట్లు ఆయనను అనుగ్రహించెను.',
    Spanish: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.',
  },
  'Romans 8:28': {
    English_KJV: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
    English_NIV: 'And we know that in all things God works for the good of those who love him, who have been called according to his purpose.',
    Tamil: 'அன்றியும், அவருடைய தீர்மானத்தின்படி அழைக்கப்பட்டவர்களாய் தேவனிடத்தில் அன்புகூருகிறவர்களுக்குச் சகலமும் நன்மைக்கு ஏதுவாக நடக்கிறதென்று அறிந்திருக்கிறோம்.',
    Hindi: 'और हम जानते हैं, कि जो लोग परमेश्वर से प्रेम रखते हैं, उन के लिये सब बातें मिलकर भलाई ही को उत्पन्न करती हैं।',
    Malayalam: 'ദൈവത്തെ സ്നേഹിക്കുന്നവർക്കു, നിർണ്ണയപ്രകാരം വിളിക്കപ്പെട്ടവർക്കു തന്നേ, സകലവും നന്മെക്കായി കൂടി വ്യാപരിക്കുന്നു എന്നു നാം അറിയുന്നു.',
    Telugu: 'దేవుని ప్రేమించువారికి, అనగా ఆయన సంకల్పము చొప్పున పిలువబడినవారికి, మేలు కలుగుటకై సమస్తమును సమకూడి జరుగుచున్నవని యెరుగుదుము.',
    Spanish: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien.',
  },
  'Philippians 4:13': {
    English_KJV: 'I can do all things through Christ which strengtheneth me.',
    English_NIV: 'I can do all this through him who gives me strength.',
    English_ESV: 'I can do all things through him who strengthens me.',
    English_NLT: 'For I can do everything through Christ, who gives me strength.',
    Tamil: 'என்னைப் பெலப்படுத்துகிற கிறிஸ்துவினாலே எல்லாவற்றையுஞ்செய்ய எனக்குப் பெலனுண்டு.',
    Hindi: 'जो मुझे सामर्थ्य देता है उस में मैं सब कुछ कर सकता हूं।',
    Malayalam: 'എന്നെ ശക്തനാക്കുന്നവൻ മുഖാന്തരം ഞാൻ സകലത്തിന്നും മതിയാകുന്നു.',
    Telugu: 'నన్ను బలపరచువానియందే నేను సమస్తమును చేయగలను.',
    Spanish: 'Todo lo puedo en Cristo que me fortalece.',
  },
  '1 Corinthians 13:13': {
    English_KJV: 'And now abideth faith, hope, charity, these three; but the greatest of these is charity.',
    English_NIV: 'And now these three remain: faith, hope and love. But the greatest of these is love.',
    Tamil: 'இப்பொழுது விசுவாசம், நம்பிக்கை, அன்பு இம்மூன்றும் நிலைத்திருக்கிறது; இவைகளில் அன்பே பெரியது.',
    Hindi: 'पर अब विश्वास, आशा, प्रेम ये तीनों स्थायी हैं, पर इन में सब से बड़ा प्रेम है।',
    Malayalam: 'ആകയാൽ വിശ്വാസം, പ്രത്യാശ, സ്നേഹം ഈ മൂന്നും നിലനില്ക്കുന്നു; ഇവയിൽ വലിയതോ സ്നേഹം തന്നേ.',
    Telugu: 'కాగా విశ్వాసము, నిరీక్షణ, ప్రేమ ఈ మూడును నిలుచును; వీటిలో శ్రేష్ఠమైనది ప్రేమయే.',
    Spanish: 'Y ahora permanecen la fe, la esperanza y el amor, estos tres; pero el mayor de ellos es el amor.',
  },
  'Ephesians 2:8': {
    English_KJV: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.',
    English_NIV: 'For it is by grace you have been saved, through faith—and this is not from yourselves, it is the gift of God.',
    Tamil: 'கிருபையினாலே விசுவாசத்தைக்கொண்டு இரட்சிக்கப்பட்டீர்கள்; இது உங்களால் உண்டானதல்ல, இது தேவனுடைய ஈவு.',
    Hindi: 'क्योंकि विश्वास के द्वारा अनुग्रह ही से तुम्हारा उद्धार हुआ है, और यह तुम्हारी ओर से नहीं, वरन परमेश्वर का दान है।',
    Malayalam: 'കൃപയാലല്ലോ നിങ്ങൾ വിശ്വാസംമൂലം രക്ഷിക്കപ്പെട്ടിരിക്കുന്നതു; അതിന്നും നിങ്ങൾ കാരണമല്ല; ദൈവത്തിന്റെ ദാനമത്രേയാകുന്നു.',
    Telugu: 'మీరు విశ్వాసముద్వారా కృపచేతనే రక్షింపబడియున్నారు; ఇది మీవలన కలిగినది కాదు, దేవుని వరమే.',
    Spanish: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios.',
  },
  'Colossians 3:14': {
    English_KJV: 'And above all these things put on charity, which is the bond of perfectness.',
    English_NIV: 'And over all these virtues put on love, which binds them all together in perfect unity.',
    Tamil: 'இவை எல்லாவற்றின்மேலும், பூரண சற்குணத்தின் கட்டாகிய அன்பைத் தரித்துக்கொள்ளுங்கள்.',
    Hindi: 'और इन सब के ऊपर प्रेम को जो सिद्धता का कटिबन्ध है बान्ध लो।',
    Malayalam: 'എല്ലാറ്റിന്നും മീതെ സമ്പൂർണ്ണതയുടെ ബന്ധമായ സ്നേഹം ധരിപ്പിൻ.',
    Telugu: 'వీటన్నిటిపైన పరిపూర్ణతకు అనుబంధమైన ప్రేమను ధరించుకొనుడి.',
    Spanish: 'Y sobre todas estas cosas vestíos de amor, que es el vínculo perfecto.',
  },
  'Hebrews 11:1': {
    English_KJV: 'Now faith is the substance of things hoped for, the evidence of things not seen.',
    English_NIV: 'Now faith is confidence in what we hope for and assurance about what we do not see.',
    Tamil: 'விசுவாசமானது நம்பப்படுகிறவைகளின் உறுதியும், காணப்படாதவைகளின் நிச்சயமுமாயிருக்கிறது.',
    Hindi: 'अब विश्वास आशा की हुई वस्तुओं का निश्चय, और अनदेखी वस्तुओं का प्रमाण है।',
    Malayalam: 'വിശ്വാസമോ ആശിക്കുന്നതിന്റെ ഉറപ്പും കാണാത്ത കാര്യങ്ങളുടെ നിശ്ചയവും ആകുന്നു.',
    Telugu: 'విశ్వాసమనునది నిరీక్షింపబడు వాటియొక్క నిజస్వరూపమును, అదృశ్యమైనవి యున్నవనుటకు రుజువునై యున్నది.',
    Spanish: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.',
  },
  'Joshua 1:9': {
    English_KJV: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.',
    English_NIV: 'Have I not commanded you? Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go.',
    Tamil: 'நான் உனக்குக் கட்டளையிடவில்லையா? பலங்கொண்டு திடமனதாயிரு; திகையாதே, கலங்காதே, நீ போகும் இடமெல்லாம் உன் தேவனாகிய கர்த்தர் உன்னோடே இருக்கிறார்.',
    Hindi: 'क्या मैं ने तुझे आज्ञा नहीं दी? हियाव बान्धकर दृढ़ हो जा; भय न खा, और तेरा मन कच्चा न हो; क्योंकि जहां जहां तू जाएगा वहां वहां तेरा परमेश्वर यहोवा तेरे संग रहेगा।',
    Malayalam: 'ഉറപ്പും ധൈര്യവും ഉള്ളവനായിരിക്ക; ഭയപ്പെടരുതു, ഭ്രമിക്കയും അരുതു; നീ പോകുന്നേടത്തൊക്കെയും നിന്റെ ദൈവമായ യഹോവ നിന്നോടുകൂടെ ഉണ്ടു.',
    Telugu: 'నేను నీకు ఆజ్ఞాపించియున్నాను గదా; నిబ్బరము కలిగి ధైర్యముగా నుండుము, దిగులుపడకుము జడియకుము, నీవు నడుచు మార్గమంతటిలో నీ దేవుడైన యెహోవా నీకు తోడైయుండును.',
    Spanish: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.',
  },
  'Psalms 121:2': {
    English_KJV: 'My help cometh from the LORD, which made heaven and earth.',
    English_NIV: 'My help comes from the LORD, the Maker of heaven and earth.',
    Tamil: 'வானத்தையும் பூமியையும் உண்டாக்கின கர்த்தரிடத்திலிருந்து எனக்கு ஒத்தாசை வரும்.',
    Hindi: 'मुझे सहायता यहोवा की ओर से मिलती है, जो आकाश और पृथ्वी का कर्ता है।',
    Malayalam: 'എന്റെ സഹായം ആകാശവും ഭൂമിയും ഉണ്ടാക്കിയ യഹോവയിങ്കൽനിന്നു വരുന്നു.',
    Telugu: 'భూమ్యాకాశములను సృజించిన యెహోవావలననే నాకు సహాయము కలుగును.',
    Spanish: 'Mi socorro viene de Jehová, que hizo los cielos y la tierra.',
  },
};

const LANGUAGE_FALLBACK_BLESSING: Record<string, string> = {
  Tamil: 'கர்த்தராகிய இயேசு கிறிஸ்துவினுடைய கிருபையும், தேவனுடைய அன்பும், பரிசுத்த ஆவியினுடைய ஐக்கியமும், உங்கள் அனைவரோடுங்கூட இருப்பதாக.',
  Hindi: 'प्रभु यीशु मसीह का अनुग्रह, और परमेश्वर का प्रेम, और पवित्र आत्मा की सहभागिता तुम सब के साथ होती रहे।',
  Malayalam: 'കർത്താവായ യേശുക്രിസ്തുവിന്റെ കൃപയും ദൈവത്തിന്റെ സ്നേഹവും പരിശുദ്ധാത്മാവിന്റെ കൂട്ടായ്മയും നിങ്ങളെല്ലാവരോടുംകൂടെ ഇരിക്കുമാറാകട്ടെ.',
  Telugu: 'ప్రభువైన యేసుక్రీస్తు కృపయు, దేవుని ప్రేమయు, పరిశుద్ధాత్మ సహవాసమును మీకందరికిని తోడైయుండును గాక.',
  Spanish: 'La gracia del Señor Jesucristo, el amor de Dios, y la comunión del Espíritu Santo sean con todos vosotros.',
};

export function getTranslatedBibleVerseText(
  book: string,
  chapter: string,
  verse: string,
  lang = 'English',
  version = 'KJV'
): string {
  const ref = `${book} ${chapter}:${verse}`;
  const entry = MULTILINGUAL_VERSE_MAP[ref];
  if (entry) {
    const exactLangVer = entry[`${lang}_${version}`];
    if (exactLangVer) return exactLangVer;
    if (entry[lang]) return entry[lang];
    if (lang === 'English') {
      return entry.English_KJV || entry.English_NIV || getBibleVerseText(book, chapter, verse);
    }
  }
  const baseText = getBibleVerseText(book, chapter, verse);
  if (lang === 'English') return baseText;
  if (LANGUAGE_FALLBACK_BLESSING[lang]) {
    return `${LANGUAGE_FALLBACK_BLESSING[lang]} (${book} ${chapter}:${verse})`;
  }
  return baseText;
}

export function getAutomaticDailyVotd(
  defaultLang = 'English',
  defaultVersion = 'KJV',
  secondaryLang?: string,
  secondaryVersion?: string
): {
  reference: string;
  text: string;
  version: string;
  language: string;
  secondaryText?: string;
  secondaryVersion?: string;
  secondaryLanguage?: string;
} {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diffDays = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
  const pick = DAILY_VOTD_BANK[diffDays % DAILY_VOTD_BANK.length];
  const lang = defaultLang || 'English';
  const ver = defaultVersion || 'KJV';
  const hasSecondary = Boolean(secondaryLang && secondaryVersion);
  return {
    reference: `${pick.book} ${pick.chapter}:${pick.verse}`,
    text: getTranslatedBibleVerseText(pick.book, pick.chapter, pick.verse, lang, ver),
    version: ver,
    language: lang,
    secondaryText: hasSecondary
      ? getTranslatedBibleVerseText(
          pick.book,
          pick.chapter,
          pick.verse,
          secondaryLang!,
          secondaryVersion!
        )
      : undefined,
    secondaryVersion: hasSecondary ? secondaryVersion : undefined,
    secondaryLanguage: hasSecondary ? secondaryLang : undefined,
  };
}

export function extractYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch?.[1]) return `https://www.youtube.com/embed/${watchMatch[1]}`;
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch?.[1]) return `https://www.youtube.com/embed/${shortMatch[1]}`;
  const liveMatch = trimmed.match(/youtube\.com\/live\/([a-zA-Z0-9_-]{6,})/);
  if (liveMatch?.[1]) return `https://www.youtube.com/embed/${liveMatch[1]}`;
  const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch?.[1]) return `https://www.youtube.com/embed/${embedMatch[1]}`;
  return null;
}

export function buildGoogleMapsEmbedUrl(address: string): string {
  const clean = (address || '124 Sanctuary Way').trim();
  return `https://maps.google.com/maps?q=${encodeURIComponent(clean)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}

interface TemplateThemeTokens {
  id: PortalWebsiteTemplateId;
  name: string;
  pageBg: string;
  headerBg: string;
  cardBg: string;
  headingClass: string;
  heroStyle: (primary: string, accent: string, banner?: string) => React.CSSProperties;
  radiusClass: string;
}

const WEBSITE_TEMPLATE_THEMES: Record<PortalWebsiteTemplateId, TemplateThemeTokens> = {
  sanctuary: {
    id: 'sanctuary',
    name: 'Sanctuary Editorial',
    pageBg: 'bg-[#FAF9F7] dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-stone-200/80 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-stone-200/80 dark:border-neutral-800',
    headingClass: 'font-serif font-bold tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(120deg, rgba(28,25,23,0.72) 0%, rgba(28,25,23,0.45) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1c1917 0%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  modern: {
    id: 'modern',
    name: 'Modern Community',
    pageBg: 'bg-[#FAFAF9] dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-stone-200/80 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-stone-200/80 dark:border-neutral-800',
    headingClass: 'font-sans font-extrabold tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(120deg, rgba(12,10,9,0.74) 0%, rgba(12,10,9,0.45) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #111827 0%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  warm: {
    id: 'warm',
    name: 'Warm Fellowship',
    pageBg: 'bg-[#FBF8F3] dark:bg-neutral-950',
    headerBg: 'bg-[#FFFDF9]/95 dark:bg-neutral-900/95 border-b border-amber-200/60 dark:border-neutral-800',
    cardBg: 'bg-[#FFFDF9] dark:bg-neutral-900 border border-amber-200/50 dark:border-neutral-800',
    headingClass: 'font-serif font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(180deg, rgba(41,37,36,0.48) 0%, rgba(41,37,36,0.85) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #78350F 0%, ${accent} 55%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-3xl',
  },
  contemporary: {
    id: 'contemporary',
    name: 'Bold Contemporary',
    pageBg: 'bg-slate-50 dark:bg-neutral-950',
    headerBg: 'bg-neutral-950 text-white border-b border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800',
    headingClass: 'font-sans font-black uppercase tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(180deg, rgba(2,6,23,0.55) 0%, rgba(2,6,23,0.92) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #020617 0%, #0f172a 55%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-xl',
  },
  classic: {
    id: 'classic',
    name: 'Classic Parish',
    pageBg: 'bg-[#F8F7F4] dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-stone-300/70 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-stone-300/60 dark:border-neutral-800',
    headingClass: 'font-serif font-semibold tracking-normal',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(180deg, rgba(28,25,23,0.55) 0%, rgba(28,25,23,0.88) 100%), url('${banner}') center/cover`
        : `linear-gradient(145deg, #1c1917 0%, #292524 55%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-xl',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal Gather',
    pageBg: 'bg-white dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-zinc-200/80 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-zinc-200/80 dark:border-neutral-800',
    headingClass: 'font-sans font-semibold tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(180deg, rgba(24,24,27,0.52) 0%, rgba(24,24,27,0.82) 100%), url('${banner}') center/cover`
        : `linear-gradient(145deg, #18181b 0%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-xl',
  },
  grace_truth: {
    id: 'grace_truth',
    name: 'Grace & Truth',
    pageBg: 'bg-[#F8FAFC] dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-slate-200/80 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800',
    headingClass: 'font-serif font-bold tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(135deg, rgba(15,23,42,0.72) 0%, rgba(30,58,138,0.6) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #0F172A 0%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  citylight: {
    id: 'citylight',
    name: 'Citylight Worship',
    pageBg: 'bg-[#09090B] text-white',
    headerBg: 'bg-neutral-950/95 text-white border-b border-neutral-800',
    cardBg: 'bg-neutral-900 border border-neutral-800',
    headingClass: 'font-sans font-extrabold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(160deg, rgba(9,9,11,0.62) 0%, rgba(9,9,11,0.92) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #09090B 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  olive_branch: {
    id: 'olive_branch',
    name: 'Olive Branch Chapel',
    pageBg: 'bg-[#F7F8F5] dark:bg-neutral-950',
    headerBg: 'bg-[#FBFCF9]/95 dark:bg-neutral-900/95 border-b border-stone-200/80 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-stone-200/70 dark:border-neutral-800',
    headingClass: 'font-serif font-semibold tracking-tight',
    heroStyle: (primary, _accent, banner) => ({
      background: banner
        ? `linear-gradient(135deg, rgba(20,38,28,0.68) 0%, rgba(20,38,28,0.45) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1E3A2F 0%, ${primary} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  harbor_hope: {
    id: 'harbor_hope',
    name: 'Harbor Hope Church',
    pageBg: 'bg-[#F6FAFB] dark:bg-neutral-950',
    headerBg: 'bg-white/95 dark:bg-neutral-900/95 border-b border-sky-200/60 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800',
    headingClass: 'font-sans font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(135deg, rgba(12,74,110,0.7) 0%, rgba(15,118,110,0.5) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #0C4A6E 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  harvest_family: {
    id: 'harvest_family',
    name: 'Harvest Family Church',
    pageBg: 'bg-[#FDFBF7] dark:bg-neutral-950',
    headerBg: 'bg-[#FFFDF9]/95 dark:bg-neutral-900/95 border-b border-orange-200/60 dark:border-neutral-800',
    cardBg: 'bg-white dark:bg-neutral-900 border border-orange-200/50 dark:border-neutral-800',
    headingClass: 'font-serif font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(135deg, rgba(67,20,7,0.65) 0%, rgba(154,52,18,0.45) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #7C2D12 0%, ${primary} 55%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-3xl',
  },
  revival_night: {
    id: 'revival_night',
    name: 'Revival Night',
    pageBg: 'bg-[#0F0B1A] text-white',
    headerBg: 'bg-[#140E24]/95 text-white border-b border-indigo-950',
    cardBg: 'bg-[#18122B] border border-indigo-900/60',
    headingClass: 'font-sans font-black uppercase tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(160deg, rgba(15,11,26,0.68) 0%, rgba(49,16,66,0.82) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1E1B4B 0%, ${primary} 55%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  cinematic_worship: {
    id: 'cinematic_worship',
    name: 'Cinematic Worship',
    pageBg: 'bg-[#0B0D10] text-white',
    headerBg: 'bg-[#0B0D10]/85 text-white border-b border-white/10',
    cardBg: 'bg-[#15181E] border border-white/10',
    headingClass: 'font-sans font-extrabold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(180deg, rgba(9,11,15,0.45) 0%, rgba(9,11,15,0.86) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #0B0D10 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  glass_house: {
    id: 'glass_house',
    name: 'Glass House Modern',
    pageBg: 'bg-[#F5F7F9] dark:bg-neutral-950',
    headerBg: 'bg-white/75 backdrop-blur-xl border border-white/60',
    cardBg: 'bg-white/80 backdrop-blur-md border border-slate-200/70',
    headingClass: 'font-sans font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(140deg, rgba(15,23,42,0.52) 0%, rgba(15,23,42,0.78) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1F2D3A 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-3xl',
  },
  city_pulse: {
    id: 'city_pulse',
    name: 'City Pulse Kinetic',
    pageBg: 'bg-[#FAF9F6] dark:bg-neutral-950',
    headerBg: 'bg-[#FAF9F6]/95 border-b border-stone-200',
    cardBg: 'bg-white border border-stone-200/80',
    headingClass: 'font-sans font-black tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(155deg, rgba(24,24,27,0.55) 0%, rgba(24,24,27,0.84) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #18181B 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  grace_collective: {
    id: 'grace_collective',
    name: 'Grace Collective',
    pageBg: 'bg-[#FBF9F5] dark:bg-neutral-950',
    headerBg: 'bg-white/95 border-b border-stone-200/80',
    cardBg: 'bg-white border border-stone-200/70',
    headingClass: 'font-serif font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(150deg, rgba(46,36,31,0.5) 0%, rgba(46,36,31,0.8) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #2E241F 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  harbor_light: {
    id: 'harbor_light',
    name: 'Harbor & Light',
    pageBg: 'bg-[#F6F8FA] dark:bg-neutral-950',
    headerBg: 'bg-white/95 border-b border-slate-200/80',
    cardBg: 'bg-white border border-slate-200/80',
    headingClass: 'font-sans font-bold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(150deg, rgba(31,45,58,0.55) 0%, rgba(31,45,58,0.82) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1F2D3A 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
  cornerstone: {
    id: 'cornerstone',
    name: 'Cornerstone Heritage',
    pageBg: 'bg-[#F8F6F1] dark:bg-neutral-950',
    headerBg: 'bg-[#FAF8F4]/95 border-b border-stone-300/70',
    cardBg: 'bg-white border border-stone-200/80',
    headingClass: 'font-serif font-semibold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(155deg, rgba(27,59,43,0.58) 0%, rgba(21,41,36,0.86) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1B3B2B 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-xl',
  },
  nextgen_creative: {
    id: 'nextgen_creative',
    name: 'NextGen Creative',
    pageBg: 'bg-[#F7F7F8] dark:bg-neutral-950',
    headerBg: 'bg-[#141416] text-white border-b border-white/10',
    cardBg: 'bg-white border border-zinc-200/80',
    headingClass: 'font-sans font-black tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(160deg, rgba(17,17,19,0.55) 0%, rgba(17,17,19,0.88) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #111113 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-3xl',
  },
  still_waters: {
    id: 'still_waters',
    name: 'Still Waters Minimal',
    pageBg: 'bg-[#F9F8F4] dark:bg-neutral-950',
    headerBg: 'bg-[#F9F8F4]/95 border-b border-stone-200/70',
    cardBg: 'bg-white border border-stone-200/60',
    headingClass: 'font-serif font-medium tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(150deg, rgba(58,71,51,0.5) 0%, rgba(37,46,32,0.8) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #3A4733 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-xl',
  },
  global_outreach: {
    id: 'global_outreach',
    name: 'Global Outreach',
    pageBg: 'bg-[#FAF8F5] dark:bg-neutral-950',
    headerBg: 'bg-white/95 border-b border-stone-200/80',
    cardBg: 'bg-white border border-stone-200/80',
    headingClass: 'font-sans font-extrabold tracking-tight',
    heroStyle: (primary, accent, banner) => ({
      background: banner
        ? `linear-gradient(150deg, rgba(28,28,30,0.55) 0%, rgba(28,28,30,0.85) 100%), url('${banner}') center/cover`
        : `linear-gradient(135deg, #1C1C1E 0%, ${primary} 60%, ${accent} 100%)`,
    }),
    radiusClass: 'rounded-2xl',
  },
};

export interface PortalLivePreviewProps {
  siteConfig: PortalSiteConfig;
  churchName: string;
  churchLogo?: string;
  sermons: PortalSermon[];
  mediaItems: PortalMediaItem[];
  blogs: PortalBlogPost[];
  articles?: PortalArticle[];
  forms?: ChurchFormItem[];
  events: ChurchEvent[];
  funds: Fund[];
  prayerRequests: PrayerRequestItem[];
  members: Member[];
  currencySymbol: string;
  previewDevice: 'MOBILE' | 'TABLET' | 'DESKTOP';
  activeMobileTab: MobileAppScreenKey;
  onSelectMobileTab: (tab: MobileAppScreenKey) => void;
  votd: {
    reference: string;
    text: string;
    version: string;
    language?: string;
    secondaryText?: string;
    secondaryVersion?: string;
    secondaryLanguage?: string;
  };
  onQuickGive: (amount: number, fundId: string, donorName: string) => void;
  onQuickPray: (requesterName: string, title: string, details: string) => void;
  onSubmitProfileEditRequest?: (
    req: Omit<PortalMemberProfileEditRequest, 'id' | 'submittedAt' | 'status'>
  ) => void;
  isFullScreen?: boolean;
  onToggleFullScreen?: () => void;
  standalonePublicSite?: boolean;
  onCopyLiveUrl?: () => void;
  previewRoleOverride?: 'MEMBER' | 'GUEST';
  onPreviewRoleChange?: (role: 'MEMBER' | 'GUEST') => void;
  activeCustomPage?: PortalCustomAppPage | null;
}

export const PortalLivePreview: React.FC<PortalLivePreviewProps> = ({
  siteConfig,
  churchName,
  churchLogo,
  sermons,
  mediaItems,
  blogs,
  articles = [],
  forms = [],
  events,
  funds,
  prayerRequests,
  members,
  currencySymbol,
  previewDevice,
  activeMobileTab,
  onSelectMobileTab,
  votd,
  onQuickGive,
  onQuickPray,
  onSubmitProfileEditRequest,
  isFullScreen = false,
  onToggleFullScreen,
  standalonePublicSite = false,
  onCopyLiveUrl,
  previewRoleOverride,
  onPreviewRoleChange,
  activeCustomPage,
}) => {
  const [websiteActivePage, setWebsiteActivePage] =
    useState<MobileAppScreenKey>('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showMoreAppSheet, setShowMoreAppSheet] = useState(false);

  // Mobile App Role, Push Inbox, Profile Edit & Settings State
  const [internalPreviewRole, setInternalPreviewRole] = useState<'MEMBER' | 'GUEST'>('MEMBER');
  const previewRole = previewRoleOverride ?? internalPreviewRole;
  const setPreviewRole = (next: 'MEMBER' | 'GUEST' | ((prev: 'MEMBER' | 'GUEST') => 'MEMBER' | 'GUEST')) => {
    const resolved = typeof next === 'function' ? next(previewRole) : next;
    setInternalPreviewRole(resolved);
    onPreviewRoleChange?.(resolved);
  };
  const [showNotifInbox, setShowNotifInbox] = useState(false);
  const demoMember = members.find(m => !m.isArchived) || members[0];
  const [profileName, setProfileName] = useState(demoMember?.name || 'Grace Member');
  const [profileEmail, setProfileEmail] = useState(demoMember?.email || '');
  const [profileMobile, setProfileMobile] = useState(demoMember?.mobile || '');
  const [profileAddress, setProfileAddress] = useState(demoMember?.address || '');
  const [profileBio, setProfileBio] = useState('');
  const [profileRequestSent, setProfileRequestSent] = useState(false);
  const [prefPushAlerts, setPrefPushAlerts] = useState(true);
  const [prefDailyVerse, setPrefDailyVerse] = useState(true);
  const [prefCompactText, setPrefCompactText] = useState(false);

  // Interactive Giving State
  const [giveAmount, setGiveAmount] = useState<string>('50');
  const [giveFundId, setGiveFundId] = useState<string>(funds[0]?.id || '');
  const [giveName, setGiveName] = useState<string>('');
  const [giveSubmitted, setGiveSubmitted] = useState(false);

  // Interactive Prayer State
  const [prayName, setPrayName] = useState<string>('');
  const [prayTitle, setPrayTitle] = useState<string>('');
  const [prayDetails, setPrayDetails] = useState<string>('');
  const [praySubmitted, setPraySubmitted] = useState(false);

  // Interactive Form Block State
  const [formValues, setFormValues] = useState<Record<string, Record<string, string>>>({});
  const [submittedFormIds, setSubmittedFormIds] = useState<Record<string, boolean>>({});

  // Interactive Reader & Media Modals
  const [readingBlog, setReadingBlog] = useState<PortalBlogPost | null>(null);
  const [readingArticle, setReadingArticle] = useState<PortalArticle | null>(null);
  const [watchingSermon, setWatchingSermon] = useState<PortalSermon | null>(null);

  // Interactive RSVP & Pray Counters
  const [rsvpDoneIds, setRsvpDoneIds] = useState<Record<string, boolean>>({});
  const [prayedIds, setPrayedIds] = useState<Record<string, boolean>>({});

  // Interactive Calendar Month State
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);

  // Interactive Bible Reader State (Mobile App & Website Bible Screen)
  const [bibleLang, setBibleLang] = useState<string>(votd.language || 'English');
  const [bibleVer, setBibleVer] = useState<string>(votd.version || 'KJV');
  const [bibleBook, setBibleBook] = useState<string>('Psalms');
  const [bibleChapter, setBibleChapter] = useState<string>('23');
  const [bibleVerse, setBibleVerse] = useState<string>('1');
  const [bibleHighlightedRefs, setBibleHighlightedRefs] = useState<Record<string, boolean>>({});
  const [bibleBookmarkedRefs, setBibleBookmarkedRefs] = useState<Record<string, boolean>>({});
  const [bibleSpeaking, setBibleSpeaking] = useState(false);

  const primary = siteConfig.primaryColor || '#059669';
  const accent = siteConfig.accentColor || '#d97706';
  const templateId: PortalWebsiteTemplateId = siteConfig.websiteTemplate || 'modern';
  const theme = WEBSITE_TEMPLATE_THEMES[templateId] || WEBSITE_TEMPLATE_THEMES.modern;

  const fontClass =
    siteConfig.fontStyle === 'SERIF'
      ? 'font-serif'
      : siteConfig.fontStyle === 'EDITORIAL'
        ? 'font-serif tracking-tight'
        : 'font-sans';

  const websiteSections = useMemo(
    () =>
      [...(siteConfig.sections || [])]
        .filter(s => s.enabled)
        .sort((a, b) => a.order - b.order),
    [siteConfig.sections]
  );

  const appSections = useMemo(
    () =>
      [...(Array.isArray(siteConfig.appSections) ? siteConfig.appSections : [])]
        .filter(s => {
          if (!s.enabled) return false;
          const aud = s.config?.audience || 'ALL';
          if (aud === 'GUEST' && previewRole !== 'GUEST') return false;
          if (aud === 'MEMBER' && previewRole !== 'MEMBER') return false;
          return true;
        })
        .sort((a, b) => a.order - b.order),
    [siteConfig.appSections, previewRole]
  );

  const upcomingEvents = useMemo(() => events.slice(0, 8), [events]);
  const featuredIds = siteConfig.featuredEventIds || [];
  const publishedBlogs = useMemo(() => blogs.filter(b => b.published), [blogs]);
  const publishedArticles = useMemo(
    () => articles.filter(a => a.published),
    [articles]
  );
  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const websitePageToggles = siteConfig.enabledWebsitePages || {
    home: true,
    sermons: true,
    bible: true,
    giving: true,
    events: true,
    prayer: true,
    blogs: true,
    articles: true,
    media: true,
  };

  const appTabToggles: Record<MobileAppScreenKey, boolean> = {
    home: siteConfig.enabledAppTabs?.home ?? true,
    sermons: siteConfig.enabledAppTabs?.sermons ?? true,
    bible: siteConfig.enabledAppTabs?.bible ?? true,
    events: siteConfig.enabledAppTabs?.events ?? true,
    giving: siteConfig.enabledAppTabs?.giving ?? true,
    prayer: siteConfig.enabledAppTabs?.prayer ?? true,
    notifications: siteConfig.enabledAppTabs?.notifications ?? true,
    profile: siteConfig.enabledAppTabs?.profile ?? true,
    settings: siteConfig.enabledAppTabs?.settings ?? true,
    blogs: siteConfig.enabledAppTabs?.blogs ?? true,
    articles: siteConfig.enabledAppTabs?.articles ?? true,
    media: siteConfig.enabledAppTabs?.media ?? true,
  };

  const handleGiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(giveAmount);
    if (!numeric || numeric <= 0) return;
    onQuickGive(
      numeric,
      giveFundId || funds[0]?.id || 'general',
      giveName.trim() || 'Online Giver'
    );
    setGiveSubmitted(true);
    setGiveName('');
    window.setTimeout(() => setGiveSubmitted(false), 2600);
  };

  const handlePrayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayTitle.trim() && !prayDetails.trim()) return;
    onQuickPray(
      prayName.trim() || 'Church Member',
      prayTitle.trim() || 'Prayer Request',
      prayDetails.trim() || prayTitle.trim()
    );
    setPraySubmitted(true);
    setPrayName('');
    setPrayTitle('');
    setPrayDetails('');
    window.setTimeout(() => setPraySubmitted(false), 2600);
  };

  const navigateTarget = (page: MobileAppScreenKey, isMobileMode: boolean) => {
    if (isMobileMode) {
      onSelectMobileTab(page);
      setShowMoreAppSheet(false);
    } else {
      setWebsiteActivePage(page);
      setIsMobileMenuOpen(false);
    }
  };

  // Interactive Bible Reader (Shared between Mobile App & Website Bible Page)
  const renderBibleReader = (compact: boolean) => {
    const chapterCount = getBibleBookChapterCount(bibleBook);
    const availableVersions =
      APP_BIBLE_LANGUAGE_VERSIONS[bibleLang] || APP_BIBLE_LANGUAGE_VERSIONS.English;
    const verseText = getTranslatedBibleVerseText(bibleBook, bibleChapter, bibleVerse, bibleLang, bibleVer);
    const secondaryVerseText =
      votd.secondaryLanguage && votd.secondaryVersion
        ? getTranslatedBibleVerseText(
            bibleBook,
            bibleChapter,
            bibleVerse,
            votd.secondaryLanguage,
            votd.secondaryVersion
          )
        : null;

    return (
      <div className="space-y-3 min-w-0">
        {/* Daily Verse Banner (Dual-translation aware) */}
        <div
          className={`p-3.5 ${theme.radiusClass} ${theme.cardBg} space-y-2 min-w-0`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="truncate">Verse of the Day</span>
            <span className="shrink-0">
              {votd.version}
              {votd.secondaryVersion ? ` · ${votd.secondaryVersion}` : ''}
            </span>
          </div>
          {votd.secondaryText ? (
            <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
              <div className="space-y-0.5">
                <div className="text-[9px] font-bold uppercase text-velaza-400">
                  {votd.language || 'English'} · {votd.version}
                </div>
                <p className="text-xs sm:text-sm italic leading-relaxed text-velaza-900 dark:text-white break-words">
                  “{votd.text}”
                </p>
              </div>
              <div className={`space-y-0.5 ${compact ? 'pt-2 border-t border-velaza-200/70 dark:border-neutral-800' : 'lg:border-l lg:border-velaza-200/70 dark:lg:border-neutral-800 lg:pl-3'}`}>
                <div className="text-[9px] font-bold uppercase text-velaza-400">
                  {votd.secondaryLanguage} · {votd.secondaryVersion}
                </div>
                <p className="text-xs sm:text-sm italic leading-relaxed text-velaza-900 dark:text-white break-words">
                  “{votd.secondaryText}”
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs sm:text-sm italic leading-relaxed text-velaza-900 dark:text-white break-words">
              “{votd.text}”
            </p>
          )}
          <p className="text-[11px] font-extrabold text-velaza-700 dark:text-neutral-300">
            {votd.reference}
          </p>
        </div>

        {/* Language & Version Switcher */}
        <div
          className={`p-3.5 ${theme.radiusClass} ${theme.cardBg} space-y-2.5 min-w-0`}
        >
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0">
              <label className="block text-[9px] font-bold uppercase text-velaza-500 mb-1">
                Language
              </label>
              <select
                value={bibleLang}
                onChange={e => {
                  const nextLang = e.target.value;
                  setBibleLang(nextLang);
                  const nextVers = APP_BIBLE_LANGUAGE_VERSIONS[nextLang];
                  if (nextVers?.[0]) setBibleVer(nextVers[0].code);
                }}
                className="w-full h-8 px-2 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
              >
                {Object.keys(APP_BIBLE_LANGUAGE_VERSIONS).map(lang => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="block text-[9px] font-bold uppercase text-velaza-500 mb-1">
                Version
              </label>
              <select
                value={bibleVer}
                onChange={e => setBibleVer(e.target.value)}
                className="w-full h-8 px-2 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
              >
                {availableVersions.map(v => (
                  <option key={v.code} value={v.code}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={bibleBook}
              onChange={e => {
                setBibleBook(e.target.value);
                setBibleChapter('1');
                setBibleVerse('1');
              }}
              className="col-span-1 h-8 px-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-900 dark:text-white"
            >
              {ALL_66_BIBLE_BOOKS.map(b => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={bibleChapter}
              onChange={e => {
                setBibleChapter(e.target.value);
                setBibleVerse('1');
              }}
              className="h-8 px-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-900 dark:text-white"
            >
              {Array.from({ length: chapterCount }, (_, i) => String(i + 1)).map(ch => (
                <option key={ch} value={ch}>
                  Ch {ch}
                </option>
              ))}
            </select>
            <select
              value={bibleVerse}
              onChange={e => setBibleVerse(e.target.value)}
              className="h-8 px-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-900 dark:text-white"
            >
              {Array.from({ length: 30 }, (_, i) => String(i + 1)).map(vs => (
                <option key={vs} value={vs}>
                  v{vs}
                </option>
              ))}
            </select>
          </div>

          {(() => {
            const refKey = `${bibleBook}-${bibleChapter}-${bibleVerse}`;
            const isHighlighted = Boolean(bibleHighlightedRefs[refKey]);
            const isBookmarked = Boolean(bibleBookmarkedRefs[refKey]);
            const bibleStyle = siteConfig.appBibleStyle || 'YOUVERSION_CLEAN';
            const isNight = bibleStyle === 'NIGHT_STUDY';
            const isSerif = bibleStyle === 'EDITORIAL_SERIF';
            return (
              <div
                className={`p-3 rounded-xl border space-y-2 transition-colors ${
                  isNight
                    ? 'bg-neutral-950 border-neutral-800 text-neutral-100'
                    : isSerif
                    ? 'bg-[#faf6ef] dark:bg-neutral-950 border-amber-200/70 dark:border-neutral-800 font-serif'
                    : 'bg-velaza-50/70 dark:bg-neutral-950 border-velaza-200/70 dark:border-neutral-800'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold opacity-70">
                  <span>
                    {bibleBook} {bibleChapter}:{bibleVerse}
                  </span>
                  <span>
                    {bibleLang} · {bibleVer}
                  </span>
                </div>
                <div className={`grid gap-2 ${secondaryVerseText && !compact ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
                  <p
                    className={`${compact && prefCompactText ? 'text-[11px]' : compact ? 'text-xs' : 'text-sm'} leading-relaxed rounded-lg px-1.5 py-1 transition-colors ${
                      isHighlighted ? 'bg-amber-300/35 dark:bg-amber-400/25' : ''
                    } ${isNight ? 'text-neutral-100' : 'text-velaza-900 dark:text-white'}`}
                  >
                    “{verseText}”
                  </p>
                  {secondaryVerseText && (
                    <div className={`${compact ? 'pt-1.5 border-t border-velaza-200/60 dark:border-neutral-800' : 'lg:border-l lg:border-velaza-200/60 dark:lg:border-neutral-800 lg:pl-3'}`}>
                      <div className="text-[9px] font-bold uppercase opacity-60 px-1.5">
                        {votd.secondaryLanguage} · {votd.secondaryVersion}
                      </div>
                      <p
                        className={`${compact && prefCompactText ? 'text-[11px]' : compact ? 'text-xs' : 'text-sm'} leading-relaxed rounded-lg px-1.5 py-1 ${
                          isNight ? 'text-neutral-200' : 'text-velaza-800 dark:text-neutral-200'
                        }`}
                      >
                        “{secondaryVerseText}”
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setBibleHighlightedRefs(prev => ({ ...prev, [refKey]: !prev[refKey] }))
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      isHighlighted
                        ? 'bg-amber-400 text-neutral-950'
                        : isNight
                        ? 'bg-neutral-800 text-neutral-200'
                        : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border border-velaza-200/80 dark:border-neutral-700'
                    }`}
                  >
                    {isHighlighted ? 'Highlighted' : 'Highlight'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBibleBookmarkedRefs(prev => ({ ...prev, [refKey]: !prev[refKey] }))
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      isBookmarked
                        ? 'bg-emerald-600 text-white'
                        : isNight
                        ? 'bg-neutral-800 text-neutral-200'
                        : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border border-velaza-200/80 dark:border-neutral-700'
                    }`}
                  >
                    <Bookmark className="w-2.5 h-2.5" />
                    <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
                      if (bibleSpeaking) {
                        window.speechSynthesis.cancel();
                        setBibleSpeaking(false);
                      } else {
                        window.speechSynthesis.cancel();
                        const u = new SpeechSynthesisUtterance(
                          `${bibleBook} chapter ${bibleChapter} verse ${bibleVerse}. ${verseText}`
                        );
                        u.onend = () => setBibleSpeaking(false);
                        setBibleSpeaking(true);
                        window.speechSynthesis.speak(u);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      bibleSpeaking
                        ? 'bg-sky-600 text-white'
                        : isNight
                        ? 'bg-neutral-800 text-neutral-200'
                        : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border border-velaza-200/80 dark:border-neutral-700'
                    }`}
                  >
                    <Volume2 className="w-2.5 h-2.5" />
                    <span>{bibleSpeaking ? 'Stop' : 'Listen'}</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  // Interactive Monthly Calendar Block Renderer
  const renderCalendarWidget = (compact: boolean) => {
    const baseDate = new Date();
    const viewDate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth() + calendarMonthOffset,
      1
    );
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthLabel = viewDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDow = new Date(year, month, 1).getDay();

    const eventDayMap: Record<number, ChurchEvent[]> = {};
    events.forEach(ev => {
      if (!ev.date) return;
      const [y, m, d] = ev.date.split('-').map(Number);
      if (y === year && m - 1 === month && d) {
        eventDayMap[d] = [...(eventDayMap[d] || []), ev];
      }
    });

    return (
      <div className="space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
            {monthLabel}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCalendarMonthOffset(o => o - 1)}
              className="p-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCalendarMonthOffset(0)}
              className="px-2 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold text-velaza-700 dark:text-neutral-200 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCalendarMonthOffset(o => o + 1)}
              className="p-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-velaza-400">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
            <span key={idx}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: firstDow }).map((_, i) => (
            <span key={`empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const hasEv = Boolean(eventDayMap[day]?.length);
            return (
              <div
                key={day}
                title={
                  hasEv
                    ? eventDayMap[day].map(e => e.title).join(', ')
                    : undefined
                }
                className={`${compact ? 'h-6 text-[10px]' : 'h-8 text-xs'} rounded-lg flex flex-col items-center justify-center font-bold tabular-nums ${
                  hasEv
                    ? 'text-white shadow-2xs'
                    : 'text-velaza-700 dark:text-neutral-300 bg-velaza-50/70 dark:bg-neutral-950'
                }`}
                style={hasEv ? { backgroundColor: primary } : undefined}
              >
                <span>{day}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Universal 18+ Block Renderer (works smoothly in both Website & Member App with zero overflow)
  const renderBlock = (section: PortalWebsiteSection, isMobileMode: boolean) => {
    const cfg = section.config || {};
    const appSurfaceStyle = siteConfig.appSurfaceStyle || 'LIQUID_GLASS';
    const resolvedCardBg = isMobileMode
      ? appSurfaceStyle === 'LIQUID_GLASS'
        ? 'bg-white/80 dark:bg-neutral-900/75 backdrop-blur-xl border border-white/60 dark:border-white/10 shadow-[0_6px_22px_-8px_rgba(0,0,0,0.12)]'
        : appSurfaceStyle === 'TONAL_M3'
          ? 'bg-velaza-50/95 dark:bg-neutral-900/90 border border-velaza-200/70 dark:border-neutral-800 shadow-2xs'
          : theme.cardBg
      : theme.cardBg;
    const alignCls =
      cfg.cardAlign === 'CENTER'
        ? 'text-center'
        : cfg.cardAlign === 'RIGHT'
        ? 'text-right'
        : 'text-left';
    const cardCls = `${theme.radiusClass} ${resolvedCardBg} ${
      isMobileMode ? 'p-3.5' : 'p-5 sm:p-6'
    } min-w-0 max-w-full overflow-hidden ${alignCls}`;

    switch (section.type) {
      case 'HERO':
        return (
          <div
            key={section.id}
            className={`${theme.radiusClass} ${
              isMobileMode ? 'p-4' : 'p-8 sm:p-10'
            } text-white relative overflow-hidden min-w-0 max-w-full ${alignCls}`}
            style={theme.heroStyle(primary, accent, siteConfig.heroBannerUrl)}
          >
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/80 font-bold">
              {siteConfig.tagline}
            </p>
            <h2
              className={`${theme.headingClass} ${
                isMobileMode ? 'text-lg mt-1' : 'text-2xl sm:text-4xl mt-2 max-w-2xl'
              } leading-tight break-words`}
            >
              {siteConfig.heroTitle}
            </h2>
            <p
              className={`${
                isMobileMode ? 'text-[11px] mt-1.5 line-clamp-3' : 'text-sm mt-3 max-w-xl'
              } text-white/85 leading-relaxed`}
            >
              {siteConfig.heroSubtitle}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(() => {
                const heroBtnStyle = isMobileMode
                  ? siteConfig.appHeroButtonStyle || 'SOLID'
                  : 'SOLID';
                const primaryBtnCls =
                  heroBtnStyle === 'LIQUID_GLASS'
                    ? 'px-4 py-2 rounded-full bg-white/25 hover:bg-white/35 backdrop-blur-md text-white border border-white/40 text-xs font-extrabold cursor-pointer shadow-sm transition-all'
                    : heroBtnStyle === 'M3_TONAL'
                      ? 'px-4 py-2 rounded-full bg-velaza-100 hover:bg-white text-velaza-900 text-xs font-extrabold cursor-pointer shadow-sm transition-all'
                      : heroBtnStyle === 'OUTLINE_PILL'
                        ? 'px-4 py-2 rounded-full bg-transparent hover:bg-white/15 text-white border-2 border-white text-xs font-extrabold cursor-pointer transition-all'
                        : 'px-4 py-2 rounded-xl bg-white text-neutral-900 text-xs font-extrabold cursor-pointer hover:bg-stone-100 shadow-sm transition-colors';
                const secondaryBtnCls =
                  heroBtnStyle === 'LIQUID_GLASS'
                    ? 'px-4 py-2 rounded-full bg-black/20 hover:bg-black/30 backdrop-blur-md text-white border border-white/25 text-xs font-bold cursor-pointer transition-all'
                    : heroBtnStyle === 'M3_TONAL'
                      ? 'px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold cursor-pointer transition-all'
                      : heroBtnStyle === 'OUTLINE_PILL'
                        ? 'px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/50 text-xs font-bold cursor-pointer transition-all'
                        : 'px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer transition-colors';
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateTarget('events', isMobileMode)}
                      className={primaryBtnCls}
                    >
                      {siteConfig.heroCtaText || 'Plan Your Visit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTarget('giving', isMobileMode)}
                      className={secondaryBtnCls}
                    >
                      Give Online
                    </button>
                  </>
                );
              })()}
              {siteConfig.isLiveNow && (
                <button
                  type="button"
                  onClick={() => navigateTarget('sermons', isMobileMode)}
                  className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>Watch Live</span>
                </button>
              )}
            </div>
          </div>
        );

      case 'CONTAINER':
        return (
          <div
            key={section.id}
            className={cardCls}
            style={
              cfg.backgroundTint
                ? { backgroundColor: cfg.backgroundTint }
                : undefined
            }
          >
            <h3
              className={`${theme.headingClass} ${
                isMobileMode ? 'text-sm' : 'text-lg'
              } text-velaza-900 dark:text-white`}
            >
              {section.title}
            </h3>
            {(cfg.bodyText || section.subtitle) && (
              <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-300 mt-1.5 leading-relaxed break-words">
                {cfg.bodyText || section.subtitle}
              </p>
            )}
            {cfg.buttonLabel && (
              <button
                type="button"
                onClick={() => navigateTarget('events', isMobileMode)}
                className="mt-3 px-3.5 py-1.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                {cfg.buttonLabel}
              </button>
            )}
          </div>
        );

      case 'LINK':
        return (
          <a
            key={section.id}
            href={cfg.url || '#'}
            target={cfg.url && cfg.url.startsWith('http') ? '_blank' : undefined}
            rel="noopener noreferrer"
            onClick={e => {
              if (!cfg.url || cfg.url === '#') {
                e.preventDefault();
                navigateTarget('events', isMobileMode);
              }
            }}
            className={`${cardCls} flex items-center justify-between gap-3 hover:border-emerald-500/60 transition-colors cursor-pointer`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: primary }}
              >
                <Link2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                  {section.title}
                </p>
                {section.subtitle && (
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                    {section.subtitle}
                  </p>
                )}
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-velaza-400 shrink-0" />
          </a>
        );

      case 'VIDEO': {
        const videoSrc = cfg.videoUrl || sermons[0]?.videoUrl || siteConfig.livestreamUrl;
        const embedUrl = extractYouTubeEmbedUrl(videoSrc);
        return (
          <div key={section.id} className={`${cardCls} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <Video className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            {embedUrl ? (
              <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={embedUrl}
                  title={section.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="w-full aspect-video rounded-xl bg-neutral-900 text-white flex flex-col items-center justify-center gap-2 p-4 text-center">
                <Play className="w-8 h-8 text-emerald-400" />
                <span className="text-xs font-bold">
                  {cfg.videoUrl ? 'External Video Ready' : 'Add a YouTube or Video URL'}
                </span>
              </div>
            )}
          </div>
        );
      }

      case 'AUDIO':
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: primary }}
              >
                <Headphones className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                  {section.title}
                </h3>
                {section.subtitle && (
                  <p className="text-[11px] text-velaza-500 truncate">
                    {section.subtitle}
                  </p>
                )}
              </div>
            </div>
            {cfg.audioUrl ? (
              <audio controls className="w-full h-9" src={cfg.audioUrl}>
                Audio playback not supported
              </audio>
            ) : (
              <div className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between text-[11px] font-bold text-velaza-600 dark:text-neutral-300">
                <span>Sunday Podcast Audio</span>
                <span className="tabular-nums text-emerald-600">38:45</span>
              </div>
            )}
          </div>
        );

      case 'PHOTO': {
        const photos =
          cfg.galleryUrls && cfg.galleryUrls.length > 0
            ? cfg.galleryUrls
            : cfg.imageUrl
              ? [cfg.imageUrl]
              : [];
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            {photos.length > 0 ? (
              <div
                className={`grid gap-2 ${
                  photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {photos.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={section.title}
                    className="w-full h-40 object-cover rounded-xl"
                  />
                ))}
              </div>
            ) : (
              <div className="h-32 rounded-xl bg-velaza-100/70 dark:bg-neutral-950 border border-dashed border-velaza-300 dark:border-neutral-700 flex flex-col items-center justify-center gap-1 text-velaza-500">
                <ImageIcon className="w-6 h-6 opacity-60" />
                <span className="text-[11px] font-bold">Photo / Gallery Block</span>
              </div>
            )}
          </div>
        );
      }

      case 'MEDIA':
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('media', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                View All ({mediaItems.length})
              </button>
            </div>
            <div className={`grid gap-2 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {mediaItems.slice(0, 4).map(item => (
                <a
                  key={item.id}
                  href={item.url || '#'}
                  target={item.url?.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 flex items-center justify-between gap-2 min-w-0 hover:border-emerald-500/40"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-velaza-500 truncate">
                      {item.category} · {item.sourceType.replace('_', ' ')}
                    </p>
                  </div>
                  <FolderOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        );

      case 'FORM': {
        const linkedForm =
          forms.find(f => f.id === cfg.linkedFormId) || forms[0] || null;
        const formKey = section.id;
        const isSent = Boolean(submittedFormIds[formKey]);
        return (
          <div key={section.id} className={`${cardCls} space-y-3`}>
            <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
              {linkedForm ? linkedForm.title : section.title}
            </h3>
            {isSent ? (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>Thank you! Your response has been submitted.</span>
              </div>
            ) : (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  setSubmittedFormIds(prev => ({ ...prev, [formKey]: true }));
                }}
                className="space-y-2"
              >
                {(linkedForm?.fields && linkedForm.fields.length > 0
                  ? linkedForm.fields.slice(0, 4)
                  : [
                      { id: 'name', label: 'Full Name', type: 'TEXT' },
                      { id: 'email', label: 'Email or Phone', type: 'TEXT' },
                    ]
                ).map(field => (
                  <div key={field.id}>
                    <label className="block text-[10px] font-bold text-velaza-500 mb-0.5">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      required
                      value={formValues[formKey]?.[field.id] || ''}
                      onChange={e =>
                        setFormValues(prev => ({
                          ...prev,
                          [formKey]: {
                            ...(prev[formKey] || {}),
                            [field.id]: e.target.value,
                          },
                        }))
                      }
                      placeholder={field.label}
                      className="w-full h-8 px-2.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                  style={{ backgroundColor: primary }}
                >
                  {cfg.buttonLabel || 'Submit Form'}
                </button>
              </form>
            )}
          </div>
        );
      }

      case 'EVENTS':
        return (
          <div key={section.id} className={`${cardCls} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('events', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                All ({events.length})
              </button>
            </div>
            <div className={`grid gap-2.5 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {upcomingEvents.slice(0, isMobileMode ? 3 : 4).map(ev => {
                const done = Boolean(rsvpDoneIds[ev.id]);
                return (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 space-y-1.5 min-w-0"
                  >
                    <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-velaza-500 tabular-nums truncate">
                      {formatAppDate(ev.date)} · {ev.time || '10:00 AM'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setRsvpDoneIds(prev => ({ ...prev, [ev.id]: !prev[ev.id] }))
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200'
                      }`}
                    >
                      {done ? 'RSVP Confirmed ✓' : 'RSVP Now'}
                    </button>
                  </div>
                );
              })}
              {upcomingEvents.length === 0 && (
                <p className="text-xs text-velaza-500">No upcoming events scheduled.</p>
              )}
            </div>
          </div>
        );

      case 'CALENDAR':
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
              {section.title}
            </h3>
            {renderCalendarWidget(isMobileMode)}
          </div>
        );

      case 'ARTICLES':
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('articles', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                All ({publishedArticles.length})
              </button>
            </div>
            <div className={`grid gap-2.5 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {publishedArticles.slice(0, isMobileMode ? 2 : 4).map(art => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setReadingArticle(art)}
                  className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 text-left space-y-1 hover:border-emerald-500/40 cursor-pointer min-w-0"
                >
                  <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {art.category}
                  </span>
                  <p className="text-xs font-extrabold text-velaza-900 dark:text-white line-clamp-2">
                    {art.title}
                  </p>
                  <p className="text-[11px] text-velaza-500 line-clamp-2">
                    {art.summary}
                  </p>
                </button>
              ))}
              {publishedArticles.length === 0 && (
                <p className="text-xs text-velaza-500">No published articles yet.</p>
              )}
            </div>
          </div>
        );

      case 'BLOGS':
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('blogs', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                All ({publishedBlogs.length})
              </button>
            </div>
            <div className={`grid gap-2.5 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {publishedBlogs.slice(0, isMobileMode ? 2 : 4).map(post => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setReadingBlog(post)}
                  className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 text-left space-y-1 hover:border-emerald-500/40 cursor-pointer min-w-0"
                >
                  <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {post.category}
                  </span>
                  <p className="text-xs font-extrabold text-velaza-900 dark:text-white line-clamp-2">
                    {post.title}
                  </p>
                  <p className="text-[11px] text-velaza-500 line-clamp-2">
                    {post.excerpt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        );

      case 'GIVING':
        return (
          <form
            key={section.id}
            onSubmit={handleGiveSubmit}
            className={`${cardCls} space-y-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
                {section.title}
              </h3>
              <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {['25', '50', '100', '250'].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setGiveAmount(amt)}
                  className={`py-1.5 rounded-lg text-xs font-extrabold tabular-nums border cursor-pointer ${
                    giveAmount === amt
                      ? 'text-white border-transparent'
                      : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200'
                  }`}
                  style={giveAmount === amt ? { backgroundColor: primary } : undefined}
                >
                  {currencySymbol}
                  {amt}
                </button>
              ))}
            </div>
            <div className={`grid gap-2 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <input
                type="number"
                min={1}
                value={giveAmount}
                onChange={e => setGiveAmount(e.target.value)}
                placeholder="Amount"
                className="w-full h-9 px-2.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold tabular-nums"
              />
              <input
                type="text"
                value={giveName}
                onChange={e => setGiveName(e.target.value)}
                placeholder="Your name"
                className="w-full h-9 px-2.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
              style={{ backgroundColor: primary }}
            >
              {giveSubmitted
                ? 'Gift Recorded ✓'
                : `${cfg.buttonLabel || 'Donate'} ${currencySymbol}${giveAmount || 0}`}
            </button>
          </form>
        );

      case 'GOOGLE_MAPS': {
        const addr = cfg.mapAddress || siteConfig.locationAddress || '124 Sanctuary Way';
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                  {section.title}
                </h3>
                <p className="text-[11px] text-velaza-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0 text-emerald-600" />
                  <span className="truncate">{addr}</span>
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0"
              >
                Directions
              </a>
            </div>
            <div className={`w-full ${isMobileMode ? 'h-40' : 'h-60'} rounded-xl overflow-hidden border border-velaza-200/80 dark:border-neutral-800`}>
              <iframe
                title={`Map of ${addr}`}
                src={buildGoogleMapsEmbedUrl(addr)}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        );
      }

      case 'SOCIAL_LINKS': {
        const links = (
          cfg.socialLinks && cfg.socialLinks.length > 0
            ? cfg.socialLinks
            : [
                { platform: 'youtube' as const, url: 'https://youtube.com', hidden: false },
                { platform: 'instagram' as const, url: 'https://instagram.com', hidden: false },
                { platform: 'facebook' as const, url: 'https://facebook.com', hidden: false },
                { platform: 'x' as const, url: 'https://x.com', hidden: false },
              ]
        ).filter(l => !l.hidden);
        const labels: Record<string, string> = {
          facebook: 'Facebook',
          instagram: 'Instagram',
          twitter: 'Twitter',
          x: 'X / Twitter',
          tiktok: 'TikTok',
          spotify: 'Spotify',
          youtube: 'YouTube',
          soundcloud: 'SoundCloud',
          whatsapp: 'WhatsApp',
          website: 'Website',
          zoom: 'Zoom',
        };
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
              {section.title}
            </h3>
            <div className="flex flex-wrap gap-2">
              {links.map((item, idx) => (
                <a
                  key={`${item.platform}-${idx}`}
                  href={item.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500 text-xs font-bold text-velaza-900 dark:text-white inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3 h-3 text-emerald-600" />
                  <span>{labels[item.platform] || item.platform}</span>
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'LIVE_STREAMING': {
        const liveUrl =
          cfg.videoUrl ||
          cfg.url ||
          siteConfig.livestreamUrl ||
          sermons.find(s => s.isLiveStream)?.youtubeLiveUrl;
        const embedUrl = extractYouTubeEmbedUrl(liveUrl);
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold shrink-0">
                  <Radio className="w-2.5 h-2.5 animate-pulse" />
                  LIVE
                </span>
                <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                  {section.title}
                </h3>
              </div>
              {cfg.buttonLabel && (
                <button
                  type="button"
                  onClick={() => {
                    const validTabs: MobileAppScreenKey[] = [
                      'home', 'sermons', 'bible', 'events', 'giving', 'prayer',
                      'notifications', 'profile', 'settings', 'blogs', 'articles', 'media',
                    ];
                    const targetTab = validTabs.includes(cfg.url as MobileAppScreenKey)
                      ? (cfg.url as MobileAppScreenKey)
                      : 'sermons';
                    navigateTarget(targetTab, isMobileMode);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shrink-0 cursor-pointer"
                  style={{ backgroundColor: primary }}
                >
                  {cfg.buttonLabel}
                </button>
              )}
            </div>
            {section.subtitle && (
              <p className="text-[11px] text-velaza-600 dark:text-neutral-300 leading-relaxed">
                {section.subtitle}
              </p>
            )}
            {embedUrl ? (
              <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={embedUrl}
                  title="Church Live Stream"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="w-full aspect-video rounded-xl bg-neutral-950 text-white flex flex-col items-center justify-center gap-2 p-4 text-center">
                <Radio className="w-7 h-7 text-rose-500" />
                <p className="text-xs font-bold">{section.title || 'Sunday Worship Live Stream'}</p>
                <p className="text-[11px] text-neutral-400">
                  {section.subtitle || siteConfig.serviceTimes}
                </p>
              </div>
            )}
          </div>
        );
      }

      case 'VERSE_OF_DAY':
        return (
          <div key={section.id} className={`${cardCls} space-y-2`}>
            <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <span>{section.title}</span>
              <span>
                {votd.version}
                {votd.secondaryVersion ? ` · ${votd.secondaryVersion}` : ''}
              </span>
            </div>
            {votd.secondaryText ? (
              <div className={`grid gap-2 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
                <p className={`${isMobileMode ? 'text-xs' : 'text-sm sm:text-base'} italic leading-relaxed text-velaza-900 dark:text-white`}>
                  “{votd.text}”
                </p>
                <div className={`${isMobileMode ? 'pt-1.5 border-t border-velaza-200/70 dark:border-neutral-800' : 'lg:border-l lg:border-velaza-200/70 dark:lg:border-neutral-800 lg:pl-3'}`}>
                  <div className="text-[9px] font-bold uppercase text-velaza-400">
                    {votd.secondaryLanguage} · {votd.secondaryVersion}
                  </div>
                  <p className={`${isMobileMode ? 'text-xs' : 'text-sm sm:text-base'} italic leading-relaxed text-velaza-800 dark:text-neutral-200`}>
                    “{votd.secondaryText}”
                  </p>
                </div>
              </div>
            ) : (
              <p className={`${isMobileMode ? 'text-xs' : 'text-sm sm:text-base'} italic leading-relaxed text-velaza-900 dark:text-white`}>
                “{votd.text}”
              </p>
            )}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                {votd.reference}
              </span>
              <button
                type="button"
                onClick={() => navigateTarget('bible', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
              >
                Open Bible →
              </button>
            </div>
          </div>
        );

      case 'RSS_FEED': {
        const rssItems =
          cfg.rssItems && cfg.rssItems.length > 0
            ? cfg.rssItems
            : [
                {
                  title: 'Weekly Church Bulletin & Announcements',
                  link: cfg.rssUrl || '#',
                  date: formatAppDate(new Date().toISOString().slice(0, 10)),
                },
                {
                  title: 'Missions & Community Outreach Update',
                  link: cfg.rssUrl || '#',
                  date: formatAppDate(new Date().toISOString().slice(0, 10)),
                },
              ];
        return (
          <div key={section.id} className={`${cardCls} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <Rss className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <div className="space-y-1.5">
              {rssItems.map((it, idx) => (
                <a
                  key={idx}
                  href={it.link || '#'}
                  target={it.link?.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="block p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 hover:border-emerald-500/40"
                >
                  <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                    {it.title}
                  </p>
                  {it.date && (
                    <p className="text-[10px] text-velaza-500 mt-0.5">{it.date}</p>
                  )}
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'TEXT_HTML': {
        const hasCustomBg = Boolean(cfg.backgroundColor);
        const hasCustomText = Boolean(cfg.textColor);
        return (
          <div
            key={section.id}
            className={`${cardCls} space-y-2`}
            style={{
              ...(hasCustomBg ? { backgroundColor: cfg.backgroundColor, borderColor: 'transparent' } : {}),
              ...(hasCustomText ? { color: cfg.textColor } : {}),
            }}
          >
            <h3
              className={`${theme.headingClass} text-sm sm:text-base ${
                hasCustomText ? '' : 'text-velaza-900 dark:text-white'
              }`}
            >
              {section.title}
            </h3>
            <div
              className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words ${
                hasCustomText ? 'opacity-95' : 'text-velaza-700 dark:text-neutral-300'
              }`}
            >
              {cfg.htmlContent || cfg.bodyText || section.subtitle || 'Custom page text content.'}
            </div>
          </div>
        );
      }

      case 'SERMONS':
        return (
          <div key={section.id} className={`${cardCls} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white truncate`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('sermons', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                All ({sermons.length})
              </button>
            </div>
            <div className={`grid gap-2.5 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {sermons.slice(0, isMobileMode ? 2 : 4).map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setWatchingSermon(s)}
                  className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 text-left space-y-1 hover:border-emerald-500/40 cursor-pointer min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 truncate">
                      {s.series}
                    </span>
                    {s.isLiveStream && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black shrink-0">
                        LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                    {s.title}
                  </p>
                  <p className="text-[11px] text-velaza-500 truncate">
                    {s.speaker} · {s.scripture}
                  </p>
                </button>
              ))}
            </div>
          </div>
        );

      case 'PRAYER':
        return (
          <div key={section.id} className={`${cardCls} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
                {section.title}
              </h3>
              <button
                type="button"
                onClick={() => navigateTarget('prayer', isMobileMode)}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
              >
                Open Wall ({prayerRequests.length})
              </button>
            </div>
            <form onSubmit={handlePrayerSubmit} className="space-y-2">
              <input
                type="text"
                value={prayName}
                onChange={e => setPrayName(e.target.value)}
                placeholder="Your name"
                className="w-full h-8 px-2.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
              />
              <textarea
                rows={2}
                value={prayDetails}
                onChange={e => setPrayDetails(e.target.value)}
                placeholder="Share a prayer need..."
                className="w-full px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                {praySubmitted ? 'Prayer Posted ✓' : 'Post Prayer Request'}
              </button>
            </form>
          </div>
        );

      case 'SERVICE_TIMES':
      case 'CONTACT':
        return (
          <div key={section.id} className={`${cardCls} space-y-2`}>
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Clock className="w-3.5 h-3.5" />
              <span>{section.title}</span>
            </div>
            <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white">
              {siteConfig.serviceTimes}
            </p>
            <p className="text-xs text-velaza-500 flex items-center gap-1.5 break-words">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
              <span>{siteConfig.locationAddress}</span>
            </p>
          </div>
        );

      default:
        return (
          <div key={section.id} className={`${cardCls} space-y-1.5`}>
            <h3 className={`${theme.headingClass} text-sm sm:text-base text-velaza-900 dark:text-white`}>
              {section.title}
            </h3>
            {(cfg.bodyText || section.subtitle) && (
              <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-300 leading-relaxed">
                {cfg.bodyText || section.subtitle}
              </p>
            )}
          </div>
        );
    }
  };

  // Dedicated Sub-Page Views (Shared cleanly across Mobile App Tabs & Website Navigation Pages)
  const renderDedicatedPage = (page: MobileAppScreenKey, isMobileMode: boolean) => {
    if (page === 'home') {
      const list = isMobileMode ? appSections : websiteSections;
      if (isMobileMode && list.length === 0) {
        return (
          <div className="rounded-2xl border border-dashed border-velaza-300 bg-white/80 p-6 text-center space-y-1.5 my-4">
            <p className="text-xs font-bold text-velaza-800">No Home Blocks Added Yet</p>
            <p className="text-[11px] text-velaza-500 leading-relaxed">
              Drag any block from the Mobile App Studio library into Home Blocks to build your app home screen.
            </p>
          </div>
        );
      }
      return (
        <div className="space-y-3.5 min-w-0 max-w-full">
          {list.map(sec => renderBlock(sec, isMobileMode))}
        </div>
      );
    }

    if (page === 'notifications') {
      const notifList = (siteConfig.pushNotificationsLog || []).filter(n => {
        if (!n.audience || n.audience === 'ALL') return true;
        if (n.audience === 'MEMBERS' || n.audience === 'GROUPS') return previewRole === 'MEMBER';
        if (n.audience === 'GUESTS') return previewRole === 'GUEST';
        return true;
      });
      return (
        <div className="space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
              Notifications
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300 text-[10px] font-bold">
              {notifList.length} {notifList.length === 1 ? 'Alert' : 'Alerts'}
            </span>
          </div>
          {notifList.length === 0 ? (
            <div className={`${theme.radiusClass} ${theme.cardBg} p-6 text-center space-y-2`}>
              <div className="w-10 h-10 rounded-full bg-teal-500/10 text-teal-600 flex items-center justify-center mx-auto">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-velaza-900 dark:text-white">
                You&apos;re all caught up
              </p>
              <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                Church announcements, Sunday reminders, and prayer updates will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifList.map(item => (
                <div
                  key={item.id}
                  className={`${theme.radiusClass} ${theme.cardBg} p-3 space-y-1 shadow-xs`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: primary }}
                      />
                      <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {item.title}
                      </p>
                    </div>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 shrink-0">
                      {item.audience || 'ALL'}
                    </span>
                  </div>
                  <p className="text-[11px] text-velaza-600 dark:text-neutral-300 leading-relaxed pl-4">
                    {item.message}
                  </p>
                  <div className="flex items-center justify-between text-[9px] text-velaza-400 pl-4 pt-0.5">
                    <span>{item.sentAt}</span>
                    {item.recurrence && (
                      <span className="font-semibold text-teal-600 dark:text-teal-400">
                        Repeats {item.recurrence.toLowerCase()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (page === 'sermons') {
      return (
        <div className="space-y-3 min-w-0">
          <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
            Sermons &amp; Media
          </h3>
          {sermons.map(s => {
            const kind =
              s.mediaKind ||
              (s.isLiveStream
                ? 'LIVESTREAM'
                : s.instagramUrl
                ? 'INSTAGRAM'
                : s.audioUrl
                ? 'AUDIO'
                : s.photoUrl
                ? 'PHOTO'
                : 'VIDEO');
            const embed = extractYouTubeEmbedUrl(s.youtubeLiveUrl || s.videoUrl);
            return (
              <div
                key={s.id}
                className={`${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-2 min-w-0`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white break-words">
                      {s.title}
                    </p>
                    <p className="text-[11px] text-velaza-500 truncate">
                      {s.speaker} · {s.series} {s.scripture ? `· ${s.scripture}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {(s.isLiveStream || kind === 'LIVESTREAM') && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">
                        LIVE
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-[9px] font-bold text-velaza-600 dark:text-neutral-300">
                      {kind}
                    </span>
                  </div>
                </div>
                {kind === 'PHOTO' && s.photoUrl ? (
                  <img
                    src={s.photoUrl}
                    alt={s.title}
                    className="w-full aspect-video object-cover rounded-xl"
                  />
                ) : kind === 'AUDIO' ? (
                  <div className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-velaza-700 dark:text-neutral-300">
                      <Headphones className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Audio Podcast</span>
                    </div>
                    {s.audioUrl ? (
                      <audio controls src={s.audioUrl} className="w-full h-8" />
                    ) : (
                      <p className="text-[10px] text-velaza-500">Audio stream ready</p>
                    )}
                  </div>
                ) : kind === 'INSTAGRAM' ? (
                  <a
                    href={s.instagramUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="block p-3 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 text-white space-y-1"
                  >
                    <div className="text-[11px] font-extrabold flex items-center justify-between">
                      <span>Instagram Reel / Highlight</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-[10px] opacity-90 truncate">
                      {s.instagramUrl || 'Tap to view church reel'}
                    </p>
                  </a>
                ) : embed ? (
                  <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                    <iframe
                      src={embed}
                      title={s.title}
                      className="w-full h-full border-0"
                      allowFullScreen
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }

    if (page === 'bible') {
      return renderBibleReader(isMobileMode);
    }

    if (page === 'events') {
      const evStyle = siteConfig.appEventsStyle || 'MODERN_CARDS';
      return (
        <div className="space-y-3 min-w-0">
          <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
            Events ({upcomingEvents.length})
          </h3>
          {evStyle === 'POSTER_CAROUSEL' ? (
            <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
              {upcomingEvents.map(ev => {
                const done = Boolean(rsvpDoneIds[ev.id]);
                return (
                  <div
                    key={ev.id}
                    className={`min-w-[210px] snap-start ${theme.radiusClass} ${theme.cardBg} overflow-hidden shrink-0`}
                  >
                    <div
                      className="h-24 p-3 flex flex-col justify-end text-white"
                      style={{
                        background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
                      }}
                    >
                      <span className="text-[9px] font-bold uppercase opacity-90">
                        {formatAppDate(ev.date)} · {ev.time || '10:00 AM'}
                      </span>
                      <p className="text-xs font-extrabold truncate">{ev.title}</p>
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-velaza-500 truncate">
                        {ev.location || 'Main Campus'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRsvpDoneIds(prev => ({ ...prev, [ev.id]: !prev[ev.id] }))
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                          done ? 'bg-emerald-600 text-white' : 'bg-velaza-100 dark:bg-neutral-800'
                        }`}
                      >
                        {done ? 'Going ✓' : 'RSVP'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : evStyle === 'TIMELINE_LIST' ? (
            <div className="border-l-2 border-emerald-500/40 pl-3 space-y-3">
              {upcomingEvents.map(ev => {
                const done = Boolean(rsvpDoneIds[ev.id]);
                return (
                  <div key={ev.id} className="relative">
                    <span
                      className="w-2.5 h-2.5 rounded-full absolute -left-[19px] top-1"
                      style={{ backgroundColor: primary }}
                    />
                    <div className={`${theme.radiusClass} ${theme.cardBg} p-3 space-y-1`}>
                      <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {formatAppDate(ev.date)} · {ev.time || '10:00 AM'}
                      </p>
                      <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                        {ev.title}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-velaza-500 truncate">
                          {ev.location || 'Church Campus'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRsvpDoneIds(prev => ({ ...prev, [ev.id]: !prev[ev.id] }))
                          }
                          className="text-[10px] font-bold text-emerald-600 cursor-pointer"
                        >
                          {done ? 'RSVP Confirmed ✓' : 'RSVP →'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : evStyle === 'MINIMAL_ROWS' ? (
            <div className={`${theme.radiusClass} ${theme.cardBg} divide-y divide-velaza-200/70 dark:divide-neutral-800`}>
              {upcomingEvents.map(ev => {
                const done = Boolean(rsvpDoneIds[ev.id]);
                return (
                  <div key={ev.id} className="p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {ev.title}
                      </p>
                      <p className="text-[10px] text-velaza-500 tabular-nums">
                        {formatAppDate(ev.date)} · {ev.time || '10:00 AM'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRsvpDoneIds(prev => ({ ...prev, [ev.id]: !prev[ev.id] }))
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                        done ? 'bg-emerald-600 text-white' : 'bg-velaza-100 dark:bg-neutral-800'
                      }`}
                    >
                      {done ? 'Going ✓' : 'RSVP'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`grid gap-2.5 ${isMobileMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {upcomingEvents.map(ev => {
                const rsvpEnabled = siteConfig.rsvpEnabledOverrides?.[ev.id] ?? true;
                const isFeatured = featuredIds.includes(ev.id);
                const done = Boolean(rsvpDoneIds[ev.id]);
                return (
                  <div
                    key={ev.id}
                    className={`${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-1.5 min-w-0`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white break-words">
                        {ev.title}
                      </p>
                      {isFeatured && (
                        <span className="text-[9px] font-black uppercase text-emerald-600 shrink-0">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-velaza-500 tabular-nums">
                      {formatAppDate(ev.date)} · {ev.time || '10:00 AM'}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                    {rsvpEnabled && (
                      <button
                        type="button"
                        onClick={() =>
                          setRsvpDoneIds(prev => ({ ...prev, [ev.id]: !prev[ev.id] }))
                        }
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                        }`}
                      >
                        {done ? 'RSVP Confirmed ✓' : 'RSVP Now'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (page === 'profile') {
      const latestReq = (siteConfig.memberProfileEditRequests || [])[0];
      return (
        <div className="space-y-3 min-w-0">
          <div className={`${theme.radiusClass} ${theme.cardBg} p-3.5 flex items-center justify-between gap-2`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-full text-white flex items-center justify-center font-extrabold text-sm shrink-0"
                style={{ backgroundColor: primary }}
              >
                {(profileName || 'M').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                  {previewRole === 'GUEST' ? 'Guest Visitor' : profileName}
                </p>
                <p className="text-[10px] text-velaza-500 truncate">
                  {previewRole === 'GUEST' ? 'Sign in to manage member profile' : profileEmail || 'Church Member'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewRole(r => (r === 'MEMBER' ? 'GUEST' : 'MEMBER'))}
              className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold text-velaza-800 dark:text-neutral-200 shrink-0 cursor-pointer"
            >
              {previewRole === 'GUEST' ? 'Sign In' : 'Guest View'}
            </button>
          </div>

          {previewRole === 'GUEST' ? (
            <div className={`${theme.radiusClass} ${theme.cardBg} p-4 text-center space-y-2`}>
              <User className="w-6 h-6 mx-auto text-velaza-400" />
              <p className="text-xs font-bold text-velaza-900 dark:text-white">Member Profile</p>
              <p className="text-[11px] text-velaza-500">
                Switch to Member Mode to request profile updates synced with church leadership approval.
              </p>
              <button
                type="button"
                onClick={() => setPreviewRole('MEMBER')}
                className="px-3.5 py-1.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                Sign In as Member
              </button>
            </div>
          ) : (
            <form
              onSubmit={e => {
                e.preventDefault();
                if (!profileName.trim()) return;
                onSubmitProfileEditRequest?.({
                  memberId: demoMember?.id || 'member-demo',
                  memberName: profileName.trim(),
                  email: profileEmail.trim() || undefined,
                  mobile: profileMobile.trim() || undefined,
                  address: profileAddress.trim() || undefined,
                  bio: profileBio.trim() || undefined,
                });
                setProfileRequestSent(true);
                window.setTimeout(() => setProfileRequestSent(false), 3000);
              }}
              className={`${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-2.5`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                  Request Profile Update
                </p>
                {latestReq && (
                  <span
                    className={`text-[9px] font-bold ${
                      latestReq.status === 'APPROVED'
                        ? 'text-emerald-600'
                        : latestReq.status === 'REJECTED'
                        ? 'text-rose-600'
                        : 'text-amber-600'
                    }`}
                  >
                    Last: {latestReq.status}
                  </span>
                )}
              </div>
              <input
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                placeholder="Full Name"
                className="w-full h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-950 text-xs"
              />
              <input
                value={profileEmail}
                onChange={e => setProfileEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-950 text-xs"
              />
              <input
                value={profileMobile}
                onChange={e => setProfileMobile(e.target.value)}
                placeholder="Mobile Number"
                className="w-full h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-950 text-xs"
              />
              <input
                value={profileAddress}
                onChange={e => setProfileAddress(e.target.value)}
                placeholder="Home Address"
                className="w-full h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-950 text-xs"
              />
              <textarea
                rows={2}
                value={profileBio}
                onChange={e => setProfileBio(e.target.value)}
                placeholder="Ministry note / update details"
                className="w-full p-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-950 text-xs"
              />
              <button
                type="submit"
                className="w-full h-8 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                {profileRequestSent ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sent for Admin Approval</span>
                  </>
                ) : (
                  <span>Submit Edit for Approval</span>
                )}
              </button>
            </form>
          )}
        </div>
      );
    }

    if (page === 'settings') {
      return (
        <div className="space-y-3 min-w-0">
          <h3 className={`${theme.headingClass} text-sm text-velaza-900 dark:text-white`}>
            App Settings
          </h3>
          <div className={`${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-3`}>
            <label className="flex items-center justify-between gap-2 text-xs text-velaza-800 dark:text-neutral-200 cursor-pointer">
              <span>Push Notifications</span>
              <input
                type="checkbox"
                checked={prefPushAlerts}
                onChange={e => setPrefPushAlerts(e.target.checked)}
                className="accent-emerald-600"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-velaza-800 dark:text-neutral-200 cursor-pointer">
              <span>Daily Verse Reminder</span>
              <input
                type="checkbox"
                checked={prefDailyVerse}
                onChange={e => setPrefDailyVerse(e.target.checked)}
                className="accent-emerald-600"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-velaza-800 dark:text-neutral-200 cursor-pointer">
              <span>Compact Bible Text</span>
              <input
                type="checkbox"
                checked={prefCompactText}
                onChange={e => setPrefCompactText(e.target.checked)}
                className="accent-emerald-600"
              />
            </label>
            <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                Active Role
              </span>
              <button
                type="button"
                onClick={() => setPreviewRole(r => (r === 'MEMBER' ? 'GUEST' : 'MEMBER'))}
                className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold cursor-pointer"
              >
                {previewRole === 'MEMBER' ? 'Signed-In Member' : 'Guest Mode'}
              </button>
            </div>
          </div>
          <div className={`${theme.radiusClass} ${theme.cardBg} p-3 text-[11px] text-velaza-500`}>
            <p className="font-bold text-velaza-800 dark:text-neutral-200">{churchName}</p>
            <p>Member Mobile App · Synced live</p>
          </div>
        </div>
      );
    }

    if (page === 'giving') {
      return renderBlock(
        {
          id: 'dedicated_giving',
          type: 'GIVING',
          title: 'Tithes & Offerings',
          enabled: true,
          order: 1,
        },
        isMobileMode
      );
    }

    if (page === 'prayer') {
      return (
        <div className="space-y-3 min-w-0">
          {renderBlock(
            {
              id: 'dedicated_prayer_form',
              type: 'PRAYER',
              title: 'Prayer Wall',
              enabled: true,
              order: 1,
            },
            isMobileMode
          )}
          {prayerRequests.slice(0, 6).map(pr => (
            <div
              key={pr.id}
              className={`${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-1.5 min-w-0`}
            >
              <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                {pr.requesterName}
              </p>
              <p className="text-xs text-velaza-600 dark:text-neutral-300 leading-relaxed break-words">
                {pr.requestText || pr.title || pr.categories?.[0] || 'Prayer request'}
              </p>
              <button
                type="button"
                onClick={() =>
                  setPrayedIds(prev => ({ ...prev, [pr.id]: !prev[pr.id] }))
                }
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
              >
                {prayedIds[pr.id] ? 'Praying with you ✓' : 'Tap to Pray'}
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (page === 'blogs') {
      return (
        <div className="space-y-3 min-w-0">
          <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
            Blog ({publishedBlogs.length})
          </h3>
          {publishedBlogs.map(post => (
            <button
              key={post.id}
              type="button"
              onClick={() => setReadingBlog(post)}
              className={`w-full text-left ${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-1.5 hover:border-emerald-500/40 cursor-pointer min-w-0`}
            >
              {post.coverImageUrl && (
                <img
                  src={post.coverImageUrl}
                  alt={post.title}
                  className="w-full h-32 object-cover rounded-xl mb-2"
                />
              )}
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {post.category} · {formatAppDate(post.publishedAt)}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white break-words">
                {post.title}
              </p>
              <p className="text-xs text-velaza-500 line-clamp-2">{post.excerpt}</p>
            </button>
          ))}
        </div>
      );
    }

    if (page === 'articles') {
      return (
        <div className="space-y-3 min-w-0">
          <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
            Articles ({publishedArticles.length})
          </h3>
          {publishedArticles.map(art => (
            <button
              key={art.id}
              type="button"
              onClick={() => setReadingArticle(art)}
              className={`w-full text-left ${theme.radiusClass} ${theme.cardBg} p-3.5 space-y-1.5 hover:border-emerald-500/40 cursor-pointer min-w-0`}
            >
              {art.coverImageUrl && (
                <img
                  src={art.coverImageUrl}
                  alt={art.title}
                  className="w-full h-32 object-cover rounded-xl mb-2"
                />
              )}
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {art.category} · {art.author}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white break-words">
                {art.title}
              </p>
              <p className="text-xs text-velaza-500 line-clamp-2">{art.summary}</p>
            </button>
          ))}
          {publishedArticles.length === 0 && (
            <p className="text-xs text-velaza-500">No published articles yet.</p>
          )}
        </div>
      );
    }

    // media
    return (
      <div className="space-y-3 min-w-0">
        <h3 className={`${theme.headingClass} text-sm sm:text-lg text-velaza-900 dark:text-white`}>
          Media Library ({mediaItems.length})
        </h3>
        {mediaItems.map(item => (
          <a
            key={item.id}
            href={item.url || '#'}
            target={item.url?.startsWith('http') ? '_blank' : undefined}
            rel="noopener noreferrer"
            className={`block ${theme.radiusClass} ${theme.cardBg} p-3.5 hover:border-emerald-500/40 min-w-0`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                  {item.title}
                </p>
                <p className="text-[11px] text-velaza-500 truncate">
                  {item.category} · {item.description || item.sourceType.replace('_', ' ')}
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
          </a>
        ))}
      </div>
    );
  };

  // Reader / Player Overlay (Inline inside preview or fullscreen)
  const renderReaderOverlays = () => (
    <>
      {readingBlog && (
        <div
          onClick={() => setReadingBlog(null)}
          className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-xl max-h-[82vh] overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
                  {readingBlog.category} · {formatAppDate(readingBlog.publishedAt)}
                </span>
                <h3 className="text-lg font-extrabold text-velaza-900 dark:text-white mt-1">
                  {readingBlog.title}
                </h3>
                <p className="text-xs text-velaza-500 mt-0.5">By {readingBlog.author}</p>
              </div>
              <button
                type="button"
                onClick={() => setReadingBlog(null)}
                className="p-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {readingBlog.coverImageUrl && (
              <img
                src={readingBlog.coverImageUrl}
                alt={readingBlog.title}
                className="w-full h-48 object-cover rounded-xl"
              />
            )}
            <p className="text-sm leading-relaxed text-velaza-800 dark:text-neutral-200 whitespace-pre-line">
              {readingBlog.content}
            </p>
          </div>
        </div>
      )}

      {readingArticle && (
        <div
          onClick={() => setReadingArticle(null)}
          className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-xl max-h-[82vh] overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
                  {readingArticle.category} · {formatAppDate(readingArticle.publishedAt)}
                </span>
                <h3 className="text-lg font-extrabold text-velaza-900 dark:text-white mt-1">
                  {readingArticle.title}
                </h3>
                <p className="text-xs text-velaza-500 mt-0.5">
                  By {readingArticle.author}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="p-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {readingArticle.coverImageUrl && (
              <img
                src={readingArticle.coverImageUrl}
                alt={readingArticle.title}
                className="w-full h-48 object-cover rounded-xl"
              />
            )}
            <p className="text-sm leading-relaxed text-velaza-800 dark:text-neutral-200 whitespace-pre-line">
              {readingArticle.body}
            </p>
          </div>
        </div>
      )}

      {watchingSermon && (
        <div
          onClick={() => setWatchingSermon(null)}
          className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                  {watchingSermon.title}
                </h3>
                <p className="text-xs text-velaza-500">
                  {watchingSermon.speaker} · {watchingSermon.scripture}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWatchingSermon(null)}
                className="p-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {extractYouTubeEmbedUrl(
              watchingSermon.youtubeLiveUrl || watchingSermon.videoUrl
            ) ? (
              <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={
                    extractYouTubeEmbedUrl(
                      watchingSermon.youtubeLiveUrl || watchingSermon.videoUrl
                    )!
                  }
                  title={watchingSermon.title}
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-velaza-50 dark:bg-neutral-950 text-center text-xs text-velaza-600 dark:text-neutral-300">
                {watchingSermon.notes || 'No video URL attached yet.'}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );

  // =====================================================================
  // MODE 1: LIVE MEMBER APP PREVIEW (Mobile Phone or Tablet Simulator)
  // =====================================================================
  if (previewDevice === 'MOBILE' || previewDevice === 'TABLET') {
    const isTabletApp = previewDevice === 'TABLET';
    const mobileTabMeta: Record<
      MobileAppScreenKey,
      { label: string; icon: React.ComponentType<{ className?: string }> }
    > = {
      home: { label: 'Home', icon: Home },
      sermons: { label: 'Media', icon: Play },
      bible: { label: 'Bible', icon: BookOpen },
      events: { label: 'Events', icon: Calendar },
      giving: { label: 'Give', icon: DollarSign },
      prayer: { label: 'Prayer', icon: Heart },
      notifications: { label: 'Alerts', icon: Bell },
      profile: { label: 'Profile', icon: User },
      settings: { label: 'Settings', icon: Settings },
      blogs: { label: 'Blog', icon: FileText },
      articles: { label: 'Articles', icon: BookMarked },
      media: { label: 'Drive', icon: FolderOpen },
    };
    const orderedKeys = getOrderedAppTabKeys(siteConfig) as MobileAppScreenKey[];
    const enabledTabs = orderedKeys
      .filter(k => Boolean(mobileTabMeta[k]) && appTabToggles[k])
      .filter(k => {
        const rule = siteConfig.appTabVisibility?.[k] || (k === 'profile' ? 'MEMBER' : 'ALL');
        if (rule === 'ALL') return true;
        return rule === previewRole;
      })
      .map(k => ({
        key: k,
        ...mobileTabMeta[k],
        label: siteConfig.appTabLabels?.[k] || mobileTabMeta[k].label,
      }));
    const primaryTabs = enabledTabs.slice(0, 4);
    const overflowTabs = enabledTabs.slice(4);
    const dockStyle = siteConfig.appDockStyle || 'FLOATING_GLASS';
    const dockSize = siteConfig.appDockSize || 'REGULAR';
    const dockShape = siteConfig.appDockShape || 'ROUNDED';
    const dockAlign = siteConfig.appDockAlign || 'FULL';
    const glassMode = siteConfig.appGlassMode || 'FROSTED';
    const stylePack = siteConfig.appStylePack || 'LIQUID_GLASS';

    // All 5 Mobile App Visual Style Packs (depth, surfaces, contrast — never flat!)
    const packViewportCls =
      stylePack === 'DARK_SANCTUARY'
        ? 'bg-gradient-to-b from-slate-950 via-[#0d1424] to-slate-950 text-slate-100'
        : stylePack === 'WARM_EDITORIAL'
        ? 'bg-gradient-to-b from-[#FAF5EE] via-[#F6EFE6] to-[#F3E9DC] dark:from-stone-950 dark:to-neutral-950'
        : stylePack === 'M3_EXPRESSIVE'
        ? 'bg-gradient-to-b from-[#EEF6F3] via-[#F4F8F6] to-[#E6F1ED] dark:from-neutral-950 dark:to-teal-950/30'
        : stylePack === 'CRISP_MINIMAL'
        ? 'bg-white dark:bg-neutral-950'
        : 'bg-gradient-to-br from-slate-50 via-teal-50/40 to-sky-50/50 dark:from-neutral-950 dark:via-slate-900 dark:to-neutral-950';

    const packHeaderCls =
      stylePack === 'DARK_SANCTUARY'
        ? 'bg-slate-900/80 backdrop-blur-xl border-white/10 text-white'
        : stylePack === 'WARM_EDITORIAL'
        ? 'bg-[#FFFDF9]/90 dark:bg-neutral-900/90 backdrop-blur-md border-amber-900/10'
        : stylePack === 'M3_EXPRESSIVE'
        ? 'bg-[#E5F2EE]/90 dark:bg-neutral-900/90 backdrop-blur-md border-teal-900/10'
        : stylePack === 'CRISP_MINIMAL'
        ? 'bg-white dark:bg-neutral-900 border-slate-200/80 dark:border-neutral-800'
        : glassMode === 'LIQUID_GLASS'
        ? 'bg-white/65 dark:bg-neutral-900/65 backdrop-blur-2xl border-white/60 dark:border-white/10'
        : 'bg-white/85 dark:bg-neutral-900/85 backdrop-blur-xl border-velaza-200/80 dark:border-neutral-800';

    const packStatusBarCls =
      stylePack === 'DARK_SANCTUARY'
        ? 'bg-slate-950/90 text-white'
        : stylePack === 'WARM_EDITORIAL'
        ? 'bg-[#FAF5EE]/95 dark:bg-neutral-900/95'
        : 'bg-white/90 dark:bg-neutral-900/90';

    const dockHeightCls =
      dockSize === 'COMPACT' ? 'h-12' : dockSize === 'LARGE' ? 'h-16' : 'h-14';
    const dockShapeCls =
      dockShape === 'PILL' || dockShape === 'CIRCLE'
        ? 'rounded-full'
        : dockShape === 'BOX'
        ? 'rounded-none'
        : 'rounded-2xl';
    const dockWidthCls = dockAlign === 'CENTER' ? 'mx-auto w-[86%] mb-2.5' : dockStyle === 'FLOATING_GLASS' ? 'mx-2.5 mb-2.5' : 'w-full';
    const dockGlassCls =
      stylePack === 'DARK_SANCTUARY'
        ? 'bg-slate-900/85 backdrop-blur-2xl border border-teal-400/20 shadow-[0_12px_34px_-6px_rgba(0,0,0,0.65)] text-slate-100'
        : stylePack === 'LIQUID_GLASS' || glassMode === 'LIQUID_GLASS'
        ? 'bg-white/65 dark:bg-neutral-900/65 backdrop-blur-2xl border border-white/75 dark:border-white/15 shadow-[0_12px_34px_-6px_rgba(0,0,0,0.24)]'
        : stylePack === 'WARM_EDITORIAL'
        ? 'bg-[#FFFDF9]/92 dark:bg-neutral-900/90 backdrop-blur-xl border border-amber-900/10 shadow-[0_10px_28px_-8px_rgba(120,85,40,0.18)]'
        : stylePack === 'M3_EXPRESSIVE'
        ? 'bg-[#E3F1EC]/95 dark:bg-neutral-900/95 border border-teal-700/15 shadow-md'
        : 'bg-white dark:bg-neutral-900 border border-slate-200/90 dark:border-neutral-800 shadow-sm';

    const visibleNotifications = (siteConfig.pushNotificationsLog || []).filter(n => {
      if (!n.audience || n.audience === 'ALL') return true;
      if (n.audience === 'MEMBERS' || n.audience === 'GROUPS') return previewRole === 'MEMBER';
      if (n.audience === 'GUESTS') return previewRole === 'GUEST';
      return true;
    });

    return (
      <div
        className={`flex flex-col items-center justify-center w-full min-w-0 max-w-full ${
          isFullScreen ? 'py-0 sm:py-1 h-full sm:h-auto' : 'py-1'
        }`}
      >
        {renderReaderOverlays()}
        {/* Strictly-Clipped iPhone / iPad Tablet Simulator Bezel */}
        <div
          className={`relative overflow-hidden isolate max-w-full shrink-0 transition-all duration-300 ${
            isFullScreen
              ? isTabletApp
                ? 'w-full sm:w-[740px] h-[calc(100dvh-76px)] sm:h-[820px] rounded-none sm:rounded-[34px] p-0 sm:p-[12px] bg-transparent sm:bg-gradient-to-b sm:from-neutral-800 sm:via-neutral-950 sm:to-neutral-800 border-0 sm:border sm:border-neutral-600/80 shadow-none sm:shadow-[0_28px_70px_-14px_rgba(0,0,0,0.48)]'
                : 'w-full sm:w-[375px] h-[calc(100dvh-76px)] sm:h-[760px] rounded-none sm:rounded-[50px] p-0 sm:p-[10px] bg-transparent sm:bg-gradient-to-b sm:from-neutral-800 sm:via-neutral-950 sm:to-neutral-800 border-0 sm:border sm:border-neutral-600/80 shadow-none sm:shadow-[0_28px_70px_-14px_rgba(0,0,0,0.48)]'
              : isTabletApp
              ? 'w-full max-w-[520px] h-[min(712px,calc(100dvh-140px))] rounded-[28px] sm:rounded-[36px] p-[8px] sm:p-[12px] bg-gradient-to-b from-neutral-800 via-neutral-950 to-neutral-800 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.35)] border border-neutral-600/80 ring-1 ring-black/30'
              : 'w-full max-w-[336px] h-[min(660px,calc(100dvh-156px))] rounded-[36px] sm:rounded-[46px] p-[8px] sm:p-[10px] bg-gradient-to-b from-neutral-800 via-neutral-950 to-neutral-800 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.42)] border border-neutral-600/80 ring-1 ring-black/40'
          }`}
        >
          {/* Inner Device Viewport (Strictly Clipped with overflow-hidden + isolate) */}
          <div
            className={`w-full h-full ${
              isFullScreen
                ? 'rounded-none sm:rounded-[40px]'
                : isTabletApp
                ? 'rounded-[26px]'
                : 'rounded-[39px]'
            } ${packViewportCls} overflow-hidden isolate flex flex-col relative min-w-0 ${fontClass}`}
          >
            {/* Subtle Ambient Style Pack Depth Layer */}
            {stylePack === 'LIQUID_GLASS' && (
              <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-teal-400/20 blur-3xl z-0" />
            )}
            {stylePack === 'DARK_SANCTUARY' && (
              <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-56 h-36 rounded-full bg-teal-500/15 blur-3xl z-0" />
            )}

            {/* Status Bar with Dynamic Island */}
            <div
              className={`px-6 pt-3 pb-2 items-center justify-between backdrop-blur-md shrink-0 relative z-10 ${packStatusBarCls} ${
                isFullScreen ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <span className="text-[11px] font-bold tabular-nums">
                9:41
              </span>
              <div className="w-[88px] h-[22px] rounded-full bg-black mx-auto absolute left-1/2 -translate-x-1/2 top-2 flex items-center justify-end pr-2 shadow-inner">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700/70" />
              </div>
              <span className="text-[10px] font-bold opacity-75">
                5G · 100%
              </span>
            </div>

            {/* App Top Bar */}
            <div
              className={`px-3 py-2 border-b flex items-center justify-between gap-1.5 shrink-0 min-w-0 relative z-20 ${packHeaderCls}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMoreAppSheet(prev => !prev)}
                  className="p-1.5 rounded-lg hover:bg-velaza-100/80 text-velaza-700 shrink-0 cursor-pointer"
                  title="Open Navigation Drawer"
                >
                  <Menu className="w-4 h-4" />
                </button>
                {churchLogo ? (
                  <img
                    src={churchLogo}
                    alt={churchName}
                    className="w-7 h-7 rounded-lg object-contain bg-velaza-50 dark:bg-neutral-800 p-0.5 border border-velaza-200 dark:border-neutral-700 shrink-0"
                  />
                ) : (
                  <div
                    className="w-7 h-7 rounded-lg text-white flex items-center justify-center font-black text-xs shrink-0"
                    style={{ backgroundColor: primary }}
                  >
                    {(churchName || 'C').charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                    {churchName}
                  </p>
                  <p className="text-[9px] text-velaza-500 truncate">
                    {previewRole === 'MEMBER' ? 'Member App' : 'Guest Mode'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewRole(r => (r === 'MEMBER' ? 'GUEST' : 'MEMBER'))}
                  className="px-1.5 py-0.5 rounded-md border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-[9px] font-bold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                  title="Preview as Member or Guest"
                >
                  {previewRole === 'MEMBER' ? 'Member' : 'Guest'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotifInbox(v => !v)}
                  className="relative p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-200 cursor-pointer"
                  title="Push Notifications Inbox"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {visibleNotifications.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1 right-1" />
                  )}
                </button>
                {siteConfig.isLiveNow && (
                  <button
                    type="button"
                    onClick={() => onSelectMobileTab('sermons')}
                    className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-extrabold inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <Radio className="w-2.5 h-2.5" />
                    <span>LIVE</span>
                  </button>
                )}
              </div>

              {showNotifInbox && (
                <div className="absolute right-2 top-full mt-1.5 w-64 max-h-60 overflow-y-auto rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-velaza-200 dark:border-neutral-700 shadow-xl p-3 space-y-2 z-30">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-velaza-500">
                      Notifications ({visibleNotifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifInbox(false)}
                      className="p-0.5 text-velaza-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  {visibleNotifications.length === 0 ? (
                    <p className="text-[11px] text-velaza-500 py-2 text-center">
                      No notifications for {previewRole.toLowerCase()}s yet.
                    </p>
                  ) : (
                    visibleNotifications.slice(0, 6).map(n => (
                      <div
                        key={n.id}
                        className="p-2 rounded-xl bg-velaza-50/80 dark:bg-neutral-800/70 space-y-0.5"
                      >
                        <p className="text-[11px] font-bold text-velaza-900 dark:text-white">
                          {n.title}
                        </p>
                        <p className="text-[10px] text-velaza-600 dark:text-neutral-300">
                          {n.message}
                        </p>
                        <p className="text-[9px] text-velaza-400 tabular-nums">{n.sentAt}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Scrollable Inner Screen (Strict overflow-x-hidden + pb-28 so bottom dock never covers last block) */}
            <div
              className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar pb-28 space-y-3 min-w-0"
              style={
                activeCustomPage
                  ? {
                      backgroundColor: activeCustomPage.backgroundColor || undefined,
                      padding: `${activeCustomPage.marginPx ?? 12}px`,
                      paddingBottom: '7rem',
                    }
                  : { padding: '0.75rem', paddingBottom: '7rem' }
              }
            >
              {activeCustomPage ? (
                <div className="space-y-3 min-w-0">
                  {activeCustomPage.bannerUrl && (
                    <img
                      src={activeCustomPage.bannerUrl}
                      alt={activeCustomPage.title}
                      className="w-full h-28 object-cover rounded-2xl"
                    />
                  )}
                  <div className="text-sm font-extrabold text-velaza-900 dark:text-white px-0.5">
                    {activeCustomPage.title}
                  </div>
                  {(activeCustomPage.sections || [])
                    .filter(s => {
                      if (!s.enabled) return false;
                      const aud = s.config?.audience || 'ALL';
                      if (aud === 'GUEST' && previewRole !== 'GUEST') return false;
                      if (aud === 'MEMBER' && previewRole !== 'MEMBER') return false;
                      return true;
                    })
                    .sort((a, b) => a.order - b.order)
                    .map(sec => renderBlock(sec, true))}
                </div>
              ) : (
                <>
                  {renderDedicatedPage(activeMobileTab, true)}
                  {activeMobileTab === 'home' && siteConfig.memberDirectoryVisible && previewRole === 'MEMBER' && (
                    <div className="rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 p-3 flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                            Member Directory
                          </p>
                          <p className="text-[10px] text-velaza-500 tabular-nums truncate">
                            {activeMembers.length} members synced
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Left-Side Sliding Hamburger Navigation Drawer (Replaces old bottom sheet) */}
            {showMoreAppSheet && (
              <div
                onClick={() => setShowMoreAppSheet(false)}
                className="absolute inset-0 z-30 bg-slate-900/35 backdrop-blur-[1px] flex"
              >
                <div
                  onClick={e => e.stopPropagation()}
                  className="w-[78%] max-w-[260px] h-full bg-white text-velaza-900 border-r border-velaza-200 shadow-2xl flex flex-col animate-fade-in"
                >
                  <div className="px-4 pt-4 pb-3 border-b border-velaza-100 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      {churchLogo ? (
                        <img src={churchLogo} alt={churchName} className="w-7 h-7 rounded-lg object-contain" />
                      ) : (
                        <div
                          className="w-7 h-7 rounded-lg text-white flex items-center justify-center font-black text-xs shrink-0"
                          style={{ backgroundColor: primary }}
                        >
                          {(churchName || 'C').charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-velaza-900 truncate">{churchName}</p>
                        <p className="text-[10px] text-velaza-500 truncate">App Menu</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMoreAppSheet(false)}
                      className="p-1 rounded-lg text-velaza-400 hover:text-velaza-800 hover:bg-velaza-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2.5 space-y-1 custom-scrollbar">
                    {enabledTabs.map(tab => {
                      const Icon = tab.icon;
                      const active = activeMobileTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            onSelectMobileTab(tab.key);
                            setShowMoreAppSheet(false);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'text-white shadow-xs'
                              : 'text-velaza-700 hover:bg-velaza-50'
                          }`}
                          style={active ? { backgroundColor: primary } : undefined}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom App Tab Bar — Respects Dock Style, Size, Shape, Alignment & Glass Mode */}
            <div
              className={`${dockWidthCls} ${dockHeightCls} px-2 ${
                dockStyle === 'FLOATING_GLASS' || dockAlign === 'CENTER'
                  ? `${dockShapeCls} ${dockGlassCls}`
                  : dockStyle === 'MINIMAL_DOCK'
                  ? `${dockShape === 'BOX' ? 'rounded-none' : ''} bg-velaza-50/95 dark:bg-neutral-900 border-t border-velaza-200/70 dark:border-neutral-800`
                  : `${dockShape === 'BOX' ? 'rounded-none' : ''} ${
                      glassMode === 'NONE'
                        ? 'bg-white dark:bg-neutral-900'
                        : 'bg-white/85 dark:bg-neutral-900/85 backdrop-blur-xl'
                    } border-t border-velaza-200/80 dark:border-neutral-800`
              } flex items-center justify-around shrink-0 z-10`}
            >
              {primaryTabs.map(tab => {
                const Icon = tab.icon;
                const active = activeMobileTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      onSelectMobileTab(tab.key);
                      setShowMoreAppSheet(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-0.5 min-w-0 flex-1 py-1 cursor-pointer transition-all ${
                      dockStyle === 'MINIMAL_DOCK' && active
                        ? 'rounded-full bg-velaza-200/70 dark:bg-velaza-900/40 px-2 py-1'
                        : dockShape === 'CIRCLE' && active
                        ? 'rounded-full bg-velaza-100/80 dark:bg-neutral-800/80'
                        : ''
                    }`}
                    style={active ? { color: primary } : undefined}
                  >
                    <Icon
                      className={`${dockSize === 'LARGE' ? 'w-4.5 h-4.5' : 'w-4 h-4'} ${
                        active ? '' : 'text-velaza-400 dark:text-neutral-500'
                      }`}
                    />
                    <span
                      className={`${dockSize === 'COMPACT' ? 'text-[8px]' : 'text-[9px]'} font-bold truncate max-w-full ${
                        active ? '' : 'text-velaza-500 dark:text-neutral-400'
                      }`}
                    >
                      {tab.label}
                    </span>
                  </button>
                );
              })}
              {overflowTabs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowMoreAppSheet(prev => !prev)}
                  className="flex flex-col items-center justify-center gap-0.5 min-w-0 flex-1 py-1 text-velaza-500 dark:text-neutral-400 cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                  <span className="text-[9px] font-bold">More</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================================
  // MODE 2: LIVE CHURCH WEBSITE PREVIEW (Full Interactive + Standalone)
  // =====================================================================
  const websiteNavLinks: Array<{ key: MobileAppScreenKey; label: string }> = (
    [
      { key: 'home', label: 'Home' },
      { key: 'sermons', label: 'Sermons' },
      { key: 'events', label: 'Events' },
      { key: 'bible', label: 'Bible' },
      { key: 'blogs', label: 'Blog' },
      { key: 'prayer', label: 'Prayer' },
      { key: 'media', label: 'Media' },
      { key: 'giving', label: 'Give' },
    ] as Array<{ key: MobileAppScreenKey; label: string }>
  ).filter(item => websitePageToggles[item.key]);

  const isDarkHeader = templateId === 'contemporary';

  return (
    <div
      className={`w-full ${
        standalonePublicSite
          ? 'min-h-screen'
          : isFullScreen
            ? 'h-full flex flex-col'
            : 'rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-sm overflow-hidden flex flex-col max-h-[720px]'
      } ${theme.pageBg} ${fontClass} min-w-0`}
    >
      {renderReaderOverlays()}

      {/* Browser Address Bar (Hidden when opened as standalone ?liveSite=1) */}
      {!standalonePublicSite && (
        <div className="px-3.5 py-2 bg-velaza-100/90 dark:bg-neutral-900 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex-1 max-w-md mx-auto px-3 py-1 rounded-lg bg-white dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-[11px] font-mono text-velaza-600 dark:text-neutral-300 truncate text-center">
            {siteConfig.customDomain || `${siteConfig.subdomain || 'church'}.churchportal.app`}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onCopyLiveUrl && (
              <button
                type="button"
                onClick={onCopyLiveUrl}
                title="Copy Live Website Link"
                className="px-2 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-800 dark:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3 text-emerald-600" />
                <span className="hidden sm:inline">Copy Link</span>
              </button>
            )}
            {onToggleFullScreen && (
              <button
                type="button"
                onClick={onToggleFullScreen}
                title={isFullScreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
                className="p-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 cursor-pointer"
              >
                {isFullScreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Website Navigation Header */}
      <header className={`${theme.headerBg} px-4 sm:px-8 py-3.5 sticky top-0 z-20 shrink-0`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setWebsiteActivePage('home')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            {churchLogo ? (
              <img
                src={churchLogo}
                alt={churchName}
                className="w-8 h-8 rounded-lg object-contain shrink-0"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-lg text-white flex items-center justify-center font-black text-sm shrink-0"
                style={{ backgroundColor: primary }}
              >
                {(churchName || 'C').charAt(0)}
              </div>
            )}
            <span
              className={`text-sm sm:text-base font-extrabold truncate ${
                isDarkHeader ? 'text-white' : 'text-velaza-900 dark:text-white'
              }`}
            >
              {churchName}
            </span>
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 flex-wrap justify-end">
            {websiteNavLinks.map(link => {
              const active = websiteActivePage === link.key;
              return (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => setWebsiteActivePage(link.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    link.key === 'giving'
                      ? 'text-white'
                      : active
                        ? isDarkHeader
                          ? 'bg-white/15 text-white'
                          : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-900 dark:text-white'
                        : isDarkHeader
                          ? 'text-neutral-300 hover:text-white'
                          : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                  style={
                    link.key === 'giving' ? { backgroundColor: primary } : undefined
                  }
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(prev => !prev)}
            className={`md:hidden p-2 rounded-lg cursor-pointer ${
              isDarkHeader
                ? 'text-white hover:bg-white/10'
                : 'text-velaza-700 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800'
            }`}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-3 pt-3 border-t border-velaza-200/50 dark:border-neutral-800 grid grid-cols-3 gap-1.5">
            {websiteNavLinks.map(link => (
              <button
                key={link.key}
                type="button"
                onClick={() => {
                  setWebsiteActivePage(link.key);
                  setIsMobileMenuOpen(false);
                }}
                className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer ${
                  websiteActivePage === link.key
                    ? 'text-white'
                    : isDarkHeader
                      ? 'bg-white/10 text-white'
                      : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                }`}
                style={
                  websiteActivePage === link.key
                    ? { backgroundColor: primary }
                    : undefined
                }
              >
                {link.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Scrollable Website Content */}
      <main
        className={`flex-1 ${
          standalonePublicSite ? '' : 'overflow-y-auto custom-scrollbar'
        } px-4 sm:px-8 py-6 sm:py-8`}
      >
        <div className="max-w-5xl mx-auto space-y-6">
          {renderDedicatedPage(websiteActivePage, false)}
        </div>
      </main>

      {/* Clean Church Footer */}
      <footer className="px-4 sm:px-8 py-6 border-t border-velaza-200/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/80 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-velaza-500">
          <span className="font-bold text-velaza-800 dark:text-neutral-200">
            {churchName}
          </span>
          <span className="truncate">{siteConfig.locationAddress}</span>
          <span>{siteConfig.serviceTimes}</span>
        </div>
      </footer>
    </div>
  );
};

export default PortalLivePreview;
