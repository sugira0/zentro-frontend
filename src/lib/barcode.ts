// Shared EAN-13-style barcode generation and rendering, used by both the product
// creation wizard and the "Product Barcodes" viewer so every barcode in the app
// looks and behaves the same way.
export const categoryPrefix = (category: string) =>
  String(Math.abs([...String(category || '')].reduce((total, letter) => total + letter.charCodeAt(0), 0)) % 900 + 100)

export const makeBarcode = (category: string) => {
  const base = `041${categoryPrefix(category)}${String(Date.now()).slice(-6)}`.slice(0, 12)
  const sum = [...base].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0)
  return base + ((10 - sum % 10) % 10)
}

const patterns = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']

export function barcodeBits(code: string) {
  const safe = /^\d{13}$/.test(code) ? code : '0000000000000'
  let bits = '101'
  for (let i = 1; i < 7; i++) bits += patterns[Number(safe[i])]
  bits += '01010'
  for (let i = 7; i < 13; i++) bits += [...patterns[Number(safe[i])]].map(value => value === '0' ? '1' : '0').join('')
  return bits + '101'
}

export function barcodeSvg(code: string) {
  const bits = barcodeBits(code)
  const bars = [...bits].map((bit, index) => bit === '1' ? `<rect x="${index * 2}" y="4" width="1.7" height="70"/>` : '').join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="130" viewBox="0 0 190 100"><g fill="#0f172a">${bars}</g><text x="95" y="94" text-anchor="middle" font-family="monospace" font-size="10" letter-spacing="3">${code}</text></svg>`
}
