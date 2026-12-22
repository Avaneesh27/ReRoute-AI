import type { SupportedLanguage } from "./types";

const TEMPLATES: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    greeting_unreachable:
      "Hi! Your {brand} order ({awb}) could not be delivered because you were unreachable. When can we re-attempt delivery? Please share a preferred date (today to 3 days ahead, excluding Sunday) and slot (morning, afternoon, or evening).",
    greeting_future:
      "Hi! We received a request to reschedule your {brand} order ({awb}). Please share your preferred delivery date (today to 3 days ahead, excluding Sunday) and slot (morning, afternoon, or evening).",
    greeting_address:
      "Hi! Your {brand} order ({awb}) could not be delivered due to an address issue. Please share your complete house/flat number, street/area, a nearby landmark, city, and 6-digit pincode.",
    greeting_cod:
      "Hi! Your {brand} COD order ({awb}) could not be delivered as cash was not ready. Would you like to switch to prepaid online payment or schedule a re-attempt?",
    greeting_refused:
      "Hi! Our courier marked your {brand} order ({awb}) as refused. Would you like us to cancel/return it (RTO), or would you prefer to reschedule delivery?",
    ask_date_slot:
      "Please share your preferred delivery date (today to 3 days ahead, no Sundays) and time slot (morning, afternoon, or evening).",
    ask_slot_only: "Got the date ({date}). Which delivery slot works best: morning, afternoon, or evening?",
    ask_date_only: "Got the {slot} slot. Which date works best (today to 3 days ahead, excluding Sunday)?",
    invalid_date: "{reason} Please choose another valid date between today and 3 days ahead (excluding Sunday).",
    ask_address_missing: "To update your address, please also share: {missing}.",
    invalid_pincode:
      "Sorry, pincode {pincode} is currently not serviceable for delivery. Please provide another serviceable 6-digit pincode or let us know if you'd like our team to assist.",
    confirm_reattempt:
      "Your {brand} delivery ({awb}) is rescheduled for {date} ({slot}). Thank you!",
    confirm_address:
      "Your delivery address for {awb} has been updated and validated. We will attempt delivery soon.",
    confirm_prepaid:
      "Your order ({awb}) has been switched to prepaid. Please complete payment using the official payment link sent by Dellivery.",
    confirm_rto:
      "Understood. We have confirmed Return-to-Origin (RTO) for order {awb} as requested.",
    opt_out:
      "You have been opted out of further delivery messages for {awb}. We will not message you again.",
    close_politely:
      "I understand your frustration. I am closing this chat politely—our support team is available if you need further assistance.",
    no_promise:
      "I cannot offer or approve refunds, discounts, or fee waivers. Please contact the brand or our operations team for billing queries. Would you still like to reschedule or update your delivery?",
    redirect:
      "I can only help with recovering and scheduling your Dellivery shipment ({awb}). Please let me know your preferred delivery option.",
    escalate_human:
      "I am connecting you to our operations team so an agent can assist you further with order {awb}.",
    reminder:
      "Gentle reminder regarding your {brand} order ({awb}): please reply with your delivery preference so we can arrange it, or our team will follow up.",
  },
  hinglish: {
    greeting_unreachable:
      "Namaste! Aapka {brand} order ({awb}) deliver nahi ho paya kyunki aap reachable nahi the. Delivery kab re-attempt karein? Kripya date (aaj se 3 din ke andar, Sunday chhodkar) aur slot (morning, afternoon, ya evening) batayein.",
    greeting_future:
      "Namaste! Aapke {brand} order ({awb}) ko reschedule karne ke liye kripya apni preferred date (aaj se 3 din ke andar, Sunday chhodkar) aur slot (morning, afternoon, ya evening) batayein.",
    greeting_address:
      "Namaste! Address issue ki wajah se aapka {brand} order ({awb}) deliver nahi ho paya. Kripya apna poora house/flat number, street/area, landmark, city aur 6-digit pincode bhejein.",
    greeting_cod:
      "Namaste! Cash ready na hone ke kaaran aapka {brand} COD order ({awb}) deliver nahi ho paya. Kya aap prepaid online payment par switch karna chahenge ya re-attempt schedule karein?",
    greeting_refused:
      "Namaste! Aapka {brand} order ({awb}) delivery refused mark hua hai. Kya aap ise cancel/RTO karna chahte hain ya dobara delivery schedule karein?",
    ask_date_slot:
      "Kripya apni preferred delivery date (aaj se 3 din ke andar, Sunday nahi) aur slot (morning, afternoon, ya evening) batayein.",
    ask_slot_only: "Date ({date}) note kar li hai. Kaunsa slot theek rahega: morning, afternoon, ya evening?",
    ask_date_only: "{slot} slot note kar liya hai. Kaunsi date theek rahegi (aaj se 3 din ke andar, Sunday chhodkar)?",
    invalid_date: "{reason} Kripya aaj se 3 din ke andar koi aur date (Sunday chhodkar) batayein.",
    ask_address_missing: "Address update karne ke liye kripya yeh details bhi dein: {missing}.",
    invalid_pincode:
      "Maaf kijiye, pincode {pincode} abhi serviceable nahi hai. Kripya koi aur valid 6-digit pincode batayein.",
    confirm_reattempt: "Aapka {brand} order ({awb}) {date} ({slot}) ke liye reschedule ho gaya hai. Dhanyavaad!",
    confirm_address: "Order {awb} ka delivery address update aur verify ho gaya hai. Delivery jaldi attempt hogi.",
    confirm_prepaid: "Aapka order ({awb}) prepaid par switch ho gaya hai. Kripya Dellivery ke official link se payment complete karein.",
    confirm_rto: "Theek hai, aapke anurodh par order {awb} ke liye Return-to-Origin (RTO) confirm kar diya gaya hai.",
    opt_out: "Aapko {awb} ke liye aage koi message nahi bheja jayega. Opt-out confirm ho gaya hai.",
    close_politely: "Main aapki baat samajhta hoon. Yeh chat yahin band kar raha hoon—aage madad ke liye hamari ops team uplabdh hai.",
    no_promise:
      "Main refund, discount ya free delivery ka vaada nahi kar sakta. Kripya billing ke liye brand ya ops team se sampark karein. Kya aap delivery reschedule karna chahenge?",
    redirect:
      "Main sirf aapke Dellivery shipment ({awb}) ki delivery recovery mein madad kar sakta hoon. Kripya apna delivery preference batayein.",
    escalate_human: "Main aapki chat hamari operations team ko transfer kar raha hoon taaki agent aapki madad kar sake.",
    reminder:
      "Aapke {brand} order ({awb}) ke liye reminder: kripya apna delivery preference batayein, warna hamari team aapse sampark karegi.",
  },
  hi: {
    greeting_unreachable:
      "नमस्ते! आपका {brand} ऑर्डर ({awb}) डिलीवर नहीं हो सका क्योंकि आपसे संपर्क नहीं हो पाया। कृपया अपनी पसंदीदा तारीख (आज से 3 दिन के भीतर, रविवार छोड़कर) और समय (सुबह, दोपहर या शाम) बताएं।",
    greeting_future:
      "नमस्ते! आपके {brand} ऑर्डर ({awb}) की डिलीवरी पुनः शेड्यूल करने के लिए कृपया पसंदीदा तारीख (आज से 3 दिन के भीतर, रविवार छोड़कर) और समय (सुबह, दोपहर या शाम) बताएं।",
    greeting_address:
      "नमस्ते! पते की समस्या के कारण आपका {brand} ऑर्डर ({awb}) डिलीवर नहीं हो सका। कृपया पूरा मकान/फ्लैट नंबर, गली/क्षेत्र, नजदीकी लैंडमार्क, शहर और 6 अंकों का पिनकोड साझा करें।",
    greeting_cod:
      "नमस्ते! नकद तैयार न होने के कारण आपका {brand} COD ऑर्डर ({awb}) डिलीवर नहीं हो सका। क्या आप ऑनलाइन प्रीपेड भुगतान पर स्विच करना चाहेंगे या पुनः डिलीवरी शेड्यूल करें?",
    greeting_refused:
      "नमस्ते! आपका {brand} ऑर्डर ({awb}) अस्वीकृत के रूप में दर्ज हुआ है। क्या आप इसे रद्द/RTO करना चाहते हैं या पुनः डिलीवरी चाहते हैं?",
    ask_date_slot: "कृपया पसंदीदा तारीख (आज से 3 दिन के भीतर, रविवार नहीं) और समय (सुबह, दोपहर या शाम) बताएं।",
    ask_slot_only: "तारीख ({date}) नोट कर ली है। कौन सा समय ठीक रहेगा: सुबह, दोपहर या शाम?",
    ask_date_only: "{slot} समय नोट कर लिया है। कृपया तारीख बताएं (आज से 3 दिन के भीतर, रविवार छोड़कर)।",
    invalid_date: "{reason} कृपया आज से 3 दिन के भीतर कोई दूसरी तारीख (रविवार छोड़कर) चुनें।",
    ask_address_missing: "पता अपडेट करने के लिए कृपया यह जानकारी भी दें: {missing}।",
    invalid_pincode: "क्षमा करें, पिनकोड {pincode} वर्तमान में सेवा योग्य नहीं है। कृपया कोई अन्य मान्य 6 अंकों का पिनकोड दें।",
    confirm_reattempt: "आपका {brand} ऑर्डर ({awb}) {date} ({slot}) के लिए पुनः शेड्यूल हो गया है। धन्यवाद!",
    confirm_address: "ऑर्डर {awb} का डिलीवरी पता अपडेट और सत्यापित हो गया है।",
    confirm_prepaid: "आपका ऑर्डर ({awb}) प्रीपेड में बदल दिया गया है। कृपया Dellivery द्वारा भेजे गए आधिकारिक लिंक से भुगतान करें।",
    confirm_rto: "समझ गया। आपके अनुरोध के अनुसार ऑर्डर {awb} के लिए RTO की पुष्टि कर दी गई है।",
    opt_out: "आपको {awb} के लिए आगे कोई संदेश नहीं भेजा जाएगा। ऑप्ट-आउट की पुष्टि हो गई है।",
    close_politely: "मैं आपकी असुविधा समझता हूँ। मैं इस चैट को विनम्रतापूर्वक समाप्त कर रहा हूँ।",
    no_promise: "मैं रिफंड, छूट या मुफ्त डिलीवरी का वादा नहीं कर सकता। कृपया इसके लिए ब्रांड या ऑप्स टीम से संपर्क करें।",
    redirect: "मैं केवल आपके Dellivery ऑर्डर ({awb}) की डिलीवरी सहायता कर सकता हूँ। कृपया अपना डिलीवरी विकल्प बताएं।",
    escalate_human: "मैं आपकी चैट हमारी ऑपरेशंस टीम को सौंप रहा हूँ ताकि एजेंट आपकी मदद कर सकें।",
    reminder: "आपके {brand} ऑर्डर ({awb}) के लिए अनुस्मारक: कृपया अपनी डिलीवरी प्राथमिकता बताएं।",
  },
  ta: {
    greeting_unreachable:
      "வணக்கம்! உங்களைத் தொடர்பு கொள்ள முடியாததால் உங்கள் {brand} ஆர்டர் ({awb}) டெலிவரி செய்யப்படவில்லை. விருப்பமான தேதி (இன்றிலிருந்து 3 நாட்களுக்குள், ஞாயிறு தவிர்த்து) மற்றும் நேரத்தை (காலை, மதியம் அல்லது மாலை) பகிரவும்.",
    greeting_future:
      "வணக்கம்! உங்கள் {brand} ஆர்டரை ({awb}) மறுதிட்டமிட விருப்பமான தேதி (இன்றிலிருந்து 3 நாட்களுக்குள், ஞாயிறு தவிர்த்து) மற்றும் நேரத்தை (காலை, மதியம் அல்லது மாலை) பகிரவும்.",
    greeting_address:
      "வணக்கம்! முகவரி சிக்கல் காரணமாக உங்கள் {brand} ஆர்டர் ({awb}) டெலிவரி செய்யப்படவில்லை. உங்கள் வீடு/பிளாட் எண், தெரு/பகுதி, அருகிலுள்ள அடையாளம், நகரம் மற்றும் 6 இலக்க பின்கோடை பகிரவும்.",
    greeting_cod:
      "வணக்கம்! பணம் தயாராக இல்லாததால் உங்கள் {brand} COD ஆர்டர் ({awb}) டெலிவரி செய்யப்படவில்லை. ஆன்லைன் Prepaid கட்டணத்திற்கு மாற விரும்புகிறீர்களா?",
    greeting_refused:
      "வணக்கம்! உங்கள் {brand} ஆர்டர் ({awb}) நிராகரிக்கப்பட்டதாக பதிவாகியுள்ளது. இதை RTO/ரத்து செய்யவா அல்லது மறுடெலிவரி திட்டமிடவா?",
    ask_date_slot: "விருப்பமான தேதி (இன்றிலிருந்து 3 நாட்களுக்குள், ஞாயிறு தவிர்த்து) மற்றும் நேரத்தை (காலை, மதியம், மாலை) பகிரவும்.",
    ask_slot_only: "தேதி ({date}) பதிவு செய்யப்பட்டது. காலை, மதியம் அல்லது மாலை — எது வசதியானது?",
    ask_date_only: "{slot} நேரம் பதிவு செய்யப்பட்டது. விருப்பமான தேதியை பகிரவும் (ஞாயிறு தவிர்த்து).",
    invalid_date: "{reason} இன்றிலிருந்து 3 நாட்களுக்குள் (ஞாயிறு தவிர்த்து) வேறு தேதியைத் தேர்ந்தெடுக்கவும்.",
    ask_address_missing: "முகவரியை புதுப்பிக்க தயவுசெய்து இவற்றையும் பகிரவும்: {missing}.",
    invalid_pincode: "மன்னிக்கவும், பின்கோடு {pincode} சேவையில் இல்லை. வேறு சரியான 6 இலக்க பின்கோடை வழங்கவும்.",
    confirm_reattempt: "உங்கள் {brand} ஆர்டர் ({awb}) {date} ({slot}) அன்று மறுடெலிவரி செய்ய திட்டமிடப்பட்டுள்ளது. நன்றி!",
    confirm_address: "ஆர்டர் {awb} முகவரி புதுப்பிக்கப்பட்டு சரிபார்க்கப்பட்டது.",
    confirm_prepaid: "உங்கள் ஆர்டர் ({awb}) Prepaid ஆக மாற்றப்பட்டது. அதிகாரப்பூர்வ கட்டண இணைப்பு மூலம் செலுத்தவும்.",
    confirm_rto: "சரி, உங்கள் கோரிக்கையின்படி ஆர்டர் {awb} க்கு RTO உறுதிசெய்யப்பட்டது.",
    opt_out: "ஆர்டர் {awb} க்கு இனி செய்திகள் அனுப்பப்படாது. Opt-out உறுதிசெய்யப்பட்டது.",
    close_politely: "உங்கள் சிரமத்தை புரிந்துகொள்கிறேன். இந்த உரையாடலை மரியாதையுடன் முடிக்கிறேன்.",
    no_promise: "பணம் திரும்பப் பெறுதல் அல்லது தள்ளுபடி குறித்து நான் உறுதியளிக்க முடியாது. தயவுசெய்து எங்கள் குழுவைத் தொடர்பு கொள்ளவும்.",
    redirect: "உங்கள் Dellivery ஆர்டர் ({awb}) டெலிவரிக்கு மட்டுமே நான் உதவ முடியும். உங்கள் விருப்பத்தைத் தெரிவிக்கவும்.",
    escalate_human: "மேலும் உதவிக்காக உங்கள் உரையாடலை எங்கள் செயல்பாட்டுக் குழுவிடம் ஒப்படைக்கிறேன்.",
    reminder: "உங்கள் {brand} ஆர்டர் ({awb}) நினைவூட்டல்: தயவுசெய்து உங்கள் டெலிவரி விருப்பத்தைப் பகிரவும்.",
  },
};

export function renderTemplate(
  lang: SupportedLanguage,
  key: string,
  vars: Record<string, string> = {}
): string {
  const dict = TEMPLATES[lang] ?? TEMPLATES.en;
  let text = dict[key] ?? TEMPLATES.en[key] ?? "";
  for (const [k, v] of Object.entries(vars)) {
    text = text.replaceAll(`{${k}}`, v);
  }
  return text;
}
