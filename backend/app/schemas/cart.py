from pydantic import BaseModel, Field


class CartLine(BaseModel):
    variant_id: int = Field(gt=0)
    quantity: int = Field(ge=1, le=99)


class CartSyncIn(BaseModel):
    items: list[CartLine] = Field(default_factory=list, max_length=40)
