import { MedusaService } from "@medusajs/framework/utils"
import Quote from "./models/quote"
import QuoteMessage from "./models/quote-message"

class QuoteModuleService extends MedusaService({ Quote, QuoteMessage }) {}

export default QuoteModuleService
