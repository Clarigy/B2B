import { screenContactData } from "../contact-guard"

const hidden = (text: string) => screenContactData(text)
const kinds = (text: string) => hidden(text).kinds.sort()

describe("filtro de datos de contacto", () => {
  describe("oculta teléfonos", () => {
    it.each([
      "Llámame al 3155551234",
      "mi cel 315 555 1234",
      "315-555-1234 cualquier cosa",
      "escribe al +57 300 123 4567",
      "tres uno cinco cinco cinco cinco uno dos tres cuatro",
      "tres cero cero, uno dos tres, cuatro cinco seis siete",
      "3 1 5 5 5 5 1 2 3 4",
      "315.555.1234",
      "tel 8765432",
      "mi número es 300 tres dos uno 4567",
    ])("%s", (text) => {
      const r = hidden(text)
      expect(r.kinds).toContain("phone")
      expect(r.text).toContain("[teléfono oculto]")
      expect(r.text).not.toMatch(/\d{4}/)
    })
  })

  describe("oculta correos", () => {
    it.each([
      "escríbeme a juan.perez@gmail.com",
      "juan arroba gmail punto com",
      "juan (at) gmail dot com",
      "juan @ gmail . com",
      "ventas@finca-el-sol.com.co",
    ])("%s", (text) => {
      const r = hidden(text)
      expect(r.kinds).toContain("email")
      expect(r.text).not.toMatch(/gmail|finca-el-sol/)
    })
  })

  describe("oculta enlaces y redes", () => {
    it.each([
      ["visita www.fincaelsol.com", "url"],
      ["https://fincaelsol.co/catalogo", "url"],
      ["fincaelsol.com", "url"],
      ["fincaelsol punto com", "url"],
      ["wa.me/573001234567", "url"],
      ["búscame en Instagram como @finca.elsol", "social"],
      ["hablemos por WhatsApp", "social"],
      ["mejor por guasap", "social"],
    ])("%s", (text, kind) => {
      expect(kinds(text)).toContain(kind)
    })
  })

  describe("oculta direcciones", () => {
    it.each([
      "Calle 45 # 12-30",
      "Cra 7 No. 32-16, Bogotá",
      "Av. 68 n° 10-20 sur",
      "Kr 15 #80-12",
      "Diagonal 23 bis # 4-5",
      "manzana 4 casa 12",
      "torre 2 apto 301",
    ])("%s", (text) => {
      expect(kinds(text)).toContain("address")
    })
  })

  describe("deja pasar datos de la transacción", () => {
    it.each([
      "Ofrezco 50 cargas de 125 kg a $1.900.000 por carga",
      "Precio total 95.000.000 COP, anticipo 30%",
      "Cosecha entre 2027-03-01 y 2027-04-30",
      "Entrega en Bodega Garzón, Huila",
      "Humedad <= 12%, factor de rendimiento 92",
      "8000 kg de cacao con fermentación >= 70%",
      "Podemos entregar 3.500.000.000 en valor total",
      "Cada arroba de café a 250.000 pesos",
      "Ajuste por calidad del 1,5% sobre 7800 kg",
      "Vereda La Esperanza, Pitalito",
      "El precio es bueno. Es posible entregar en marzo. Me interesa.",
      "Lote 3 de 12 hectáreas, cosecha 15/03/2027",
      "Llegamos al punto de acopio a las 6",
      "Tengo 2 camiones de 10 toneladas",
    ])("%s", (text) => {
      const r = hidden(text)
      expect(r.findings).toEqual([])
      expect(r.text).toBe(text)
    })
  })

  it("conserva el resto del mensaje", () => {
    const r = hidden("Listo, 20 cargas. Mi cel es 315 555 1234, avísame.")
    expect(r.text).toBe("Listo, 20 cargas. Mi cel es [teléfono oculto], avísame.")
  })

  it("acepta textos vacíos", () => {
    expect(hidden("").redacted).toBe(false)
  })
})
