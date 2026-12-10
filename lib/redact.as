// Removes card numbers and similar data from text a customer typed, before it is stored or sent anywhere.
// Card numbers are found by shape and confirmed with the Luhn check, so order numbers and phone numbers stay.
// Covered by tests/redaction.test.yaml.
const Redact = {
  CARD: /\b(?:\d[ -]?){12,18}\d\b/g,
  SSN: /\b\d{3}[- ]\d{2}[- ]\d{4}\b/g,
  // "CVV 123", "security code: 1234"
  CVV: /\b(cvv2?|cvc2?|security code)(\s*(?:is|:|#)?\s*)\d{3,4}\b/gi,

  luhn(digits) {
    let sum = 0;
    let double = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = digits.charCodeAt(i) - 48;
      if (double) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
      double = !double;
    }
    return sum % 10 === 0;
  },

  /** { text, count }: the text with each sensitive value replaced by a plain marker, and how many were replaced. */
  text(input) {
    if (input === null || input === undefined) return { text: input, count: 0 };
    let count = 0;
    let out = String(input).replace(Redact.CARD, function (m) {
      const digits = m.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19 || !Redact.luhn(digits)) return m;
      count++;
      return '[card number removed]';
    });
    out = out.replace(Redact.SSN, function () { count++; return '[SSN removed]'; });
    out = out.replace(Redact.CVV, function (m, label, sep) { count++; return label + sep + '[removed]'; });
    return { text: out, count: count };
  },
};
