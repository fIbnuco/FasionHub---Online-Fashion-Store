from typing import Literal

from pydantic import BaseModel, Field


class PaymentWebhookIn(BaseModel):
    event_id: str = Field(min_length=1, max_length=120)
    event: Literal["payment.succeeded", "payment.failed"]
    payment_id: int = Field(gt=0)
    order_number: str = Field(min_length=1, max_length=30)
    amount: int = Field(gt=0)
