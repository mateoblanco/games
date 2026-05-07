const DIACRITICS_REGEX = /[\u0300-\u036f]/g;

const foldedPatterns = [
  /\bfuck\b/, /\bshit\b/, /\bcunt\b/, /\bcock\b/, /\bdick\b/, /\btwat\b/,
  /\bcrap\b/, /\bbitch\b/, /\bwhore\b/, /\bass\b/, /\btit\b/, /\bcum\b/,
  /\bfag\b/, /\bdyke\b/, /\bnig\b/, /\bkike\b/, /\brape\b/, /\bnazi\b/,
  /\bdamn\b/, /\bpoo\b/, /\bpee\b/, /\bwank\b/, /\banus\b/, /\bporn\b/,
  /\bpenis\b/, /\bpussy\b/, /\bvagina\b/, /\bslut\b/, /\bxxx\b/,

  /\bmierda\b/, /\bputa\b/, /\bputo\b/, /\bpija\b/, /\bverga\b/,
  /\bconcha\b/, /\bculo\b/, /\bteta\b/, /\btetas\b/, /\bpene\b/,
  /\bfollar\b/, /\bcoger\b/, /\bcojer\b/, /\bcorrerse\b/,
  /\bjoder\b/, /\bgilipollas\b/, /\bmaricon\b/, /\btrola\b/, /\bforro\b/,
  /\bviolacion\b/, /\bnazi\b/, /\bporno\b/, /\bsexo\b/,
];

// Preserve diacritics for words where removing them changes meaning.
const rawOnlyPatterns = [/\bano\b/];

export const containsBannedWord = (input: string): boolean => {
  const rawLower = input.normalize("NFC").toLowerCase();
  const foldedLower = rawLower.normalize("NFD").replace(DIACRITICS_REGEX, "");

  return (
    rawOnlyPatterns.some((pattern) => pattern.test(rawLower)) ||
    foldedPatterns.some((pattern) => pattern.test(foldedLower))
  );
};
