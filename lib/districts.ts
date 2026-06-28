// Maps a Singapore postal code to its postal district (D01-D28).
// Singapore districts are assigned by the first two digits of the postal code,
// the "postal sector". This is the standard URA sector-to-district table.

const SECTOR_TO_DISTRICT: Record<string, string> = {}

function assign(district: string, sectors: string[]) {
  for (const s of sectors) SECTOR_TO_DISTRICT[s] = district
}

assign('D01', ['01', '02', '03', '04', '05', '06'])
assign('D02', ['07', '08'])
assign('D03', ['14', '15', '16'])
assign('D04', ['09', '10'])
assign('D05', ['11', '12', '13'])
assign('D06', ['17'])
assign('D07', ['18', '19'])
assign('D08', ['20', '21'])
assign('D09', ['22', '23'])
assign('D10', ['24', '25', '26', '27'])
assign('D11', ['28', '29', '30'])
assign('D12', ['31', '32', '33'])
assign('D13', ['34', '35', '36', '37'])
assign('D14', ['38', '39', '40', '41'])
assign('D15', ['42', '43', '44', '45'])
assign('D16', ['46', '47', '48'])
assign('D17', ['49', '50', '81'])
assign('D18', ['51', '52'])
assign('D19', ['53', '54', '55', '82'])
assign('D20', ['56', '57'])
assign('D21', ['58', '59'])
assign('D22', ['60', '61', '62', '63', '64'])
assign('D23', ['65', '66', '67', '68'])
assign('D24', ['69', '70', '71'])
assign('D25', ['72', '73'])
assign('D26', ['77', '78'])
assign('D27', ['75', '76'])
assign('D28', ['79', '80'])

export function districtFromPostal(postal: string | null | undefined): string | null {
  if (!postal) return null
  const digits = postal.replace(/\D/g, '')
  if (digits.length < 2) return null
  return SECTOR_TO_DISTRICT[digits.slice(0, 2)] ?? null
}
