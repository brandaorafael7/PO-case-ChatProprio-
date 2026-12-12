from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "ADMIN"
    AGENT = "AGENT"


class ChannelType(StrEnum):
    WHATSAPP = "WHATSAPP"
    INSTAGRAM = "INSTAGRAM"


class ConversationStatus(StrEnum):
    BOT_TRIAGE = "BOT_TRIAGE"
    WAITING_AGENT = "WAITING_AGENT"
    IN_PROGRESS = "IN_PROGRESS"
    CLOSED = "CLOSED"


class SenderType(StrEnum):
    CUSTOMER = "CUSTOMER"
    BOT = "BOT"
    AGENT = "AGENT"
    SYSTEM = "SYSTEM"


class MessageType(StrEnum):
    TEXT = "TEXT"
    MENU_OPTIONS = "MENU_OPTIONS"
    INTERNAL_NOTE = "INTERNAL_NOTE"
    SYSTEM_ALERT = "SYSTEM_ALERT"


class CloseOutcome(StrEnum):
    VENDA_FECHADA = "VENDA_FECHADA"
    ORCAMENTO_ENVIADO = "ORCAMENTO_ENVIADO"
    EM_NEGOCIACAO = "EM_NEGOCIACAO"
    DUVIDA_ATENDIDA = "DUVIDA_ATENDIDA"
    SEM_RETORNO = "SEM_RETORNO"
