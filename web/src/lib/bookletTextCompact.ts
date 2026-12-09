/**
 * Smart text compacting helpers for A4 Parichay Booklet cards so long
 * addresses and occupations stay crisp, balanced, and readable in print.
 */

function trimAtWordBoundary(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastBreak = Math.max(slice.lastIndexOf(' '), slice.lastIndexOf(','), slice.lastIndexOf('—'));
  const cut = lastBreak >= Math.floor(maxChars * 0.55) ? slice.slice(0, lastBreak) : slice;
  return cut.replace(/[,;—\-\s]+$/, '').trim();
}

export function compactBookletAddress(raw: string, maxChars = 76): string {
  let out = (raw || '').replace(/\s+/g, ' ').trim();
  if (!out) return '';

  out = out
    .replace(/\(\s*मध्य\s*प्रदेश\s*\)|\(\s*मध्यप्रदेश\s*\)|\(\s*म\.?\s*प्र\.?\s*\)|\(\s*M\.?\s*P\.?\s*\)/gi, 'मप्र')
    .replace(/\bMadhya\s+Pradesh\b/gi, 'मप्र')
    .replace(/मध्य\s*प्रदेश|मध्यप्रदेश/g, 'मप्र')
    .replace(/\(\s*उत्तर\s*प्रदेश\s*\)|उत्तर\s*प्रदेश|\bUttar\s+Pradesh\b/gi, 'उप्र')
    .replace(/\(\s*छत्तीसगढ़\s*\)|छत्तीसगढ़|\bChhattisgarh\b/gi, 'छग')
    .replace(/वार्ड\s*(?:क्रमांक|क्र\.?|नं\.?)\s*/g, 'वार्ड ')
    .replace(/जिला\s*[:\-–]?\s*/g, 'जि. ')
    .replace(/\bDistrict\s*[:\-–]?\s*/gi, 'जि. ')
    .replace(/तहसील\s*[:\-–]?\s*/g, 'तह. ')
    .replace(/\bTehsil\s*[:\-–]?\s*/gi, 'तह. ')
    .replace(/मकान\s*(?:क्रमांक|क्र\.?|नं\.?)\s*/g, 'म.नं. ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  return trimAtWordBoundary(out, maxChars);
}

export function compactBookletOccupation(raw: string, maxChars = 56): string {
  let out = (raw || '').replace(/\s+/g, ' ').trim();
  if (!out) return '';

  // Remove embedded salary/income fragments (e.g. "(₹ 50,000)", "₹ 30,000/-", "50,000")
  out = out
    .replace(/\(\s*(?:(?:₹|Rs\.?|INR)\s*[\d,.\s]+|[\d,]{4,}(?:\s*(?:\/-|\+|लाख|हजार|k|lpa|प्रतिमाह|वार्षिक|पर\s*माह))?)[^)]*\)/gi, '')
    .replace(/(?:₹|Rs\.?)\s*[\d,.]+(?:\s*(?:\/-|प्रतिमाह|वार्षिक|लाख|हजार))?/gi, '')
    .replace(/\s*,\s*[\d,]{4,}\s*$/g, '')
    .replace(/\s*[,—\-]+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (out.length > maxChars) {
    out = out.replace(/^(?:प्राइवेट\s+नौकरी|शासकीय\s+नौकरी|नौकरी|व्यवसाय)\s*[—\-:]\s*/i, '').trim();
  }

  return trimAtWordBoundary(out, maxChars);
}
