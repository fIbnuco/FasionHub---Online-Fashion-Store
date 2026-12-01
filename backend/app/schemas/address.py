from pydantic import BaseModel, Field


class AddressIn(BaseModel):
    label: str = Field(min_length=1, max_length=50)
    recipient_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=8, max_length=30)
    province: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=4, max_length=10)
    detail: str = Field(min_length=4, max_length=500)
    is_default: bool = False
