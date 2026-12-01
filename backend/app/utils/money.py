def effective_price(product) -> int:
    if product.discount_percent:
        return round(product.base_price * (100 - product.discount_percent) / 100)
    return product.base_price


def shipping_fee(subtotal: int, method: str, settings) -> int:
    if subtotal >= settings["FREE_SHIPPING_THRESHOLD"]:
        fee = 0
    else:
        fee = settings["SHIPPING_FEE"]
    if method == "cod":
        fee += settings["COD_FEE"]
    return fee
