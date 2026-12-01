from typing import Literal

from pydantic import BaseModel, Field, model_validator


class OrderCreateIn(BaseModel):
    address_id: int | None = None
    recipient_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=8, max_length=30)
    address_text: str | None = Field(default=None, min_length=4, max_length=500)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    postal_code: str | None = Field(default=None, min_length=4, max_length=10)
    payment_method: Literal["transfer_bca", "klik_bca", "cod"]
    notes: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def require_address_when_saved_address_is_absent(self):
        if self.address_id is not None:
            return self
        required = {
            "recipient_name": self.recipient_name,
            "phone": self.phone,
            "address_text": self.address_text,
            "city": self.city,
            "postal_code": self.postal_code,
        }
        missing = [name for name, value in required.items() if value is None]
        if missing:
            raise ValueError("Alamat lengkap wajib diisi: " + ", ".join(missing))
        return self


class OrderStatusIn(BaseModel):
    status: Literal[
        "pending_payment", "paid", "processing", "shipped", "completed", "cancelled"
    ]
