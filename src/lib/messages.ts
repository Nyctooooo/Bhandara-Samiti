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

  /* page titles and metadata */
  "Bhandara Samiti — Free & low-cost community meals in Delhi.":
    "भंडारा समिति — दिल्ली में मुफ़्त और कम दाम के सामुदायिक भोजन।",
  "Find free and low-cost bhandaras, langar and community meals in Delhi. Check price, schedule and latest confirmation before you go.":
    "दिल्ली में मुफ़्त और कम दाम के भंडारे, लंगर और सामुदायिक भोजन खोजें। जाने से पहले दाम, समय और ताज़ा पुष्टि देखें।",
  "Free & low-cost community meals in Delhi. Check the written address, price and serving times before you go.":
    "दिल्ली में मुफ़्त और कम दाम के सामुदायिक भोजन। जाने से पहले लिखा पता, दाम और परोसने का समय देखें।",
  "About the Samiti": "समिति के बारे में",
  "Join the Samiti": "समिति से जुड़ें",
  "Community guidelines": "सामुदायिक दिशानिर्देश",
  "Terms of use": "उपयोग की शर्तें",
  "Samiti alerts": "समिति अलर्ट",
  "Report a listing": "सूची की शिकायत करें",
  "Browse meal addresses": "भोजन के पते देखें",

  /* footer and loading chrome */
  "Made for Delhi. Open to everyone.": "दिल्ली के लिए बना। सबके लिए खुला।",
  "All rights reserved.": "सर्वाधिकार सुरक्षित।",
  "Connect on LinkedIn": "लिंक्डइन पर जुड़ें",
  "(opens in a new tab)": "(नए टैब में खुलता है)",
  " (opens in a new tab)": " (नए टैब में खुलता है)",
  "We couldn’t load this right now.": "हम इसे अभी लोड नहीं कर सके।",
  "Please try again shortly. Approved listings will appear when they are available.":
    "कृपया थोड़ी देर बाद फिर कोशिश करें। स्वीकृत सूचियाँ उपलब्ध होने पर दिखेंगी।",
  "Back to home →": "होम पर वापस →",
  "Find free and low-cost meals in Delhi": "दिल्ली में मुफ़्त और कम दाम का भोजन खोजें",
  "Some filters were invalid. Showing all Delhi meals.":
    "कुछ फ़िल्टर ग़लत थे। पूरी दिल्ली के भोजन दिखाए जा रहे हैं।",
  "The service did not respond. Please try again.":
    "सेवा ने जवाब नहीं दिया। फिर कोशिश करें।",
  "Please try again.": "फिर कोशिश करें।",
  "Verification expired. Complete the check again.":
    "सत्यापन की अवधि खत्म। जाँच फिर पूरी करें।",
  "Verification could not load. Check your connection or reload to try again.":
    "सत्यापन लोड नहीं हो सका। अपना कनेक्शन देखें या पेज दोबारा लोड करें।",
  "SETTING THE TABLE…": "मेज़ सज रही है…",
  "Loading content": "सामग्री लोड हो रही है",

  /* about */
  "DELHI / EVERYONE IS WELCOME": "दिल्ली / सबका स्वागत है",
  "Bhandara Samiti helps students and neighbours find free and low-cost community meals around them.":
    "भंडारा समिति छात्रों और पड़ोसियों को आस-पास के मुफ़्त और कम दाम के सामुदायिक भोजन खोजने में मदद करती है।",
  "01 / THE OPEN TABLE": "01 / खुली मेज़",
  "COME AS YOU ARE.": "जैसे हैं वैसे आइए।",
  "Find one-off bhandaras and recurring langar, check when food is served, and open directions to the serving point. No account is needed to browse or eat.":
    "एक बार के भंडारे और नियमित लंगर खोजें, देखें कि खाना कब परोसा जाता है, और परोसने की जगह तक दिशाएँ खोलें। देखने या खाने के लिए खाते की ज़रूरत नहीं।",
  "02 / GOOD INFORMATION": "02 / सही जानकारी",
  "KEEP IT CURRENT.": "जानकारी ताज़ा रखें।",
  "Verified contributors prepare listings, and the Samiti reviews them before publication. “Scheduled now” follows the listed IST serving window; “Confirmed now” also has a recent on-site confirmation. A timetable alone doesn’t verify live serving.":
    "सत्यापित योगदानकर्ता सूचियाँ तैयार करते हैं और समिति प्रकाशन से पहले उनकी समीक्षा करती है। ‘अभी निर्धारित’ सूचीबद्ध भारतीय समय के परोसने के समय के अनुसार है; ‘अभी पुष्ट’ में हाल की मौके पर पुष्टि भी है। केवल समय-सारिणी जीवंत परोसने की पुष्टि नहीं है।",
  "03 / PASS IT ON": "03 / आगे बढ़ाएँ",
  "DO A LITTLE GOOD.": "थोड़ा भला करें।",
  "Report a changed location, follow your area, or apply to contribute. Every accurate update helps someone find their next meal.":
    "बदली जगह की शिकायत करें, अपने इलाक़े को फ़ॉलो करें या योगदान के लिए आवेदन करें। हर सही अपडेट किसी को उसका अगला भोजन खोजने में मदद करता है।",
  "Join the Samiti →": "समिति से जुड़ें →",
  "ONE TABLE / MANY PLATES": "एक मेज़ / कई थालियाँ",
  "NO ACCOUNT NEEDED TO EAT.": "खाने के लिए खाता नहीं चाहिए।",
  "Students. Neighbours. Everyone.": "छात्र। पड़ोसी। सब।",
  "Come as you are.": "जैसे हैं वैसे आइए।",
  "A thali of rice, roti and curry": "चावल, रोटी और सब्ज़ी की थाली",

  /* join */
  "MANY HANDS. ONE TABLE.": "कई हाथ। एक मेज़।",
  "JOIN THE SAMITI.": "समिति से जुड़ें।",
  "Good information is part of the meal.": "सही जानकारी भी भोजन का हिस्सा है।",
  "Know a community serving food? Help students find it. Apply to become a verified contributor.":
    "कोई ऐसा समुदाय जानते हैं जो खाना परोसता है? छात्रों को उसे खोजने में मदद करें। सत्यापित योगदानकर्ता बनने के लिए आवेदन करें।",
  "DELHI / COMMUNITY TABLE": "दिल्ली / सामुदायिक मेज़",
  "PEOPLE MAKE THE MAP.": "लोग मिलकर नक़्शा बनाते हैं।",
  "VERIFY / PUBLISH / UPDATE": "सत्यापित / प्रकाशित / अपडेट",
  "HOW YOU CAN HELP.": "आप कैसे मदद कर सकते हैं।",
  "01 / VERIFY": "01 / सत्यापित करें",
  "Check before they travel.": "जाने से पहले जाँचें।",
  "Confirm whether a bhandara is actually serving before students travel.":
    "छात्रों के जाने से पहले पुष्टि करें कि भंडारा वास्तव में परोस रहा है।",
  "02 / PUBLISH": "02 / प्रकाशित करें",
  "Make it easy to find.": "खोजना आसान बनाएँ।",
  "Add clear location, entrance, timing and access details.":
    "स्पष्ट जगह, प्रवेश, समय और पहुँच की जानकारी जोड़ें।",
  "03 / KEEP IT FRESH": "03 / ताज़ा रखें",
  "Good information moves.": "अच्छी जानकारी बदलती रहती है।",
  "Update, close or correct listings as conditions change.":
    "हालात बदलने पर सूचियाँ अपडेट, बंद या सुधारें।",
  "ACCURACY > SPEED": "सटीकता > गति",
  "WHO SHOULD JOIN?": "किसे जुड़ना चाहिए?",
  "Prefer to follow along? Join area alerts for new approved listings and serving confirmations.":
    "बस साथ रहना पसंद है? नई स्वीकृत सूचियों और परोसने की पुष्टियों के लिए इलाक़े के अलर्ट से जुड़ें।",
  "YOUR NEXT STEP": "आपका अगला क़दम",
  "READY TO HELP?": "मदद के लिए तैयार?",
  "Applications are reviewed before publishing access is enabled.":
    "प्रकाशन की पहुँच मिलने से पहले आवेदनों की समीक्षा होती है।",
  "Sign in with your email and tell us about your organization.":
    "अपने ईमेल से साइन इन करें और अपने संगठन के बारे में बताएँ।",
  "The Samiti reviews your application and verifies your contributor account.":
    "समिति आपका आवेदन देखती है और आपका योगदानकर्ता खाता सत्यापित करती है।",
  "Add a bhandara or regular service. Submit it for review.":
    "भंडारा या नियमित सेवा जोड़ें। समीक्षा के लिए भेजें।",
  "Once approved, it appears in nearby discovery. Keep its serving status up to date.":
    "स्वीकृति के बाद यह आस-पास की खोज में दिखता है। इसकी परोसने की स्थिति अपडेट रखें।",
  "Start contributor application →": "योगदानकर्ता आवेदन शुरू करें →",
  "Read contributor principles →": "योगदानकर्ता सिद्धांत पढ़ें →",
  "Help moderate Bhandara Samiti →": "भंडारा समिति के मॉडरेशन में मदद करें →",
  "Already a member? Open your workspace →":
    "पहले से सदस्य हैं? अपना कार्यक्षेत्र खोलें →",
  "Help moderate Bhandara Samiti": "भंडारा समिति के मॉडरेशन में मदद करें",

  /* guidelines */
  "GOOD PEOPLE / GOOD INFORMATION": "अच्छे लोग / सही जानकारी",
  "LOOK AFTER THE TABLE.": "मेज़ का ख़याल रखें।",
  "For every visitor": "हर आगंतुक के लिए",
  "Everyone is welcome. Respect hosts and volunteers, follow the queue and local venue customs, and take only what you need. Check times and recent confirmations before travelling.":
    "सबका स्वागत है। मेज़बानों और स्वयंसेवकों का सम्मान करें, कतार और जगह के रिवाज़ मानें, और उतना ही लें जितना चाहिए। जाने से पहले समय और हाल की पुष्टि देखें।",
  "For contributors": "योगदानकर्ताओं के लिए",
  "Only list genuine free or low-cost community meals. Use a precise serving point and accurate schedule. Get permission before uploading someone’s photo. Don’t publish personal phone numbers, private documents or unrelated promotional material.":
    "केवल असली मुफ़्त या कम दाम के सामुदायिक भोजन सूचीबद्ध करें। सटीक परोसने की जगह और सही समय दें। किसी की तस्वीर अपलोड करने से पहले अनुमति लें। निजी फ़ोन नंबर, गोपनीय दस्तावेज़ या असंबंधित प्रचार सामग्री प्रकाशित न करें।",
  "Keep serving information honest": "परोसने की जानकारी ईमानदार रखें",
  "Confirm serving only when you know food is available. Mark a session ended when it finishes. Submit changes to your listing for review; the approved version remains visible until a replacement is approved.":
    "परोसने की पुष्टि तभी करें जब आपको पता हो कि खाना उपलब्ध है। सत्र खत्म होने पर उसे समाप्त चिह्नित करें। अपनी सूची में बदलाव समीक्षा के लिए भेजें; नया संस्करण स्वीकृत होने तक पुराना दिखता रहेगा।",
  "When something is wrong": "जब कुछ ग़लत हो",
  "Use the report link on the listing. Include the detail that changed so the team can investigate. Repeatedly misleading submissions may lead to suspension or revoked contributor access.":
    "सूची पर दिए शिकायत लिंक का उपयोग करें। जो बदला है वह लिखें ताकि टीम जाँच कर सके। बार-बार भ्रामक जानकारी देने पर निलंबन या योगदानकर्ता पहुँच रद्द की जा सकती है।",

  /* terms */
  "USING BHANDARA SAMITI": "भंडारा समिति का उपयोग",
  "A SHARED UNDERSTANDING.": "एक साझा समझ।",
  "The operator must review and finalize these terms, its legal identity and applicable jurisdiction before public launch.":
    "सार्वजनिक शुरुआत से पहले संचालक को ये शर्तें, अपनी कानूनी पहचान और लागू क्षेत्राधिकार की समीक्षा करके अंतिम रूप देना होगा।",
  "Community information": "सामुदायिक जानकारी",
  "Bhandara Samiti helps people discover free and low-cost meals. Schedules and availability can change. Review the latest information before travelling; hosts manage food preparation, access and serving at their own venues.":
    "भंडारा समिति लोगों को मुफ़्त और कम दाम का भोजन खोजने में मदद करती है। समय और उपलब्धता बदल सकते हैं। जाने से पहले ताज़ा जानकारी देखें; खाना बनाना, पहुँच और परोसना मेज़बान अपनी जगह पर संभालते हैं।",
  "Responsible participation": "ज़िम्मेदार भागीदारी",
  "Provide accurate information, respect others’ privacy and upload only media you have permission to use. Do not impersonate organizers, submit misleading reports or try to gain unauthorized access.":
    "सही जानकारी दें, दूसरों की निजता का सम्मान करें और केवल वही मीडिया अपलोड करें जिसकी अनुमति हो। किसी और का रूप न धरें, भ्रामक शिकायत न भेजें और बिना अनुमति पहुँच पाने की कोशिश न करें।",
  "Contributor review": "योगदानकर्ता समीक्षा",
  "Contributor verification grants permission to submit listings for review. It does not grant publishing or admin access. The team may request changes, reject misleading information or suspend accounts that breach community guidelines.":
    "योगदानकर्ता सत्यापन से केवल समीक्षा के लिए सूचियाँ भेजने की अनुमति मिलती है। इससे प्रकाशन या एडमिन पहुँच नहीं मिलती। टीम बदलाव माँग सकती है, भ्रामक जानकारी अस्वीकार कर सकती है या नियम तोड़ने वाले खाते निलंबित कर सकती है।",
  "Optional creator support": "वैकल्पिक निर्माता सहयोग",
  "Creator support is voluntary and separate from food access. Any payment takes place with the external payment provider under its own terms. Finding food here stays free.":
    "निर्माता सहयोग स्वैच्छिक है और भोजन तक पहुँच से अलग है। कोई भी भुगतान बाहरी भुगतान सेवा की अपनी शर्तों पर होता है। यहाँ खाना खोजना मुफ़्त रहता है।",
  Questions: "सवाल",
  "Use the contact page for questions about the platform and the report link on a listing for inaccurate meal information.":
    "मंच से जुड़े सवालों के लिए संपर्क पृष्ठ और ग़लत भोजन जानकारी के लिए सूची पर दिया शिकायत लिंक इस्तेमाल करें।",

  /* privacy */
  "YOUR INFORMATION": "आपकी जानकारी",
  "KEEPING THINGS PRIVATE.": "निजी बातें निजी रहें।",
  "This page describes the application’s data handling. The operator must finalize its identity, retention schedule and contact details before public launch.":
    "यह पृष्ठ बताता है कि ऐप आपकी जानकारी कैसे संभालता है। सार्वजनिक शुरुआत से पहले संचालक को अपनी पहचान, जानकारी रखने की अवधि और संपर्क विवरण अंतिम रूप देना होगा।",
  "What the service uses": "सेवा क्या जानकारी लेती है",
  "Browsing meals needs no account. Signing in uses an email address and session cookies. Contributor applications include an organization, contact phone and explanation of community work. Reports and messages include the contact details you provide.":
    "भोजन देखने के लिए खाते की ज़रूरत नहीं। साइन इन में ईमेल पता और सत्र कुकीज़ उपयोग होती हैं। योगदानकर्ता आवेदन में संगठन, संपर्क फ़ोन और सामुदायिक काम का विवरण होता है। शिकायतों और संदेशों में आपके दिए संपर्क विवरण होते हैं।",
  "Location and notifications": "जगह और सूचनाएँ",
  "Public meal discovery uses written venue addresses and area labels. It does not request your device location or use stored venue pins for distance ranking. Contributor location evidence is private to reviewers. Area preferences and optional device notification subscriptions are saved to deliver updates. Opening an address search sends the written location query to Google Maps in a separate tab.":
    "सार्वजनिक खोज में लिखे हुए पते और इलाक़ों के नाम उपयोग होते हैं। यह आपके डिवाइस की जगह नहीं माँगती और दूरी के क्रम के लिए सहेजे पिन नहीं उपयोग करती। योगदानकर्ताओं के जगह-साक्ष्य केवल समीक्षकों के लिए होते हैं। अपडेट भेजने के लिए इलाक़े की पसंद और वैकल्पिक डिवाइस सूचना सदस्यताएँ सहेजी जाती हैं। पता खोज खोलने पर लिखा पता अलग टैब में Google Maps को भेजा जाता है।",
  "What is public": "क्या सार्वजनिक है",
  "Approved meal information, organizer names and reviewed photos are public. Application contact details, reports, messages and admin notes are restricted. Uploaded photos are decoded and re-encoded to remove original metadata, including GPS data.":
    "स्वीकृत भोजन जानकारी, आयोजक के नाम और जाँची गई तस्वीरें सार्वजनिक हैं। आवेदन के संपर्क विवरण, शिकायतें, संदेश और एडमिन टिप्पणियाँ प्रतिबंधित हैं। अपलोड की गई तस्वीरें दोबारा एन्कोड की जाती हैं ताकि मूल मेटाडेटा, जिसमें GPS भी है, हट जाए।",
  "Service providers and storage": "सेवा प्रदाता और भंडारण",
  "The platform uses Supabase for authentication, database records and private media storage, and Cloudflare Turnstile for form verification. The website is hosted on Vercel. Device alerts use your browser’s push service. Opening address search or creator support takes you to a separate service.":
    "मंच लॉगिन, डेटाबेस और निजी मीडिया भंडारण के लिए Supabase और फ़ॉर्म जाँच के लिए Cloudflare Turnstile उपयोग करता है। वेबसाइट Vercel पर मेज़बान है। डिवाइस अलर्ट आपके ब्राउज़र की पुश सेवा से चलते हैं। पता खोज या निर्माता सहयोग खोलने पर आप अलग सेवा पर जाते हैं।",
  "Cookies and retention": "कुकीज़ और जानकारी रखने की अवधि",
  "Session cookies support sign-in. The application does not include advertising trackers. In-app notifications expire after 90 days and rate-limit buckets after two days. Contributor records, messages and audit trails require an operator-approved retention schedule before launch.":
    "सत्र कुकीज़ साइन इन के लिए हैं। ऐप में विज्ञापन ट्रैकर नहीं हैं। ऐप की सूचनाएँ 90 दिन बाद और दर-सीमा काउंटर दो दिन बाद समाप्त होते हैं। योगदानकर्ता रिकॉर्ड, संदेश और ऑडिट रिकॉर्ड के लिए शुरुआत से पहले स्वीकृत अवधि चाहिए।",
  "Your choices": "आपके विकल्प",
  "Pause alerts, remove a device or sign out everywhere from your account. Contact the team to request access, correction or deletion of your information.":
    "अलर्ट रोकें, कोई डिवाइस हटाएँ या अपने खाते से हर जगह साइन आउट करें। अपनी जानकारी देखने, सुधारने या हटाने के लिए टीम से संपर्क करें।",
  "Contact the Samiti →": "समिति से संपर्क करें →",

  /* alerts */
  "SAMITI ALERTS": "समिति अलर्ट",
  "Follow an area for new approved meals and fresh serving confirmations. Manage your alerts whenever you like.":
    "नए स्वीकृत भोजन और ताज़ा परोसने की पुष्टियों के लिए किसी इलाक़े को फ़ॉलो करें। अपने अलर्ट कभी भी बदलें।",
  "01 / YOUR AREA & PREFERENCES": "01 / आपका इलाक़ा और पसंद",
  "Join your area’s table.": "अपने इलाक़े की मेज़ से जुड़ें।",
  "Sign in to save your area and receive updates.":
    "अपना इलाक़ा सहेजने और अपडेट पाने के लिए साइन इन करें।",
  "Sign in for alerts →": "अलर्ट के लिए साइन इन करें →",
  "BS / STATUS GUIDE": "बीएस / स्थिति गाइड",
  "WORDS FIRST. THEN GO.": "पहले शब्द। फिर चलें।",
  "SERVING NOW": "अभी परोसा जा रहा",
  ENDED: "समाप्त",
  "09 / END OF TABLE": "09 / मेज़ का अंत",
  "A recent confirmation during the listed session.":
    "सूचीबद्ध सत्र के दौरान हाल की पुष्टि।",
  "SCHEDULE LISTED": "समय सूचीबद्ध",
  "A timetable is not a live serving confirmation.":
    "समय-सारिणी जीवंत परोसने की पुष्टि नहीं है।",
  "Check for another meal before travelling.": "जाने से पहले दूसरा भोजन देखें।",
  "Device alerts are optional. Your updates also live here. Always check the latest listing before travelling.":
    "डिवाइस अलर्ट वैकल्पिक हैं। आपके अपडेट यहाँ भी रहते हैं। जाने से पहले हमेशा ताज़ा सूची देखें।",
  "YOUR UPDATES.": "आपके अपडेट।",
  "Mark all as read": "सभी पढ़ा हुआ करें",
  "No updates yet. Follow an area above to get started.":
    "अभी कोई अपडेट नहीं। शुरू करने के लिए ऊपर कोई इलाक़ा फ़ॉलो करें।",
  READ: "पढ़ा",
  NEW: "नया",
  "View this listing →": "यह सूची देखें →",
  "Check nearby food →": "पास का खाना देखें →",
  "← Previous": "← पिछला",
  "Next →": "अगला →",
  "Notification pages": "सूचना पृष्ठ",

  /* contributor workspace, application and review */
  "CONTRIBUTOR APPLICATION": "योगदानकर्ता आवेदन",
  "BECOME A TRUSTED CONTRIBUTOR.": "भरोसेमंद योगदानकर्ता बनें।",
  "Good information is part of the meal. Help your community find a place at the table.":
    "सही जानकारी भी भोजन का हिस्सा है। अपने समुदाय को मेज़ पर जगह दिलाने में मदद करें।",
  "BEFORE YOU APPLY": "आवेदन से पहले",
  "Verify what you publish": "जो प्रकाशित करें, उसे जाँचें",
  "Use exact entrances and landmarks": "सटीक प्रवेश और पहचान लिखें",
  "Close listings when service ends": "सेवा खत्म होने पर सूची बंद करें",
  "Correct mistakes quickly": "ग़लती तुरंत सुधारें",
  "APPLICATIONS ARE REVIEWED BEFORE PUBLISHING ACCESS IS ENABLED.":
    "प्रकाशन की पहुँच से पहले आवेदनों की समीक्षा होती है।",
  "PUT GOOD FOOD ON THE MAP.": "अच्छा भोजन नक़्शे पर लाएँ।",
  "THE CONTRIBUTOR COMMITMENT": "योगदानकर्ता का संकल्प",
  "Verify carefully. Publish clearly. Keep your information current.":
    "ध्यान से जाँचें। साफ़ लिखें। जानकारी ताज़ा रखें।",
  "← Back to the Samiti": "← समिति पर वापस",
  "Organization / Samiti": "संगठन / समिति",
  "Contact phone": "संपर्क फ़ोन",
  "Private. Used only for contributor verification.":
    "निजी। केवल योगदानकर्ता सत्यापन के लिए।",
  "Tell us about your community work": "अपने सामुदायिक काम के बारे में बताएँ",
  "Send application →": "आवेदन भेजें →",
  "Application submitted for review.": "आवेदन समीक्षा के लिए भेज दिया गया।",
  "YOUR CONTRIBUTOR WORKSPACE": "आपका योगदानकर्ता कार्यक्षेत्र",
  "KEEP THE TABLE CURRENT.": "मेज़ को ताज़ा रखें।",
  "You haven’t applied as a contributor yet.":
    "आपने अभी योगदानकर्ता के रूप में आवेदन नहीं किया।",
  "Apply now →": "अभी आवेदन करें →",
  "Contributor status: {status}": "योगदानकर्ता स्थिति: {status}",
  "Your application is waiting for review. You’ll see the decision here and in your alerts.":
    "आपका आवेदन समीक्षा में है। फ़ैसला यहाँ और आपके अलर्ट में दिखेगा।",
  "You can already save up to three drafts while the application is reviewed.":
    "समीक्षा के दौरान आप तीन ड्राफ़्ट तक सहेज सकते हैं।",
  "Start a draft →": "ड्राफ़्ट शुरू करें →",
  "Add a bhandara →": "भंडारा जोड़ें →",
  APPROVED: "स्वीकृत",
  "PENDING REVIEW": "समीक्षा में",
  DRAFTS: "ड्राफ़्ट",
  "My submissions": "मेरी सूचियाँ",
  "Your listings will appear here once you save your first draft.":
    "पहला ड्राफ़्ट सहेजते ही आपकी सूचियाँ यहाँ दिखेंगी।",
  "Open listing →": "सूची खोलें →",
  "Workspace pages": "कार्यक्षेत्र पृष्ठ",
  "Pin set at {lat}, {lng}. Drag it on the map to correct the exact door.":
    "पिन {lat}, {lng} पर लगा है। सही दरवाज़े के लिए नक़्शे पर इसे खींचें।",
  "Set the serving point with your location, an address search, or the map.":
    "अपनी जगह, पता खोज या नक़्शे से परोसने की जगह तय करें।",
  "Step 4 — Private verification evidence": "चरण 4 — निजी सत्यापन सबूत",
  "Selecting a photo requests your current location once, privately. You can decline and still upload. Upload a current photo of the meal or serving place. Evidence is visible only to you and authorized reviewers, never visitors. It is not used for model training. Metadata is removed.":
    "फ़ोटो चुनने पर एक बार आपकी जगह निजी तौर पर माँगी जाती है। मना भी कर सकते हैं और फ़ोटो अपलोड कर सकते हैं। भोजन या जगह की ताज़ा फ़ोटो अपलोड करें। सबूत केवल आपको और अधिकृत समीक्षकों को दिखता है, कभी आगंतुकों को नहीं। मेटाडेटा हटा दिया जाता है।",
  "One-time evidence is deleted after the event or final rejection. Regular-service evidence is deleted after approval or rejection. Abandoned uploads are cleaned up automatically. Your optional capture location is deleted with it.":
    "एक बार का सबूत कार्यक्रम या अंतिम अस्वीकृति के बाद हटा दिया जाता है। नियमित सेवा का सबूत स्वीकृति या अस्वीकृति के बाद हटता है। अधूरे अपलोड अपने आप साफ़ हो जाते हैं। आपकी वैकल्पिक जगह की जानकारी भी उनके साथ हट जाती है।",
  "Take / upload on-spot photo": "मौके की फ़ोटो लें / अपलोड करें",
  "Up to 5 MB; three private images per draft.":
    "5 MB तक; प्रति ड्राफ़्ट तीन निजी तस्वीरें।",
  "Remove capture location": "जगह की जानकारी हटाएँ",
  "Save private evidence": "निजी सबूत सहेजें",
  "Private evidence saved.": "निजी सबूत सहेजा गया।",
  "Evidence upload failed.": "सबूत अपलोड नहीं हुआ।",
  "No capture location attached. You can still upload the photo and submit for review.":
    "जगह नहीं जुड़ी। आप फ़ोटो अपलोड कर समीक्षा के लिए भेज सकते हैं।",
  "Private location attached for reviewers. It does not change the destination.":
    "समीक्षकों के लिए निजी जगह जुड़ी। इससे गंतव्य नहीं बदलता।",
  "Private location attached with low accuracy. This is a signal, not proof.":
    "कम सटीकता के साथ निजी जगह जुड़ी। यह संकेत है, प्रमाण नहीं।",
  "Photo verified at {distance} m from the pin. Submitting publishes this listing immediately.":
    "पिन से {distance} मीटर पर ली गई फ़ोटो सत्यापित। भेजते ही सूची तुरंत प्रकाशित हो जाएगी।",
  "Nothing becomes public until an admin approves it. A photo taken at the serving point publishes immediately.":
    "एडमिन की स्वीकृति तक कुछ सार्वजनिक नहीं होता। परोसने की जगह पर ली गई फ़ोटो से सूची तुरंत प्रकाशित होती है।",
  "MY LISTING": "मेरी सूची",
  "GET THE DETAILS RIGHT.": "जानकारी सही करें।",
  "YOUR TABLE, UP TO DATE.": "आपकी मेज़, ताज़ा जानकारी।",
  "Review feedback: {note}": "समीक्षा टिप्पणी: {note}",
  "Submission received": "सूची मिल गई",
  "Status: Pending review": "स्थिति: समीक्षा में",
  "View submission": "सूची देखें",
  "Add another bhandara": "दूसरा भंडारा जोड़ें",
  "Back to contributor home": "योगदानकर्ता होम पर वापस",
  "PUBLISHED.": "प्रकाशित।",
  "The photo was taken at the serving point, so this listing went live without review.":
    "फ़ोटो परोसने की जगह पर ली गई थी, इसलिए यह सूची बिना समीक्षा के लाइव हो गई।",
  "← Back to details": "← जानकारी पर वापस",
  "Continue to review →": "समीक्षा पर जाएँ →",
  "Listing actions": "सूची के कार्य",
  "Save your latest edits before submitting. Photos are reviewed with the listing.":
    "भेजने से पहले अपने बदलाव सहेजें। तस्वीरें सूची के साथ देखी जाती हैं।",
  "Continue to private evidence →": "निजी सबूत पर जाएँ →",
  "Confirm serving now": "अभी परोस रहे हैं",
  "Mark serving ended": "परोसना बंद चिह्नित करें",
  "Prepare an edit →": "बदलाव तैयार करें →",
  "View public listing ↗": "सार्वजनिक सूची देखें ↗",
  "Create a revised draft →": "संशोधित ड्राफ़्ट बनाएँ →",
  "This listing is {status}.": "यह सूची {status} है।",
  "Listing photos": "सूची की तस्वीरें",
  "Share on WhatsApp ↗": "व्हाट्सऐप पर भेजें ↗",
  "Pending review": "समीक्षा में",
  "Needs changes": "बदलाव चाहिए",
  Approved: "स्वीकृत",
  Rejected: "अस्वीकृत",
  Draft: "ड्राफ़्ट",
  Cancelled: "रद्द",
  Archived: "संग्रहीत",
  "MAKE ROOM AT THE TABLE.": "मेज़ पर जगह बनाएँ।",
  "CONTRIBUTOR / NEW LISTING": "योगदानकर्ता / नई सूची",
  "One short step first.": "पहले एक छोटा क़दम।",
  "Send a contributor application and you can start drafting immediately — verification only gates submitting it.":
    "योगदानकर्ता आवेदन भेजें और तुरंत ड्राफ़्ट शुरू करें — सत्यापन केवल भेजने के लिए है।",
  "Apply in a minute →": "एक मिनट में आवेदन करें →",
  "You can start now.": "आप अभी शुरू कर सकते हैं।",
  "Your application is with the Samiti; save up to three drafts while it is reviewed.":
    "आपका आवेदन समिति के पास है; समीक्षा के दौरान तीन ड्राफ़्ट सहेजें।",
  "See application status →": "आवेदन की स्थिति देखें →",
  "The listing form opens as soon as your application is in.":
    "आवेदन भेजते ही सूची फ़ॉर्म खुल जाएगा।",
  "Two steps, then review.": "दो चरण, फिर समीक्षा।",
  "Add the details and the place, then the timing. Search the address to place the pin — that is what lets visitors find the door.":
    "जानकारी और जगह जोड़ें, फिर समय। पता खोजकर पिन लगाएँ — इसी से लोग दरवाज़ा ढूँढ पाते हैं।",
  "You can save a draft and finish later. Only staff can publish, so a typo never goes live by accident.":
    "ड्राफ़्ट सहेजें और बाद में पूरा करें। प्रकाशन केवल स्टाफ करता है, इसलिए ग़लती अपने आप लाइव नहीं होती।",
  "Unverified accounts can keep up to three drafts.":
    "असत्यापित खाते तीन ड्राफ़्ट तक रख सकते हैं।",
  "STEP 5 / REVIEW YOUR SAVED DRAFT": "चरण 5 / अपना सहेजा ड्राफ़्ट देखें",
  "READY FOR THE TABLE?": "मेज़ के लिए तैयार?",
  "Review the saved details below. Nothing becomes public until an admin approves it.":
    "नीचे सहेजी गई जानकारी देखें। एडमिन की स्वीकृति तक कुछ भी सार्वजनिक नहीं होता।",
  "← Back to evidence": "← सबूत पर वापस",
  "Submit for review →": "समीक्षा के लिए भेजें →",
  "Get verified to submit →": "भेजने के लिए सत्यापन कराएँ →",
  "Upcoming bhandaras": "आगामी भंडारे",
  "One-off bhandaras and community meals coming up in Delhi, soonest first. Check the date, time and address before you go.":
    "दिल्ली में आने वाले एक बार के भंडारे और सामुदायिक भोजन, सबसे नज़दीकी पहले। जाने से पहले तारीख़, समय और पता देखें।",
  "DELHI / WHAT IS COMING": "दिल्ली / क्या आने वाला है",
  "UPCOMING BHANDARAS.": "आगामी भंडारे।",
  "One-off meals, soonest first. A recurring langar or canteen lives in Find food; this page is for dates.":
    "एक बार के भोजन, सबसे नज़दीकी पहले। नियमित लंगर या कैंटीन ‘खाना खोजें’ में है; यह पृष्ठ तारीख़ों के लिए है।",
  "No one-off bhandaras are listed ahead of today. Recurring meals are always in Find food.":
    "आज के बाद का कोई एक बार का भंडारा सूचीबद्ध नहीं है। नियमित भोजन हमेशा ‘खाना खोजें’ में मिलते हैं।",
  "Please check the highlighted fields.": "कृपया चिह्नित फ़ील्ड देखें।",
  "The save response was incomplete. Please retry.":
    "सहेजने का जवाब अधूरा था। फिर कोशिश करें।",
  "No matching venue or address was found. Try another nearby landmark or exact address.":
    "कोई मिलती जगह या पता नहीं मिला। कोई दूसरा पास का लैंडमार्क या सटीक पता आज़माएँ।",
  "Searching…": "खोज रहे हैं…",
  Locating: "जगह ले रहे हैं…",
  "Locating…": "जगह ले रहे हैं…",
  "Location accuracy is low. Move to an open area or adjust the Bhandara pin manually.":
    "जगह की सटीकता कम है। खुली जगह पर जाएँ या भंडारे का पिन हाथ से ठीक करें।",
  "Pin placed. Check that it marks the serving point.":
    "पिन लग गया। देखें कि यह परोसने की जगह दिखाता है।",

  /* contributor editor */
  "Bhandara name": "भंडारे का नाम",
  "About this meal": "इस भोजन के बारे में",
  "Public organizer name": "सार्वजनिक आयोजक का नाम",
  Venue: "जगह का नाम",
  "Address and landmark": "पता और पहचान (लैंडमार्क)",
  City: "शहर",
  State: "राज्य",
  "Postal code (optional)": "पिन कोड (वैकल्पिक)",
  "Meal category": "भोजन की श्रेणी",
  "Food being served": "क्या परोसा जाएगा",
  "Access and visitor information": "पहुँच और आगंतुक जानकारी",
  "Locality / area": "इलाक़ा",
  "Choose the area": "इलाक़ा चुनें",
  "Other area (type it)": "दूसरा इलाक़ा (लिखें)",
  "Area name": "इलाक़े का नाम",
  "Use the name people in Delhi would say — it becomes the area filter and the map label.":
    "वही नाम लिखें जो दिल्ली में लोग बोलते हैं — यही इलाक़े का फ़िल्टर और नक़्शे का नाम बनेगा।",
  "Serving starts (IST)": "परोसना शुरू (भारतीय समय)",
  "Serving ends (IST)": "परोसना बंद (भारतीय समय)",
  "Starts from date": "किस तारीख़ से",
  "Ends on date": "किस तारीख़ तक",
  "Event starts (IST)": "कार्यक्रम शुरू (भारतीय समय)",
  "Event ends (IST)": "कार्यक्रम खत्म (भारतीय समय)",
  "This is a regular service (for example, a daily langar).":
    "यह नियमित सेवा है (जैसे रोज़ का लंगर)।",
  "Details — what is it, and where?": "जानकारी — क्या है और कहाँ है?",
  "Schedule — serving times in IST": "समय — भारतीय समय में परोसने का वक़्त",
  "Serving days (IST)": "परोसने के दिन",
  "These serving times repeat on selected days. Start and end dates are optional; overnight sessions are supported.":
    "ये समय चुने हुए दिनों में दोहराए जाते हैं। शुरू और अंत की तारीख़ें वैकल्पिक हैं; रात भर चलने वाले सत्र भी चलते हैं।",
  "Details → Schedule → Evidence → Review": "जानकारी → समय → सबूत → समीक्षा",
  "Step {step} of 2. Only staff can approve publication, so you can save a draft at any point and finish later.":
    "चरण {step} / 2। प्रकाशन केवल स्टाफ स्वीकृत करता है, इसलिए आप कभी भी ड्राफ़्ट सहेजकर बाद में पूरा कर सकते हैं।",
  "Continue →": "आगे बढ़ें →",
  "← Back": "← पीछे",
  "Save draft & continue →": "ड्राफ़्ट सहेजें और आगे बढ़ें →",
  "Saving your draft…": "आपका ड्राफ़्ट सहेजा जा रहा है…",
  "Place the pin so the address can be checked: search the address, use your location, or tap the map.":
    "पता जाँचने के लिए पिन लगाएँ: पता खोजें, अपनी जगह इस्तेमाल करें, या नक़्शे पर टैप करें।",
  "Search address or landmark": "पता या पहचान खोजें",
  "Use my current location": "मेरी मौजूदा जगह इस्तेमाल करें",
  "I confirm the pin marks the Bhandara destination.":
    "मैं पुष्टि करता/करती हूँ कि पिन भंडारे की जगह दिखाता है।",
  Sun: "रवि",
  Mon: "सोम",
  Tue: "मंगल",
  Wed: "बुध",
  Thu: "गुरु",
  Fri: "शुक्र",
  Sat: "शनि",
  Bhandara: "भंडारा",
  Langar: "लंगर",
  "Community meal": "सामुदायिक भोजन",
  "REGULAR PLACES": "नियमित जगहें",
  "Recurring langar and community meals. A regular schedule is a plan; check the latest serving confirmation before travelling.":
    "नियमित लंगर और सामुदायिक भोजन। नियमित समय एक योजना है; जाने से पहले ताज़ा परोसने की पुष्टि देखें।",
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
