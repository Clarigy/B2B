import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Badge, Button, Container, Heading, Input, Select, StatusBadge, Text, Textarea, toast } from "@medusajs/ui"
import { SectionRow } from "@mercurjs/dashboard-shared"
import { formatDateTime, formatMoney } from "../../lib/forward-contracts"
import {
  pct,
  REPUTATION_COLOR,
  SERVICE_STATUS_COLOR,
  type ContactCard,
  type ContractCommission,
  type Escrow,
  type Reputation,
  type ServiceRequest,
  type ServiceStatus,
  type ServiceType,
} from "../../lib/trust"

export const ReputationBadge = ({ reputation }: { reputation?: Reputation | null }) => {
  const { t } = useTranslation()
  if (!reputation) return null
  return (
    <Badge size="2xsmall" color={REPUTATION_COLOR[reputation.level]} data-testid="reputation-badge">
      {t(`trust.reputation.levels.${reputation.level}`)}
      {reputation.settled > 0 ? ` · ${t("trust.reputation.settledShort", { count: reputation.settled })}` : ""}
    </Badge>
  )
}

export const ReputationSection = ({ title, reputation }: { title: string; reputation?: Reputation | null }) => {
  const { t, i18n } = useTranslation()
  if (!reputation) return null
  return (
    <Container className="divide-y p-0" data-testid="reputation-section">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">{title}</Heading>
        <ReputationBadge reputation={reputation} />
      </div>
      <SectionRow title={t("trust.reputation.settled")} value={String(reputation.settled)} />
      <SectionRow title={t("trust.reputation.defaulted")} value={String(reputation.defaulted)} />
      <SectionRow title={t("trust.reputation.active")} value={String(reputation.active)} />
      <SectionRow title={t("trust.reputation.completion")} value={pct(reputation.completion_rate)} />
      {reputation.on_time_rate != null && (
        <SectionRow title={t("trust.reputation.onTime")} value={pct(reputation.on_time_rate)} />
      )}
      {reputation.avg_quality_adjustment != null && (
        <SectionRow
          title={t("trust.reputation.quality")}
          value={`${reputation.avg_quality_adjustment.toFixed(1)}%`}
        />
      )}
      <SectionRow title={t("trust.reputation.volume")} value={formatMoney(reputation.volume, i18n.language)} />
      <div className="px-6 py-3">
        <Text size="xsmall" className="text-ui-fg-subtle">
          {t("trust.reputation.hint")}
        </Text>
      </div>
    </Container>
  )
}

export const ContactSection = ({
  title,
  contact,
  revealed,
}: {
  title: string
  contact?: ContactCard | null
  revealed: boolean
}) => {
  const { t } = useTranslation()
  return (
    <Container className="divide-y p-0" data-testid="counterparty-contact">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">{title}</Heading>
        <StatusBadge color={revealed ? "green" : "grey"}>
          {revealed ? t("trust.contact.revealed") : t("trust.contact.protected")}
        </StatusBadge>
      </div>
      {revealed && contact ? (
        <>
          <SectionRow title={t("trust.contact.name")} value={contact.name ?? "-"} />
          <SectionRow title={t("trust.contact.person")} value={contact.contact_name ?? "-"} />
          <SectionRow title={t("trust.contact.email")} value={contact.email ?? "-"} />
          <SectionRow title={t("trust.contact.phone")} value={contact.phone ?? "-"} />
          <SectionRow title={t("trust.contact.address")} value={contact.address ?? "-"} />
        </>
      ) : (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("trust.contact.lockedHint")}
          </Text>
        </div>
      )}
    </Container>
  )
}

export const CommissionEscrowSection = ({
  commission,
  escrow,
  currency,
}: {
  commission: ContractCommission
  escrow: Escrow
  currency: string
}) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-escrow">
      <div className="px-6 py-4">
        <Heading level="h2">{t("trust.escrow.heading")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("trust.escrow.description")}
        </Text>
      </div>
      <SectionRow
        title={t(commission.final ? "trust.commission.charged" : "trust.commission.estimated", { rate: commission.rate })}
        value={formatMoney(commission.amount, lng, currency)}
      />
      {commission.tier && (
        <SectionRow title={t("trust.commission.tier")} value={t(`trust.commission.tiers.${commission.tier}`)} />
      )}
      <SectionRow
        title={t(commission.final ? "trust.commission.payout" : "trust.commission.payoutEstimated")}
        value={formatMoney(commission.seller_payout, lng, currency)}
      />
      <SectionRow title={t("trust.escrow.deposited")} value={formatMoney(escrow.deposited, lng, currency)} />
      <SectionRow title={t("trust.escrow.held")} value={formatMoney(escrow.held, lng, currency)} />
      <SectionRow title={t("trust.escrow.released")} value={formatMoney(escrow.released_to_seller, lng, currency)} />
      <SectionRow title={t("trust.escrow.refunded")} value={formatMoney(escrow.refunded_to_buyer, lng, currency)} />
      {escrow.entries.map((e) => (
        <div key={e.id} className="flex items-center justify-between gap-x-4 px-6 py-3">
          <div className="flex flex-col">
            <Text size="small" weight="plus" leading="compact">
              {t(`trust.escrow.types.${e.type}`)}
            </Text>
            <Text size="xsmall" className="text-ui-fg-subtle">
              {e.note ?? ""} · {formatDateTime(e.created_at, lng)}
            </Text>
          </div>
          <Text size="small">{formatMoney(e.amount, lng, currency)}</Text>
        </div>
      ))}
    </Container>
  )
}

const SERVICE_TYPES: ServiceType[] = ["logistics", "credit", "insurance"]
const OPEN = ["requested", "in_review", "offered", "active"]

export const ServicesSection = ({
  services,
  canRequest,
  onRequest,
  isRequesting,
}: {
  services: ServiceRequest[]
  canRequest: boolean
  onRequest?: (type: ServiceType, notes?: string) => Promise<unknown>
  isRequesting?: boolean
}) => {
  const { t, i18n } = useTranslation()
  const [notes, setNotes] = useState("")
  const request = async (type: ServiceType) => {
    try {
      await onRequest?.(type, notes.trim() || undefined)
      setNotes("")
      toast.success(t("trust.services.requested"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("trust.services.error"))
    }
  }
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-services">
      <div className="px-6 py-4">
        <Heading level="h2">{t("trust.services.heading")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("trust.services.description")}
        </Text>
      </div>
      {canRequest && onRequest && (
        <div className="flex flex-col gap-y-2 px-6 py-4">
          <Textarea
            placeholder={t("trust.services.placeholder")}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            data-testid="service-notes"
          />
          <div className="flex flex-wrap justify-end gap-2">
            {SERVICE_TYPES.map((type) => {
              const taken = services.some((s) => s.type === type && OPEN.includes(s.status))
              return (
                <Button
                  key={type}
                  size="small"
                  variant="secondary"
                  disabled={taken}
                  isLoading={isRequesting}
                  onClick={() => request(type)}
                  data-testid={`service-request-${type}`}
                >
                  {t(`trust.services.request.${type}`)}
                </Button>
              )
            })}
          </div>
        </div>
      )}
      {services.length === 0 ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("trust.services.none")}
          </Text>
        </div>
      ) : (
        services.map((s) => (
          <div key={s.id} className="flex flex-col gap-y-1 px-6 py-3">
            <div className="flex items-center justify-between gap-x-2">
              <Text size="small" weight="plus" leading="compact">
                {t(`trust.services.types.${s.type}`)}
              </Text>
              <StatusBadge color={SERVICE_STATUS_COLOR[s.status]}>{t(`trust.services.status.${s.status}`)}</StatusBadge>
            </div>
            <Text size="xsmall" className="text-ui-fg-subtle">
              {formatDateTime(s.created_at, i18n.language)}
              {s.provider ? ` · ${s.provider}` : ""}
            </Text>
            {s.notes && <Text size="small" className="text-ui-fg-subtle">{s.notes}</Text>}
            {s.operator_note && <Text size="small">{s.operator_note}</Text>}
          </div>
        ))
      )}
    </Container>
  )
}

const STATUSES: ServiceStatus[] = ["requested", "in_review", "offered", "active", "rejected", "cancelled"]

type ServiceUpdate = { status?: ServiceStatus; provider?: string; operator_note?: string }

const ServiceManageRow = ({
  service,
  onSave,
}: {
  service: ServiceRequest
  onSave: (id: string, update: ServiceUpdate) => Promise<unknown>
}) => {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<ServiceStatus>(service.status)
  const [provider, setProvider] = useState(service.provider ?? "")
  const [note, setNote] = useState(service.operator_note ?? "")
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    try {
      await onSave(service.id, { status, provider: provider || undefined, operator_note: note || undefined })
      toast.success(t("trust.services.saved"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("trust.services.error"))
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="flex flex-col gap-y-2 px-6 py-4" data-testid={`service-${service.id}`}>
      <div className="flex items-center justify-between gap-x-2">
        <Text size="small" weight="plus" leading="compact">
          {t(`trust.services.types.${service.type}`)}
        </Text>
        <Text size="xsmall" className="text-ui-fg-subtle">
          {t(`trust.violations.${service.requested_by_type === "seller" ? "seller" : "customer"}`)} ·{" "}
          {formatDateTime(service.created_at, i18n.language)}
        </Text>
      </div>
      {service.notes && <Text size="small" className="text-ui-fg-subtle">{service.notes}</Text>}
      <Select value={status} onValueChange={(v) => setStatus(v as ServiceStatus)}>
        <Select.Trigger data-testid="service-status">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          {STATUSES.map((s) => (
            <Select.Item key={s} value={s}>
              {t(`trust.services.status.${s}`)}
            </Select.Item>
          ))}
        </Select.Content>
      </Select>
      <Input
        placeholder={t("trust.services.provider")}
        value={provider}
        onChange={(e) => setProvider(e.target.value)}
        data-testid="service-provider"
      />
      <Textarea
        placeholder={t("trust.services.operatorNote")}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex justify-end">
        <Button size="small" variant="secondary" onClick={save} isLoading={saving} data-testid="service-save">
          {t("trust.services.save")}
        </Button>
      </div>
    </div>
  )
}

/** El operador gestiona cada solicitud de servicio con un aliado. */
export const ServicesManageSection = ({
  services,
  onSave,
}: {
  services: ServiceRequest[]
  onSave: (id: string, update: ServiceUpdate) => Promise<unknown>
}) => {
  const { t } = useTranslation()
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-services">
      <div className="px-6 py-4">
        <Heading level="h2">{t("trust.services.heading")}</Heading>
      </div>
      {services.length === 0 ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("trust.services.none")}
          </Text>
        </div>
      ) : (
        services.map((s) => <ServiceManageRow key={s.id} service={s} onSave={onSave} />)
      )}
    </Container>
  )
}
