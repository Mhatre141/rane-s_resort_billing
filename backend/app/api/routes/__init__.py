from fastapi import APIRouter
from app.api.routes import (
    health,
    auth,
    rooms,
    guests,
    stays,
    menu,
    orders,
    payments,
    billing,
    invoices,
    settings,
)

api_router = APIRouter()

# Register modular route groups
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(rooms.router)
api_router.include_router(guests.router)
api_router.include_router(stays.router)
api_router.include_router(menu.router)
api_router.include_router(orders.router)
api_router.include_router(payments.router)
api_router.include_router(billing.router)
api_router.include_router(invoices.router)
api_router.include_router(settings.router)
