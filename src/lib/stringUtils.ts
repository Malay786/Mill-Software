/**
 * String matching utilities for comparing supplier names and other text fields
 */

/**
 * Normalizes a string for comparison by:
 * - Converting to lowercase
 * - Trimming whitespace
 * - Removing common prefixes/suffixes
 * - Removing special characters
 */
export function normalizeString(str: any, fieldType?: string): string {
  if (!str) return '';
  
  // Convert to string if it's not already
  const stringValue = String(str);
  
  // For number fields (9R, gate pass, etc.), preserve special characters
  if (fieldType && ['nine_hour_no', 'gate_pass_no', 'bill_no', 'po_no'].includes(fieldType)) {
    return stringValue
      .toLowerCase()
      .trim()
      // Only remove extra spaces, preserve all other characters
      .replace(/\s+/g, ' ')
      .trim();
  }
  
  // For supplier names and other text fields, apply full normalization
  return stringValue
    .toLowerCase()
    .trim()
    // Remove common business prefixes
    .replace(/^(m\/s\.?|mrs\.?|mr\.?|ms\.?|messrs\.?|messrs\.?|co\.?|company|corporation|corp\.?|inc\.?|ltd\.?|limited|pvt\.?|private)\s+/i, '')
    // Remove common suffixes
    .replace(/\s+(pvt\.?|private|ltd\.?|limited|inc\.?|corporation|corp\.?|co\.?|company)$/i, '')
    // Remove special characters but keep spaces and ampersands
    .replace(/[^\w\s&]/g, '')
    // Replace multiple spaces with single space
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculates similarity between two strings using Levenshtein distance
 * Returns a value between 0 and 1, where 1 means identical
 */
export function calculateSimilarity(str1: any, str2: any, fieldType?: string): number {
  const normalized1 = normalizeString(str1, fieldType);
  const normalized2 = normalizeString(str2, fieldType);
  
  if (normalized1 === normalized2) return 1;
  if (normalized1.length === 0 || normalized2.length === 0) return 0;
  
  const matrix = [];
  for (let i = 0; i <= normalized2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= normalized1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= normalized2.length; i++) {
    for (let j = 1; j <= normalized1.length; j++) {
      if (normalized2.charAt(i - 1) === normalized1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  const maxLength = Math.max(normalized1.length, normalized2.length);
  return 1 - (matrix[normalized2.length][normalized1.length] / maxLength);
}

/**
 * Checks if two strings are similar enough to be considered a match
 * Uses both exact normalized comparison and similarity threshold
 */
export function areStringsSimilar(str1: any, str2: any, threshold: number = 0.8, fieldType?: string): boolean {
  if (!str1 || !str2) return false;
  
  // Handle edge cases
  if (typeof str1 === 'number' && typeof str2 === 'number') {
    return Math.abs(str1 - str2) < 0.01; // Allow small numerical differences
  }
  
  const normalized1 = normalizeString(str1, fieldType);
  const normalized2 = normalizeString(str2, fieldType);
  
  // Exact match after normalization
  if (normalized1 === normalized2) return true;
  
  // Check if one string contains the other (for cases like "shiv shakti" vs "m/s shiv shakti rice mill")
  if (normalized1.includes(normalized2) || normalized2.includes(normalized1)) {
    return true;
  }
  
  // Calculate similarity score
  const similarity = calculateSimilarity(str1, str2, fieldType);
  return similarity >= threshold;
}

/**
 * Compares multiple strings and returns groups of similar strings
 */
export function groupSimilarStrings(strings: any[], threshold: number = 0.8, fieldType?: string): any[][] {
  const groups: string[][] = [];
  const used = new Set<number>();
  
  for (let i = 0; i < strings.length; i++) {
    if (used.has(i)) continue;
    
    const group = [strings[i]];
    used.add(i);
    
    for (let j = i + 1; j < strings.length; j++) {
      if (used.has(j)) continue;
      
      if (areStringsSimilar(strings[i], strings[j], threshold, fieldType)) {
        group.push(strings[j]);
        used.add(j);
      }
    }
    
    groups.push(group);
  }
  
  return groups;
}

/**
 * Checks if all strings in an array are similar to each other
 */
export function areAllStringsSimilar(strings: any[], threshold: number = 0.8, fieldType?: string): boolean {
  if (strings.length <= 1) return true;
  
  // Filter out null/undefined values
  const validStrings = strings.filter(s => s !== null && s !== undefined);
  if (validStrings.length <= 1) return true;
  
  const groups = groupSimilarStrings(validStrings, threshold, fieldType);
  return groups.length === 1;
}

/**
 * Gets the most representative string from a group of similar strings
 * (usually the shortest one after normalization)
 */
export function getRepresentativeString(strings: any[], fieldType?: string): any {
  if (strings.length === 0) return '';
  if (strings.length === 1) return strings[0];
  
  // Filter out null/undefined values
  const validStrings = strings.filter(s => s !== null && s !== undefined);
  if (validStrings.length === 0) return '';
  if (validStrings.length === 1) return validStrings[0];
  
  return validStrings.reduce((shortest, current) => {
    const normalizedShortest = normalizeString(shortest, fieldType);
    const normalizedCurrent = normalizeString(current, fieldType);
    return normalizedCurrent.length < normalizedShortest.length ? current : shortest;
  });
}
