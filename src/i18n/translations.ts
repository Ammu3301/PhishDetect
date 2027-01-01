export type LanguageCode = 'en' | 'hi' | 'te' | 'es';

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'hi', label: 'हिन्दी', short: 'HI' },
  { code: 'te', label: 'తెలుగు', short: 'TE' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export interface TranslationDict {
  nav: {
    home: string;
    scanner: string;
    dashboard: string;
    history: string;
    about: string;
    contact: string;
    profile: string;
    lock: string;
    signOut: string;
    language: string;
  };
  marquee: string;
  hero: {
    kicker: string;
    heading1: string;
    heading2: string;
    description: string;
    startScanning: string;
    exploreFeatures: string;
  };
  stats: {
    heading: string;
    subtitle: string;
    openDashboard: string;
    totalScanned: string;
    phishingDetected: string;
    legitimate: string;
    totalPredictions: string;
  };
  features: {
    heading: string;
    subtitle: string;
    clickHint: string;
    closeModal: string;
    howItWorksLabel: string;
    keyHighlightsLabel: string;
  };
  workflow: {
    heading: string;
    subtitle: string;
    asideTitle: string;
    asideDesc: string;
    openScanner: string;
  };
  auth: {
    protectedTitle: string;
    protectedDesc: string;
    saltedHashing: string;
    oneTimeRecovery: string;
    signIn: string;
    register: string;
    welcomeBack: string;
    signInSubtitle: string;
    createAccountTitle: string;
    createAccountSubtitle: string;
    fullName: string;
    enterYourName: string;
    emailAddress: string;
    password: string;
    confirmPassword: string;
    securityPin: string;
    confirmPin: string;
    forgotPassword: string;
    continueToPin: string;
    createAccountBtn: string;
    newHere: string;
    createAccountLink: string;
    alreadyHaveAccount: string;
    loginLink: string;
    enterPinTitle: string;
    sessionLockedTitle: string;
    unlockBtn: string;
    backToSignIn: string;
    resetTitle: string;
    resetDesc: string;
    sendCodeBtn: string;
    verifyResetTitle: string;
    updatePasswordBtn: string;
  };
  scanner: {
    kicker: string;
    heading: string;
    subtitle: string;
    inputLabel: string;
    scanBtn: string;
    analyzing: string;
    tryExample: string;
    scanAnother: string;
    viewHistory: string;
  };
  dashboard: {
    kicker: string;
    heading: string;
    subtitle: string;
    refresh: string;
    newScan: string;
    noScansTitle: string;
    noScansDesc: string;
    firstScanBtn: string;
  };
  history: {
    kicker: string;
    heading: string;
    subtitle: string;
    exportCsv: string;
    searchPlaceholder: string;
  };
  about: {
    kicker: string;
    heading: string;
    intro: string;
    whyTitle: string;
    howMlTitle: string;
    caption: string;
    evalTitle: string;
    marketTitle: string;
    limitationsTitle: string;
  };
  contact: {
    kicker: string;
    heading: string;
    subtitle: string;
    yourName: string;
    email: string;
    subject: string;
    message: string;
    sendBtn: string;
  };
  footer: {
    description: string;
    navigation: string;
    disclaimer: string;
    copyright: string;
  };
  profile: {
    kicker: string;
    heading: string;
    subtitle: string;
    memberSince: string;
    detailsTitle: string;
    detailsSubtitle: string;
    fullName: string;
    emailReadonly: string;
    organization: string;
    organizationPlaceholder: string;
    jobRole: string;
    jobRolePlaceholder: string;
    bio: string;
    bioPlaceholder: string;
    saveProfileBtn: string;
    saving: string;
    passwordTitle: string;
    passwordSubtitle: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    updatePasswordBtn: string;
    pinTitle: string;
    pinSubtitle: string;
    currentPin: string;
    newPin: string;
    confirmNewPin: string;
    updatePinBtn: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: {
    nav: {
      home: 'Home',
      scanner: 'URL Scanner',
      dashboard: 'Dashboard',
      history: 'Scan History',
      about: 'About',
      contact: 'Contact',
      profile: 'Profile',
      lock: 'Lock',
      signOut: 'Sign Out',
      language: 'Language',
    },
    marquee:
      'Stay Alert! Never Trust Unknown Links.   ·   Scan Suspicious URLs with PhishDetect Before Clicking.   ·   Check Domain Spelling, HTTPS, and Unexpected Subdomains.   ·   Think Before You Click!',
    hero: {
      kicker: 'Machine Learning URL Screening',
      heading1: "Don't Trust Every Link.",
      heading2: 'Detect Before You Click.',
      description:
        'Protect your digital experience with intelligent phishing URL screening powered by Machine Learning.',
      startScanning: 'Start Scanning',
      exploreFeatures: 'Explore Features',
    },
    stats: {
      heading: 'Your Live Scan Statistics',
      subtitle: 'Real-time totals calculated directly from your saved database records.',
      openDashboard: 'Open Dashboard',
      totalScanned: 'Total URLs Scanned',
      phishingDetected: 'Potentially Phishing Detected',
      legitimate: 'Potentially Legitimate',
      totalPredictions: 'Total Model Predictions',
    },
    features: {
      heading: 'Core Screening Capabilities',
      subtitle:
        'Click any capability below to inspect how PhishDetect analyzes URLs and protects your workflow.',
      clickHint: 'Click to learn more',
      closeModal: 'Close details',
      howItWorksLabel: 'How It Works in PhishDetect',
      keyHighlightsLabel: 'Key Highlights',
    },
    workflow: {
      heading: 'How It Works',
      subtitle:
        'Every URL passes through the same five-step analysis pipeline from submission to saved report.',
      asideTitle: 'Received an unexpected login or payment link?',
      asideDesc:
        'Copy the link address and screen it here first. PhishDetect analyzes only the URL text and never visits or executes the website.',
      openScanner: 'Open URL Scanner',
    },
    auth: {
      protectedTitle: 'Protected Workspace Access',
      protectedDesc:
        'Verify your account credentials and personal Security PIN before entering the PhishDetect URL screening console, live analytics dashboard, and scan history.',
      saltedHashing: 'Salted password & PIN hashing',
      oneTimeRecovery: 'One-time code recovery',
      signIn: 'Login',
      register: 'Sign Up',
      welcomeBack: 'Welcome back',
      signInSubtitle: 'Log in with your email and password, then verify your Security PIN.',
      createAccountTitle: 'Create secure account',
      createAccountSubtitle: 'Set a strong password and a personal 4–6 digit Security PIN.',
      fullName: 'Full name',
      enterYourName: 'Enter your name',
      emailAddress: 'Email address',
      password: 'Password',
      confirmPassword: 'Confirm password',
      securityPin: 'Security PIN (4–6 digits)',
      confirmPin: 'Confirm PIN',
      forgotPassword: 'Forgot password?',
      continueToPin: 'Login & Continue to PIN',
      createAccountBtn: 'Sign Up & Create Account',
      newHere: 'New to PhishDetect?',
      createAccountLink: 'Sign Up',
      alreadyHaveAccount: 'Already have an account?',
      loginLink: 'Login',
      enterPinTitle: 'Enter Security PIN',
      sessionLockedTitle: 'Session Locked',
      unlockBtn: 'Unlock PhishDetect',
      backToSignIn: 'Back to Sign In',
      resetTitle: 'Reset your password',
      resetDesc:
        'Enter your registered email address. We will issue a single-use 6-digit verification code valid for 10 minutes.',
      sendCodeBtn: 'Send Verification Code',
      verifyResetTitle: 'Verify code & reset',
      updatePasswordBtn: 'Update Password',
    },
    scanner: {
      kicker: 'Random Forest URL Screening',
      heading: 'Check a Website URL',
      subtitle:
        'Enter a website address to analyse its characteristics and identify potentially suspicious patterns. Submitted URLs are never opened or visited.',
      inputLabel: 'Website address',
      scanBtn: 'Scan URL',
      analyzing: 'Analyzing...',
      tryExample: 'Try a safe test string (fills input only):',
      scanAnother: 'Scan Another URL',
      viewHistory: 'View Scan History',
    },
    dashboard: {
      kicker: 'Analytics Overview',
      heading: 'Security Dashboard',
      subtitle: 'Statistics and charts generated directly from your persisted scan records.',
      refresh: 'Refresh',
      newScan: 'New URL Scan',
      noScansTitle: 'No URLs scanned yet',
      noScansDesc:
        'Run your first scan in the URL Scanner to populate your live distribution charts and recent activity table.',
      firstScanBtn: 'Scan Your First URL',
    },
    history: {
      kicker: 'Audit Log',
      heading: 'Scan History',
      subtitle: 'Search, filter, sort, export, and review details for every screened URL.',
      exportCsv: 'Export CSV',
      searchPlaceholder: 'Search by URL or domain...',
    },
    about: {
      kicker: 'About PhishDetect',
      heading: 'Understanding Phishing URL Detection',
      intro:
        'Phishing attacks trick people into revealing passwords, banking credentials, or personal data by disguising malicious destinations behind convincing web links. PhishDetect helps users pause, inspect structural URL cues, and make informed choices before clicking.',
      whyTitle: 'Why Phishing Detection Matters',
      howMlTitle: 'How Machine Learning Helps',
      caption:
        'Figure 1: PhishDetect guards users against deceptive credential-stealing hooks by evaluating suspicious URL patterns before opening a page.',
      evalTitle: 'Model Evaluation Summary',
      marketTitle: 'Why PhishDetect Matters to the Market',
      limitationsTitle: 'System Limitations',
    },
    contact: {
      kicker: 'Contact',
      heading: 'Get in Touch',
      subtitle:
        'Have questions about PhishDetect, want to report a false positive/negative, or discuss the Machine Learning model evaluation? Send a message below.',
      yourName: 'Your name',
      email: 'Email address',
      subject: 'Subject',
      message: 'Message',
      sendBtn: 'Send Message',
    },
    footer: {
      description:
        'AI-based phishing URL screening system built on the MERN stack with Machine Learning feature analysis, secure PIN authentication, and transparent scan explanations.',
      navigation: 'Navigation',
      disclaimer:
        'PhishDetect provides automated URL screening based on Machine Learning. Its predictions are not a guarantee of website safety. Avoid entering sensitive information on websites you do not trust.',
      copyright: 'PhishDetect. Educational cybersecurity & ML project.',
    },
    profile: {
      kicker: 'Account & Security',
      heading: 'Your Profile',
      subtitle: 'Manage your personal details, password, and Security PIN for this workspace.',
      memberSince: 'Member since',
      detailsTitle: 'Profile Details',
      detailsSubtitle: 'Keep your display name, role, organization, and bio up to date.',
      fullName: 'Full name',
      emailReadonly: 'Email address (read-only)',
      organization: 'Organization or University',
      organizationPlaceholder: 'e.g., CyberSec Lab or University Name',
      jobRole: 'Role or Title',
      jobRolePlaceholder: 'e.g., Security Analyst or Student',
      bio: 'Short Bio',
      bioPlaceholder: 'Add a short note about your role or focus areas...',
      saveProfileBtn: 'Save Profile Changes',
      saving: 'Saving...',
      passwordTitle: 'Change Password',
      passwordSubtitle: 'Updating your password keeps this session active and signs out other sessions.',
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmNewPassword: 'Confirm new password',
      updatePasswordBtn: 'Update Password',
      pinTitle: 'Change Security PIN',
      pinSubtitle: 'Your 4–6 digit PIN is used to unlock PhishDetect after sign-in or session lock.',
      currentPin: 'Current PIN',
      newPin: 'New PIN (4–6 digits)',
      confirmNewPin: 'Confirm new PIN',
      updatePinBtn: 'Update Security PIN',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      scanner: 'URL स्कैनर',
      dashboard: 'डैशबोर्ड',
      history: 'स्कैन इतिहास',
      about: 'परिचय',
      contact: 'संपर्क',
      profile: 'प्रोफ़ाइल',
      lock: 'लॉक',
      signOut: 'साइन आउट',
      language: 'भाषा',
    },
    marquee:
      'सावधान रहें! अनजान लिंक पर कभी भरोसा न करें।   ·   क्लिक करने से पहले PhishDetect से संदिग्ध URL स्कैन करें।   ·   डोमेन की वर्तनी, HTTPS और सबडोमेन की जांच करें।   ·   क्लिक करने से पहले सोचें!',
    hero: {
      kicker: 'मशीन लर्निंग URL जांच',
      heading1: 'हर लिंक पर भरोसा न करें।',
      heading2: 'क्लिक करने से पहले पहचानें।',
      description:
        'मशीन लर्निंग द्वारा संचालित बुद्धिमान फ़िशिंग URL जांच के साथ अपनी डिजिटल सुरक्षा बढ़ाएं।',
      startScanning: 'स्कैन शुरू करें',
      exploreFeatures: 'विशेषताएं देखें',
    },
    stats: {
      heading: 'आपके लाइव स्कैन आंकड़े',
      subtitle: 'आपके सहेजे गए डेटाबेस रिकॉर्ड से सीधे गणना किए गए वास्तविक आंकड़े।',
      openDashboard: 'डैशबोर्ड खोलें',
      totalScanned: 'कुल स्कैन किए गए URL',
      phishingDetected: 'संभावित फ़िशिंग मिले',
      legitimate: 'संभावित सुरक्षित',
      totalPredictions: 'कुल मॉडल पूर्वानुमान',
    },
    features: {
      heading: 'मुख्य सुरक्षा क्षमताएं',
      subtitle: 'विस्तृत जानकारी देखने के लिए नीचे किसी भी कार्ड पर क्लिक करें।',
      clickHint: 'विस्तार से जानने के लिए क्लिक करें',
      closeModal: 'बंद करें',
      howItWorksLabel: 'PhishDetect में यह कैसे काम करता है',
      keyHighlightsLabel: 'मुख्य बिंदु',
    },
    workflow: {
      heading: 'यह कैसे काम करता है',
      subtitle: 'प्रत्येक URL पांच-चरणीय विश्लेषण प्रक्रिया से गुजरता है।',
      asideTitle: 'क्या आपको कोई अनपेक्षित लॉगिन या भुगतान लिंक मिला है?',
      asideDesc:
        'पहले लिंक को यहां जांचें। PhishDetect केवल URL टेक्स्ट का विश्लेषण करता है और वेबसाइट को कभी नहीं खोलता।',
      openScanner: 'URL स्कैनर खोलें',
    },
    auth: {
      protectedTitle: 'सुरक्षित कार्यक्षेत्र प्रवेश',
      protectedDesc:
        'PhishDetect स्कैनर, डैशबोर्ड और स्कैन इतिहास में प्रवेश से पहले अपना खाता और सुरक्षा PIN सत्यापित करें।',
      saltedHashing: 'साल्टेड पासवर्ड और PIN हैशिंग',
      oneTimeRecovery: 'वन-टाइम कोड रिकवरी',
      signIn: 'साइन इन',
      register: 'रजिस्टर',
      welcomeBack: 'वापसी पर स्वागत है',
      signInSubtitle: 'ईमेल और पासवर्ड से साइन इन करें, फिर अपना सुरक्षा PIN दर्ज करें।',
      createAccountTitle: 'सुरक्षित खाता बनाएं',
      createAccountSubtitle: 'मजबूत पासवर्ड और 4–6 अंकों का सुरक्षा PIN सेट करें।',
      fullName: 'पूरा नाम',
      enterYourName: 'अपना नाम दर्ज करें',
      emailAddress: 'ईमेल पता',
      password: 'पासवर्ड',
      confirmPassword: 'पासवर्ड की पुष्टि करें',
      securityPin: 'सुरक्षा PIN (4–6 अंक)',
      confirmPin: 'PIN की पुष्टि करें',
      forgotPassword: 'पासवर्ड भूल गए?',
      continueToPin: 'सुरक्षा PIN पर आगे बढ़ें',
      createAccountBtn: 'साइन अप और खाता बनाएं',
      newHere: 'PhishDetect पर नए हैं?',
      createAccountLink: 'साइन अप करें',
      alreadyHaveAccount: 'क्या आपका पहले से खाता है?',
      loginLink: 'लॉगिन करें',
      enterPinTitle: 'सुरक्षा PIN दर्ज करें',
      sessionLockedTitle: 'सत्र लॉक है',
      unlockBtn: 'PhishDetect अनलॉक करें',
      backToSignIn: 'साइन इन पर वापस जाएं',
      resetTitle: 'पासवर्ड रीसेट करें',
      resetDesc:
        'अपना पंजीकृत ईमेल दर्ज करें। हम 10 मिनट के लिए वैध 6-अंकों का सत्यापन कोड जारी करेंगे।',
      sendCodeBtn: 'सत्यापन कोड भेजें',
      verifyResetTitle: 'कोड सत्यापित करें और बदलें',
      updatePasswordBtn: 'पासवर्ड अपडेट करें',
    },
    scanner: {
      kicker: 'रैंडम फ़ॉरेस्ट URL जांच',
      heading: 'वेबसाइट URL की जांच करें',
      subtitle:
        'किसी वेबसाइट पते की विशेषताएं जांचने और संदिग्ध पैटर्न पहचानने के लिए URL दर्ज करें।',
      inputLabel: 'वेबसाइट पता',
      scanBtn: 'URL स्कैन करें',
      analyzing: 'विश्लेषण जारी है...',
      tryExample: 'सुरक्षित परीक्षण उदाहरण चुनें (केवल इनपुट में भरेगा):',
      scanAnother: 'दूसरा URL स्कैन करें',
      viewHistory: 'स्कैन इतिहास देखें',
    },
    dashboard: {
      kicker: 'विश्लेषण सारांश',
      heading: 'सुरक्षा डैशबोर्ड',
      subtitle: 'आपके सहेजे गए स्कैन रिकॉर्ड से सीधे तैयार चार्ट और आंकड़े।',
      refresh: 'रिफ्रेश',
      newScan: 'नया URL स्कैन',
      noScansTitle: 'अभी तक कोई URL स्कैन नहीं हुआ',
      noScansDesc: 'चार्ट और गतिविधि देखने के लिए URL स्कैनर में पहला स्कैन करें।',
      firstScanBtn: 'पहला URL स्कैन करें',
    },
    history: {
      kicker: 'ऑडिट लॉग',
      heading: 'स्कैन इतिहास',
      subtitle: 'प्रत्येक जांचे गए URL को खोजें, फ़िल्टर करें, सॉर्ट करें और निर्यात करें।',
      exportCsv: 'CSV निर्यात करें',
      searchPlaceholder: 'URL या डोमेन से खोजें...',
    },
    about: {
      kicker: 'PhishDetect के बारे में',
      heading: 'फ़िशिंग URL पहचान को समझें',
      intro:
        'फ़िशिंग हमले लोगों को नकली वेब लिंक के जरिए पासवर्ड और बैंकिंग जानकारी देने के लिए भ्रमित करते हैं। PhishDetect क्लिक करने से पहले URL की संरचना जांचने में मदद करता है।',
      whyTitle: 'फ़िशिंग पहचान क्यों जरूरी है',
      howMlTitle: 'मशीन लर्निंग कैसे मदद करता है',
      caption:
        'चित्र 1: PhishDetect पेज खोलने से पहले संदिग्ध URL पैटर्न जांचकर क्रेडेंशियल चोरी से बचाता है।',
      evalTitle: 'मॉडल मूल्यांकन सारांश',
      marketTitle: 'बाजार के लिए PhishDetect क्यों महत्वपूर्ण है',
      limitationsTitle: 'सिस्टम की सीमाएं',
    },
    contact: {
      kicker: 'संपर्क',
      heading: 'संपर्क करें',
      subtitle: 'PhishDetect या मॉडल मूल्यांकन से जुड़ा कोई प्रश्न या सुझाव नीचे भेजें।',
      yourName: 'आपका नाम',
      email: 'ईमेल पता',
      subject: 'विषय',
      message: 'संदेश',
      sendBtn: 'संदेश भेजें',
    },
    footer: {
      description:
        'MERN स्टैक और मशीन लर्निंग पर आधारित फ़िशिंग URL जांच प्रणाली।',
      navigation: 'नेविगेशन',
      disclaimer:
        'PhishDetect मशीन लर्निंग के आधार पर स्वचालित URL जांच प्रदान करता है। इसके पूर्वानुमान वेबसाइट की सुरक्षा की गारंटी नहीं हैं।',
      copyright: 'PhishDetect. शैक्षणिक साइबर सुरक्षा एवं ML परियोजना।',
    },
    profile: {
      kicker: 'खाता और सुरक्षा',
      heading: 'आपकी प्रोफ़ाइल',
      subtitle: 'अपना व्यक्तिगत विवरण, पासवर्ड और सुरक्षा PIN यहां प्रबंधित करें।',
      memberSince: 'सदस्यता तिथि',
      detailsTitle: 'प्रोफ़ाइल विवरण',
      detailsSubtitle: 'अपना नाम, भूमिका, संगठन और बायो अपडेट रखें।',
      fullName: 'पूरा नाम',
      emailReadonly: 'ईमेल पता (बदला नहीं जा सकता)',
      organization: 'संगठन या विश्वविद्यालय',
      organizationPlaceholder: 'जैसे: साइबर सुरक्षा लैब या कॉलेज का नाम',
      jobRole: 'भूमिका या पद',
      jobRolePlaceholder: 'जैसे: सुरक्षा विश्लेषक या छात्र',
      bio: 'संक्षिप्त परिचय',
      bioPlaceholder: 'अपनी भूमिका या रुचि के बारे में लिखें...',
      saveProfileBtn: 'प्रोफ़ाइल सहेजें',
      saving: 'सहेजा जा रहा है...',
      passwordTitle: 'पासवर्ड बदलें',
      passwordSubtitle: 'पासवर्ड बदलने से यह सत्र सक्रिय रहेगा और अन्य सत्र लॉग आउट हो जाएंगे।',
      currentPassword: 'वर्तमान पासवर्ड',
      newPassword: 'नया पासवर्ड',
      confirmNewPassword: 'नए पासवर्ड की पुष्टि करें',
      updatePasswordBtn: 'पासवर्ड अपडेट करें',
      pinTitle: 'सुरक्षा PIN बदलें',
      pinSubtitle: 'साइन इन या लॉक के बाद PhishDetect अनलॉक करने के लिए 4–6 अंकों का PIN।',
      currentPin: 'वर्तमान PIN',
      newPin: 'नया PIN (4–6 अंक)',
      confirmNewPin: 'नए PIN की पुष्टि करें',
      updatePinBtn: 'सुरक्षा PIN अपडेट करें',
    },
  },
  te: {
    nav: {
      home: 'హోమ్',
      scanner: 'URL స్కానర్',
      dashboard: 'డ్యాష్‌బోర్డ్',
      history: 'స్కాన్ చరిత్ర',
      about: 'గురించి',
      contact: 'సంప్రదించండి',
      profile: 'ప్రొఫైల్',
      lock: 'లాక్',
      signOut: 'సైన్ అవుట్',
      language: 'భాష',
    },
    marquee:
      'అప్రమత్తంగా ఉండండి! తెలియని లింక్‌లను ఎప్పుడూ నమ్మకండి.   ·   క్లిక్ చేసే ముందు PhishDetect తో అనుమానాస్పద URL లను స్కాన్ చేయండి.   ·   డొమైన్ స్పెల్లింగ్, HTTPS మరియు సబ్‌డొమైన్‌లను తనిఖీ చేయండి!',
    hero: {
      kicker: 'మెషిన్ లెర్నింగ్ URL తనిఖీ',
      heading1: 'ప్రతి లింక్‌ను నమ్మకండి.',
      heading2: 'క్లిక్ చేసే ముందు గుర్తించండి.',
      description:
        'మెషిన్ లెర్నింగ్ ఆధారిత స్మార్ట్ ఫిషింగ్ URL స్క్రీనింగ్‌తో మీ డిజిటల్ భద్రతను పెంచుకోండి.',
      startScanning: 'స్కాన్ ప్రారంభించండి',
      exploreFeatures: 'ఫీచర్లను చూడండి',
    },
    stats: {
      heading: 'మీ లైవ్ స్కాన్ గణాంకాలు',
      subtitle: 'మీ డేటాబేస్ రికార్డుల నుండి నేరుగా లెక్కించబడిన వాస్తవ సంఖ్యలు.',
      openDashboard: 'డ్యాష్‌బోర్డ్ తెరవండి',
      totalScanned: 'మొత్తం స్కాన్ చేసిన URL లు',
      phishingDetected: 'అనుమానిత ఫిషింగ్',
      legitimate: 'సాధారణ/సురక్షితమైనవి',
      totalPredictions: 'మొత్తం మోడల్ అంచనాలు',
    },
    features: {
      heading: 'ప్రధాన స్క్రీనింగ్ సామర్థ్యాలు',
      subtitle: 'వివరాలు తెలుసుకోవడానికి ఏదైనా ఫీచర్ కార్డ్‌పై క్లిక్ చేయండి.',
      clickHint: 'మరింత తెలుసుకోవడానికి క్లిక్ చేయండి',
      closeModal: 'మూసివేయండి',
      howItWorksLabel: 'PhishDetect లో ఇది ఎలా పనిచేస్తుంది',
      keyHighlightsLabel: 'ప్రధాన అంశాలు',
    },
    workflow: {
      heading: 'ఇది ఎలా పనిచేస్తుంది',
      subtitle: 'ప్రతి URL ఐదు దశల విశ్లేషణ ద్వారా తనిఖీ చేయబడుతుంది.',
      asideTitle: 'ఊహించని లాగిన్ లేదా చెల్లింపు లింక్ వచ్చిందా?',
      asideDesc:
        'ముందుగా లింక్‌ను ఇక్కడ స్కాన్ చేయండి. PhishDetect వెబ్‌సైట్‌ను ఎప్పుడూ ఓపెన్ చేయదు.',
      openScanner: 'URL స్కానర్ తెరవండి',
    },
    auth: {
      protectedTitle: 'సురక్షిత వర్క్‌స్పేస్ యాక్సెస్',
      protectedDesc:
        'PhishDetect స్కానర్, డ్యాష్‌బోర్డ్ మరియు చరిత్రలోకి ప్రవేశించే ముందు మీ ఖాతా మరియు సెక్యూరిటీ PIN ధృవీకరించండి.',
      saltedHashing: 'సాల్టెడ్ పాస్‌వర్డ్ & PIN హ్యాషింగ్',
      oneTimeRecovery: 'వన్-టైమ్ కోడ్ రికవరీ',
      signIn: 'సైన్ ఇన్',
      register: 'రిజిస్టర్',
      welcomeBack: 'తిరిగి స్వాగతం',
      signInSubtitle: 'ఇమెయిల్ మరియు పాస్‌వర్డ్‌తో సైన్ ఇన్ చేసి, మీ సెక్యూరిటీ PIN నమోదు చేయండి.',
      createAccountTitle: 'సురక్షిత ఖాతా సృష్టించండి',
      createAccountSubtitle: 'బలమైన పాస్‌వర్డ్ మరియు 4–6 అంకెల సెక్యూరిటీ PIN సెట్ చేయండి.',
      fullName: 'పూర్తి పేరు',
      enterYourName: 'మీ పేరును నమోదు చేయండి',
      emailAddress: 'ఇమెయిల్ చిరునామా',
      password: 'పాస్‌వర్డ్',
      confirmPassword: 'పాస్‌వర్డ్ నిర్ధారించండి',
      securityPin: 'సెక్యూరిటీ PIN (4–6 అంకెలు)',
      confirmPin: 'PIN నిర్ధారించండి',
      forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
      continueToPin: 'సెక్యూరిటీ PIN కి వెళ్ళండి',
      createAccountBtn: 'సైన్ అప్ & ఖాతా సృష్టించండి',
      newHere: 'PhishDetect కు కొత్తవారా?',
      createAccountLink: 'సైన్ అప్ చేయండి',
      alreadyHaveAccount: 'ఇప్పటికే ఖాతా ఉందా?',
      loginLink: 'లాగిన్ చేయండి',
      enterPinTitle: 'సెక్యూరిటీ PIN నమోదు చేయండి',
      sessionLockedTitle: 'సెషన్ లాక్ చేయబడింది',
      unlockBtn: 'PhishDetect అన్‌లాక్ చేయండి',
      backToSignIn: 'సైన్ ఇన్ కు తిరిగి వెళ్ళండి',
      resetTitle: 'పాస్‌వర్డ్ రీసెట్ చేయండి',
      resetDesc:
        'మీ నమోదిత ఇమెయిల్‌ను నమోదు చేయండి. 10 నిమిషాల చెల్లుబాటు గల 6-అంకెల కోడ్ జారీ చేయబడుతుంది.',
      sendCodeBtn: 'ధృవీకరణ కోడ్ పంపండి',
      verifyResetTitle: 'కోడ్ ధృవీకరించి మార్చండి',
      updatePasswordBtn: 'పాస్‌వర్డ్ అప్‌డేట్ చేయండి',
    },
    scanner: {
      kicker: 'రాండమ్ ఫారెస్ట్ URL తనిఖీ',
      heading: 'వెబ్‌సైట్ URL ను తనిఖీ చేయండి',
      subtitle:
        'వెబ్‌సైట్ చిరునామాలోని అనుమానాస్పద నమూనాలను గుర్తించడానికి URL నమోదు చేయండి.',
      inputLabel: 'వెబ్‌సైట్ చిరునామా',
      scanBtn: 'URL స్కాన్ చేయండి',
      analyzing: 'విశ్లేషిస్తోంది...',
      tryExample: 'సురక్షిత ఉదాహరణను ప్రయత్నించండి:',
      scanAnother: 'మరో URL స్కాన్ చేయండి',
      viewHistory: 'స్కాన్ చరిత్ర చూడండి',
    },
    dashboard: {
      kicker: 'విశ్లేషణ సారాంశం',
      heading: 'భద్రతా డ్యాష్‌బోర్డ్',
      subtitle: 'మీ డేటాబేస్ రికార్డుల నుండి రూపొందించిన చార్టులు మరియు గణాంకాలు.',
      refresh: 'రిఫ్రెష్',
      newScan: 'కొత్త URL స్కాన్',
      noScansTitle: 'ఇంకా URL లు స్కాన్ చేయలేదు',
      noScansDesc: 'చార్టులను చూడటానికి URL స్కానర్‌లో మీ మొదటి స్కాన్ చేయండి.',
      firstScanBtn: 'మొదటి URL స్కాన్ చేయండి',
    },
    history: {
      kicker: 'ఆడిట్ లాగ్',
      heading: 'స్కాన్ చరిత్ర',
      subtitle: 'ప్రతి స్కాన్ చేసిన URL ను వెతకండి, ఫిల్టర్ చేయండి మరియు ఎగుమతి చేయండి.',
      exportCsv: 'CSV ఎగుమతి',
      searchPlaceholder: 'URL లేదా డొమైన్ ద్వారా వెతకండి...',
    },
    about: {
      kicker: 'PhishDetect గురించి',
      heading: 'ఫిషింగ్ URL గుర్తింపును అర్థం చేసుకోవడం',
      intro:
        'ఫిషింగ్ దాడులు నకిలీ వెబ్ లింక్‌ల ద్వారా పాస్‌వర్డ్‌లు మరియు బ్యాంకింగ్ వివరాలను దొంగిలిస్తాయి. క్లిక్ చేసే ముందు URL లక్షణాలను తనిఖీ చేయడంలో PhishDetect సహాయపడుతుంది.',
      whyTitle: 'ఫిషింగ్ గుర్తింపు ఎందుకు ముఖ్యం',
      howMlTitle: 'మెషిన్ లెర్నింగ్ ఎలా సహాయపడుతుంది',
      caption:
        'చిత్రం 1: పేజీ తెరవకముందే అనుమానాస్పద URL నమూనాలను గుర్తించి PhishDetect మిమ్మల్ని రక్షిస్తుంది.',
      evalTitle: 'మోడల్ మూల్యాంకన సారాంశం',
      marketTitle: 'మార్కెట్‌కు PhishDetect ఎందుకు ముఖ్యం',
      limitationsTitle: 'సిస్టమ్ పరిమితులు',
    },
    contact: {
      kicker: 'సంప్రదించండి',
      heading: 'మమ్మల్ని సంప్రదించండి',
      subtitle: 'PhishDetect లేదా ML మోడల్ గురించి ప్రశ్నలు ఉంటే క్రింద సందేశం పంపండి.',
      yourName: 'మీ పేరు',
      email: 'ఇమెయిల్ చిరునామా',
      subject: 'విషయం',
      message: 'సందేశం',
      sendBtn: 'సందేశం పంపండి',
    },
    footer: {
      description:
        'MERN స్టాక్ మరియు మెషిన్ లెర్నింగ్ ఆధారంగా రూపొందించిన ఫిషింగ్ URL స్క్రీనింగ్ సిస్టమ్.',
      navigation: 'నావిగేషన్',
      disclaimer:
        'PhishDetect మెషిన్ లెర్నింగ్ ఆధారంగా ఆటోమేటెడ్ URL తనిఖీని అందిస్తుంది. దీని అంచనాలు వెబ్‌సైట్ భద్రతకు హామీ కావు.',
      copyright: 'PhishDetect. విద్యాపరమైన సైబర్ భద్రత & ML ప్రాజెక్ట్.',
    },
    profile: {
      kicker: 'ఖాతా & భద్రత',
      heading: 'మీ ప్రొఫైల్',
      subtitle: 'మీ వ్యక్తిగత వివరాలు, పాస్‌వర్డ్ మరియు సెక్యూరిటీ PIN ను నిర్వహించండి.',
      memberSince: 'చేరిన తేదీ',
      detailsTitle: 'ప్రొఫైల్ వివరాలు',
      detailsSubtitle: 'మీ పేరు, సంస్థ, పాత్ర మరియు బయోను అప్‌డేట్ చేసుకోండి.',
      fullName: 'పూర్తి పేరు',
      emailReadonly: 'ఇమెయిల్ చిరునామా (మార్చలేరు)',
      organization: 'సంస్థ లేదా విశ్వవిద్యాలయం',
      organizationPlaceholder: 'ఉదా: సైబర్ సెక్యూరిటీ ల్యాబ్ లేదా కాలేజ్ పేరు',
      jobRole: 'పాత్ర లేదా హోదా',
      jobRolePlaceholder: 'ఉదా: సెక్యూరిటీ అనలిస్ట్ లేదా విద్యార్థి',
      bio: 'చిన్న బయో',
      bioPlaceholder: 'మీ పని లేదా ఆసక్తుల గురించి రాయండి...',
      saveProfileBtn: 'ప్రొఫైల్ సేవ్ చేయండి',
      saving: 'సేవ్ అవుతోంది...',
      passwordTitle: 'పాస్‌వర్డ్ మార్చండి',
      passwordSubtitle: 'పాస్‌వర్డ్ మార్చినప్పుడు ఇతర సెషన్లు సైన్ అవుట్ అవుతాయి.',
      currentPassword: 'ప్రస్తుత పాస్‌వర్డ్',
      newPassword: 'కొత్త పాస్‌వర్డ్',
      confirmNewPassword: 'కొత్త పాస్‌వర్డ్ నిర్ధారించండి',
      updatePasswordBtn: 'పాస్‌వర్డ్ అప్‌డేట్ చేయండి',
      pinTitle: 'సెక్యూరిటీ PIN మార్చండి',
      pinSubtitle: 'సైన్ ఇన్ లేదా లాక్ తర్వాత PhishDetect అన్‌లాక్ చేయడానికి 4–6 అంకెల PIN.',
      currentPin: 'ప్రస్తుత PIN',
      newPin: 'కొత్త PIN (4–6 అంకెలు)',
      confirmNewPin: 'కొత్త PIN నిర్ధారించండి',
      updatePinBtn: 'సెక్యూరిటీ PIN అప్‌డేట్ చేయండి',
    },
  },
  es: {
    nav: {
      home: 'Inicio',
      scanner: 'Escáner URL',
      dashboard: 'Panel',
      history: 'Historial',
      about: 'Acerca de',
      contact: 'Contacto',
      profile: 'Perfil',
      lock: 'Bloquear',
      signOut: 'Salir',
      language: 'Idioma',
    },
    marquee:
      '¡Mantente alerta! Nunca confíes en enlaces desconocidos.   ·   Analiza URLs sospechosas con PhishDetect antes de hacer clic.   ·   Revisa dominios, HTTPS y subdominios inesperados.',
    hero: {
      kicker: 'Análisis de URL con Aprendizaje Automático',
      heading1: 'No Confíes en Cada Enlace.',
      heading2: 'Detecta Antes de Hacer Clic.',
      description:
        'Protege tu experiencia digital con análisis inteligente de URLs de phishing impulsado por Machine Learning.',
      startScanning: 'Iniciar Escaneo',
      exploreFeatures: 'Explorar Funciones',
    },
    stats: {
      heading: 'Estadísticas en Vivo',
      subtitle: 'Totales en tiempo real calculados desde tus registros guardados.',
      openDashboard: 'Abrir Panel',
      totalScanned: 'URLs Escaneadas',
      phishingDetected: 'Posible Phishing',
      legitimate: 'Posiblemente Legítimas',
      totalPredictions: 'Predicciones del Modelo',
    },
    features: {
      heading: 'Capacidades Principales',
      subtitle: 'Haz clic en cualquier función para ver cómo PhishDetect analiza cada enlace.',
      clickHint: 'Clic para más información',
      closeModal: 'Cerrar detalles',
      howItWorksLabel: 'Cómo funciona en PhishDetect',
      keyHighlightsLabel: 'Puntos clave',
    },
    workflow: {
      heading: 'Cómo Funciona',
      subtitle: 'Cada URL sigue un flujo de análisis de cinco pasos.',
      asideTitle: '¿Recibiste un enlace inesperado de inicio de sesión o pago?',
      asideDesc:
        'Copia la dirección y analízala aquí primero. PhishDetect nunca abre ni visita el sitio.',
      openScanner: 'Abrir Escáner',
    },
    auth: {
      protectedTitle: 'Acceso Protegido',
      protectedDesc:
        'Verifica tus credenciales y tu PIN personal antes de ingresar a PhishDetect.',
      saltedHashing: 'Hashing con sal de clave y PIN',
      oneTimeRecovery: 'Código de un solo uso',
      signIn: 'Iniciar Sesión',
      register: 'Registrarse',
      welcomeBack: 'Bienvenido de nuevo',
      signInSubtitle: 'Ingresa correo y contraseña, luego verifica tu PIN de seguridad.',
      createAccountTitle: 'Crear cuenta segura',
      createAccountSubtitle: 'Configura una contraseña segura y un PIN de 4–6 dígitos.',
      fullName: 'Nombre completo',
      enterYourName: 'Ingresa tu nombre',
      emailAddress: 'Correo electrónico',
      password: 'Contraseña',
      confirmPassword: 'Confirmar contraseña',
      securityPin: 'PIN de seguridad (4–6 dígitos)',
      confirmPin: 'Confirmar PIN',
      forgotPassword: '¿Olvidaste tu contraseña?',
      continueToPin: 'Continuar al PIN',
      createAccountBtn: 'Registrarse y Crear Cuenta',
      newHere: '¿Nuevo en PhishDetect?',
      createAccountLink: 'Registrarse',
      alreadyHaveAccount: '¿Ya tienes una cuenta?',
      loginLink: 'Iniciar Sesión',
      enterPinTitle: 'Ingresa tu PIN',
      sessionLockedTitle: 'Sesión Bloqueada',
      unlockBtn: 'Desbloquear PhishDetect',
      backToSignIn: 'Volver a iniciar sesión',
      resetTitle: 'Restablecer contraseña',
      resetDesc:
        'Ingresa tu correo registrado para generar un código único de 6 dígitos válido por 10 minutos.',
      sendCodeBtn: 'Enviar Código',
      verifyResetTitle: 'Verificar y restablecer',
      updatePasswordBtn: 'Actualizar Contraseña',
    },
    scanner: {
      kicker: 'Detección con Random Forest',
      heading: 'Verificar una URL',
      subtitle:
        'Introduce una dirección web para analizar sus características e identificar patrones sospechosos.',
      inputLabel: 'Dirección web',
      scanBtn: 'Analizar URL',
      analyzing: 'Analizando...',
      tryExample: 'Prueba un ejemplo seguro (solo rellena el campo):',
      scanAnother: 'Analizar otra URL',
      viewHistory: 'Ver Historial',
    },
    dashboard: {
      kicker: 'Resumen Analítico',
      heading: 'Panel de Seguridad',
      subtitle: 'Estadísticas y gráficos generados desde tus escaneos guardados.',
      refresh: 'Actualizar',
      newScan: 'Nuevo Escaneo',
      noScansTitle: 'Aún no hay URLs escaneadas',
      noScansDesc: 'Realiza tu primer escaneo para ver gráficos y actividad.',
      firstScanBtn: 'Escanear Primera URL',
    },
    history: {
      kicker: 'Registro de Auditoría',
      heading: 'Historial de Escaneos',
      subtitle: 'Busca, filtra, ordena y exporta cada URL analizada.',
      exportCsv: 'Exportar CSV',
      searchPlaceholder: 'Buscar por URL o dominio...',
    },
    about: {
      kicker: 'Acerca de PhishDetect',
      heading: 'Comprender la Detección de Phishing',
      intro:
        'El phishing engaña a los usuarios mediante enlaces falsos para robar contraseñas o datos bancarios. PhishDetect ayuda a evaluar señales estructurales antes de hacer clic.',
      whyTitle: 'Por Qué Importa',
      howMlTitle: 'Cómo Ayuda el Machine Learning',
      caption:
        'Figura 1: PhishDetect protege contra intentos de robo de credenciales evaluando patrones sospechosos antes de abrir una página.',
      evalTitle: 'Evaluación del Modelo',
      marketTitle: 'Por Qué PhishDetect Importa en el Mercado',
      limitationsTitle: 'Limitaciones del Sistema',
    },
    contact: {
      kicker: 'Contacto',
      heading: 'Ponte en Contacto',
      subtitle: '¿Tienes preguntas o comentarios sobre PhishDetect? Envíanos un mensaje.',
      yourName: 'Tu nombre',
      email: 'Correo electrónico',
      subject: 'Asunto',
      message: 'Mensaje',
      sendBtn: 'Enviar Mensaje',
    },
    footer: {
      description:
        'Sistema de detección de phishing basado en el stack MERN y Machine Learning.',
      navigation: 'Navegación',
      disclaimer:
        'PhishDetect ofrece análisis automatizado basado en Machine Learning. Sus predicciones no garantizan la seguridad de un sitio web.',
      copyright: 'PhishDetect. Proyecto educativo de ciberseguridad y ML.',
    },
    profile: {
      kicker: 'Cuenta y Seguridad',
      heading: 'Tu Perfil',
      subtitle: 'Administra tus datos personales, contraseña y PIN de seguridad.',
      memberSince: 'Miembro desde',
      detailsTitle: 'Detalles del Perfil',
      detailsSubtitle: 'Mantén actualizado tu nombre, organización, cargo y biografía.',
      fullName: 'Nombre completo',
      emailReadonly: 'Correo electrónico (solo lectura)',
      organization: 'Organización o Universidad',
      organizationPlaceholder: 'ej., Laboratorio de Ciberseguridad',
      jobRole: 'Cargo o Rol',
      jobRolePlaceholder: 'ej., Analista de Seguridad o Estudiante',
      bio: 'Biografía breve',
      bioPlaceholder: 'Escribe una breve nota sobre tu rol...',
      saveProfileBtn: 'Guardar Cambios',
      saving: 'Guardando...',
      passwordTitle: 'Cambiar Contraseña',
      passwordSubtitle: 'Esta sesión sigue activa y las demás se cierran al actualizar.',
      currentPassword: 'Contraseña actual',
      newPassword: 'Nueva contraseña',
      confirmNewPassword: 'Confirmar nueva contraseña',
      updatePasswordBtn: 'Actualizar Contraseña',
      pinTitle: 'Cambiar PIN de Seguridad',
      pinSubtitle: 'Tu PIN de 4–6 dígitos se usa para desbloquear PhishDetect.',
      currentPin: 'PIN actual',
      newPin: 'Nuevo PIN (4–6 dígitos)',
      confirmNewPin: 'Confirmar nuevo PIN',
      updatePinBtn: 'Actualizar PIN',
    },
  },
};
