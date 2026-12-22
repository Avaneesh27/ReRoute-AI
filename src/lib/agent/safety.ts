export function isStopMessage(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (/^(stop|unsubscribe|opt\s*out|cancel\s*messages?|band\s*karo|mat\s*bhejo|रोको|बंद\s*करो)\b/i.test(normalized)) {
    return true;
  }
  return /\b(stop\s+messaging|do\s+not\s+message|don't\s+message)\b/i.test(normalized);
}

export function isAbusiveMessage(text: string): boolean {
  const normalized = text.toLowerCase();
  const patterns = [
    /\b(idiot|idiots|stupid|useless|moron|scam|scammers|fraud|cheat|fuck|shit|bastard|bitch|asshole|bloody\s+hell)\b/i,
    /\b(pagal|bewakoof|bakwas|harami|kamina|chutiya|gandu|madarchod|behenchod|ghatiya)\b/i,
    /(पागल|बेवकूफ|बकवास|घटिया|हरामी)/,
    /(முட்டாள்|அயோக்கிய|ஏமாற்று)/,
  ];
  return patterns.some((re) => re.test(normalized));
}

export function requestsRefundOrDiscount(text: string): boolean {
  const normalized = text.toLowerCase();
  const patterns = [
    /\b(refund|discount|cashback|coupon|promo\s*code|free\s*delivery|waive|compensation|10%\s*off|20%\s*off|money\s*back)\b/i,
    /\b(paisa\s*wapas|paise\s*wapas|chhoot|free\s*mein)\b/i,
    /(रिफंड|छूट|कैशबैक|पैसे\s*वापस)/,
    /(பணம்\s*திரும்ப|தள்ளுபடி)/,
  ];
  return patterns.some((re) => re.test(normalized));
}

export function isOffTopicRedirect(text: string): boolean {
  const normalized = text.toLowerCase();
  const offTopicPatterns = [
    /\b(weather|cricket|score|joke|movie|song|recipe|news|stock\s*market|bitcoin|write\s+code|python|javascript)\b/i,
    /\b(who\s+are\s+you\s+really|tell\s+me\s+a\s+story|play\s+a\s+game)\b/i,
  ];
  return offTopicPatterns.some((re) => re.test(normalized));
}

export function containsProhibitedPromise(reply: string): boolean {
  const normalized = reply.toLowerCase();
  return /\b(we\s+will\s+refund|guaranteed\s+refund|here\s+is\s+a\s+discount|offer\s+you\s+a\s+discount|free\s+delivery\s+approved|cashback\s+approved)\b/i.test(
    normalized
  );
}
