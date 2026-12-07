/*
  Términos de uso de la bolsa. Borrador para revisión de un abogado antes de publicarse.
  Cambiar el texto de fondo exige subir TERMS_VERSION: todos deben aceptar de nuevo.
*/
export const TERMS_VERSION = "2026-12-07"

// Meses que dura la obligación de no elusión después del último contacto en la plataforma.
export const NON_CIRCUMVENTION_MONTHS = 24
// Penalidad: veces la comisión que la plataforma habría cobrado por la operación eludida.
export const NON_CIRCUMVENTION_PENALTY_MULTIPLIER = 3

export type TermsSection = { id: string; title: string; body: string }

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: "objeto",
    title: "1. Objeto",
    body:
      "ALITECH es una bolsa agroalimentaria que conecta a cultivadores y compradores para negociar " +
      "contratos de compra a futuro, cotizaciones y pedidos. La plataforma custodia los pagos en garantía, " +
      "registra el historial de cumplimiento y ofrece servicios de transporte, crédito y seguro de cosecha.",
  },
  {
    id: "comunicaciones",
    title: "2. Comunicaciones dentro de la plataforma",
    body:
      "Las conversaciones entre las partes se hacen por los canales de la plataforma. Antes de que un contrato " +
      "esté aceptado y con el anticipo depositado en garantía, la plataforma oculta automáticamente teléfonos, " +
      "correos, direcciones, enlaces y cuentas de redes sociales o mensajería. Cada intento queda registrado; " +
      "los intentos repetidos pueden llevar a la suspensión de la cuenta.",
  },
  {
    id: "datos",
    title: "3. Datos de contacto",
    body:
      "Los datos de contacto y la identidad completa de la contraparte se comparten solo cuando el contrato está " +
      "aceptado por ambas partes y el anticipo está depositado en la cuenta de garantía de la plataforma, y solo " +
      "para ejecutar ese contrato. Su uso para cualquier otro fin está prohibido y se rige por la Ley 1581 de 2012.",
  },
  {
    id: "no-elusion",
    title: "4. Cláusula de no elusión",
    body:
      `Durante la vigencia de la cuenta y por ${NON_CIRCUMVENTION_MONTHS} meses después del último contacto con una ` +
      "contraparte conocida a través de la plataforma, las partes se obligan a no celebrar por fuera de ella, " +
      "directamente o por interpuesta persona, operaciones de compraventa de los mismos productos o de productos " +
      "sustitutos con esa contraparte, ni a inducirla a hacerlo. Si se incumple, la parte que eludió pagará a la " +
      `plataforma, a título de cláusula penal, ${NON_CIRCUMVENTION_PENALTY_MULTIPLIER} veces la comisión que se ` +
      "habría causado por la operación eludida, sin perjuicio de la suspensión o cancelación de la cuenta y de la " +
      "pérdida del historial de reputación. Los registros de mensajes, intentos de compartir datos y contratos " +
      "sirven como prueba.",
  },
  {
    id: "comision",
    title: "5. Comisión por recurrencia",
    body:
      "La comisión de la plataforma baja a medida que la misma pareja de comprador y cultivador cierra más " +
      "contratos liquidados dentro de ella. La tarifa vigente se muestra antes de cerrar cada contrato.",
  },
  {
    id: "garantia",
    title: "6. Pagos en garantía",
    body:
      "Los anticipos y saldos se depositan en la cuenta de garantía de la plataforma y se liberan al cultivador " +
      "cuando la entrega es verificada, descontando la comisión. Si el contrato se incumple, la garantía se " +
      "aplica según el contrato. Los pagos hechos por fuera de la plataforma no tienen esta protección.",
  },
  {
    id: "reputacion",
    title: "7. Reputación",
    body:
      "El historial de cumplimiento (contratos liquidados, entregas a tiempo, incumplimientos) se construye solo " +
      "con operaciones hechas dentro de la plataforma y es visible para las contrapartes.",
  },
]
