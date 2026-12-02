import type { MatrimonialDetails } from '../types/models';

const HEADER_MATCHERS: [RegExp, keyof MatrimonialDetails][] = [
  [/^(serial|sr|s\.?no|क्रमांक|क्र)/i, 'serialNo'],
  [/^(gender|category|type|वर\/वधू|लिंग|परिचय)/i, 'gender'],
  [/^(name|candidate|full.?name|नाम|युवक|युवती)/i, 'candidateName'],
  [/^(father|पिता)/i, 'fatherName'],
  [/^(mother|माता)/i, 'motherName'],
  [/^(dob|birth|age|जन्म|आयु)/i, 'dobOrAge'],
  [/^(height|कद|ऊंचाई)/i, 'height'],
  [/^(complexion|color|रंग)/i, 'complexion'],
  [/^(education|qual|शिक्षा)/i, 'education'],
  [/^(mama|maternal|मामा)/i, 'mamaGotra'],
  [/^(gotra|kul|गोत्र|कुल)/i, 'gotraOrKul'],
  [/^(occupation|work|job|business|व्यवसाय|नौकरी)/i, 'occupation'],
  [/^(income|salary|मासिक|आय)/i, 'monthlyIncome'],
  [/^(address|city|location|पता|घर)/i, 'cityState'],
  [/^(phone|mobile|contact|guardian|अभिभावक|मोबाइल|संपर्क)/i, 'contactPhone'],
];

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((c) => c.trim());
  }
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeGender(raw: string, candidateName: string): 'groom' | 'bride' {
  const lower = `${raw} ${candidateName}`.toLowerCase();
  if (/bride|female|vadhu|वधू|युवती|कु\.|सुश्री|daughter/i.test(lower)) {
    return 'bride';
  }
  return 'groom';
}

export function parseSpreadsheetRowsToMatrimonial(
  rawText: string,
  defaultGender: 'groom' | 'bride' = 'groom'
): MatrimonialDetails[] {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const parsedRows = lines.map((line) => splitDelimitedLine(line, delimiter));
  const firstRow = parsedRows[0];

  const mappedColumns: (keyof MatrimonialDetails | null)[] = firstRow.map((cell) => {
    const clean = cell.trim();
    const matched = HEADER_MATCHERS.find(([regex]) => regex.test(clean));
    return matched ? matched[1] : null;
  });

  const hasHeader = mappedColumns.filter(Boolean).length >= 3;
  const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows;

  // Positional fallback matches the poster/Excel column order
  const positionalKeys: (keyof MatrimonialDetails)[] = [
    'serialNo',
    'gender',
    'candidateName',
    'fatherName',
    'motherName',
    'dobOrAge',
    'height',
    'complexion',
    'education',
    'gotraOrKul',
    'mamaGotra',
    'occupation',
    'monthlyIncome',
    'cityState',
    'contactPhone',
  ];

  const entries: MatrimonialDetails[] = [];
  for (const cells of dataRows) {
    if (cells.every((c) => !c)) continue;
    const rec: Partial<Record<keyof MatrimonialDetails, string>> = {};
    cells.forEach((value, idx) => {
      const key = hasHeader ? mappedColumns[idx] : positionalKeys[idx];
      if (key && value) {
        rec[key] = value;
      }
    });

    const candidateName = (rec.candidateName || '').trim();
    if (!candidateName) continue;

    entries.push({
      serialNo: rec.serialNo?.trim() || undefined,
      submittedByRelation: 'relative',
      gender: rec.gender ? normalizeGender(rec.gender, candidateName) : defaultGender,
      candidateName,
      fatherName: rec.fatherName?.trim() || '—',
      motherName: rec.motherName?.trim() || '—',
      dobOrAge: rec.dobOrAge?.trim() || '—',
      height: rec.height?.trim() || '—',
      complexion: rec.complexion?.trim() || undefined,
      education: rec.education?.trim() || '—',
      gotraOrKul: rec.gotraOrKul?.trim() || '—',
      mamaGotra: rec.mamaGotra?.trim() || undefined,
      occupation: rec.occupation?.trim() || '—',
      monthlyIncome: rec.monthlyIncome?.trim() || undefined,
      cityState: rec.cityState?.trim() || '—',
      contactPhone: rec.contactPhone?.trim() || '—',
      photoUrl: undefined,
    });
  }

  return entries;
}
