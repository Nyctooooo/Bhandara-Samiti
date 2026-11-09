export type Locale = "en" | "hi";
export const LOCALE_COOKIE = "lang";
export const LOCALES: { id: Locale; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "hi", label: "हिं", name: "हिंदी" },
];

export function normalizeLocale(value: string | undefined | null): Locale {
  return value === "hi" ? "hi" : "en";
}

/**
 * Public interface copy in Hindi. Keys are the English source strings, so an
 * untranslated string falls back to English rather than breaking the page.
 */
const hindi: Record<string, string> = {
  "Skip to content": "मुख्य सामग्री पर जाएँ",
  "Find food": "खाना खोजें",
  "Map view": "नक़्शा देखें",
  "Regular places": "नियमित जगहें",
  About: "हमारे बारे में",
  "Alerts +": "अलर्ट +",
  "Contribute →": "योगदान दें →",
  "My workspace": "मेरा कार्यक्षेत्र",
  Contact: "संपर्क",
  Menu: "मेन्यू",
  "Main navigation": "मुख्य नेविगेशन",
  "Mobile navigation": "मोबाइल नेविगेशन",
  "Footer navigation": "फ़ुटर नेविगेशन",
  Language: "भाषा",

  "COME HUNGRY. LEAVE CONNECTED.": "भूखे आइए। जुड़कर जाइए।",
  "GOOD FOOD. GOOD NEIGHBOURS.": "अच्छा खाना। अच्छे पड़ोसी।",
  "A shared meal brings us closer. Help someone find their place at the table.":
    "साझा भोजन हमें करीब लाता है। किसी को उसकी जगह दिलाने में मदद करें।",
  "EVERYONE IS WELCOME.": "सबका स्वागत है।",
  DISCOVER: "खोजें",
  CONTRIBUTE: "योगदान",
  INFO: "जानकारी",
  Privacy: "गोपनीयता",
  Terms: "नियम",
  Guidelines: "दिशानिर्देश",
  "ONE TABLE. MANY PLATES.": "एक मेज़। कई थालियाँ।",
  "COME HUNGRY.": "भूखे आइए।",
  "Find your next community meal. No account needed to browse.":
    "अपना अगला सामुदायिक भोजन खोजें। देखने के लिए खाते की ज़रूरत नहीं।",
  "Find food in Delhi →": "दिल्ली में खाना खोजें →",
  "Pause decorative motion": "सजावटी गति रोकें",
  "Play decorative motion": "सजावटी गति चलाएँ",

  "FREE & LOW-COST. IN DELHI.": "मुफ़्त और कम दाम। दिल्ली में।",
  "Find free and low-cost community meals across Delhi. Check the address and serving details before you go.":
    "दिल्ली भर में मुफ़्त और कम दाम के सामुदायिक भोजन खोजें। जाने से पहले पता और परोसने का समय देखें।",
  "Find food →": "खाना खोजें →",
  "Choose campus / area": "इलाक़ा चुनें",
  "NO ACCOUNT NEEDED TO EAT. NO ONE LEFT OUT.": "खाने के लिए खाता नहीं चाहिए। कोई छूटे नहीं।",

  "WHAT’S SERVING?": "आज क्या परोसा जा रहा है?",
  "DISCOVER / DELHI": "खोजें / दिल्ली",
  "All Delhi": "पूरी दिल्ली",
  "Find free and low-cost community meals across Delhi by venue or locality. Check the written address before visiting.":
    "दिल्ली भर में मुफ़्त और कम दाम के सामुदायिक भोजन जगह या इलाक़े से खोजें। जाने से पहले लिखा पता देखें।",
  Search: "खोजें",
  "Venue, locality or city": "जगह, इलाक़ा या शहर",
  "Area / neighbourhood": "इलाक़ा",
  "Shows only meals whose written address is in this area. Clear it to see all of Delhi.":
    "सिर्फ़ वही भोजन दिखाता है जिनका लिखा पता इस इलाक़े में है। पूरी दिल्ली देखने के लिए इसे हटाएँ।",
  When: "कब",
  Category: "श्रेणी",
  Date: "तारीख़",
  "All meals": "सभी भोजन",
  "Serving now": "अभी परोसा जा रहा",
  "Starting soon": "जल्द शुरू",
  Today: "आज",
  Upcoming: "आने वाले",
  "Browse addresses →": "पते देखें →",
  "List view →": "सूची देखें →",
  "Serving now includes meals scheduled for this IST time. Confirmed now means a recent on-site confirmation; Scheduled now is not live verification.":
    "‘अभी परोसा जा रहा’ में इस भारतीय समय के अनुसार निर्धारित भोजन हैं। ‘अभी पुष्ट’ का अर्थ है हाल की मौके पर पुष्टि; ‘अभी निर्धारित’ जीवंत सत्यापन नहीं है।",
  "No meals match just yet.": "अभी कोई भोजन नहीं मिला।",
  "The table is being set.": "मेज़ सज रही है।",
  "No meals match these filters. Try All Delhi or another time.":
    "इन फ़िल्टरों से कोई भोजन नहीं मिला। पूरी दिल्ली या दूसरा समय देखें।",
  "Meal listings are temporarily unavailable. Please check back shortly.":
    "भोजन सूची फ़िलहाल उपलब्ध नहीं है। कृपया थोड़ी देर बाद देखें।",
  "Clear filters →": "फ़िल्टर हटाएँ →",
  "Try again →": "फिर कोशिश करें →",
  "See all Delhi meals →": "दिल्ली के सभी भोजन देखें →",
  "Addresses and serving times are listed information, not on-site verification. Confirm details before travelling.":
    "पते और परोसने का समय सूचीबद्ध जानकारी हैं, मौके पर सत्यापन नहीं। जाने से पहले पुष्टि करें।",

  "PRICE /": "दाम /",
  "Check access details before visiting": "जाने से पहले पहुँच की जानकारी देखें",
  "View address & details →": "पता और जानकारी देखें →",
  "Scheduled today": "आज निर्धारित",
  "Scheduled now": "अभी निर्धारित",
  "Confirmed now": "अभी पुष्ट",
  Ended: "समाप्त",
  "Serving time not verified": "परोसने का समय अप्रमाणित",
  "Recurring schedule — exact days not verified": "नियमित समय — सटीक दिन अप्रमाणित",
  "SCHEDULE LISTED · LIVE SERVING NOT CONFIRMED": "समय सूचीबद्ध · अभी परोसने की पुष्टि नहीं",
  "SCHEDULE DETAILS UNVERIFIED · LIVE SERVING NOT CONFIRMED": "समय अप्रमाणित · अभी परोसने की पुष्टि नहीं",
  "LAST CONFIRMED": "अंतिम पुष्टि",
  "Regular service": "नियमित सेवा",

  "Showing {shown} of {total} meals.": "{total} में से {shown} भोजन दिख रहे हैं।",
  "Showing all {total} meals.": "सभी {total} भोजन दिख रहे हैं।",
  "Showing all {total} meal.": "सभी {total} भोजन दिख रहा है।",
  "Load {step} more →": "{step} और देखें →",
  "Show all {total} →": "सभी {total} देखें →",

  Price: "दाम",
  Where: "कहाँ",
  "What to expect": "क्या मिलेगा",
  Access: "पहुँच",
  Organizer: "आयोजक",
  "Latest confirmation": "अंतिम पुष्टि",
  "No recent serving confirmation.": "हाल की कोई पुष्टि नहीं।",
  "Source note (recorded from the original dataset):": "स्रोत टिप्पणी (मूल डेटासेट से):",
  "Please respect the host, avoid food waste and follow the serving queue.":
    "मेज़बान का सम्मान करें, खाना बर्बाद न करें और कतार में लगें।",
  "Back to meal listings": "भोजन सूची पर वापस",
  "Find the written address": "लिखा हुआ पता देखें",
  "Search address on Google Maps ↗": "Google Maps पर पता खोजें ↗",
  "This opens an address search, not a verified serving-point pin. Confirm the venue before travelling.":
    "यह पता खोज खोलता है, कोई सत्यापित पिन नहीं। जाने से पहले जगह की पुष्टि करें।",
  "The available address is too broad for a reliable map search. Use the locality above and confirm the location with the host before travelling.":
    "उपलब्ध पता भरोसेमंद नक़्शा खोज के लिए बहुत व्यापक है। ऊपर दिया इलाक़ा इस्तेमाल करें और जाने से पहले मेज़बान से पुष्टि करें।",
  Share: "साझा करें",
  "Share this table": "यह मेज़ साझा करें",
  "Report incorrect information": "ग़लत जानकारी बताएँ",
  "PLAN YOUR VISIT.": "अपनी यात्रा की योजना बनाएँ।",
  "CHECK THE DETAILS.": "जानकारी जाँचें।",
  "A PLACE AT THE TABLE": "मेज़ पर एक जगह",

  "FIND THE ADDRESS.": "पता खोजें।",
  "DELHI / MEAL ADDRESSES": "दिल्ली / भोजन के पते",
  "01 / REGULAR PLACES": "01 / नियमित जगहें",
  "SOME TABLES OPEN EVERY DAY.": "कुछ मेज़ें रोज़ खुलती हैं।",
  "Find recurring langar and regular community meals. Check today’s schedule before you go.":
    "नियमित लंगर और सामुदायिक भोजन खोजें। जाने से पहले आज का समय देखें।",
  "Explore regular places →": "नियमित जगहें देखें →",
  "02 / SAMITI ALERTS": "02 / समिति अलर्ट",
  "GOOD FOOD. GREAT TIMING.": "अच्छा खाना। सही समय।",
  "Follow your area. Get a heads-up when food is serving nearby.":
    "अपने इलाक़े को फ़ॉलो करें। पास में खाना परोसते समय सूचना पाएँ।",
  "FOLLOW YOUR AREA": "अपना इलाक़ा फ़ॉलो करें",
  "New approved listings.": "नई स्वीकृत सूचियाँ।",
  "Fresh serving confirmations.": "ताज़ा परोसने की पुष्टियाँ।",
  "CHECK THE LISTING BEFORE YOU GO.": "जाने से पहले सूची देखें।",
  "Join the alerts →": "अलर्ट से जुड़ें →",
  "SUPPORT THE CREATOR": "निर्माता का सहयोग करें",
  "ONE COFFEE. BIG THANKS.": "एक कॉफ़ी। बड़ा धन्यवाद।",
  "Enjoy using Bhandara Samiti? Buy me a coffee to support the work behind the site.":
    "भंडारा समिति उपयोगी लगी? साइट के पीछे के काम में सहयोग के लिए एक कॉफ़ी दें।",
  "Buy me a coffee →": "एक कॉफ़ी दें →",
  "Creator support will open soon.": "सहयोग जल्द शुरू होगा।",
  "Totally optional. Finding food here stays free.":
    "पूरी तरह वैकल्पिक। यहाँ खाना खोजना मुफ़्त रहेगा।",
  "DELHI / ONE TABLE. EVERYONE WELCOME.": "दिल्ली / एक मेज़। सबका स्वागत।",
  "DELHI / COME HUNGRY. EVERYONE IS WELCOME.":
    "दिल्ली / भूखे आइए। सबका स्वागत है।",
  "Marker size is the number of meals serving that neighbourhood. A lime ring means at least one is serving right now.":
    "चिह्न का आकार उस इलाक़े में भोजन की संख्या है। हरे घेरे का अर्थ है कि अभी कम से कम एक परोसा जा रहा है।",
  "Meals listed in this neighbourhood. Check the written address before travelling.":
    "इस इलाक़े में सूचीबद्ध भोजन। जाने से पहले लिखा पता देखें।",
  "Filter the list to {area} →": "सूची को {area} तक सीमित करें →",
  Close: "बंद करें",
  "Share this table ↗": "यह मेज़ साझा करें ↗",
  "Map tiles are unavailable. The neighbourhood list below remains usable.":
    "नक़्शा उपलब्ध नहीं है। नीचे दी इलाक़ों की सूची काम करेगी।",
  "The interactive map is unavailable. Use the neighbourhood list below.":
    "इंटरैक्टिव नक़्शा उपलब्ध नहीं है। नीचे दी इलाक़ों की सूची देखें।",
  "Link copied.": "लिंक कॉपी हो गया।",
  "Copy the link from your address bar to share.":
    "साझा करने के लिए पता बार से लिंक कॉपी करें।",
  "Browse approved free and low-cost meals by their written venue and address. Exact map pins are unavailable until locations are verified.":
    "स्वीकृत मुफ़्त और कम दाम के भोजन लिखी जगह और पते से देखें। जगह सत्यापित होने तक सटीक नक़्शा पिन उपलब्ध नहीं।",
  "Every approved meal written in {area}. Clear the area filter to browse all of Delhi.":
    "{area} में लिखा हर स्वीकृत भोजन। पूरी दिल्ली देखने के लिए इलाक़ा फ़िल्टर हटाएँ।",
  "Each marker is a neighbourhood, not a venue pin. It shows how many meals serve an area — check the written address on each listing before travelling.":
    "हर चिह्न एक इलाक़ा है, कोई जगह-पिन नहीं। यह दिखाता है कि किसी इलाक़े में कितने भोजन हैं — जाने से पहले हर सूची का लिखा पता देखें।",
  "Street tiles are not configured; area markers remain usable on a plain background.":
    "सड़क का नक़्शा कॉन्फ़िगर नहीं है; सादे बैकग्राउंड पर इलाक़ा चिह्न काम करते हैं।",

  "TALK TO THE SAMITI": "समिति से बात करें",
  "CONTACT THE TABLE.": "मेज़ से संपर्क करें।",
  "Have a question, an idea or a community story? Leave a message for the team.":
    "कोई सवाल, सुझाव या सामुदायिक कहानी है? टीम के लिए संदेश छोड़ें।",
  "SEND A NOTE.": "संदेश भेजें।",
  "01 / YOUR MESSAGE": "01 / आपका संदेश",
  "Your name": "आपका नाम",
  Email: "ईमेल",
  Subject: "विषय",
  "Your message": "आपका संदेश",
  "Send message →": "संदेश भेजें →",
  "Message received. The Samiti will review it.":
    "संदेश मिल गया। समिति इसे देखेगी।",
  "02 / THE RIGHT PLACE": "02 / सही जगह",
  "OTHER WAYS TO REACH US.": "हमसे जुड़ने के और तरीके।",
  "REPORT A LISTING": "सूची की शिकायत करें",
  "Use “Report incorrect information” on a listing so the team can find and review the right meal quickly.":
    "किसी सूची पर ‘ग़लत जानकारी बताएँ’ चुनें, ताकि टीम सही भोजन जल्दी देख सके।",
  "CAMPUS PARTNERS": "कैंपस साझेदार",
  "Want to bring Bhandara Samiti to another campus? Tell us where and who can verify listings locally in your message.":
    "भंडारा समिति को किसी और कैंपस में लाना चाहते हैं? अपने संदेश में बताएँ कि कहाँ और कौन स्थानीय रूप से सूचियाँ सत्यापित कर सकता है।",
  "Messages and contact details are private to the moderation team.":
    "संदेश और संपर्क विवरण केवल मॉडरेशन टीम के लिए निजी हैं।",

  "WHICH TABLE?": "कौन सी मेज़?",
  "Open a listing and choose “Report incorrect information”.":
    "कोई सूची खोलें और ‘ग़लत जानकारी बताएँ’ चुनें।",
  "Find the listing →": "सूची खोजें →",
  "HELP KEEP THE MAP RIGHT": "नक़्शा सही रखने में मदद करें",
  "SOMETHING CHANGED?": "कुछ बदल गया?",
  Report: "शिकायत",
  "Submit report →": "शिकायत भेजें →",
  "Report received. The Samiti will review this listing.":
    "शिकायत मिल गई। समिति इस सूची को देखेगी।",
  "Listing reference": "सूची संदर्भ",
  Reason: "कारण",
  "What should we know?": "हमें क्या पता होना चाहिए?",
  "incorrect information": "ग़लत जानकारी",
  "incorrect date/time": "ग़लत तारीख़/समय",
  "incorrect location": "ग़लत जगह",
  duplicate: "दोहराव",
  "event cancelled": "कार्यक्रम रद्द",
  "fake listing": "फ़र्ज़ी सूची",
  "inappropriate content": "अनुचित सामग्री",
  other: "अन्य",
};

export function translate(
  locale: Locale,
  text: string,
  vars?: Record<string, string | number>,
): string {
  const template = locale === "hi" ? (hindi[text] ?? text) : text;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

export function translator(locale: Locale) {
  return (text: string, vars?: Record<string, string | number>) =>
    translate(locale, text, vars);
}
