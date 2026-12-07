import { model } from "@medusajs/framework/utils"
import Quote from "./quote"

const QuoteMessage = model.define("quote_message", {
  id: model.id({ prefix: "qmsg" }).primaryKey(),
  text: model.text(),
  author_type: model.enum(["customer", "seller", "admin"]),
  author_id: model.text(),
  item_id: model.text().nullable(),
  quote: model.belongsTo(() => Quote, { mappedBy: "messages" }),
})

export default QuoteMessage
