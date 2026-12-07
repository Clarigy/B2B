/*
  Filtro de datos de contacto para los mensajes entre comprador y cultivador.

  Detecta y oculta teléfonos, correos, enlaces, direcciones y cuentas de redes o
  mensajería, también cuando vienen disfrazados: números con espacios o guiones,
  dígitos escritos en palabras ("tres cero cero..."), "arroba" y "punto com",
  dominios con espacios. Deja pasar los datos propios de la transacción: precios
  con separadores de miles, cantidades, fechas y porcentajes.

  Es una barrera de fricción, no un muro: alguien decidido puede esquivarla. Por eso
  cada intento queda registrado y las infracciones repetidas generan alerta.
*/

export type ContactKind = "phone" | "email" | "url" | "address" | "social"

export type ContactFinding = { kind: ContactKind; start: number; end: number; match: string }

export type ScreenResult = {
  text: string
  findings: ContactFinding[]
  kinds: ContactKind[]
  redacted: boolean
}

export const PLACEHOLDER: Record<ContactKind, string> = {
  phone: "[teléfono oculto]",
  email: "[correo oculto]",
  url: "[enlace oculto]",
  address: "[dirección oculta]",
  social: "[contacto externo oculto]",
}

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const DIGIT_WORDS: Record<string, string> = {
  cero: "0", zero: "0",
  uno: "1", one: "1",
  dos: "2", two: "2",
  tres: "3", three: "3",
  cuatro: "4", four: "4",
  cinco: "5", five: "5",
  seis: "6", six: "6",
  siete: "7", seven: "7",
  ocho: "8", eight: "8",
  nueve: "9", nine: "9",
}

const TLD = "com|co|net|org|es|info|io|app|dev|me|ly|biz|store|shop|online|site|xyz|edu|gov|mx|us"

// Palabras que, justo antes de un número corto, indican que es un teléfono.
const PHONE_CONTEXT =
  /(tel|telefono|cel|celular|movil|whats|wasap|guasap|wsp|llam|marca|numero|num|nro|contacto|fijo|ext)\W*$/

type Token = { text: string; start: number; end: number; digits: string | null; word: boolean }

// Cifras que son datos de la transacción y nunca parte de un teléfono:
// montos con separador de miles, fechas y decimales.
const PROTECTED = [
  /(?<![\d.,])\$?\s*\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?(?![.,]?\d)/g,
  /(?<!\d)(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})(?!\d)/g,
  /(?<![\d.,])\d+[.,]\d{1,2}(?![.,]?\d)/g,
]

const protectedRanges = (text: string) => {
  const ranges: [number, number][] = []
  for (const re of PROTECTED) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) ranges.push([m.index, m.index + m[0].length])
  }
  return ranges
}

const tokenize = (text: string): Token[] => {
  const out: Token[] = []
  const shielded = protectedRanges(text)
  const inShield = (a: number, b: number) => shielded.some(([s, e]) => a >= s && b <= e)
  const re = /[\p{L}]+|\d+/gu
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const raw = m[0]
    const isNum = /^\d+$/.test(raw)
    const w = DIGIT_WORDS[strip(raw)]
    out.push({
      text: raw,
      start: m.index,
      end: m.index + raw.length,
      digits: inShield(m.index, m.index + raw.length) ? null : isNum ? raw : w ?? null,
      word: !isNum && w != null,
    })
  }
  return out
}

const GAP = /^[\s\-.()/+,_*|:;]*$/

const findPhones = (text: string): ContactFinding[] => {
  const tokens = tokenize(text)
  const found: ContactFinding[] = []
  let i = 0
  while (i < tokens.length) {
    if (tokens[i].digits == null) {
      i++
      continue
    }
    // Agrupa dígitos y palabras-dígito separados solo por espacios o signos.
    let j = i
    while (
      j + 1 < tokens.length &&
      tokens[j + 1].digits != null &&
      GAP.test(text.slice(tokens[j].end, tokens[j + 1].start))
    ) {
      j++
    }
    const run = tokens.slice(i, j + 1)
    const digits = run.map((t) => t.digits).join("")
    const hasWords = run.some((t) => t.word)
    let start = run[0].start
    const end = run[run.length - 1].end
    if (text[start - 1] === "+") start--
    const raw = text.slice(start, end)
    const before = strip(text.slice(Math.max(0, start - 30), start))

    const isAmount = /\$\s*$/.test(text.slice(0, start))
    const wordsOnly = run.every((t) => t.word)

    let phone = false
    if (!isAmount) {
      if (hasWords && digits.length >= 7 && (!wordsOnly || run.length >= 7)) phone = true
      else if (digits.length >= 10) phone = true
      else if (digits.length >= 7 && PHONE_CONTEXT.test(before)) phone = true
    }
    if (phone) found.push({ kind: "phone", start, end, match: raw })
    i = j + 1
  }
  return found
}

const PATTERNS: { kind: ContactKind; re: RegExp }[] = [
  // Correo normal u ofuscado: "juan arroba gmail punto com", "juan (at) gmail . com".
  {
    kind: "email",
    re: new RegExp(
      String.raw`[\p{L}0-9._%+\-]+\s*(?:@|\(\s*@\s*\)|\barroba\b|\(\s*arroba\s*\)|\[\s*at\s*\]|\(\s*at\s*\))\s*[\p{L}0-9\-]+(?:\s*(?:\.|\bpunto\b|\bdot\b|\(\s*punto\s*\)|\(\s*dot\s*\))\s*(?:[\p{L}0-9\-]+))*?\s*(?:\.|\bpunto\b|\bdot\b|\(\s*punto\s*\)|\(\s*dot\s*\))\s*(?:${TLD})\b`,
      "giu"
    ),
  },
  // Enlaces explícitos y acortadores o atajos de mensajería.
  { kind: "url", re: /\b(?:https?:\/\/|www\s*\.)\S+/gi },
  { kind: "url", re: /\b(?:wa\.me|t\.me|bit\.ly|tinyurl\.com|linktr\.ee|m\.me)\s*\/\s*\S+/gi },
  // Dominios: "fincaelsol.com", "finca el sol punto com", "fincaelsol . co".
  {
    kind: "url",
    re: new RegExp(String.raw`\b[\p{L}0-9\-]{2,}(?:\.|\s+\.\s+)(?:${TLD})(?:\.[a-z]{2})?(?![\p{L}0-9])(?:\/\S*)?`, "giu"),
  },
  {
    kind: "url",
    re: /\b[\p{L}0-9\-]{2,}\s+(?:punto|dot)\s+(?:com|co|net|org)(?![\p{L}0-9])/giu,
  },
  // Direcciones colombianas: "Calle 45 # 12-30", "Cra 7 No. 32-16", "Av. 68 n° 10 20".
  {
    kind: "address",
    re: /\b(?:calle|cll?|carrera|cra|kra?|cr|avenida|av|avda|ak|ac|diagonal|dg|transversal|tv|tr|autopista|circular|circunvalar)\.?\s*\d{1,3}\s*[a-z]?(?:\s*bis)?(?:\s*(?:sur|norte|este|oeste))?\s*(?:#|no\.?|n[°º]|num(?:ero)?\.?|número)\s*\d{1,3}\s*[a-z]?\s*(?:[-–]\s*\d{1,3})?(?:\s*(?:sur|norte|este))?/gi,
  },
  {
    kind: "address",
    re: /\b(?:manzana|mz|mza)\.?\s*[a-z0-9]{1,4}\s*(?:,\s*)?(?:casa|cs|lote|lt)\.?\s*\d{1,4}\b/gi,
  },
  {
    kind: "address",
    re: /\b(?:apartamento|apto|apt|interior|int|oficina|of|local|torre)\.?\s*\d{1,4}\s*[a-z]?\s*(?:,\s*)?(?:apartamento|apto|apt|interior|int|oficina|of|local|torre)\.?\s*\d{1,4}\b/gi,
  },
  // Cuentas de redes o mensajería: "@finca.elsol", "mi whatsapp", "telegram".
  { kind: "social", re: /(?<![\p{L}0-9._%+\-])@[\p{L}0-9._]{3,}/gu },
  {
    kind: "social",
    re: /\b(?:whats\s*app|whatsapp|wasap|wassap|guasap|wsp|telegram|instagram|insta|facebook|messenger|tiktok|skype)\b/gi,
  },
]

const overlaps = (a: ContactFinding, b: ContactFinding) => a.start < b.end && b.start < a.end

/** Detecta datos de contacto sin modificar el texto. */
export const findContactData = (text: string): ContactFinding[] => {
  if (!text) return []
  const all: ContactFinding[] = []
  for (const { kind, re } of PATTERNS) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      if (!m[0].trim()) {
        re.lastIndex++
        continue
      }
      all.push({ kind, start: m.index, end: m.index + m[0].length, match: m[0] })
    }
  }
  all.push(...findPhones(text))
  // Gana el hallazgo que empieza antes y, a igual inicio, el más largo.
  all.sort((a, b) => a.start - b.start || b.end - a.end)
  const kept: ContactFinding[] = []
  for (const f of all) {
    const last = kept[kept.length - 1]
    if (last && overlaps(last, f)) {
      last.end = Math.max(last.end, f.end)
      last.match = text.slice(last.start, last.end)
      continue
    }
    kept.push({ ...f })
  }
  return kept
}

/** Oculta los datos de contacto y dice qué tipos encontró. */
export const screenContactData = (text: string | null | undefined): ScreenResult => {
  const source = text ?? ""
  const findings = findContactData(source)
  let out = ""
  let cursor = 0
  for (const f of findings) {
    out += source.slice(cursor, f.start) + PLACEHOLDER[f.kind]
    cursor = f.end
  }
  out += source.slice(cursor)
  const kinds = [...new Set(findings.map((f) => f.kind))]
  return { text: out, findings, kinds, redacted: findings.length > 0 }
}
