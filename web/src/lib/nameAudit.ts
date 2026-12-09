import {
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
  NOT_AVAILABLE_TEXT,
} from './biodataCompleteness.ts';

export interface AuditedNamePair {
  candidateName: string;
  fatherName: string;
}

const SINGH_TOKEN_RE = /^(?:सिंह|सिंग|सिह|singh|sinh|sing)$/i;
const COMPOUND_SINGH_RE = /^(.{2,}?)(?:सिंह|सिंग|सिह|singh|sinh)$/i;
const FATHER_HONORIFIC_RE = /^(?:श्रीमान|श्रीमती|श्री|स्व\.?|स्वर्गीय|डॉ\.?|ठाकुर|कुं\.?|प्रो\.?|shri|late|dr\.?|mr\.?|lt\.?)$/i;

function splitTrailingParen(raw: string): { main: string; paren: string } {
  const m = raw.trim().match(/^(.*?)\s*(\([^)]+\))\s*$/);
  if (m && m[1].trim()) {
    return { main: m[1].trim(), paren: m[2].trim() };
  }
  return { main: raw.trim(), paren: '' };
}

function stripSinghSuffix(token: string): string {
  const m = token.match(COMPOUND_SINGH_RE);
  return m ? m[1] : token;
}

function isSameWord(a: string, b: string): boolean {
  const cleanA = stripSinghSuffix(a.toLowerCase().replace(/[.\-_,]/g, ''));
  const cleanB = stripSinghSuffix(b.toLowerCase().replace(/[.\-_,]/g, ''));
  return Boolean(cleanA && cleanB && cleanA === cleanB);
}

/**
 * Audits and balances candidateName + fatherName:
 * 1. Strips embedded father's first/middle name from candidateName.
 * 2. If candidate has सिंह/सिंग (or Rajput surname with सिंह), keeps "<FirstName> सिंह"
 *    and moves any missing trailing surname/tag onto fatherName.
 * 3. For non-सिंह names (e.g. "नेहा राजेश वर्मा (रघुवंशी)"), removes father's name -> "नेहा वर्मा (रघुवंशी)".
 */
export function auditCandidateAndFatherName(
  rawCandidate?: string | null,
  rawFather?: string | null
): AuditedNamePair {
  const plainCand = formatCandidateDisplayName(rawCandidate) || (rawCandidate || '').trim();
  const formattedFather = formatFatherDisplayName(rawFather);

  if (!plainCand || isFieldMissingValue(plainCand)) {
    return { candidateName: plainCand, fatherName: formattedFather };
  }

  const { main: candMain, paren: candParen } = splitTrailingParen(plainCand);
  const candTokens = candMain.split(/\s+/).filter(Boolean);
  if (candTokens.length <= 1 && !candParen) {
    return { candidateName: plainCand, fatherName: formattedFather };
  }

  const fatherKnown = formattedFather !== NOT_AVAILABLE_TEXT;
  const rawFatherTokens = fatherKnown ? formattedFather.split(/\s+/).filter(Boolean) : [];
  const fatherTokens = rawFatherTokens.filter(
    (t, idx) => !(idx < 2 && FATHER_HONORIFIC_RE.test(t))
  );

  const fatherFirst = fatherTokens[0] || '';
  const candHasSingh = candTokens.some(
    (t) => SINGH_TOKEN_RE.test(t) || COMPOUND_SINGH_RE.test(t)
  );

  // Extract clean first name (without compound सिंह)
  const firstRaw = candTokens[0];
  const firstMatch = firstRaw.match(COMPOUND_SINGH_RE);
  const firstBase = firstMatch ? firstMatch[1] : firstRaw;

  // Identify trailing surname(s) on candidate that are NOT father's first/middle name and NOT सिंह
  const fatherCoreSet = new Set(
    fatherTokens.map((t) => stripSinghSuffix(t.toLowerCase().replace(/[.\-_,()]/g, '')))
  );

  // Find last token if it's a surname (not first name, not father's first name, not सिंह, not single-letter initial)
  const remainingAfterFirst = candTokens.slice(1).filter((t) => {
    if (SINGH_TOKEN_RE.test(t)) return false;
    if (/^[A-Za-z]\.?$/.test(t)) return false;
    if (fatherFirst && isSameWord(t, fatherFirst)) return false;
    return true;
  });

  // If father's middle name appeared right before surname in candidate (e.g. आकाश उदय सिंह शिंदे),
  // remainingAfterFirst has ['शिंदे'] (since उदय and सिंह were filtered).
  // Also filter any other non-last father middle tokens if multiple remain.
  const trailingSurnames =
    remainingAfterFirst.length > 1
      ? remainingAfterFirst.filter((t, idx) => idx === remainingAfterFirst.length - 1 || !fatherCoreSet.has(stripSinghSuffix(t.toLowerCase())))
      : remainingAfterFirst;

  if (candHasSingh) {
    const nextCandidate = `${firstBase} सिंह`;

    // Move any trailing surname or parenthetical (like "राजपूत (बैस)") onto fatherName if missing there
    let nextFather = formattedFather;
    if (fatherKnown) {
      const additions: string[] = [];
      for (const sur of trailingSurnames) {
        const normSur = sur.toLowerCase().replace(/[.\-_,()]/g, '');
        if (
          normSur.length >= 2 &&
          !nextFather.toLowerCase().includes(normSur) &&
          !fatherCoreSet.has(stripSinghSuffix(normSur))
        ) {
          additions.push(sur);
          fatherCoreSet.add(stripSinghSuffix(normSur));
        }
      }
      if (candParen) {
        const parenInner = candParen.slice(1, -1).trim();
        const parenNorm = parenInner.toLowerCase();
        if (
          parenInner &&
          !nextFather.toLowerCase().includes(parenNorm) &&
          !fatherCoreSet.has(parenNorm)
        ) {
          additions.push(candParen);
        }
      }
      if (additions.length > 0) {
        nextFather = `${nextFather} ${additions.join(' ')}`.replace(/\s+/g, ' ').trim();
      }
    }

    return { candidateName: nextCandidate, fatherName: nextFather };
  }

  // Non-Singh name (e.g. "नेहा राजेश वर्मा (रघुवंशी)" -> "नेहा वर्मा (रघुवंशी)")
  const keptNonSingh = [firstBase, ...trailingSurnames].join(' ').trim();
  const nextCandidate = candParen ? `${keptNonSingh} ${candParen}` : keptNonSingh;
  return { candidateName: nextCandidate, fatherName: formattedFather };
}
