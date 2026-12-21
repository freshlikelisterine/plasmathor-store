// A Romanian company code (CUI, for SRL, PFA and the rest): 2 to 10 digits, "RO" in front only if it pays VAT.
// The last digit is worked out from the others, so a mistyped code is caught without asking anyone.
export function validCui(text: string): boolean {
  const code = text.replace(/[\s.-]/g, "").replace(/^RO/i, "");
  if (!/^[1-9]\d{1,9}$/.test(code)) return false;
  const digits = code.slice(0, -1).padStart(9, "0");
  const sum = [7, 5, 3, 2, 1, 7, 5, 3, 2].reduce((total, weight, i) => total + weight * Number(digits[i]), 0);
  return ((sum * 10) % 11) % 10 === Number(code.at(-1));
}
