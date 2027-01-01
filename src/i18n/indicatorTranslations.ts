import type { LanguageCode } from './translations.ts';
import type { PredictionLabel, RiskLevel } from '../../shared/types.ts';

const LABEL_MAP: Record<LanguageCode, Record<PredictionLabel, string>> = {
  en: {
    'Potentially Legitimate': 'Potentially Legitimate',
    'Potentially Phishing': 'Potentially Phishing',
  },
  hi: {
    'Potentially Legitimate': 'संभावित सुरक्षित',
    'Potentially Phishing': 'संभावित फ़िशिंग',
  },
  te: {
    'Potentially Legitimate': 'సాధారణ/సురక్షితమైనవి',
    'Potentially Phishing': 'అనుమానిత ఫిషింగ్',
  },
  es: {
    'Potentially Legitimate': 'Posiblemente Legítima',
    'Potentially Phishing': 'Posible Phishing',
  },
};

const RISK_MAP: Record<LanguageCode, Record<RiskLevel, string>> = {
  en: {
    'Low Risk': 'Low Risk',
    'Moderate Risk': 'Moderate Risk',
    'High Risk': 'High Risk',
  },
  hi: {
    'Low Risk': 'कम जोखिम',
    'Moderate Risk': 'मध्यम जोखिम',
    'High Risk': 'उच्च जोखिम',
  },
  te: {
    'Low Risk': 'తక్కువ ప్రమాదం',
    'Moderate Risk': 'మధ్యస్థ ప్రమాదం',
    'High Risk': 'అధిక ప్రమాదం',
  },
  es: {
    'Low Risk': 'Riesgo Bajo',
    'Moderate Risk': 'Riesgo Moderado',
    'High Risk': 'Riesgo Alto',
  },
};

const INDICATOR_EXACT_MAP: Record<LanguageCode, Record<string, string>> = {
  en: {},
  hi: {
    'The URL uses a raw IP address instead of a standard domain name.':
      'इस URL में सामान्य डोमेन नाम के बजाय सीधे IP पते का उपयोग किया गया है।',
    'The URL does not use HTTPS encryption.':
      'यह URL HTTPS एन्क्रिप्शन का उपयोग नहीं करता है।',
    'The URL contains an "@" symbol, which can obscure the true destination host.':
      'URL में "@" चिह्न है, जो वास्तविक वेबसाइट पते को छुपा सकता है।',
    'The URL uses a known link-shortening service that hides the final destination.':
      'यह URL एक लिंक-शॉर्टनिंग सेवा का उपयोग करता है जो अंतिम गंतव्य को छुपाती है।',
    'The domain uses punycode encoding (often used for lookalike character attacks).':
      'डोमेन में punycode एन्कोडिंग का उपयोग हुआ है (जो नकली अक्षरों के हमले में दिख सकता है)।',
    'The domain uses a top-level domain frequently abused in phishing campaigns.':
      'यह डोमेन ऐसे शीर्ष-स्तरीय एक्सटेंशन का उपयोग करता है जिसका फ़िशिंग में अक्सर दुरुपयोग होता है।',
    'The URL specifies a non-standard network port.':
      'इस URL में गैर-मानक नेटवर्क पोर्ट निर्दिष्ट है।',
    'The path contains unexpected double slashes ("//"), a common redirect pattern.':
      'URL पथ में अतिरिक्त डबल स्लैश ("//") है, जो रीडायरेक्ट पैटर्न हो सकता है।',
    'The URL uses HTTPS and a standard domain structure without major suspicious indicators.':
      'यह URL HTTPS और सामान्य डोमेन संरचना का उपयोग करता है तथा इसमें बड़े संदिग्ध संकेत नहीं मिले।',
    'No major phishing-style structural patterns were detected, though manual caution is always recommended.':
      'कोई बड़े फ़िशिंग पैटर्न नहीं मिले, लेकिन हमेशा सावधानी बरतने की सलाह दी जाती है।',
  },
  te: {
    'The URL uses a raw IP address instead of a standard domain name.':
      'ఈ URL సాధారణ డొమైన్ పేరు బదులుగా నేరుగా IP చిరునామాను ఉపయోగిస్తోంది.',
    'The URL does not use HTTPS encryption.':
      'ఈ URL HTTPS ఎన్‌క్రిప్షన్‌ను ఉపయోగించడం లేదు.',
    'The URL contains an "@" symbol, which can obscure the true destination host.':
      'URL లో "@" గుర్తు ఉంది, ఇది అసలు వెబ్‌సైట్‌ను దాచవచ్చు.',
    'The URL uses a known link-shortening service that hides the final destination.':
      'ఈ URL తుది గమ్యాన్ని దాచే లింక్-షార్టెనింగ్ సేవను ఉపయోగిస్తోంది.',
    'The domain uses punycode encoding (often used for lookalike character attacks).':
      'డొమైన్ punycode ఎన్‌కోడింగ్‌ను ఉపయోగిస్తోంది (నకిలీ అక్షరాల దాడులలో కనిపిస్తుంది).',
    'The domain uses a top-level domain frequently abused in phishing campaigns.':
      'ఈ డొమైన్ ఫిషింగ్‌లో తరచుగా దుర్వినియోగం చేయబడే TLD ని ఉపయోగిస్తోంది.',
    'The URL specifies a non-standard network port.':
      'ఈ URL అసాధారణ నెట్‌వర్క్ పోర్ట్‌ను కలిగి ఉంది.',
    'The path contains unexpected double slashes ("//"), a common redirect pattern.':
      'URL మార్గంలో "//" ఉంది, ఇది రీడైరెక్ట్ నమూనా కావచ్చు.',
    'The URL uses HTTPS and a standard domain structure without major suspicious indicators.':
      'ఈ URL HTTPS మరియు సాధారణ డొమైన్ నిర్మాణాన్ని ఉపయోగిస్తోంది.',
    'No major phishing-style structural patterns were detected, though manual caution is always recommended.':
      'ప్రధాన ఫిషింగ్ నమూనాలు ఏవీ కనుగొనబడలేదు, అయినప్పటికీ జాగ్రత్త అవసరం.',
  },
  es: {
    'The URL uses a raw IP address instead of a standard domain name.':
      'La URL usa una dirección IP directa en lugar de un nombre de dominio estándar.',
    'The URL does not use HTTPS encryption.':
      'La URL no utiliza cifrado HTTPS.',
    'The URL contains an "@" symbol, which can obscure the true destination host.':
      'La URL contiene el símbolo "@", lo que puede ocultar el destino real.',
    'The URL uses a known link-shortening service that hides the final destination.':
      'La URL utiliza un acortador de enlaces que oculta el destino final.',
    'The domain uses punycode encoding (often used for lookalike character attacks).':
      'El dominio usa codificación punycode (frecuente en ataques con caracteres similares).',
    'The domain uses a top-level domain frequently abused in phishing campaigns.':
      'El dominio utiliza una extensión frecuentemente abusada en campañas de phishing.',
    'The URL specifies a non-standard network port.':
      'La URL especifica un puerto de red no estándar.',
    'The path contains unexpected double slashes ("//"), a common redirect pattern.':
      'La ruta contiene dobles barras ("//"), un patrón común de redirección.',
    'The URL uses HTTPS and a standard domain structure without major suspicious indicators.':
      'La URL usa HTTPS y una estructura estándar sin indicadores sospechosos graves.',
    'No major phishing-style structural patterns were detected, though manual caution is always recommended.':
      'No se detectaron patrones principales de phishing, aunque siempre se recomienda precaución.',
  },
};

export function translatePredictionLabel(language: LanguageCode, label: PredictionLabel): string {
  return LABEL_MAP[language]?.[label] ?? label;
}

export function translateRiskLevel(language: LanguageCode, risk: RiskLevel): string {
  return RISK_MAP[language]?.[risk] ?? risk;
}

export function translateIndicator(language: LanguageCode, text: string): string {
  if (language === 'en') return text;
  const exact = INDICATOR_EXACT_MAP[language]?.[text];
  if (exact) return exact;

  // Dynamic pattern translations for common count-based indicators
  if (/subdomains detected/i.test(text)) {
    const match = text.match(/(\d+)/);
    const n = match ? match[1] : '';
    if (language === 'hi') return `कई सबडोमेन (${n}) पाए गए, जो किसी ब्रांड की नकल कर सकते हैं।`;
    if (language === 'te') return `అనేక సబ్‌డొమైన్లు (${n}) గుర్తించబడ్డాయి.`;
    if (language === 'es') return `Se detectaron múltiples subdominios (${n}).`;
  }
  if (/suspicious keyword/i.test(text)) {
    const match = text.match(/(\d+)/);
    const n = match ? match[1] : '';
    if (language === 'hi') return `URL में संदिग्ध सुरक्षा शब्द (${n}) पाए गए।`;
    if (language === 'te') return `URL లో అనుమానాస్పద పదాలు (${n}) గుర్తించబడ్డాయి.`;
    if (language === 'es') return `La URL contiene palabras clave sospechosas (${n}).`;
  }
  if (/unusually long/i.test(text)) {
    const match = text.match(/(\d+)/);
    const n = match ? match[1] : '';
    if (language === 'hi') return `URL असामान्य रूप से लंबा है (${n} अक्षर)।`;
    if (language === 'te') return `URL చాలా పొడవుగా ఉంది (${n} అక్షరాలు).`;
    if (language === 'es') return `La URL es inusualmente larga (${n} caracteres).`;
  }
  if (/hyphen/i.test(text)) {
    if (language === 'hi') return `URL में कई हाइफ़न (-) मौजूद हैं।`;
    if (language === 'te') return `URL లో ఎక్కువ హైఫన్లు (-) ఉన్నాయి.`;
    if (language === 'es') return `La URL contiene varios guiones (-).`;
  }
  if (/high entropy|random-looking/i.test(text)) {
    if (language === 'hi') return `डोमेन नाम यादृच्छिक या जटिल दिखाई देता है (उच्च एन्ट्रॉपी)।`;
    if (language === 'te') return `డొమైన్ పేరు యాదృచ్ఛికంగా కనిపిస్తోంది (అధిక ఎంట్రోపీ).`;
    if (language === 'es') return `El dominio parece aleatorio (alta entropía).`;
  }

  return text;
}
