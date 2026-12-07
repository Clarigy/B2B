import { defineLink } from "@medusajs/framework/utils"
import SellerModule from "@mercurjs/core/modules/seller"
import QuoteModule from "../modules/quote"

export default defineLink(
  { linkable: QuoteModule.linkable.quote, field: "seller_id" },
  SellerModule.linkable.seller,
  { readOnly: true }
)
